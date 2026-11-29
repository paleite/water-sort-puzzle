"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { reportRuntimeError } from "@/lib/water-sort/diagnostics/report-error";

import { createCanonicalBoardKey } from "@/lib/water-sort/domain/board";
import type { AppliedTurn, Board } from "@/lib/water-sort/domain/types";
import { mergeHintPath, type SolvabilityKnowledge } from "@/lib/water-sort/hints/hint-policy";
import type {
  RewindWorkerRequest,
  RewindWorkerResponse,
} from "@/lib/water-sort/recovery/rewind-worker";

export type RewindRecoveryStatus = "idle" | "searching" | "unavailable";
const SEARCH_WATCHDOG_MILLISECONDS = 15_000;

export function useSolvableRewind({
  board,
  history,
  capacity,
  onRewind,
  knowledge,
}: {
  board: Board;
  history: readonly AppliedTurn[];
  capacity: number;
  onRewind: (historyIndex: number) => void;
  knowledge: SolvabilityKnowledge;
}) {
  const boardKey = createCanonicalBoardKey(board);
  const [status, setStatus] = useState<RewindRecoveryStatus>("idle");
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const terminate = useCallback(() => {
    requestIdRef.current += 1;
    if (watchdogRef.current !== null) clearTimeout(watchdogRef.current);
    watchdogRef.current = null;
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  const cancel = useCallback(() => {
    terminate();
    setStatus("idle");
  }, [terminate]);

  useEffect(() => {
    setStatus("idle");
    return () => terminate();
  }, [boardKey, history.length, terminate]);

  const start = useCallback(() => {
    if (history.length === 0 || status === "searching") return;
    terminate();

    let worker: Worker;
    try {
      worker = new Worker(
        new URL("../lib/water-sort/recovery/rewind-worker.ts", import.meta.url),
        {type: "module"},
      );
    } catch (error) {
      reportRuntimeError("Recovery: worker startup failed", error);
      setStatus("unavailable");
      return;
    }

    const requestId = ++requestIdRef.current;
    workerRef.current = worker;
    setStatus("searching");

    const fail = (stage: string, error: unknown) => {
      if (requestId !== requestIdRef.current) return;
      terminate();
      reportRuntimeError(`Recovery: ${stage}`, error);
      setStatus("unavailable");
    };

    worker.onmessage = (event: MessageEvent<RewindWorkerResponse>) => {
      if (requestId !== requestIdRef.current || event.data.requestId !== requestId) return;
      const result = event.data;
      terminate();
      // Reuse the worker's proofs in future Hint and recovery requests.
      for (const key of result.learnedUnsolvableKeys) knowledge.unsolvableKeys.add(key);
      for (const path of result.learnedPaths) mergeHintPath(knowledge.policy, path);
      if (result.status !== "found") {
        setStatus("unavailable");
        return;
      }
      // The machine validates the index again and applies the rewind atomically.
      setStatus("idle");
      onRewind(result.historyIndex);
    };
    worker.onerror = (event) => fail("worker error", event.message || "Browser did not expose the worker error.");
    worker.onmessageerror = () => fail("worker message error", "Invalid worker message.");
    watchdogRef.current = setTimeout(() => fail("search timeout", "Recovery did not respond within 15 seconds."), SEARCH_WATCHDOG_MILLISECONDS);

    const request: RewindWorkerRequest = {
      requestId,
      historyBoards: history.map((turn) => turn.previousBoard),
      capacity,
      knownPolicyKeys: [...knowledge.policy.keys()],
      knownUnsolvableKeys: [...knowledge.unsolvableKeys],
    };
    try {
      worker.postMessage(request);
    } catch (error) {
      fail("worker request failed", error);
    }
  }, [capacity, history, knowledge, onRewind, status, terminate]);

  return {status, start, cancel};
}
