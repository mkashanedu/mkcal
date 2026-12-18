/**
 * Lab Scan — write serialisation for on-device storage (loop6 W3).
 * Every load-modify-write mutation of a storage key runs through one
 * promise chain, so two concurrent writes can never both read the old
 * value and silently overwrite each other while both report success.
 */
export type SerialQueue = <T>(fn: () => Promise<T>) => Promise<T>;

export function makeSerialQueue(): SerialQueue {
  let chain: Promise<unknown> = Promise.resolve();
  return <T,>(fn: () => Promise<T>): Promise<T> => {
    const run = chain.then(fn, fn);
    // The chain itself never rejects, so one failed write cannot wedge
    // every later write; the caller still sees its own rejection.
    chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };
}
