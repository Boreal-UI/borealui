"use client";

import { useBorealStyleConfig } from "./BorealStyleProvider";
import type { BorealStyleConfig } from "./boreal-style-config";
import { resolveThemeAlias } from "../utils/propAliases";

/** Inject defaults at client wrappers whose shared base must also work in RSC. */
export function useBorealStyleProps<P extends object>(
  props: P,
  defaults: Partial<Record<keyof P, keyof BorealStyleConfig>>,
): P {
  const config = useBorealStyleConfig();
  const resolved = { ...props } as Record<string, unknown>;
  for (const [prop, key] of Object.entries(defaults) as [string, keyof BorealStyleConfig][]) {
    if (resolved[prop] !== undefined) continue;
    if (key === "defaultShadow" && "theme" in defaults && resolveThemeAlias(
      (resolved.theme ?? config.defaultTheme) as BorealStyleConfig["defaultTheme"],
    ) === "clear") continue;
    resolved[prop] = config[key];
  }
  return resolved as P;
}
