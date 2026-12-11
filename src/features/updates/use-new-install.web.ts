import type { NewInstall } from "./use-new-install";

// The local web build (visual checks only) has nothing to install.
export function useNewInstall(): NewInstall | null {
  return null;
}
