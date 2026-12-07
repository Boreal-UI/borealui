# Scoped style configuration

Use `BorealStyleProvider` to set component defaults for a React subtree without
mutating process-wide configuration. Both runtime package roots and their
`/styleConfig` entrypoints export the provider, `BorealStyleProviderProps`, and
`useBorealStyleConfig`.

```tsx
import { BorealStyleProvider, Button } from "@boreal-ui/core";
// Next.js: import from "@boreal-ui/next" instead.

export function Settings() {
  return (
    <BorealStyleProvider config={{ defaultTheme: "secondary", defaultSize: "large" }}>
      <Button>Save</Button>
      <BorealStyleProvider config={{ defaultSize: "small", defaultVariant: "outline" }}>
        <Button>Nested defaults</Button>
        <Button size="large">Explicit size</Button>
      </BorealStyleProvider>
    </BorealStyleProvider>
  );
}
```

Resolution order is explicit component prop, nearest provider, outer providers,
legacy global configuration, and built-in fallback. Only defaults already
supported by a component are applied. Undefined provider values inherit; nested
providers merge rather than replace parent defaults. The provider adds no DOM
wrapper, and context follows React portals. Updating `config` updates descendant
component styles, including memoized shadow classes. Clear-themed components
still omit default shadows unless a shadow prop is supplied explicitly.

`useBorealStyleConfig()` reads effective defaults in a React component.
`getBorealStyleConfig()` and the existing standalone getters continue to read
global defaults only. `setBorealStyleConfig`, `setBorealConfig`, and `borealConfig`
retain their replacement semantics and do not trigger React renders. Configure
them once during app setup; use providers for changing or request-specific values.

`defaultColorSchemeName` supplies the fallback for a descendant `ThemeProvider`.
Explicit `initialSchemeName` and saved user preferences retain precedence. This
is an initialization fallback, not a controlled theme selection; use the theme
API to change an existing selection. Use `ThemeProvider scope="local"` when
separate subtrees need separate color variables.

The provider is a client component in Next.js and supports server-rendered HTML
for client components. Dedicated `@boreal-ui/next/server` components cannot read
client context: pass their styling props explicitly. Server theme helpers also
remain explicit/global. The provider never changes global configuration during
render, so independently rendered provider trees do not overwrite each other.
