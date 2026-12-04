import React, { useId } from "react";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { resolvePropAlias } from "../../utils/propAliases";
import { getShadowClassName, getDefaultRounding, getDefaultSize, getDefaultVariant, getDefaultTheme } from "../../config/boreal-style-config";
import { BaseProgressBarProps } from "./ProgressBar.types";
const BaseProgressBar: React.FC<BaseProgressBarProps> = (props) => {
  const {
    value = 0,
    theme = getDefaultTheme(),
    variant = getDefaultVariant(),
    state,
    size = getDefaultSize(),
    rounding = getDefaultRounding(),
    shadow,
    animated = true,
    indeterminate = false,
    className,
    "aria-label": ariaLabel = "Progress",
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-valuetext": ariaValueText,
    label,
    showValue = false,
    units = "%",
    labelPosition = "top",
    labelId,
    description,
    descriptionId,
    "data-testid": dataTestId,
    testId = dataTestId ?? "progressbar",
    classMap,
  } = props;
  const generatedId = useId();
  const resolvedLabelPosition = resolvePropAlias(labelPosition);
  const numeric = Number(value);
  const clamped = Number.isFinite(numeric)
    ? Math.min(100, Math.max(0, numeric))
    : 0;
  const progressValue = Math.round(clamped);

  const resolvedLabelId = label ? labelId || `${generatedId}-label` : undefined;
  const resolvedDescriptionId = description
    ? descriptionId || `${generatedId}-description`
    : undefined;

  const computedAriaLabel =
    !ariaLabelledBy && !resolvedLabelId ? ariaLabel : undefined;

  const computedAriaLabelledBy = ariaLabelledBy || resolvedLabelId;
  const computedAriaDescribedBy = ariaDescribedBy || resolvedDescriptionId;

  const computedAriaValueText =
    ariaValueText || (indeterminate ? "Loading" : `${progressValue}% complete`);
  const showMetaRow =
    (resolvedLabelPosition === "top" || resolvedLabelPosition === "bottom") &&
    (label || showValue);

  const posClass = classMap[`label${capitalize(resolvedLabelPosition)}`];
  const layoutClass = combineClassNames(
    classMap.layout,
    Boolean(label) && posClass,
  );

  const wrapperClass = combineClassNames(
    classMap.container,
    classMap[size],
    (variant === "glass" || variant === "glassOutline") && classMap[theme],
    (variant === "glass" || variant === "glassOutline") &&
      state &&
      classMap[state],
    (variant === "glass" || variant === "glassOutline") && classMap.glass,
    getShadowClassName(classMap, theme, shadow),
    rounding && classMap[`round${capitalize(rounding)}`],
    className,
  );

  const barClass = combineClassNames(
    classMap.bar,
    classMap[theme],
    state && classMap[state],
    (variant === "glass" || variant === "glassOutline") && classMap.glassBar,
    animated && classMap.animated,
    rounding && classMap[`round${capitalize(rounding)}`],
    indeterminate && classMap.indeterminate,
  );

  const labelNode = label ? (
    <div
      id={resolvedLabelId}
      className={classMap.label}
      data-testid={`${testId}-label`}
    >
      {label}
    </div>
  ) : null;

  const valueNode =
    showValue && !indeterminate ? (
      <div className={classMap.value} data-testid={`${testId}-value`}>
        {progressValue}
        {units}
      </div>
    ) : null;

  const metaNode = showMetaRow ? (
    <div
      className={combineClassNames(
        classMap.meta,
        !label && classMap.metaValueOnly,
      )}
      data-testid={`${testId}-meta`}
    >
      {labelNode}
      {valueNode}
    </div>
  ) : null;

  const descriptionNode = description ? (
    <div id={resolvedDescriptionId} data-testid={`${testId}-description`}>
      {description}
    </div>
  ) : null;

  return (
    <div className={layoutClass}>
      {resolvedLabelPosition === "top" && metaNode}
      {resolvedLabelPosition === "left" && labelNode}

      <div
        className={wrapperClass}
        role="progressbar"
        aria-label={computedAriaLabel}
        aria-labelledby={computedAriaLabelledBy}
        aria-describedby={computedAriaDescribedBy}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={indeterminate ? undefined : progressValue}
        aria-valuetext={computedAriaValueText}
        aria-busy={indeterminate || undefined}
        data-testid={testId}
      >
        <div
          className={barClass}
          style={{ width: indeterminate ? undefined : `${progressValue}%` }}
          data-testid={`${testId}-bar`}
        />
      </div>
      {showValue &&
        !showMetaRow &&
        resolvedLabelPosition !== "right" &&
        valueNode}

      {resolvedLabelPosition === "bottom" && metaNode}
      {resolvedLabelPosition === "right" && labelNode}
      {showValue && resolvedLabelPosition === "right" && valueNode}
      {descriptionNode}
    </div>
  );
};

BaseProgressBar.displayName = "BaseProgressBar";
export default BaseProgressBar;
