export interface RuntimeErrorNotice {
  source: string;
  message: string;
}

export const RUNTIME_ERROR_EVENT = "water-sort:runtime-error";

export function describeRuntimeError(error: unknown): string {
  if (error instanceof Error) return error.message || error.name;
  if (typeof error === "string" && error.trim()) return error;
  return "No additional diagnostic information was provided.";
}

export function reportRuntimeError(source: string, error: unknown): void {
  const notice: RuntimeErrorNotice = {source, message: describeRuntimeError(error)};
  console.error(`[${source}]`, error);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<RuntimeErrorNotice>(RUNTIME_ERROR_EVENT, {detail: notice}));
  }
}
