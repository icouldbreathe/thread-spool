/// <reference types="vite/client" />

declare global {
  interface Window {
    consumerVerification: {
      failNext(instance: string, operation: "create" | "getRootComments"): void;
    };
  }
}
export {};
