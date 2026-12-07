import React, { forwardRef, useMemo } from "react";
import { IconButtonBaseProps } from "./IconButton.types";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { mergeSafeRel, sanitizeNavigationHref } from "../../utils/navigationSecurity";
import { getShadowClassName } from "../../config/boreal-style-config";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const IconButtonBase = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  IconButtonBaseProps
>(function IconButtonBase(
  props,
  ref,
) {
  const styleConfig = useBorealStyleConfig();
  const {
    id,
    icon: Icon,
    theme = styleConfig.defaultTheme,
    state,
    href,
    isExternal = false,
    onClick,
    onKeyDown,
    className,
    iconClassName,
    labelClassName,
    loaderClassName,
    disabled = false,
    rel,
    target,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    "aria-errormessage": ariaErrormessage,
    "aria-invalid": ariaInvalid,
    "aria-haspopup": ariaHaspopup,
    "aria-expanded": ariaExpanded,
    "aria-controls": ariaControls,
    "aria-pressed": ariaPressed,
    "aria-selected": ariaSelected,
    "aria-checked": ariaChecked,
    "aria-current": ariaCurrent,
    "aria-busy": ariaBusy,
    "aria-live": ariaLive,
    "aria-atomic": ariaAtomic,
    role,
    title,
    variant = styleConfig.defaultVariant,
    rounding = styleConfig.defaultRounding,
    shadow,
    size = styleConfig.defaultSize,
    loading = false,
    type = "button",
    classMap,
    LinkComponent = "a",
    "data-testid": dataTestId,
    testId = dataTestId ?? "icon-button",
    tabIndex,
    ...rest
  } = props;
  const needsLabel = !ariaLabel && !ariaLabelledby && !title;
  if (process.env.NODE_ENV === "development" && needsLabel) {
    console.warn(
      "IconButtonBase: provide `aria-label`, `aria-labelledby`, or `title` for icon-only buttons.",
    );
  }

  const resolvedLabel =
    ariaLabel || (!ariaLabelledby ? title : undefined) || undefined;

  const resolvedBusy = loading || ariaBusy || undefined;
  const inert = disabled || loading;
  const safeHref = sanitizeNavigationHref(href);
  const renderAsLink = !!safeHref;

  const classNames = useMemo(
    () =>
      combineClassNames(
        classMap.iconButton,
        classMap[theme],
        state && classMap[state],
        size && classMap[size],
        getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
        rounding && classMap[`round${capitalize(rounding)}`],
        (variant === "outline" || variant === "glassOutline") &&
          classMap.outline,
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        inert && classMap.disabled,
        className,
      ),
    [classMap, theme, state, size, shadow, rounding, variant, inert, className, styleConfig.defaultShadow],
  );

  const sharedAccessibilityProps = {
    id,
    role,
    title,
    "data-testid": testId,
    "aria-label": resolvedLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    "aria-errormessage": ariaErrormessage,
    "aria-invalid": ariaInvalid,
    "aria-haspopup": ariaHaspopup,
    "aria-expanded": ariaExpanded,
    "aria-controls": ariaControls,
    "aria-pressed": ariaPressed,
    "aria-selected": ariaSelected,
    "aria-checked": ariaChecked,
    "aria-current": ariaCurrent,
    "aria-busy": resolvedBusy,
  } as const;

  const iconContent = (
    <span
      className={combineClassNames(classMap.buttonLabel, labelClassName)}
      aria-live={ariaLive ?? "polite"}
      aria-atomic={ariaAtomic ?? true}
    >
      {loading ? (
        <>
          <div
            className={combineClassNames(classMap.loader, loaderClassName)}
            aria-hidden="true"
          />
          <span className="sr_only">Loading</span>
        </>
      ) : Icon ? (
        <Icon
          data-testid="icon-button-icon"
          aria-hidden={true}
          focusable={false}
          className={iconClassName}
        />
      ) : null}
    </span>
  );

  if (renderAsLink) {
    const resolvedTarget = inert
      ? undefined
      : (target ?? (isExternal ? "_blank" : undefined));
    const resolvedRel = mergeSafeRel(resolvedTarget, rel);

    const linkProps = {
      ...rest,
      className: combineClassNames(classNames, classMap.link),
      ref: ref as React.Ref<HTMLAnchorElement>,
      onClick: inert
        ? (e: React.MouseEvent<HTMLElement>) => e.preventDefault()
        : onClick,
      onKeyDown,
      "aria-disabled": inert || undefined,
      target: resolvedTarget,
      rel: resolvedRel,
      ...sharedAccessibilityProps,
      tabIndex: inert ? -1 : tabIndex,
    };

    if (isExternal) {
      return (
        <a {...linkProps} href={inert ? undefined : safeHref}>
          {iconContent}
        </a>
      );
    }

    return (
      <LinkComponent {...linkProps} href={inert ? undefined : safeHref}>
        {iconContent}
      </LinkComponent>
    );
  }

  return (
    <button
      {...rest}
      type={type}
      disabled={inert}
      className={classNames}
      onClick={inert ? (e) => e.preventDefault() : onClick}
      onKeyDown={onKeyDown}
      ref={ref as React.Ref<HTMLButtonElement>}
      {...sharedAccessibilityProps}
      tabIndex={tabIndex}
    >
      {iconContent}
    </button>
  );
});

IconButtonBase.displayName = "IconButtonBase";
export default IconButtonBase;
