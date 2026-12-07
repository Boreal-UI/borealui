import {
  ChangeEvent,
  KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { getShadowClassName } from "../../config/boreal-style-config";
import { ComboBoxBaseProps, ComboBoxOption } from "./ComboBox.types";
import { scrollActiveOptionIntoView } from "../../utils/scrollActiveOptionIntoView";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

export default function ComboBoxBase(props: ComboBoxBaseProps) {
  const styleConfig = useBorealStyleConfig();
  const {
    options,
    value,
    inputValue,
    onChange,
    onInputChange,
    label,
    labelPosition = "top",
    placeholder = "Search options",
    emptyMessage = "No options found",
    loading = false,
    loadingMessage = "Loading options",
    disabled = false,
    required = false,
    name,
    id,
    theme = styleConfig.defaultTheme,
    state,
    variant = styleConfig.defaultVariant,
    rounding = styleConfig.defaultRounding,
    shadow,
    size = styleConfig.defaultSize,
    className,
    layoutClassName,
    labelClassName,
    inputClassName,
    listboxClassName,
    optionClassName,
    helperText,
    errorMessage,
    helperTextClassName,
    errorClassName,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    testId,
    "data-testid": dataTestId,
    classMap,
  } = props;
  const generatedId = useId();
  const resolvedId = id ?? `${generatedId}-combobox`;
  const resolvedTestId = testId ?? dataTestId ?? "combobox";
  const listboxId = `${resolvedId}-listbox`;
  const helperId = helperText ? `${resolvedId}-helper` : undefined;
  const errorId = errorMessage ? `${resolvedId}-errorMessage` : undefined;
  const [open, setOpen] = useState(false);
  const [internalInput, setInternalInput] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((option) => option.value === value);
  const textValue = inputValue ?? internalInput;

  useEffect(() => {
    if (inputValue !== undefined) return;
    setInternalInput(selectedOption?.label ?? "");
  }, [inputValue, selectedOption]);

  const filteredOptions = useMemo(() => {
    const query = textValue.trim().toLowerCase();
    if (!query) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(query),
    );
  }, [options, textValue]);

  const popupOpen = open && !disabled;
  const listboxOpen = popupOpen && !loading && filteredOptions.length > 0;
  const activeOption = listboxOpen && !filteredOptions[activeIndex]?.disabled
    ? filteredOptions[activeIndex] : undefined;
  const activeOptionId = activeOption ? `${resolvedId}-option-${activeIndex}` : undefined;
  const describedBy = [ariaDescribedBy, helperId, errorId]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (activeOptionId) scrollActiveOptionIntoView(document.getElementById(activeOptionId));
  }, [activeOptionId]);

  useEffect(() => {
    setActiveIndex(filteredOptions.findIndex(option => !option.disabled));
  }, [filteredOptions, loading]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return;

    const isOutsideComboBox = (target: EventTarget | null) => {
      return target instanceof Node && !rootRef.current?.contains(target);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (isOutsideComboBox(event.target)) {
        setOpen(false);
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (isOutsideComboBox(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("focusin", handleFocusIn);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [open]);

  const rootClassName = useMemo(
    () =>
      combineClassNames(
        classMap.comboBox,
        classMap[size],
        classMap[theme],
        state && classMap[state],
        (variant === "outline" || variant === "glassOutline") &&
          classMap.outline,
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
        rounding && classMap[`round${capitalize(rounding)}`],
        disabled && classMap.disabled,
        className,
      ),
    [
      classMap,
      size,
      theme,
      state,
      variant,
      shadow,
      rounding,
      disabled,
      className,
      styleConfig.defaultShadow,
    ],
  );

  const setInput = (nextValue: string) => {
    if (inputValue === undefined) setInternalInput(nextValue);
    onInputChange?.(nextValue);
  };

  const selectOption = (option: ComboBoxOption) => {
    if (disabled || loading || !listboxOpen || option.disabled) return;
    setInput(option.label);
    setOpen(false);
    onChange?.(option.value, option);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setInput(event.target.value);
    setOpen(true);
    setActiveIndex(0);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (loading) {
      if (["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    const move = (direction: 1 | -1) => {
      const enabled = filteredOptions.flatMap((option, index) => option.disabled ? [] : [index]);
      const position = enabled.indexOf(activeIndex);
      const next = !listboxOpen || position < 0
        ? direction === 1 ? 0 : enabled.length - 1
        : Math.max(0, Math.min(enabled.length - 1, position + direction));
      setActiveIndex(enabled[next] ?? -1);
      scrollActiveOptionIntoView(document.getElementById(`${resolvedId}-option-${enabled[next]}`));
      setOpen(true);
    };
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Enter" && open && activeOption) {
      event.preventDefault();
      selectOption(activeOption);
    }
  };

  return (
    <div
      ref={rootRef}
      className={combineClassNames(
        classMap.layout,
        classMap[`label${capitalize(labelPosition)}`],
        layoutClassName,
      )}
      data-testid={resolvedTestId}
    >
      {label ? (
        <label
          htmlFor={resolvedId}
          className={combineClassNames(classMap.label, labelClassName)}
        >
          {label}
        </label>
      ) : null}
      <div className={rootClassName}>
        <input
          ref={inputRef}
          id={resolvedId}
          name={name}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={listboxOpen}
          aria-controls={listboxOpen ? listboxId : undefined}
          aria-busy={loading || undefined}
          aria-activedescendant={activeOptionId}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={describedBy || undefined}
          aria-invalid={Boolean(errorMessage) || state === "error" || undefined}
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          value={textValue}
          onChange={handleInputChange}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          className={combineClassNames(classMap.input, inputClassName)}
          data-testid={`${resolvedTestId}-input`}
        />
        <button
          type="button"
          className={classMap.toggle}
          aria-label={popupOpen ? "Close options" : "Open options"}
          aria-controls={listboxOpen ? listboxId : undefined}
          aria-expanded={listboxOpen}
          disabled={disabled}
          onClick={() => {
            inputRef.current?.focus();
            setOpen(!popupOpen);
          }}
          data-testid={`${resolvedTestId}-toggle`}
        >
          <span className={classMap.toggleIcon}>▾</span>
        </button>
        {popupOpen ? (
          <>
            {loading ? (
              <div
                className={classMap.status}
                role="status"
                aria-live="polite"
                data-testid={`${resolvedTestId}-status`}
              >
                {loadingMessage}
              </div>
            ) : filteredOptions.length === 0 ? (
              <div
                className={classMap.status}
                role="status"
                aria-live="polite"
                data-testid={`${resolvedTestId}-empty`}
              >
                {emptyMessage}
              </div>
            ) : (
              <div
                id={listboxId}
                role="listbox"
                className={combineClassNames(
                  classMap.listbox,
                  listboxClassName,
                )}
                data-testid={`${resolvedTestId}-listbox`}
              >
                {filteredOptions.map((option, index) => (
                  <button
                    key={option.value}
                    id={`${resolvedId}-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={option.value === value}
                    disabled={option.disabled}
                    className={combineClassNames(
                      classMap.option,
                      index === activeIndex && classMap.active,
                      option.value === value && classMap.selected,
                      option.disabled && classMap.disabled,
                      optionClassName,
                    )}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectOption(option)}
                    data-testid={`${resolvedTestId}-option-${option.value}`}
                  >
                    <span>{option.label}</span>
                    {option.description ? (
                      <small className={classMap.helperText}>
                        {option.description}
                      </small>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : null}
      </div>
      {helperText ? (
        <div
          id={helperId}
          className={combineClassNames(
            classMap.helperText,
            helperTextClassName,
          )}
        >
          {helperText}
        </div>
      ) : null}
      {errorMessage ? (
        <div
          id={errorId}
          className={combineClassNames(classMap.errorText, errorClassName)}
          role="alert"
        >
          {errorMessage}
        </div>
      ) : null}
    </div>
  );
}
