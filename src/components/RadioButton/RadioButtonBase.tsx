import React, { forwardRef, useMemo, useId } from "react";
import { BaseRadioButtonProps } from "./RadioButton.types";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { resolvePropAlias } from "../../utils/propAliases";
import { getShadowClassName } from "../../config/boreal-style-config";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const BaseRadioButton = forwardRef<HTMLInputElement, BaseRadioButtonProps>(
  (
    componentProps,
    ref,
  ) => {
    const styleConfig = useBorealStyleConfig();
    const {
      label,
      labelPosition = "left",
      value,
      checked,
      onChange,
      name,
      theme = styleConfig.defaultTheme,
      variant = styleConfig.defaultVariant,
      rounding = styleConfig.defaultRounding,
      shadow,
      state,
      disabled = false,
      className,
      id,
      "data-testid": dataTestId,
      testId = dataTestId ?? "radio-button",
      classMap,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      "aria-required": ariaRequired,
      required,
      ...props
    } = componentProps;
    const resolvedLabelPosition = resolvePropAlias(labelPosition);
    const uid = useId();
    const inputId = id ?? `${testId}-input-${uid}`;
    const labelId = `${testId}-label-${uid}`;
    const resolvedRequired =
      required || ariaRequired === true || ariaRequired === "true";

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;
      if (e.target.checked) onChange(e.target.value);
    };

    const wrapperClasses = useMemo(
      () =>
        combineClassNames(
          classMap.wrapper,
          classMap[theme],
          state && classMap[state],
          (variant === "glass" || variant === "glassOutline") && classMap.glass,
          disabled && classMap.disabled,
          className,
        ),
      [classMap, theme, state, variant, disabled, className],
    );

    const radioClasses = useMemo(
      () =>
        combineClassNames(
          classMap.circle,
          (variant === "glass" || variant === "glassOutline") &&
            classMap.glassCircle,
          getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
          rounding && classMap[`round${capitalize(rounding)}`],
        ),
      [classMap, theme, variant, rounding, shadow, styleConfig.defaultShadow],
    );

    const resolvedAriaLabelledBy =
      ariaLabelledBy ?? (label ? labelId : undefined);

    return (
      <div
        className={wrapperClasses}
        data-testid={testId ? `${testId}-root` : undefined}
      >
        <label
          className={classMap.labelWrapper}
          data-testid={testId ? `${testId}-label-wrapper` : undefined}
          htmlFor={inputId}
        >
          {label && resolvedLabelPosition === "left" && (
            <span
              className={classMap.label}
              id={labelId}
              data-testid={testId ? `${testId}-label` : undefined}
            >
              {label}
            </span>
          )}
          <input
            {...props}
            ref={ref}
            type="radio"
            id={inputId}
            name={name}
            className={classMap.input}
            value={value}
            checked={checked}
            onChange={handleChange}
            disabled={disabled}
            required={resolvedRequired}
            aria-label={ariaLabel}
            aria-labelledby={resolvedAriaLabelledBy}
            aria-describedby={ariaDescribedBy}
            data-invalid={ariaInvalid || undefined}
            data-testid={testId}
          />
          <span
            className={radioClasses}
            aria-hidden="true"
            data-testid={`${testId}-circle`}
          />
          {label && resolvedLabelPosition === "right" && (
            <span
              className={classMap.label}
              id={labelId}
              data-testid={testId ? `${testId}-label` : undefined}
            >
              {label}
            </span>
          )}
        </label>
      </div>
    );
  },
);

BaseRadioButton.displayName = "BaseRadioButton";
export default BaseRadioButton;
