import React, {
  useId,
  useMemo,
  useState,
  KeyboardEvent,
  useEffect,
  useRef,
  useLayoutEffect,
} from "react";
import { AccordionProps } from "./Accordion.types";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { getShadowClassName } from "../../config/boreal-style-config";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

export interface AccordionBaseProps extends AccordionProps {
  classMap: Record<string, string>;
}

export const AccordionBase: React.FC<AccordionBaseProps> = (props) => {
  const styleConfig = useBorealStyleConfig();
  const {
    title,
    id,
    children,
    lazyLoad = false,
    iconPosition = "right",
    disableCollapse: preventCollapse = false,
    loading,
    asyncContent = false,
    rounding = styleConfig.defaultRounding,
    shadow,
    description,
    size = styleConfig.defaultSize,
    theme = styleConfig.defaultTheme,
    state,
    variant = styleConfig.defaultVariant,
    expanded,
    disabled = false,
    customCollapsedIcon,
    customExpandedIcon,
    onExpandedChange,
    defaultExpanded = false,
    className,
    classMap,
    regionAriaLabel,
    regionAriaLabelledBy,
    regionAriaDescribedBy,
    loadingAriaLabel,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "data-testid": dataTestId,
    testId = dataTestId ?? "accordion",
    ...rest
  } = props;
  const isControlled = expanded !== undefined;
  const internalId = useId();

  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);

  const controlledOrInternalExpanded = isControlled
    ? Boolean(expanded)
    : internalExpanded;

  const isExpanded = controlledOrInternalExpanded;
  const contentRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!isExpanded && contentRef.current?.contains(document.activeElement)) {
      buttonRef.current?.focus();
    }
  }, [isExpanded]);

  const [hasBeenExpanded, setHasBeenExpanded] = useState(isExpanded);
  const [legacyLoading, setLegacyLoading] = useState(
    loading === undefined && asyncContent && isExpanded,
  );
  const isLoading = loading ?? legacyLoading;
  const isShowingLoading = isExpanded && isLoading;

  const baseId = id || internalId;
  const contentId = `${baseId}-content`;
  const buttonId = `${baseId}-button`;
  const descId = description ? `${baseId}-desc` : undefined;
  const loadingId = `${baseId}-loading`;

  const buttonDescribedBy =
    [descId, ariaDescribedBy].filter(Boolean).join(" ") || undefined;

  const regionLabelledBy =
    regionAriaLabelledBy || (!regionAriaLabel ? buttonId : undefined);

  const regionDescribedBy =
    [regionAriaDescribedBy, isShowingLoading ? loadingId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  const toggleAccordion = () => {
    if (disabled) return;

    const nextExpanded = !isExpanded;

    if (preventCollapse && !nextExpanded) return;

    if (!isControlled) {
      setInternalExpanded(nextExpanded);
    }

    onExpandedChange?.(nextExpanded);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleAccordion();
    }
  };

  useEffect(() => {
    if (isExpanded && !hasBeenExpanded) {
      setHasBeenExpanded(true);
    }
  }, [isExpanded, hasBeenExpanded]);

  useEffect(() => {
    if (loading !== undefined) {
      setLegacyLoading(false);
      return undefined;
    }

    if (asyncContent && isExpanded) {
      setLegacyLoading(true);

      const timer = window.setTimeout(() => {
        setLegacyLoading(false);
      }, 1000);

      return () => window.clearTimeout(timer);
    }

    setLegacyLoading(false);
    return undefined;
  }, [asyncContent, isExpanded, loading]);

  const renderedIcon = isExpanded
    ? (customExpandedIcon ?? "−")
    : (customCollapsedIcon ?? "+");

  const wrapperClassName = useMemo(
    () =>
      combineClassNames(
        classMap.accordion,
        classMap[size],
        state && classMap[state],
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
        rounding && classMap[`round${capitalize(rounding)}`],
        disabled && classMap.disabled,
        isExpanded && classMap.expanded,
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
      isExpanded,
      className,
      styleConfig.defaultShadow,
    ],
  );

  const headerClassName = useMemo(
    () =>
      combineClassNames(
        classMap.header,
        classMap[`icon${capitalize(iconPosition)}`],
        classMap[theme],
        state && classMap[state],
        (variant === "outline" || variant === "glassOutline") &&
          classMap.outline,
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        disabled && classMap.disabled,
        isExpanded && classMap.expanded,
      ),
    [classMap, iconPosition, theme, state, variant, disabled, isExpanded],
  );

  const contentClassName = useMemo(
    () =>
      combineClassNames(
        classMap.content,
        theme && classMap[theme],
        state && classMap[state],
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        isExpanded && classMap.expanded,
      ),
    [classMap, variant, theme, state, isExpanded],
  );

  const iconClassName = useMemo(
    () => combineClassNames(classMap.icon, isExpanded && classMap.expanded),
    [classMap, isExpanded],
  );

  const icon = (
    <span
      className={iconClassName}
      aria-hidden="true"
      data-testid={testId ? `${testId}-icon` : undefined}
    >
      {renderedIcon}
    </span>
  );

  return (
    <div {...rest} className={wrapperClassName}>
      <button
        ref={buttonRef}
        id={buttonId}
        className={headerClassName}
        onClick={toggleAccordion}
        onKeyDown={handleKeyDown}
        type="button"
        aria-expanded={isExpanded}
        aria-controls={contentId}
        aria-disabled={disabled || undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={buttonDescribedBy}
        tabIndex={disabled ? -1 : 0}
        disabled={disabled}
        data-testid={testId ? `${testId}-accordion-toggle` : undefined}
      >
        {iconPosition === "left" ? icon : null}

        <span
          className={classMap.title}
          data-testid={testId ? `${testId}-title` : undefined}
        >
          {title}
        </span>

        {iconPosition === "right" ? icon : null}
      </button>

      {description && (
        <span
          id={descId}
          className="sr_only"
          data-testid={testId ? `${testId}-description` : undefined}
        >
          {description}
        </span>
      )}

      <div
        id={contentId}
        ref={contentRef}
        inert={!isExpanded}
        aria-hidden={!isExpanded || undefined}
        role="region"
        aria-label={regionAriaLabel}
        aria-labelledby={regionLabelledBy}
        aria-describedby={regionDescribedBy}
        aria-busy={isLoading || undefined}
        className={contentClassName}
        data-state={isExpanded ? "open" : "collapsed"}
        data-testid={testId ? `${testId}-content` : undefined}
      >
        <div className={classMap.contentInner}>
          {isShowingLoading && (
            <div
              id={loadingId}
              className={classMap.loading}
              aria-live="polite"
              aria-atomic="true"
              data-testid={testId ? `${testId}-loading` : undefined}
            >
              {loadingAriaLabel || "Loading content"}
            </div>
          )}

          {(!lazyLoad || hasBeenExpanded) && !isLoading && children}
        </div>
      </div>
    </div>
  );
};

AccordionBase.displayName = "AccordionBase";
