import React, { useMemo, MouseEvent } from "react";
import { BadgeBaseProps } from "./Badge.types";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import {
  mergeSafeRel,
  sanitizeNavigationHref,
} from "../../utils/navigationSecurity";
import { getShadowClassName } from "../../config/boreal-style-config";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

export const BadgeBase: React.FC<BadgeBaseProps> = (props: BadgeBaseProps) => {
  const styleConfig = useBorealStyleConfig();
  const {
    children,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-live": ariaLive,
    "aria-atomic": ariaAtomic,
    role,
    tabIndex,
    theme = styleConfig.defaultTheme,
    state,
    disabled = false,
    rounding = styleConfig.defaultRounding,
    shadow,
    title,
    size = styleConfig.defaultSize,
    variant = styleConfig.defaultVariant,
    icon: Icon,
    className,
    classMap,
    "data-testid": dataTestId,
    testId = dataTestId ?? "badge",
    onClick,
    href,
    target: targetProp,
    rel: relProp,
    ...rest
  } = props;
  const isTextContent =
    typeof children === "string" || typeof children === "number";

  const accessibleLabel =
    ariaLabel ?? (isTextContent ? String(children) : undefined);

  const combinedClassName = useMemo(
    () =>
      combineClassNames(
        classMap.badge,
        classMap[size],
        classMap[theme],
        state && classMap[state],
        getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
        rounding && classMap[`round${capitalize(rounding)}`],
        disabled && classMap.disabled,
        (variant === "outline" || variant === "glassOutline") &&
          classMap.outline,
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        onClick && classMap.clickable,
        className,
      ),
    [
      size,
      theme,
      state,
      shadow,
      rounding,
      disabled,
      variant,
      onClick,
      className,
      classMap,
      styleConfig.defaultShadow,
    ],
  );

  if (children == null && !Icon) return null;

  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (disabled) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    onClick?.(e as MouseEvent<HTMLButtonElement | HTMLAnchorElement>);
  };

  const sharedAccessibilityProps = {
    ...(accessibleLabel ? { "aria-label": accessibleLabel } : {}),
    ...(ariaLabelledBy ? { "aria-labelledby": ariaLabelledBy } : {}),
    ...(ariaDescribedBy ? { "aria-describedby": ariaDescribedBy } : {}),
    ...(ariaLive ? { "aria-live": ariaLive } : {}),
    ...(ariaAtomic !== undefined ? { "aria-atomic": ariaAtomic } : {}),
    ...(role ? { role } : {}),
    ...(tabIndex !== undefined ? { tabIndex } : {}),
  };

  const inner = (
    <>
      {Icon && (
        <Icon
          className={classMap.icon}
          aria-hidden="true"
          focusable="false"
          data-testid={testId ? `${testId}-icon` : undefined}
        />
      )}
      {children}
    </>
  );

  const safeHref = sanitizeNavigationHref(href);

  if (safeHref) {
    const isHttp = /^https?:\/\//i.test(safeHref);
    const target = disabled
      ? undefined
      : (targetProp ?? (isHttp ? "_blank" : undefined));
    const rel = mergeSafeRel(target, relProp);

    return (
      <a
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        href={disabled ? undefined : safeHref}
        className={combinedClassName}
        onClick={handleClick}
        data-testid={testId ? `${testId}-main` : undefined}
        title={title ?? accessibleLabel}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : tabIndex}
        target={target}
        rel={rel}
        {...sharedAccessibilityProps}
      >
        {inner}
      </a>
    );
  }

  if (onClick) {
    return (
      <button
        {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        type="button"
        className={combinedClassName}
        onClick={handleClick}
        disabled={disabled}
        data-testid={testId ? `${testId}-main` : undefined}
        title={title ?? accessibleLabel}
        {...sharedAccessibilityProps}
      >
        {inner}
      </button>
    );
  }

  return (
    <span
      {...rest}
      className={combinedClassName}
      data-testid={testId ? `${testId}-main` : undefined}
      title={title ?? accessibleLabel}
      role={role ?? "status"}
      tabIndex={tabIndex}
      {...(accessibleLabel ? { "aria-label": accessibleLabel } : {})}
      {...(ariaLabelledBy ? { "aria-labelledby": ariaLabelledBy } : {})}
      {...(ariaDescribedBy ? { "aria-describedby": ariaDescribedBy } : {})}
      {...(ariaLive ? { "aria-live": ariaLive } : {})}
      {...(ariaAtomic !== undefined ? { "aria-atomic": ariaAtomic } : {})}
    >
      {inner}
    </span>
  );
};
