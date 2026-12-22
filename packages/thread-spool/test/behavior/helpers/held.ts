import { act } from "@testing-library/react";

/** A request that waits until the test lets it go, or fails it. */
export function held() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return {
    promise,
    release: () => act(async () => resolve()),
    fail: () => act(async () => reject(new Error("private detail"))),
  };
}
