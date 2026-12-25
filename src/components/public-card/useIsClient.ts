import { useSyncExternalStore } from 'react';

/** false while rendering on the server and during hydration, true afterwards. For things that depend on browser-only state. */
export const useIsClient = () => useSyncExternalStore(() => () => undefined, () => true, () => false);
