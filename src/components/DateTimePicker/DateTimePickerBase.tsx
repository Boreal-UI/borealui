import { ChangeEvent, forwardRef, useId, useMemo, useRef } from "react";
import { DateTimePickerBaseProps } from "./DateTimePicker.types";
import { combineClassNames } from "../../utils/classNames";
import { CalendarIcon } from "../../Icons";
import { capitalize } from "../../utils/capitalize";
import { resolvePropAlias } from "../../utils/propAliases";
import { getShadowClassName } from "../../config/boreal-style-config";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const DateTimePickerBase = forwardRef<HTMLDivElement, DateTimePickerBaseProps>(
  (
    props,
    ref,
  ) => {
    const styleConfig = useBorealStyleConfig();
    const {
      value,
      defaultValue,
      onChange,
      name,
      min,
      max,
      required = false,
      readOnly = false,
      placeholder,
      type = "datetime-local",
      autoComplete = "off",
      title,
      label,
      labelPosition = "top",
      helperText,
      errorMessage,
      fullWidth = false,
      theme = styleConfig.defaultTheme,
      state,
      variant = styleConfig.defaultVariant,
      rounding = styleConfig.defaultRounding,
      shadow,
      size = styleConfig.defaultSize,
      disabled = false,
      loading = false,
      pickerButtonAriaLabel = "Open date and time picker",
      pickerButtonTitle,
      pickerButtonAriaLabelledBy,
      pickerButtonAriaDescribedBy,
      classMap,
      className,
      containerClassName,
      labelClassName,
      inputWrapperClassName,
      inputClassName,
      buttonClassName,
      helperTextClassName,
      errorClassName,
      srOnlyText,
      srOnlyClassName,
      inputProps,
      buttonProps,
      labelId: labelIdProp,
      descriptionId: descriptionIdProp,
      errorId: errorIdProp,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      "aria-errormessage": ariaErrorMessage,
      "aria-invalid": ariaInvalid,
      "aria-required": ariaRequired,
      "data-testid": dataTestId,
      testId = dataTestId ?? "datetime-picker",
      ...rest
    } = props;
    const generatedId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const resolvedLabelPosition = resolvePropAlias(labelPosition);

    const {
      id: idProp,
      role: roleProp,
      "aria-disabled": ariaDisabled,
      ...restRoot
    } = rest;

    const rootId = idProp ?? `${testId}-${generatedId}`;
    const inputId = `${rootId}-input`;
    const labelId = labelIdProp ?? (label ? `${rootId}-label` : undefined);
    const helperId =
      descriptionIdProp ?? (helperText ? `${rootId}-helperText` : undefined);
    const errorId =
      errorIdProp ?? (errorMessage ? `${rootId}-errorMessage` : undefined);
    const srDescriptionId = srOnlyText ? `${rootId}-sr-helperText` : undefined;
    const describedBy =
      [ariaDescribedBy, helperId, errorId, srDescriptionId]
        .filter(Boolean)
        .join(" ") || undefined;
    const invalidRange = min && max ? min > max : false;
    const outOfBounds = value
      ? (min ? value < min : false) || (max ? value > max : false)
      : false;
    const invalid = Boolean(errorMessage || invalidRange || outOfBounds);
    const resolvedAriaInvalid = (ariaInvalid ?? invalid) || undefined;
    const resolvedAriaRequired = (ariaRequired ?? required) || undefined;
    const resolvedAriaErrorMessage =
      ariaErrorMessage ?? (errorMessage ? errorId : undefined);
    const computedAriaDisabled = ariaDisabled ?? (disabled || undefined);

    const containerClass = useMemo(
      () =>
        combineClassNames(
          classMap.container,
          classMap[`label${capitalize(resolvedLabelPosition)}`],
          fullWidth && classMap.fullWidth,
          containerClassName,
        ),
      [classMap, resolvedLabelPosition, fullWidth, containerClassName],
    );

    const rootClass = useMemo(
      () =>
        combineClassNames(
          classMap.root,
          classMap[size],
          classMap[theme],
          state && classMap[state],
          invalid && classMap.error,
          (variant === "outline" || variant === "glassOutline") &&
            classMap.outline,
          (variant === "glass" || variant === "glassOutline") && classMap.glass,
          disabled && classMap.disabled,
          readOnly && classMap.readOnly,
          loading && classMap.loading,
          fullWidth && classMap.fullWidth,
          getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
          rounding && classMap[`round${capitalize(rounding)}`],
          className,
        ),
      [
        classMap,
        size,
        theme,
        state,
        invalid,
        variant,
        disabled,
        readOnly,
        loading,
        fullWidth,
        shadow,
        rounding,
        className,
          styleConfig.defaultShadow,
        ],
    );

    const openPicker = () => {
      const input = inputRef.current;
      if (!input || disabled || readOnly || loading) return;

      if (typeof input.showPicker === "function") {
        input.showPicker();
        return;
      }

      input.focus();
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      onChange?.(event.target.value);
    };

    return (
      <div className={containerClass} data-testid={testId}>
        {label ? (
          <label
            id={labelId}
            htmlFor={inputId}
            className={combineClassNames(classMap.label, labelClassName)}
            data-testid={`${testId}-label`}
          >
            {label}
            {required ? <span aria-hidden="true"> *</span> : null}
          </label>
        ) : null}

        <div
          {...restRoot}
          ref={ref}
          id={rootId}
          role={roleProp}
          className={rootClass}
          aria-busy={loading || undefined}
          aria-disabled={computedAriaDisabled}
          data-testid={`${testId}-root`}
        >
          {loading ? (
            <span
              className={classMap.loader}
              aria-hidden="true"
              data-testid={`${testId}-loader`}
            />
          ) : null}

          <div
            className={combineClassNames(
              classMap.inputWrapper,
              inputWrapperClassName,
            )}
            data-testid={`${testId}-input-wrapper`}
          >
            <input
              {...inputProps}
              ref={inputRef}
              id={inputId}
              type={type}
              className={combineClassNames(classMap.input, inputClassName)}
              value={value}
              defaultValue={defaultValue}
              onChange={handleChange}
              name={name}
              min={min}
              max={max}
              required={required}
              disabled={disabled || loading}
              readOnly={readOnly}
              placeholder={placeholder}
              autoComplete={autoComplete}
              title={title}
              aria-label={
                inputProps?.["aria-label"] ??
                ariaLabel ??
                (!label && !inputProps?.["aria-labelledby"] && !ariaLabelledBy
                  ? "Date and time"
                  : undefined)
              }
              aria-labelledby={
                inputProps?.["aria-labelledby"] ??
                ariaLabelledBy ??
                (!inputProps?.["aria-label"] && !ariaLabel
                  ? labelId
                  : undefined)
              }
              aria-describedby={describedBy}
              aria-invalid={resolvedAriaInvalid}
              aria-errormessage={resolvedAriaErrorMessage}
              aria-required={resolvedAriaRequired}
              data-testid={`${testId}-input`}
            />

            <button
              {...buttonProps}
              type="button"
              className={combineClassNames(classMap.button, buttonClassName)}
              onClick={openPicker}
              disabled={disabled || readOnly || loading}
              aria-label={pickerButtonAriaLabel}
              aria-labelledby={pickerButtonAriaLabelledBy}
              aria-describedby={pickerButtonAriaDescribedBy}
              title={pickerButtonTitle ?? pickerButtonAriaLabel}
              data-testid={`${testId}-button`}
            >
              <CalendarIcon aria-hidden="true" focusable={false} />
            </button>
          </div>

          {srOnlyText ? (
            <span
              id={srDescriptionId}
              className={combineClassNames(
                "sr_only",
                srOnlyClassName,
              )}
              data-testid={`${testId}-sr-only-text`}
            >
              {srOnlyText}
            </span>
          ) : null}
        </div>

        {helperText ? (
          <p
            id={helperId}
            className={combineClassNames(
              classMap.helperText,
              helperTextClassName,
            )}
            data-testid={`${testId}-helperText`}
          >
            {helperText}
          </p>
        ) : null}

        {errorMessage ? (
          <p
            id={errorId}
            className={combineClassNames(classMap.errorText, errorClassName)}
            role="alert"
            data-testid={`${testId}-errorMessage`}
          >
            {errorMessage}
          </p>
        ) : null}
      </div>
    );
  },
);

DateTimePickerBase.displayName = "DateTimePickerBase";

export default DateTimePickerBase;
