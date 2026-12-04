import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePortalHost } from "../../hooks/usePortalHost";
import { ChipBaseProps } from "./Chip.types";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { getShadowClassName } from "../../config/boreal-style-config";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const ChipBase: React.FC<ChipBaseProps> = (props) => {
  const styleConfig = useBorealStyleConfig();
  const {
    id,
    message,
    visible,
    onClose,
    icon: Icon,
    iconDecorative = true,
    iconAriaLabel,
    size = styleConfig.defaultSize,
    theme = styleConfig.defaultTheme,
    variant = styleConfig.defaultVariant,
    rounding = styleConfig.defaultRounding,
    shadow,
    state,
    placement = "topCenter",
    usePortal = true,
    className,
    autoClose = true,
    duration = 3000,
    closeIcon: CloseIcon,
    IconButtonComponent,
    classMap,
    stackIndex,
    role = "alert",
    closeButtonAriaLabel = "Close notification",
    messageId,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-live": ariaLive,
    "aria-atomic": ariaAtomic,
    "aria-relevant": ariaRelevant,
    "aria-hidden": ariaHidden,
    "data-testid": dataTestId,
    testId = dataTestId ?? "chip",
    ...rest
  } = props;
  const [closing, setClosing] = useState(false);
  const portalEl = usePortalHost("widget-portal", usePortal && (visible || closing));
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generatedId = useId();
  const resolvedMessageId = messageId ?? `${id ?? generatedId}-message`;

  const handleClose = useCallback(() => {
    if (closeTimerRef.current !== null) return;
    setClosing(true);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      onClose?.();
    }, 300);
  }, [onClose]);

  useEffect(() => {
    if (autoClose && visible) {
      const timer = setTimeout(() => handleClose(), duration);
      return () => clearTimeout(timer);
    }
  }, [autoClose, duration, visible, handleClose]);

  useEffect(() => {
    if (visible) {
      setClosing(false);
      return;
    }

    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, [visible]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!visible) return;

    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, handleClose]);

  if (!visible && !closing) return null;

  const chipClassName = combineClassNames(
    classMap.chip,
    classMap[theme],
    state && classMap[state],
    classMap[size],
    classMap[placement],
    (variant === "glass" || variant === "glassOutline") && classMap.glass,
    getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
    rounding && classMap[`round${capitalize(rounding)}`],
    closing && classMap.fadeout,
    usePortal && classMap.fixed,
    className,
  );

  const chipElement = (
    <div
      key={id}
      id={id}
      className={chipClassName}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      aria-live={ariaLive ?? (role === "alert" ? "assertive" : "polite")}
      aria-atomic={ariaAtomic ?? true}
      aria-relevant={ariaRelevant}
      aria-hidden={ariaHidden}
      data-testid={testId}
      style={stackIndex != null ? { zIndex: stackIndex } : undefined}
      {...rest}
    >
      {Icon && (
        <span
          className={classMap.icon}
          aria-hidden={iconDecorative ? "true" : undefined}
          aria-label={!iconDecorative ? iconAriaLabel : undefined}
          data-testid={`${testId}-icon`}
        >
          <Icon className={classMap.inner_icon} />
        </span>
      )}

      <span
        className={classMap.message}
        id={resolvedMessageId}
        data-testid={`${testId}-message`}
      >
        {message}
      </span>

      <IconButtonComponent
        icon={CloseIcon}
        size={size}
        theme="clear"
        aria-label={closeButtonAriaLabel}
        aria-controls={resolvedMessageId}
        className={classMap.close}
        onClick={handleClose}
        shadow="none"
        data-testid={`${testId}-chip-close`}
      />
    </div>
  );

  if (usePortal && portalEl) {
    return createPortal(chipElement, portalEl);
  }

  return chipElement;
};

ChipBase.displayName = "ChipBase";
export default ChipBase;
