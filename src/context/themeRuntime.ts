import { getDefaultColorSchemeName } from "../config/boreal-style-config";
import { defaultColorSchemes } from "../styles/Themes";
import { ColorScheme } from "@/types";
import { assertSafeColorScheme } from "@/utils/colorSchemeSecurity";
import type { CSSProperties } from "react";

export const THEME_STORAGE_KEY = "boreal:selectedSchemeName";
export const THEME_COOKIE_NAME = "boreal-theme";
export const THEME_CHANGE_EVENT = "boreal:theme-change";
export const MIN_TEXT_CONTRAST = 4.5;
export const MIN_UI_CONTRAST = 3;

export type ThemeVariableMap = Record<string, string>;
export type ThemeStyle = CSSProperties & ThemeVariableMap;
export type ThemeHtmlAttributes = {
  "data-boreal-theme": string;
  style: ThemeStyle;
};

export type ThemeResolutionOptions = {
  customSchemes?: ColorScheme[];
  initialSchemeName?: string;
  defaultSchemeName?: string;
  savedSchemeName?: string | null;
  themeCookieName?: string;
  useOnlyCustomSchemes?: boolean;
};

export type ThemeCookieOptions = {
  cookieName?: string;
  maxAge?: number;
  path?: string;
  sameSite?: "Strict" | "Lax" | "None";
  secure?: boolean;
};

export type ServerThemeResolutionOptions = Pick<
  ThemeResolutionOptions,
  "customSchemes" | "useOnlyCustomSchemes"
> & {
  fallbackSchemeName?: string;
};

export function mergeSchemes(
  baseSchemes: ColorScheme[],
  customSchemes: ColorScheme[] = [],
): ColorScheme[] {
  const merged = [...baseSchemes];

  for (const scheme of customSchemes) {
    assertSafeColorScheme(scheme);
    const index = merged.findIndex((s) => s.name === scheme.name);

    if (index >= 0) {
      merged[index] = scheme;
    } else {
      merged.push(scheme);
    }
  }

  return merged;
}

export function getSchemeIndexByName(
  schemes: { name: string }[],
  name?: string | null,
): number {
  if (!name) return -1;
  return schemes.findIndex((scheme) => scheme.name === name);
}

export function getAvailableSchemes({
  customSchemes = [],
  useOnlyCustomSchemes = false,
}: Pick<
  ThemeResolutionOptions,
  "customSchemes" | "useOnlyCustomSchemes"
>): ColorScheme[] {
  customSchemes.forEach(assertSafeColorScheme);
  return useOnlyCustomSchemes
    ? [...customSchemes]
    : mergeSchemes([...defaultColorSchemes], customSchemes);
}

export function resolveSchemeIndex(
  schemes: { name: string }[],
  {
    initialSchemeName,
    savedSchemeName,
    defaultSchemeName = getDefaultColorSchemeName(),
  }: Pick<ThemeResolutionOptions, "initialSchemeName" | "savedSchemeName" | "defaultSchemeName">,
): number {
  const initialIndex = getSchemeIndexByName(schemes, initialSchemeName);
  const savedIndex = getSchemeIndexByName(schemes, savedSchemeName);
  const defaultIndex = getSchemeIndexByName(
    schemes,
    defaultSchemeName,
  );

  if (initialIndex !== -1) return initialIndex;
  if (savedIndex !== -1) return savedIndex;
  if (defaultIndex !== -1) return defaultIndex;
  return 0;
}

export function readSavedSchemeName(
  storage: Storage | undefined,
): string | null {
  if (!storage) return null;

  try {
    return storage.getItem(THEME_STORAGE_KEY);
  } catch {
    console.error("Failed to load saved theme name");
    return null;
  }
}

export function writeSavedSchemeName(
  storage: Storage | undefined,
  schemeName: string,
): boolean {
  if (!storage) return false;

  try {
    if (storage.getItem(THEME_STORAGE_KEY) === schemeName) {
      return false;
    }

    storage.setItem(THEME_STORAGE_KEY, schemeName);
    return true;
  } catch {
    console.error("Failed to save theme name");
    return false;
  }
}

export function readSavedSchemeCookie(
  cookieSource?: string | null,
  cookieName = THEME_COOKIE_NAME,
): string | null {
  if (!cookieSource) return null;

  const encodedName = `${encodeURIComponent(cookieName)}=`;
  const cookie = cookieSource
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(encodedName));

  if (!cookie) return null;

  try {
    return decodeURIComponent(cookie.slice(encodedName.length));
  } catch {
    return cookie.slice(encodedName.length);
  }
}

export function writeSavedSchemeCookie(
  documentRef: Document | undefined,
  schemeName: string,
  {
    cookieName = THEME_COOKIE_NAME,
    maxAge = 60 * 60 * 24 * 365,
    path = "/",
    sameSite = "Lax",
    secure = false,
  }: ThemeCookieOptions = {},
): boolean {
  if (!documentRef) return false;

  const currentSchemeName = readSavedSchemeCookie(
    documentRef.cookie,
    cookieName,
  );

  if (currentSchemeName === schemeName) return false;

  const parts = [
    `${encodeURIComponent(cookieName)}=${encodeURIComponent(schemeName)}`,
    `Max-Age=${maxAge}`,
    `Path=${path}`,
    `SameSite=${sameSite}`,
  ];

  if (secure) parts.push("Secure");

  documentRef.cookie = parts.join("; ");
  return true;
}

export function dispatchThemeChange(
  schemeName: string,
  windowRef: Window | undefined = typeof window === "undefined"
    ? undefined
    : window,
) {
  if (!windowRef) return;

  windowRef.dispatchEvent(
    new CustomEvent(THEME_CHANGE_EVENT, {
      detail: { schemeName },
    }),
  );
}

function normalizeHex(hex: string): string | null {
  const trimmed = hex.trim();
  const expanded = /^#([\da-f])([\da-f])([\da-f])(?:[\da-f])?$/i.exec(trimmed);

  if (expanded) {
    return `#${expanded[1]}${expanded[1]}${expanded[2]}${expanded[2]}${expanded[3]}${expanded[3]}`.toLowerCase();
  }

  const full = /^#[\da-f]{6}([\da-f]{2})?$/i.exec(trimmed);
  return full ? trimmed.slice(0, 7).toLowerCase() : null;
}

function hexToHSL(hex: string) {
  const normalized = normalizeHex(hex) ?? "#000000";
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }

    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    Math.round(
      255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))),
    );

  return `#${[f(0), f(8), f(4)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("")}`;
}

function adjustLightness(hex: string, percent: number): string {
  const { h, s, l } = hexToHSL(hex);
  return hslToHex(h, s, Math.min(100, Math.max(0, l + percent)));
}

export function relativeLuminance(hex: string): number {
  const normalized = normalizeHex(hex) ?? "#000000";
  const rgb = [1, 3, 5].map((i) => {
    const c = parseInt(normalized.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function contrastRatio(a: string, b: string): number {
  const lum1 = relativeLuminance(a);
  const lum2 = relativeLuminance(b);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);

  return (lighter + 0.05) / (darker + 0.05);
}

function getReadableColor(
  background: string,
  preferred?: string,
  minimum = MIN_TEXT_CONTRAST,
): string {
  if (preferred && contrastRatio(background, preferred) >= minimum) {
    return preferred;
  }

  const blackContrast = contrastRatio(background, "#000000");
  const whiteContrast = contrastRatio(background, "#ffffff");

  return blackContrast >= whiteContrast ? "#000000" : "#ffffff";
}

function getReadableVariantColor(
  background: string,
  textColor: string,
  amount: number,
): string {
  const candidate = adjustLightness(textColor, amount);

  if (contrastRatio(background, candidate) >= MIN_TEXT_CONTRAST) {
    return candidate;
  }

  return textColor;
}

function getReadableMutedColor(background: string, textColor: string): string {
  const direction = textColor === "#000000" ? 1 : -1;

  for (let amount = 30; amount >= 0; amount -= 5) {
    const candidate = adjustLightness(textColor, amount * direction);

    if (contrastRatio(background, candidate) >= MIN_TEXT_CONTRAST) {
      return candidate;
    }
  }

  return textColor;
}

function getAccessibleInteractiveColor(
  background: string,
  textColor: string,
  amount: number,
): string {
  const base = adjustLightness(background, amount);

  if (contrastRatio(base, textColor) >= MIN_TEXT_CONTRAST) {
    return base;
  }

  const { h, s, l } = hexToHSL(background);
  const shouldDarken = textColor === "#ffffff";

  for (let step = 4; step <= 48; step += 4) {
    const nextLightness = shouldDarken
      ? Math.max(0, l - step)
      : Math.min(100, l + step);
    const candidate = hslToHex(h, s, nextLightness);

    if (contrastRatio(candidate, textColor) >= MIN_TEXT_CONTRAST) {
      return candidate;
    }
  }

  return background;
}

function getAdaptiveBorderColor(
  backgroundHex: string,
  amountLight = 14,
  amountDark = 14,
): string {
  const { h, s, l } = hexToHSL(backgroundHex);
  const nextLightness =
    l >= 50 ? Math.max(0, l - amountDark) : Math.min(100, l + amountLight);
  const nextSaturation = s > 8 ? Math.max(0, s - 8) : s;
  const candidate = hslToHex(h, nextSaturation, nextLightness);

  if (contrastRatio(backgroundHex, candidate) >= MIN_UI_CONTRAST) {
    return candidate;
  }

  return getReadableColor(backgroundHex, undefined, MIN_UI_CONTRAST);
}

export function buildThemeVariables(scheme: ColorScheme): ThemeVariableMap {
  assertSafeColorScheme(scheme);
  const {
    primaryColor,
    secondaryColor,
    tertiaryColor,
    quaternaryColor,
    backgroundColor: paletteBackground,
    forceTextColor,
  } = scheme;
  const backgroundColor = scheme.semanticTokens?.["--background-color"] ?? paletteBackground;
  const pageTextColor = scheme.semanticTokens?.["--text-color"] ?? getReadableColor(backgroundColor, forceTextColor);
  const mutedTextColor = getReadableMutedColor(backgroundColor, pageTextColor);
  const primaryTextColor = getReadableColor(primaryColor, forceTextColor);
  const secondaryTextColor = getReadableColor(secondaryColor);
  const tertiaryTextColor = getReadableColor(tertiaryColor);
  const quaternaryTextColor = getReadableColor(quaternaryColor);

  const variables = {
    "--primary-color": primaryColor,
    "--primary-color-light": getAccessibleInteractiveColor(primaryColor, primaryTextColor, 10),
    "--primary-color-hover": getAccessibleInteractiveColor(
      primaryColor,
      primaryTextColor,
      -10,
    ),
    "--text-color-primary": primaryTextColor,
    "--text-color-primary-contrast": pageTextColor,
    "--text-color": pageTextColor,
    "--text-color-light": mutedTextColor,
    "--text-color-lighter": mutedTextColor,
    "--text-color-placeholder": mutedTextColor,
    "--secondary-color": secondaryColor,
    "--secondary-color-light": getAccessibleInteractiveColor(secondaryColor, secondaryTextColor, 10),
    "--secondary-color-hover": getAccessibleInteractiveColor(
      secondaryColor,
      secondaryTextColor,
      -10,
    ),
    "--text-color-secondary": secondaryTextColor,
    "--tertiary-color": tertiaryColor,
    "--tertiary-color-light": getAccessibleInteractiveColor(tertiaryColor, tertiaryTextColor, 10),
    "--tertiary-color-hover": getAccessibleInteractiveColor(
      tertiaryColor,
      tertiaryTextColor,
      -10,
    ),
    "--text-color-tertiary": tertiaryTextColor,
    "--quaternary-color": quaternaryColor,
    "--quaternary-color-light": getAccessibleInteractiveColor(quaternaryColor, quaternaryTextColor, 10),
    "--quaternary-color-hover": getAccessibleInteractiveColor(
      quaternaryColor,
      quaternaryTextColor,
      -10,
    ),
    "--text-color-quaternary": quaternaryTextColor,
    "--background-color": backgroundColor,
    "--background-color-surface": adjustLightness(backgroundColor, 5),
    "--background-color-dark": adjustLightness(backgroundColor, -10),
    "--background-color-darker": adjustLightness(backgroundColor, -25),
    "--background-color-light": adjustLightness(backgroundColor, 10),
    "--background-color-lighter": adjustLightness(backgroundColor, 20),
    "--link-color": pageTextColor,
    "--link-hover-color": getReadableVariantColor(
      backgroundColor,
      pageTextColor,
      pageTextColor === "#ffffff" ? -20 : 20,
    ),
    "--link-hover-color-primary": getAccessibleInteractiveColor(
      primaryColor,
      primaryTextColor,
      -10,
    ),
    "--link-hover-color-secondary": getAccessibleInteractiveColor(
      secondaryColor,
      secondaryTextColor,
      -10,
    ),
    "--link-hover-color-tertiary": getAccessibleInteractiveColor(
      tertiaryColor,
      tertiaryTextColor,
      -10,
    ),
    "--link-hover-color-quaternary": getAccessibleInteractiveColor(
      quaternaryColor,
      quaternaryTextColor,
      -10,
    ),
    "--success-color": "#04b34f",
    "--success-text-color": getReadableColor("#04b34f"),
    "--success-color-hover": getAccessibleInteractiveColor("#04b34f", getReadableColor("#04b34f"), -10),
    "--warning-color": "#ff9900",
    "--warning-text-color": getReadableColor("#ff9900"),
    "--warning-color-hover": getAccessibleInteractiveColor("#ff9900", getReadableColor("#ff9900"), -10),
    "--error-color": "#a6192e",
    "--error-text-color": getReadableColor("#a6192e"),
    "--error-color-hover": getAccessibleInteractiveColor("#a6192e", getReadableColor("#a6192e"), -10),
    "--info-color": "#1d5ea8",
    "--info-text-color": getReadableColor("#1d5ea8"),
    "--info-color-hover": getAccessibleInteractiveColor("#1d5ea8", getReadableColor("#1d5ea8"), -10),
    "--focus-outline-color": pageTextColor,
    "--divider-color": getAdaptiveBorderColor(backgroundColor),
    "--border-color": getAdaptiveBorderColor(backgroundColor),
    "--border-color-subtle": getAdaptiveBorderColor(backgroundColor, 10, 10),
    "--border-color-strong": getAdaptiveBorderColor(backgroundColor, 20, 20),
  };
  const blend = (amount: number) => {
    const bg = normalizeHex(backgroundColor)!;
    const fg = normalizeHex(pageTextColor)!;
    return `#${[1, 3, 5].map((index) => Math.round(
      parseInt(bg.slice(index, index + 2), 16) * (1 - amount) +
      parseInt(fg.slice(index, index + 2), 16) * amount,
    ).toString(16).padStart(2, "0")).join("")}`;
  };
  const surface = (amount: number) => {
    for (let weight = amount; weight > 0; weight -= 0.01) {
      const candidate = blend(weight);
      if (contrastRatio(candidate, pageTextColor) >= MIN_TEXT_CONTRAST) return candidate;
    }
    return backgroundColor;
  };
  const roles: ThemeVariableMap = {
    ...variables,
    "--background-color-surface": surface(0.04),
    "--background-color-subtle": surface(0.02),
    "--hover-background": surface(0.08),
    "--active-background": surface(0.16),
    "--selected-background": surface(0.12),
    "--selected-text-color": pageTextColor,
    "--disabled-background": surface(0.06),
    "--disabled-text-color": pageTextColor,
    ...scheme.semanticTokens,
  };
  const surfaces = [roles["--background-color"], roles["--background-color-surface"], roles["--background-color-subtle"], roles["--hover-background"], roles["--active-background"], roles["--selected-background"]];
  for (const token of ["--border-color", "--border-color-strong", "--focus-outline-color"] as const) {
    if (!scheme.semanticTokens?.[token] && surfaces.some((bg) => contrastRatio(bg, roles[token]) < MIN_UI_CONTRAST)) roles[token] = pageTextColor;
  }
  if (!scheme.semanticTokens?.["--text-color-light"]) {
    roles["--text-color-light"] = surfaces.every((bg) => contrastRatio(bg, mutedTextColor) >= MIN_TEXT_CONTRAST) ? mutedTextColor : pageTextColor;
  }
  // Compatibility aliases resolve centrally rather than in consumer CSS.
  roles["--text-color-lighter"] = roles["--text-color-light"];
  roles["--text-color-placeholder"] = roles["--text-color-light"];
  roles["--divider-color"] = roles["--border-color"];
  // A solid state's foreground is not a foreground for its translucent tint.
  // Bound tint opacity against every supported neutral surface, using the page
  // foreground. This is deterministic for server rendering and hydration.
  const translucent: ThemeVariableMap = {};
  for (const name of ["primary", "secondary", "tertiary", "quaternary", "success", "warning", "error", "info", "clear"]) {
    const tint = normalizeHex(name === "clear" ? pageTextColor : roles[`--${name}-color`]);
    for (const [suffix, maximum] of [["", 0.4], ["-hover", 0.48]] as const) {
      let alpha: number = maximum;
      const composite = (background: string) => {
        const base = normalizeHex(background);
        if (!base || !tint) return background;
        return `#${[1, 3, 5].map(i => Math.round(parseInt(tint.slice(i, i + 2), 16) * alpha + parseInt(base.slice(i, i + 2), 16) * (1 - alpha)).toString(16).padStart(2, "0")).join("")}`;
      };
      while (alpha > 0 && surfaces.some(bg => contrastRatio(composite(bg), pageTextColor) < 4.6)) {
        alpha = Math.max(0, Math.round((alpha - 0.01) * 100) / 100);
      }
      translucent[`--${name}-readable-glass-background${suffix}`] = tint
        ? `rgb(${[1, 3, 5].map(i => parseInt(tint.slice(i, i + 2), 16)).join(" ")} / ${alpha})`
        : "transparent";
    }
  }
  return { ...roles, ...translucent };
}

/** Audit supported neutral-surface pairs. Explicit overrides are preserved, not
 * silently repaired; applications can check their custom definitions in CI. */
export function getThemeContrastIssues(scheme: ColorScheme) {
  const vars = buildThemeVariables(scheme);
  const issues: Array<{ foreground: string; background: string; ratio: number; minimum: number }> = [];
  const check = (foreground: string, background: string, minimum: number) => {
    const ratio = contrastRatio(vars[foreground], vars[background]);
    if (ratio < minimum) issues.push({ foreground, background, ratio, minimum });
  };
  for (const surface of ["--background-color", "--background-color-surface", "--background-color-subtle", "--hover-background", "--active-background"]) {
    check("--text-color", surface, MIN_TEXT_CONTRAST);
    check("--text-color-light", surface, MIN_TEXT_CONTRAST);
    check("--focus-outline-color", surface, MIN_UI_CONTRAST);
    check("--border-color", surface, MIN_UI_CONTRAST);
    check("--border-color-strong", surface, MIN_UI_CONTRAST);
  }
  for (const state of ["success", "warning", "error", "info"]) {
    check(`--${state}-text-color`, `--${state}-color`, MIN_TEXT_CONTRAST);
    check(`--${state}-text-color`, `--${state}-color-hover`, MIN_TEXT_CONTRAST);
  }
  check("--selected-text-color", "--selected-background", MIN_TEXT_CONTRAST);
  check("--disabled-text-color", "--disabled-background", MIN_TEXT_CONTRAST);
  return issues;
}

export function applyThemeVariables(
  targetStyle: CSSStyleDeclaration,
  vars: ThemeVariableMap,
) {
  for (const [key, value] of Object.entries(vars)) {
    targetStyle.setProperty(key, value);
  }
}

export function applyThemeScheme(scheme: ColorScheme, documentRef = document) {
  applyThemeVariables(
    documentRef.documentElement.style,
    buildThemeVariables(scheme),
  );
  documentRef.documentElement.dataset.borealTheme = scheme.name;
}

export function resolveThemeScheme(
  schemeName?: string | null,
  {
    customSchemes = [],
    fallbackSchemeName,
    useOnlyCustomSchemes = false,
  }: ServerThemeResolutionOptions = {},
): ColorScheme {
  const schemes = getAvailableSchemes({ customSchemes, useOnlyCustomSchemes });
  const resolvedScheme =
    schemes.find((scheme) => scheme.name === schemeName) ??
    schemes.find((scheme) => scheme.name === fallbackSchemeName) ??
    schemes.find((scheme) => scheme.name === getDefaultColorSchemeName()) ??
    schemes[0];

  if (!resolvedScheme) {
    throw new Error(
      "No Boreal color schemes are available. Provide at least one custom scheme.",
    );
  }

  return resolvedScheme;
}

export function getThemeStyle(scheme: ColorScheme): ThemeStyle {
  return buildThemeVariables(scheme);
}

export function getThemeAttributes(scheme: ColorScheme): ThemeHtmlAttributes {
  return {
    "data-boreal-theme": scheme.name,
    style: getThemeStyle(scheme),
  };
}

const inlineScriptCharacterEscapes: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "/": "\\u002f",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

function serializeForInlineScript(value: unknown): string {
  const serialized = JSON.stringify(value);

  if (serialized === undefined) {
    throw new TypeError(
      "Theme initialization values must be JSON serializable.",
    );
  }

  return serialized.replace(
    /[<>/\u2028\u2029]/g,
    (character) => inlineScriptCharacterEscapes[character],
  );
}

export function getThemeInitializationScript({
  customSchemes = [],
  initialSchemeName,
  defaultSchemeName = getDefaultColorSchemeName(),
  themeCookieName = THEME_COOKIE_NAME,
  useOnlyCustomSchemes = false,
}: Omit<ThemeResolutionOptions, "savedSchemeName"> = {}): string {
  const schemes = getAvailableSchemes({ customSchemes, useOnlyCustomSchemes });
  const schemesWithVariables = schemes.map((scheme) => ({
    name: scheme.name,
    variables: buildThemeVariables(scheme),
  }));

  return `(function(){try{var s=${serializeForInlineScript(schemesWithVariables)};var k=${serializeForInlineScript(THEME_STORAGE_KEY)};var ck=${serializeForInlineScript(themeCookieName)};var initial=${serializeForInlineScript(initialSchemeName ?? null)};var fallback=${serializeForInlineScript(defaultSchemeName)};var saved=null;try{saved=localStorage.getItem(k)}catch(e){}var cv=null;try{var n=encodeURIComponent(ck)+"=";var c=(document.cookie||"").split(";").map(function(x){return x.trim()}).find(function(x){return x.indexOf(n)===0});if(c)cv=decodeURIComponent(c.slice(n.length))}catch(e){}var name=initial||saved||cv||fallback;var scheme=s.find(function(x){return x.name===name})||s.find(function(x){return x.name===fallback})||s[0];if(!scheme)return;var d=document.documentElement.style;Object.keys(scheme.variables).forEach(function(key){d.setProperty(key,scheme.variables[key])});document.documentElement.dataset.borealTheme=scheme.name}catch(e){}})();`;
}
