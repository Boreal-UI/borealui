import React, { useEffect, useRef, useState, useId, useCallback } from "react";
import ReactDOM from "react-dom";
import { CloseIcon } from "../../Icons";
import { BaseModalProps } from "./Modal.types";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { useModalLayer } from "../../hooks/useModalLayer";
import { usePortalHost } from "../../hooks/usePortalHost";
import { getFocusableElements } from "../../utils/modalLayerManager";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const BaseModal: React.FC<BaseModalProps> = (props) => {
  const styleConfig = useBorealStyleConfig();
  const {
    className,
    overlayClassName,
    headerClassName,
    headerContentClassName,
    titleClassName,
    closeButtonClassName,
    bodyClassName,
    footerClassName,
    children,
    padding = "default",
    title = "Modal Dialog",
    header,
    footer,
    rounding = styleConfig.defaultRounding,
    shadow = styleConfig.defaultShadow,
    open,
    onClose,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    closeButtonAriaLabel = "Close modal",
    "data-testid": dataTestId,
    testId = dataTestId ?? "modal",
    IconButton,
    classMap,
    portalId = "widget-portal",
  } = props;
  const [isVisible, setIsVisible] = useState(false);
  const [isRendered, setIsRendered] = useState(false);

  const isControlled = typeof open === "boolean";
  const shouldBeOpen = isControlled ? open : true;

  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const uid = useId();
  const fallbackLabelId = `${uid}-label`;

  const handleClose = useCallback(() => {
    if (closeTimerRef.current !== null) return;
    setIsVisible(false);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 200);
  }, [onClose]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  const portalElement = usePortalHost(portalId, isRendered);

  useModalLayer({
    active: isRendered && portalElement !== null,
    layerRef: overlayRef,
    focusScopeRef: dialogRef,
    onEscape: handleClose,
  });

  useEffect(() => {
    if (!isRendered || !portalElement) return;

    const frame = requestAnimationFrame(() => {
      setIsVisible(true);

      if (dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        (focusables[0] ?? closeBtnRef.current ?? dialogRef.current)?.focus();
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [isRendered, portalElement]);

  useEffect(() => {
    if (shouldBeOpen) {
      setIsRendered(true);
    } else if (isControlled) {
      setIsVisible(false);
      const t = window.setTimeout(() => setIsRendered(false), 200);
      return () => window.clearTimeout(t);
    } else {
      setIsRendered(false);
    }
  }, [shouldBeOpen, isControlled]);

  if (!isRendered || !portalElement) return null;

  const contentClassName = combineClassNames(
    classMap.content,
    className,
    shadow && classMap[`shadow${capitalize(shadow)}`],
    rounding && classMap[`round${capitalize(rounding)}`],
  );

  const hasHeader = Boolean(header) || Boolean(title);
  const TitleTag = typeof title === "string" || typeof title === "number" ? "h2" : "div";
  const hasFooter = Boolean(footer);

  const resolvedAriaLabelledBy =
    ariaLabelledBy ?? (!ariaLabel && hasHeader ? fallbackLabelId : undefined);

  const shouldRenderFallbackLabel = resolvedAriaLabelledBy === fallbackLabelId;
  const closeButton = (
    <IconButton
      ref={closeBtnRef}
      className={combineClassNames(
        hasHeader
          ? classMap.closeButton
          : (classMap.closeButtonFloating ?? classMap.closeButton),
        closeButtonClassName,
      )}
      state="error"
      size="small"
      icon={CloseIcon}
      aria-label={closeButtonAriaLabel}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        handleClose();
      }}
      title="Close"
      data-testid={`${testId}-close`}
      type="button"
    />
  );

  return ReactDOM.createPortal(
    <div
      ref={overlayRef}
      className={combineClassNames(
        classMap.overlay,
        isVisible ? classMap.visible : classMap.hidden,
        overlayClassName,
      )}
      onMouseDown={handleClose}
      role="presentation"
      data-testid={testId}
    >
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={dialogRef}
        className={contentClassName}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={resolvedAriaLabelledBy}
        aria-describedby={ariaDescribedBy}
        tabIndex={-1}
        data-testid={`${testId}-content`}
        data-padding={padding}
      >
        {shouldRenderFallbackLabel && Boolean(header) && (
          <h2 id={fallbackLabelId} className="sr_only">
            {typeof title === "string" ? title : "Modal Dialog"}
          </h2>
        )}

        {hasHeader ? (
          <div
            className={combineClassNames(classMap.header, headerClassName)}
            data-testid={`${testId}-header`}
          >
            <div
              className={combineClassNames(
                classMap.headerContent,
                headerContentClassName,
              )}
            >
              {header ?? (
                <TitleTag
                  id={shouldRenderFallbackLabel ? fallbackLabelId : undefined}
                  className={combineClassNames(classMap.title, titleClassName)}
                >
                  {title}
                </TitleTag>
              )}
            </div>

            {closeButton}
          </div>
        ) : (
          closeButton
        )}

        <div
          className={combineClassNames(classMap.body, bodyClassName)}
          data-testid={`${testId}-body`}
        >
          {children}
        </div>

        {hasFooter && (
          <div
            className={combineClassNames(classMap.footer, footerClassName)}
            data-testid={`${testId}-footer`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    portalElement,
  );
};

BaseModal.displayName = "BaseModal";
export default BaseModal;
