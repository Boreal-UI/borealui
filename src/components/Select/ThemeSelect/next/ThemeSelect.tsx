"use client";

import { useContext, useMemo, forwardRef } from "react";
import { Select } from "@/index.next";
import { ThemeContext } from "../../../../context/ThemeContext";
import { ThemeSelectProps } from "../../Select.types";
import { useBorealStyleConfig } from "@/config/BorealStyleProvider";

const UserThemeSettings = forwardRef<HTMLSelectElement, ThemeSelectProps>(
  (
    props,
    ref,
  ) => {
    const styleConfig = useBorealStyleConfig();
    const {
      theme = styleConfig.defaultTheme,
      variant,
      shadow = styleConfig.defaultShadow,
      rounding = styleConfig.defaultRounding,
      state = "",
      "data-testid": dataTestId,
      testId = dataTestId ?? "theme-select",
      "aria-label": ariaLabel = "Select Theme",
      "aria-description": ariaDescription,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      "aria-required": ariaRequired,
      className,
      disabled,
      label,
      labelPosition,
      name,
      id,
    } = props;
    const ctx = useContext(ThemeContext);
    if (!ctx)
      throw new Error("ThemeContext is undefined. Wrap with ThemeProvider.");

    const { selectedSchemeName, setSelectedSchemeName, schemes } = ctx;

    const options = useMemo(
      () =>
        schemes.map((scheme) => ({
          value: scheme.name,
          label: scheme.name,
        })),
      [schemes],
    );

    const handleChange = (value: string | number) => {
      const nextSchemeName = String(value);

      if (!schemes.some((scheme) => scheme.name === nextSchemeName)) return;

      setSelectedSchemeName(nextSchemeName);
    };

    return (
      <div className={`control-container`}>
        <Select
          ref={ref}
          theme={theme}
          variant={variant}
          state={state}
          shadow={shadow}
          rounding={rounding}
          options={options}
          data-testid={testId}
          value={selectedSchemeName}
          aria-label={ariaLabel}
          className={className}
          aria-description={ariaDescription}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          aria-required={ariaRequired}
          disabled={disabled}
          label={label}
          labelPosition={labelPosition}
          name={name}
          id={id}
          onChange={handleChange}
        />
      </div>
    );
  },
);
UserThemeSettings.displayName = "UserThemeSettings";
export default UserThemeSettings;
