/** Collects `waitUntil` promises so tests can await work done after the response. */
export function executionContext(): {
  ctx: ExecutionContext;
  settle: () => Promise<unknown[]>;
} {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil: (promise: Promise<unknown>) => pending.push(promise),
    passThroughOnException: () => undefined,
    props: {},
  } as unknown as ExecutionContext;
  return { ctx, settle: () => Promise.all(pending) };
}
