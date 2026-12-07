import {
  forwardRef,
  useId,
  useMemo,
  useState,
  useRef,
  useImperativeHandle,
  InputHTMLAttributes,
} from "react";
import { CloseIcon, SearchIcon } from "../../Icons";
import { useFormReset } from "../../hooks/useFormReset";
import { SearchInputBaseProps, SearchInputChangeEvent } from "./SearchInput.types";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { resolvePropAlias } from "../../utils/propAliases";
import { getShadowClassName } from "../../config/boreal-style-config";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const SearchInputBase = forwardRef<HTMLInputElement, SearchInputBaseProps>(
  (
    props,
    ref,
  ) => {
    const styleConfig = useBorealStyleConfig();
    const {
      icon: Icon,
      iconPosition = "left",
      value,
      defaultValue = "",
      onChange,
      onSearch,
      onClear,
      label,
      labelPosition = "top",
      placeholder = "Search",
      showClearButton = true,
      showSearchButton = false,
      clearAriaLabel = "Clear search",
      searchAriaLabel = "Search",
      loading = false,
      theme = styleConfig.defaultTheme,
      state,
      variant = styleConfig.defaultVariant,
      rounding = styleConfig.defaultRounding,
      shadow,
      size = styleConfig.defaultSize,
      disabled = false,
      readOnly = false,
      required = false,
      autoComplete,
      classMap,
      className,
      containerClassName,
      labelClassName,
      inputClassName,
      iconWrapperClassName,
      iconClassName,
      clearButtonClassName,
      searchButtonClassName,
      srOnlyText,
      srOnlyClassName,
      "data-testid": dataTestId,
      testId = dataTestId ?? "search-input",
      ...rest
    } = props;
    const generatedId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => inputRef.current!, []);
    const resolvedLabelPosition = resolvePropAlias(labelPosition);
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState(defaultValue);
    const currentValue = isControlled ? value : internalValue;
    useFormReset(inputRef, () => {
      if (!isControlled) setInternalValue(defaultValue);
      if (inputRef.current) inputRef.current.value = isControlled ? value : defaultValue;
    });

    const {
      id: idProp,
      onKeyDown,
      role,
      autoComplete: autoCompleteProp,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      "aria-required": ariaRequired,
      "aria-readonly": ariaReadOnly,
      "aria-disabled": ariaDisabled,
      "aria-description": ariaDescription,
      "aria-activedescendant": ariaActiveDescendant,
      "aria-haspopup": ariaHasPopup,
      "aria-expanded": ariaExpanded,
      "aria-controls": ariaControls,
      ...restInput
    } = rest as InputHTMLAttributes<HTMLInputElement> & {
      role?: React.AriaRole;
      "aria-label"?: string;
      "aria-labelledby"?: string;
      "aria-describedby"?: string;
      "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
      "aria-required"?: boolean;
      "aria-readonly"?: boolean;
      "aria-disabled"?: boolean;
      "aria-description"?: string;
      "aria-activedescendant"?: string;
      "aria-haspopup"?:
        | boolean
        | "false"
        | "true"
        | "menu"
        | "listbox"
        | "tree"
        | "grid"
        | "dialog";
      "aria-expanded"?: boolean;
      "aria-controls"?: string;
    };

    const inputId = idProp ?? `${testId}-input-${generatedId}`;
    const srDescriptionId = srOnlyText
      ? `${inputId}-sr-description`
      : undefined;
    const computedAriaDescribedBy =
      [ariaDescribedBy, srDescriptionId].filter(Boolean).join(" ") || undefined;
    const computedAriaLabel = label ? undefined : ariaLabel || placeholder;
    const computedAriaInvalid = ariaInvalid ?? (state === "error" || undefined);
    const computedAriaRequired = ariaRequired ?? (required || undefined);
    const computedAriaReadOnly = ariaReadOnly ?? (readOnly || undefined);
    const computedAriaDisabled = ariaDisabled ?? (disabled || undefined);
    const computedAutoComplete = autoCompleteProp ?? autoComplete;
    const canInteract = !disabled && !readOnly;
    const hasValue = currentValue.length > 0;

    const setNextValue = (
      nextValue: string,
      event: SearchInputChangeEvent,
    ) => {
      if (!isControlled) setInternalValue(nextValue);
      onChange?.(nextValue, event);
    };

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      setNextValue(event.currentTarget.value, event);
    };

    const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (!canInteract || event.currentTarget.matches(":disabled")) return;
      setNextValue("", event);
      onClear?.(event);
      inputRef.current?.focus({ preventScroll: true });
    };

    const handleSearch = (
      event:
        | React.KeyboardEvent<HTMLInputElement>
        | React.MouseEvent<HTMLButtonElement>,
    ) => {
      if (!canInteract) return;
      onSearch?.(currentValue, event);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(event);
      if (!event.defaultPrevented && event.key === "Enter") {
        handleSearch(event);
      }
    };

    const containerClass = useMemo(
      () =>
        combineClassNames(
          classMap.container,
          classMap[`label${capitalize(resolvedLabelPosition)}`],
          containerClassName,
        ),
      [classMap, resolvedLabelPosition, containerClassName],
    );

    const wrapperClass = useMemo(
      () =>
        combineClassNames(
          classMap.searchInput,
          classMap[size],
          classMap[theme],
          state && classMap[state],
          (variant === "outline" || variant === "glassOutline") &&
            classMap.outline,
          (variant === "glass" || variant === "glassOutline") && classMap.glass,
          disabled && classMap.disabled,
          loading && classMap.loading,
          Icon && iconPosition === "left" && classMap.iconLeft,
          Icon && iconPosition === "right" && classMap.iconRight,
          getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
          rounding && classMap[`round${capitalize(rounding)}`],
          className,
        ),
      [
        classMap,
        size,
        theme,
        state,
        variant,
        disabled,
        loading,
        Icon,
        iconPosition,
        shadow,
        rounding,
        className,
          styleConfig.defaultShadow,
        ],
    );

    const iconElement = Icon ? (
      <span
        className={combineClassNames(classMap.icon, iconWrapperClassName)}
        aria-hidden="true"
        data-testid={`${testId}-icon`}
      >
        <Icon
          className={combineClassNames(classMap.searchGlyph, iconClassName)}
          aria-hidden={true}
          focusable={false}
        />
      </span>
    ) : null;

    return (
      <div className={containerClass} data-testid={testId}>
        {label ? (
          <label
            htmlFor={inputId}
            className={combineClassNames(classMap.label, labelClassName)}
            data-testid={`${testId}-label`}
          >
            {label}
          </label>
        ) : null}

        <div
          className={wrapperClass}
          aria-busy={loading || undefined}
          data-testid={`${testId}-wrapper`}
        >
          {iconPosition === "left" ? iconElement : null}
          <input
            {...restInput}
            ref={inputRef}
            id={inputId}
            type="search"
            className={combineClassNames(classMap.input, inputClassName)}
            value={currentValue}
            placeholder={label ? " " : placeholder}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            role={role}
            aria-label={computedAriaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={computedAriaDescribedBy}
            aria-invalid={computedAriaInvalid}
            aria-required={computedAriaRequired}
            aria-readonly={computedAriaReadOnly}
            aria-disabled={computedAriaDisabled}
            aria-description={ariaDescription}
            aria-activedescendant={ariaActiveDescendant}
            aria-haspopup={ariaHasPopup}
            aria-expanded={ariaExpanded}
            aria-controls={ariaControls}
            autoComplete={computedAutoComplete}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            data-testid={`${testId}-input`}
          />

          {loading ? (
            <span
              className={classMap.loader}
              aria-hidden="true"
              data-testid={`${testId}-loader`}
            />
          ) : null}

          {showClearButton && hasValue ? (
            <button
              type="button"
              className={combineClassNames(
                classMap.clearButton,
                clearButtonClassName,
              )}
              onClick={handleClear}
              disabled={!canInteract}
              aria-label={clearAriaLabel}
              data-testid={`${testId}-clear`}
            >
              <CloseIcon aria-hidden={true} />
            </button>
          ) : null}

          {showSearchButton ? (
            <button
              type="button"
              className={combineClassNames(
                classMap.searchButton,
                searchButtonClassName,
              )}
              onClick={handleSearch}
              disabled={!canInteract}
              aria-label={searchAriaLabel}
              data-testid={`${testId}-submit`}
            >
              <SearchIcon aria-hidden={true} />
            </button>
          ) : null}

          {iconPosition === "right" ? iconElement : null}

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
      </div>
    );
  },
);

SearchInputBase.displayName = "SearchInputBase";
export default SearchInputBase;
