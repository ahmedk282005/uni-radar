// Rejects when `promise` hasn't settled after `ms`. The work itself isn't cancelled; the caller
// just stops waiting. For background tasks, which Android stops after a few seconds: a
// request that hangs (no network) must not use up all of that time.
export function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
