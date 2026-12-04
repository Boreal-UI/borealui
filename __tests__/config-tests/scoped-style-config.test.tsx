import React, { useContext } from "react";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { createPortal } from "react-dom";
import { axe } from "jest-axe";
import { BorealStyleProvider, useBorealStyleConfig } from "../../src/core/styleConfig";
import { BorealStyleProvider as NextProvider } from "../../src/next/styleConfig";
import { getBorealStyleConfig, setBorealStyleConfig } from "../../src/config/boreal-style-config";
import CoreButton from "../../src/core/Button";
import NextButton from "../../src/next/Button";
import Toolbar from "../../src/core/Toolbar";
import ThemeProvider, { ThemeContext } from "../../src/context/ThemeContext";

jest.mock("../../src/components/Button/next/Button.module.scss", () => ({
  button: "button", primary: "primary", secondary: "secondary", tertiary: "tertiary",
  clear: "clear", small: "small", medium: "medium", large: "large",
  glass: "glass", outline: "outline", roundSmall: "roundSmall", roundLarge: "roundLarge",
  shadowNone: "shadowNone", shadowLight: "shadowLight", shadowStrong: "shadowStrong",
}));

function ConfigProbe({ name = "config" }: { name?: string }) {
  return <output data-testid={name}>{JSON.stringify(useBorealStyleConfig())}</output>;
}

beforeEach(() => setBorealStyleConfig({}));
afterEach(() => setBorealStyleConfig({}));

it("merges nested defaults, ignores undefined, and keeps sibling scopes and globals isolated", () => {
  setBorealStyleConfig({ defaultSize: "small", defaultShadow: "strong" });
  render(<>
    <BorealStyleProvider config={{ defaultTheme: "s", defaultSize: "large" }}>
      <ConfigProbe name="outer" />
      <BorealStyleProvider config={{ defaultSize: undefined, defaultVariant: "glass", defaultBorderWidth: "small" }}>
        <ConfigProbe name="inner" />
      </BorealStyleProvider>
    </BorealStyleProvider>
    <BorealStyleProvider config={{ defaultTheme: "tertiary" }}><ConfigProbe name="sibling" /></BorealStyleProvider>
    <ConfigProbe name="outside" />
  </>);
  const config = (name: string) => JSON.parse(screen.getByTestId(name).textContent ?? "{}");
  expect(config("inner")).toMatchObject({ defaultTheme: "secondary", defaultSize: "large", defaultVariant: "glass", defaultShadow: "strong", defaultBorderWidth: "small" });
  expect(config("outer").defaultVariant).toBe("solid");
  expect(config("sibling")).toMatchObject({ defaultTheme: "tertiary", defaultSize: "small" });
  expect(config("outside")).toEqual(getBorealStyleConfig());
  expect(getBorealStyleConfig().defaultTheme).toBe("primary");
});

describe.each([
  ["Core", CoreButton, BorealStyleProvider, "button_", "shadow-"],
  ["Next", NextButton, NextProvider, "", "shadow"],
] as const)("%s components", (_name, Button, Provider, prefix, shadowPrefix) => {
  it("updates memoized styles and lets explicit props win, including clear-theme shadows", async () => {
    const view = (shadow: "light" | "strong") => <Provider config={{ defaultTheme: "secondary", defaultSize: "large", defaultRounding: "large", defaultVariant: "glass", defaultShadow: shadow }}>
      <Button>Inherited</Button>
      <Button theme="tertiary" size="small" variant="solid" rounding="small" shadow="none">Explicit</Button>
      <Button theme="clear">Clear</Button>
      <Button theme="clear" shadow="strong">Clear explicit</Button>
    </Provider>;
    const { rerender, container } = render(view("light"));
    expect(screen.getByRole("button", { name: "Inherited" })).toHaveClass(`${prefix}secondary`, `${prefix}large`, `${prefix}glass`);
    rerender(view("strong"));
    expect(screen.getByRole("button", { name: "Inherited" })).toHaveClass(`${prefix}${shadowPrefix}Strong`);
    expect(screen.getByRole("button", { name: "Explicit" })).toHaveClass(`${prefix}tertiary`, `${prefix}small`, `${prefix}${shadowPrefix}None`);
    expect(screen.getByRole("button", { name: "Explicit" })).not.toHaveClass(`${prefix}glass`);
    expect(screen.getByRole("button", { name: "Clear" })).not.toHaveClass(`${prefix}${shadowPrefix}Strong`);
    expect(screen.getByRole("button", { name: "Clear explicit" })).toHaveClass(`${prefix}${shadowPrefix}Strong`);
    expect(await axe(container)).toHaveNoViolations();
  });
});

it("preserves scoped defaults across portals", () => {
  render(<BorealStyleProvider config={{ defaultTheme: "secondary" }}>
    {createPortal(<CoreButton>Portal</CoreButton>, document.body)}
  </BorealStyleProvider>);
  expect(screen.getByRole("button", { name: "Portal" })).toHaveClass("button_secondary");
});

it("applies defaults at wrappers with server-compatible bases", () => {
  render(<BorealStyleProvider config={{ defaultTheme: "secondary", defaultShadow: "strong" }}>
    <Toolbar title="Scoped toolbar" testId="scoped-toolbar" />
    <Toolbar title="Clear toolbar" theme="clear" testId="clear-toolbar" />
  </BorealStyleProvider>);
  expect(screen.getByTestId("scoped-toolbar")).toHaveClass("toolbar_secondary", "toolbar_shadow-Strong");
  expect(screen.getByTestId("clear-toolbar")).not.toHaveClass("toolbar_shadow-Strong");
});

it("isolates server renders without mutating global defaults", () => {
  const renderScope = (defaultTheme: "secondary" | "tertiary") => renderToString(
    <BorealStyleProvider config={{ defaultTheme }}><CoreButton>SSR</CoreButton></BorealStyleProvider>,
  );
  expect(renderScope("secondary")).toContain("button_secondary");
  expect(renderScope("tertiary")).toContain("button_tertiary");
  expect(renderToString(<CoreButton>Outside</CoreButton>)).toContain("button_primary");
  expect(getBorealStyleConfig().defaultTheme).toBe("primary");
});

it("uses scoped color scheme defaults without overriding an explicit initial scheme", () => {
  function SchemeProbe() {
    return <output>{useContext(ThemeContext)?.selectedSchemeName}</output>;
  }
  render(<BorealStyleProvider config={{ defaultColorSchemeName: "Eclipse Night" }}>
    <ThemeProvider scope="local"><SchemeProbe /></ThemeProvider>
    <ThemeProvider scope="local" initialSchemeName="Forest Dusk"><SchemeProbe /></ThemeProvider>
  </BorealStyleProvider>);
  expect(screen.getByText("Eclipse Night")).toBeInTheDocument();
  expect(screen.getByText("Forest Dusk")).toBeInTheDocument();
});
