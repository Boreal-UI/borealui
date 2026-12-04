"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  getDefaultBorder,
  getDefaultColorSchemeName,
  getDefaultRounding,
  getDefaultShadow,
  getDefaultSize,
  getDefaultTheme,
  getDefaultVariant,
  type BorealStyleConfig,
} from "./boreal-style-config";
import { resolveThemeAlias } from "../utils/propAliases";

const BorealStyleContext = createContext<Partial<BorealStyleConfig>>({});

export type BorealStyleProviderProps = {
  children: ReactNode;
  /** Defaults for this subtree. Undefined values inherit from the parent. */
  config: Partial<BorealStyleConfig>;
};

/** Provides subtree defaults without changing the legacy global configuration. */
export function BorealStyleProvider({ children, config }: BorealStyleProviderProps) {
  const parent = useContext(BorealStyleContext);
  const value = useMemo(() => {
    const defined = Object.fromEntries(
      Object.entries(config).filter(([, value]) => value !== undefined),
    );
    return { ...parent, ...defined };
  }, [parent, config]);

  return <BorealStyleContext.Provider value={value}>{children}</BorealStyleContext.Provider>;
}

/** Reads effective defaults for this React subtree. Global getters remain global. */
export function useBorealStyleConfig(): BorealStyleConfig {
  const scoped = useContext(BorealStyleContext);
  const config = {
    defaultTheme: getDefaultTheme(),
    defaultSize: getDefaultSize(),
    defaultRounding: getDefaultRounding(),
    defaultShadow: getDefaultShadow(),
    defaultVariant: getDefaultVariant(),
    defaultBorderWidth: getDefaultBorder(),
    defaultColorSchemeName: getDefaultColorSchemeName(),
    ...scoped,
  };
  return { ...config, defaultTheme: resolveThemeAlias(config.defaultTheme) };
}
