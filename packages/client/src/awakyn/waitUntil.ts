export type WaitOutcome = "arrived" | "timedOut" | "cancelled";

/**
 * Checks `isDone` every `pollMs` until it's true, `timeoutMs` passes, or
 * `signal` is aborted (the page that was waiting has been left).
 */
export function waitUntil(
  isDone: () => boolean,
  { timeoutMs, pollMs, signal }: { timeoutMs: number; pollMs: number; signal?: AbortSignal },
): Promise<WaitOutcome> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve("cancelled");
    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (outcome: WaitOutcome) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      resolve(outcome);
    };
    const onAbort = () => finish("cancelled");

    const check = () => {
      if (isDone()) return finish("arrived");
      if (Date.now() - startedAt >= timeoutMs) return finish("timedOut");
      timer = setTimeout(check, pollMs);
    };

    signal?.addEventListener("abort", onAbort, { once: true });
    check();
  });
}
