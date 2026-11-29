"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { reportRuntimeError } from "@/lib/water-sort/diagnostics/report-error";

import { createCanonicalBoardKey } from "@/lib/water-sort/domain/board";
import type { Board, Move } from "@/lib/water-sort/domain/types";
import {
  mergeHintPath,
  resolveHintMove,
  type SolvabilityKnowledge,
} from "@/lib/water-sort/hints/hint-policy";
import type {
  HintWorkerRequest,
  HintWorkerResponse,
} from "@/lib/water-sort/hints/hint-worker";

export type HintState =
  | {status: "idle"}
  | {status: "searching"; slow: boolean}
  | {status: "showing"; move: Move}
  | {status: "unsolvable"}
  | {status: "limit-reached"}
  | {status: "error"};

export function useWaterSortHints(board: Board, capacity: number) {
  const [state, setState] = useState<HintState>({status: "idle"});
  const knowledgeRef = useRef<SolvabilityKnowledge>({
    policy: new Map(),
    unsolvableKeys: new Set(),
  });
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boardKey = createCanonicalBoardKey(board);

  const clearSlowTimer = useCallback(() => {
    if (slowTimerRef.current !== null) clearTimeout(slowTimerRef.current);
    slowTimerRef.current = null;
  }, []);

  const cancel = useCallback(() => {
    requestIdRef.current += 1;
    clearSlowTimer();
    workerRef.current?.terminate();
    workerRef.current = null;
    setState({status: "idle"});
  }, [clearSlowTimer]);

  useEffect(() => {
    cancel();
    return () => cancel();
  }, [boardKey, cancel]);

  const requestHint = useCallback(() => {
    const currentKey = createCanonicalBoardKey(board);
    if (knowledgeRef.current.unsolvableKeys.has(currentKey)) {
      setState({status: "unsolvable"});
      return;
    }

    const nextKey = knowledgeRef.current.policy.get(currentKey);
    if (nextKey !== undefined) {
      const move = resolveHintMove(board, capacity, nextKey);
      if (move !== null) {
        setState({status: "showing", move});
        return;
      }
      knowledgeRef.current.policy.delete(currentKey);
    }

    cancel();
    const requestId = ++requestIdRef.current;
    const startedAt = performance.now();
    let worker: Worker;
    const reportFailure = (stage: string, error: unknown) => {
      reportRuntimeError(`Hint: ${stage} (${Math.round(performance.now() - startedAt)} ms)`, error);
    };
    try {
      worker = new Worker(
        new URL("../lib/water-sort/hints/hint-worker.ts", import.meta.url),
        {type: "module"},
      );
    } catch (error) {
      reportFailure("worker startup failed", error);
      setState({status: "error"});
      return;
    }
    workerRef.current = worker;
    setState({status: "searching", slow: false});
    slowTimerRef.current = setTimeout(() => {
      if (requestIdRef.current === requestId) {
        setState((current) =>
          current.status === "searching"
            ? {status: "searching", slow: true}
            : current,
        );
      }
    }, 2_000);

    worker.onmessage = (event: MessageEvent<HintWorkerResponse>) => {
      if (event.data.requestId !== requestId || requestIdRef.current !== requestId) return;
      clearSlowTimer();
      worker.terminate();
      workerRef.current = null;

      if (event.data.status === "unsolvable") {
        knowledgeRef.current.unsolvableKeys.add(currentKey);
        setState({status: "unsolvable"});
        return;
      }
      if (event.data.status === "limit-reached") {
        setState({status: "limit-reached"});
        return;
      }

      mergeHintPath(knowledgeRef.current.policy, event.data.boards);
      const resolvedNextKey = knowledgeRef.current.policy.get(currentKey);
      const move = resolvedNextKey === undefined
        ? null
        : resolveHintMove(board, capacity, resolvedNextKey);
      if (move === null) {
        reportFailure("invalid solution", "Solver returned no legal next move.");
        setState({status: "error"});
      } else {
        setState({status: "showing", move});
      }
    };

    const fail = (stage: string, error: unknown) => {
      if (requestIdRef.current !== requestId) return;
      clearSlowTimer();
      worker.terminate();
      workerRef.current = null;
      reportFailure(stage, error);
      setState({status: "error"});
    };
    worker.onerror = (event) => fail("worker execution or loading failed", event.message || "Browser did not expose the worker error.");
    worker.onmessageerror = () => fail("worker response could not be decoded", "Invalid worker message.");

    const request: HintWorkerRequest = {
      requestId,
      board,
      capacity,
      knownPolicyKeys: [...knowledgeRef.current.policy.keys()],
    };
    try {
      worker.postMessage(request);
    } catch (error) {
      fail("worker request failed", error);
    }
  }, [board, cancel, capacity, clearSlowTimer]);

  const dismiss = useCallback(() => setState({status: "idle"}), []);

  return {state, requestHint, cancel, dismiss, knowledge: knowledgeRef.current};
}
