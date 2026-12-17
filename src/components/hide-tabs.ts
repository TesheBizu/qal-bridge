import { createContext } from 'react';

/** Lets a screen hide the bottom tabs, e.g. while the Amharic keyboard is open. */
export const HideTabsContext = createContext<(hidden: boolean) => void>(() => undefined);
