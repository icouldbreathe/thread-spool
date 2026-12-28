// Everything that needs React in the browser. The build marks this module "use client".
// `index.ts` must not carry the directive, so that server code can call what it exports.
export { default as ThreadSpool } from "./react/ThreadSpool";
export type { ThreadSpoolProps } from "./react/ThreadSpool";

export { ThreadSpoolProvider } from "./react/ThreadSpoolProvider";
export type { ThreadSpoolProviderProps } from "./react/ThreadSpoolProvider";
export { useThreadSpoolConfig } from "./react/client/context/ThreadSpoolConfigContext";

export {
  useThreadSpoolAdapter,
  ThreadSpoolAdapterProvider,
} from "./react/client/context/ThreadSpoolAdapterContext";
export { useThreadSpoolSession } from "./react/client/context/SessionContext";
