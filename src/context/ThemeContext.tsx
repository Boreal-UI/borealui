"use client";
import React, {
  createContext,
  useState,
  useEffect,
  useInsertionEffect,
  useMemo,
  useCallback,
  useLayoutEffect,
  useRef,
  useContext,
} from "react";
import { ThemeScopeContext } from "./ThemeScopeContext";
import { useBorealStyleConfig } from "../config/BorealStyleProvider";
import { getThemeAttributes, resolveThemeScheme } from "./themeRuntime";
import { ThemeContextType, ThemeProviderProps } from "./ThemeContext.types";
import {
  applyThemeScheme,
  dispatchThemeChange,
  getAvailableSchemes,
  getSchemeIndexByName,
  getThemeInitializationScript,
  readSavedSchemeName,
  resolveSchemeIndex,
  THEME_CHANGE_EVENT,
  THEME_COOKIE_NAME,
  THEME_STORAGE_KEY,
  writeSavedSchemeCookie,
  writeSavedSchemeName,
} from "./themeRuntime";

export const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined,
);

const useBrowserLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const emptyCustomSchemes: NonNullable<ThemeProviderProps["customSchemes"]> = [];

const useStableCustomSchemes = (
  customSchemes: NonNullable<ThemeProviderProps["customSchemes"]>,
) => {
  const snapshotRef = useRef({ key: "[]", value: emptyCustomSchemes });

  try {
    const key = JSON.stringify(customSchemes);
    if (snapshotRef.current.key !== key) {
      snapshotRef.current = { key, value: customSchemes };
    }
  } catch {
    console.error("Failed to serialize custom schemes");
    return emptyCustomSchemes;
  }

  return snapshotRef.current.value;
};

const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  customSchemes = [],
  enableThemeScript = true,
  initialSchemeName,
  syncThemeCookie = false,
  themeCookieName = THEME_COOKIE_NAME,
  useOnlyCustomSchemes = false,
  scope,
}) => {
  const parentScope = useContext(ThemeScopeContext);
  const { defaultColorSchemeName: defaultSchemeName } = useBorealStyleConfig();
  const isLocal = (scope ?? (parentScope ? "local" : "document")) === "local";
  const [hasResolvedInitialScheme, setHasResolvedInitialScheme] =
    useState(false);

  const stableCustomSchemes = useStableCustomSchemes(customSchemes);

  const schemes = useMemo(
    () =>
      getAvailableSchemes({
        customSchemes: stableCustomSchemes,
        useOnlyCustomSchemes,
      }),
    [stableCustomSchemes, useOnlyCustomSchemes],
  );

  const resolveSelectedSchemeName = useCallback(
    (savedSchemeName?: string | null) => {
      const nextIndex = resolveSchemeIndex(schemes, {
        initialSchemeName,
        savedSchemeName,
        defaultSchemeName,
      });

      return schemes[nextIndex]?.name ?? schemes[0]?.name ?? "";
    },
    [initialSchemeName, schemes, defaultSchemeName],
  );

  const [selectedSchemeName, setSelectedSchemeNameState] = useState<string>(
    () => {
      const savedSchemeName =
        isLocal || typeof window === "undefined"
          ? null
          : readSavedSchemeName(window.localStorage);

      return resolveSelectedSchemeName(savedSchemeName);
    },
  );

  const selectedScheme = useMemo(() => {
    const index = getSchemeIndexByName(schemes, selectedSchemeName);
    return index === -1 ? 0 : index;
  }, [schemes, selectedSchemeName]);

  const setSelectedSchemeName = useCallback<
    ThemeContextType["setSelectedSchemeName"]
  >(
    (value) => {
      setSelectedSchemeNameState((currentName) => {
        const nextName =
          typeof value === "function" ? value(currentName) : value;

        return getSchemeIndexByName(schemes, nextName) === -1
          ? currentName
          : nextName;
      });
    },
    [schemes],
  );

  const setSelectedScheme = useCallback<ThemeContextType["setSelectedScheme"]>(
    (value) => {
      setSelectedSchemeNameState((currentName) => {
        const currentIndex = getSchemeIndexByName(schemes, currentName);
        const nextIndex =
          typeof value === "function"
            ? value(currentIndex === -1 ? 0 : currentIndex)
            : value;

        return schemes[nextIndex]?.name ?? currentName;
      });
    },
    [schemes],
  );

  const contextValue = useMemo<ThemeContextType>(
    () => ({
      selectedScheme,
      selectedSchemeName,
      setSelectedScheme,
      setSelectedSchemeName,
      schemes,
    }),
    [
      schemes,
      selectedScheme,
      selectedSchemeName,
      setSelectedScheme,
      setSelectedSchemeName,
    ],
  );
  const scopeAttributes = useMemo(() => getThemeAttributes(schemes[selectedScheme] ?? resolveThemeScheme(undefined)), [schemes, selectedScheme]);

  const themeInitializationScript = useMemo(() => {
    if (!enableThemeScript || isLocal) return "";

    return getThemeInitializationScript({
      customSchemes: stableCustomSchemes,
      initialSchemeName,
      themeCookieName,
      defaultSchemeName,
      useOnlyCustomSchemes,
    });
  }, [
    enableThemeScript,
    defaultSchemeName,
    initialSchemeName,
    stableCustomSchemes,
    themeCookieName,
    useOnlyCustomSchemes,
    isLocal,
  ]);

  useBrowserLayoutEffect(() => {
    const savedSchemeName =
        isLocal || typeof window === "undefined"
        ? null
        : readSavedSchemeName(window.localStorage);

    const savedIndex = getSchemeIndexByName(schemes, savedSchemeName);
    const nextSchemeName = resolveSelectedSchemeName(savedSchemeName);

    setSelectedSchemeNameState((currentName) => {
      if (initialSchemeName) return nextSchemeName;
      if (savedIndex !== -1) return savedSchemeName as string;

      if (getSchemeIndexByName(schemes, currentName) !== -1) {
        return currentName;
      }

      return nextSchemeName;
    });

    setHasResolvedInitialScheme(true);
  }, [initialSchemeName, resolveSelectedSchemeName, schemes, isLocal]);

  useInsertionEffect(() => {
    const scheme = schemes[selectedScheme] ?? schemes[0];

    if (isLocal || !scheme || typeof document === "undefined") return;

    applyThemeScheme(scheme, document);
  }, [selectedScheme, schemes, isLocal]);

  useEffect(() => {
    if (isLocal || typeof window === "undefined") return;

    const syncSchemeName = (schemeName?: string | null) => {
      if (getSchemeIndexByName(schemes, schemeName) === -1) return;
      setSelectedSchemeNameState((current) =>
        current === schemeName ? current : (schemeName as string),
      );
    };

    const handleThemeChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ schemeName?: string }>;
      syncSchemeName(customEvent.detail?.schemeName);
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      syncSchemeName(event.newValue);
    };

    window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange);
    window.addEventListener("storage", handleStorageChange);

    if (!initialSchemeName) {
      syncSchemeName(readSavedSchemeName(window.localStorage));
    }

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [initialSchemeName, schemes, isLocal]);

  useEffect(() => {
    if (isLocal || !hasResolvedInitialScheme) return;

    const scheme = schemes[selectedScheme] ?? schemes[0];

    if (!scheme) return;

    const didSave = writeSavedSchemeName(
      typeof window === "undefined" ? undefined : window.localStorage,
      scheme.name,
    );

    if (didSave) {
      dispatchThemeChange(scheme.name);
    }

    if (syncThemeCookie && typeof document !== "undefined") {
      writeSavedSchemeCookie(document, scheme.name, {
        cookieName: themeCookieName,
      });
    }
  }, [
    hasResolvedInitialScheme,
    selectedScheme,
    schemes,
    syncThemeCookie,
    themeCookieName,
    isLocal,
  ]);

  return (
    <ThemeScopeContext.Provider value={scopeAttributes}>
      <ThemeContext.Provider value={contextValue}>
        {enableThemeScript && !isLocal ? (
          <script suppressHydrationWarning>{themeInitializationScript}</script>
        ) : null}
        {isLocal ? <div {...scopeAttributes} style={{ ...scopeAttributes.style, color: "var(--text-color)", background: "var(--background-color)", minWidth: 0 }}>{children}</div> : children}
      </ThemeContext.Provider>
    </ThemeScopeContext.Provider>
  );
};

export default ThemeProvider;
export { getThemeInitializationScript } from "./themeRuntime";
