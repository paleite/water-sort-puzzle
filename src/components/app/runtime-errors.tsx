"use client";

import { useEffect, useState } from "react";

import {
  describeRuntimeError,
  RUNTIME_ERROR_EVENT,
  type RuntimeErrorNotice,
} from "@/lib/water-sort/diagnostics/report-error";

export function RuntimeErrors() {
  const [notices, setNotices] = useState<RuntimeErrorNotice[]>([]);

  useEffect(() => {
    const add = (notice: RuntimeErrorNotice) => {
      setNotices((current) => {
        if (current.some((item) => item.source === notice.source && item.message === notice.message)) return current;
        return [...current.slice(-4), notice];
      });
    };
    const onReported = (event: Event) => add((event as CustomEvent<RuntimeErrorNotice>).detail);
    const onError = (event: ErrorEvent) => {
      add({source: "Application error", message: event.message || describeRuntimeError(event.error)});
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      add({source: "Unhandled promise rejection", message: describeRuntimeError(event.reason)});
    };
    window.addEventListener(RUNTIME_ERROR_EVENT, onReported);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener(RUNTIME_ERROR_EVENT, onReported);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[100] mx-auto flex max-w-md flex-col gap-2">
      {notices.map((notice) => (
        <div key={JSON.stringify(notice)} className="pointer-events-auto rounded-xl border border-red-400/60 bg-slate-950 p-3 text-sm text-white shadow-lg">
          <div role="alert">
            <strong>{notice.source}</strong>
            <p className="max-h-32 overflow-auto break-words">{notice.message}</p>
          </div>
          <button type="button" className="mt-2 rounded border border-white/30 px-3 py-1" onClick={() => setNotices((current) => current.filter((item) => item !== notice))}>Dismiss</button>
        </div>
      ))}
    </div>
  );
}
