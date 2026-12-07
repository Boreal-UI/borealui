import React, { useId } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "../../Icons";
import { getShadowClassName } from "../../config/boreal-style-config";
import { BasePagerProps } from "./Pager.types";
import { combineClassNames } from "../../utils/classNames";
import { capitalize } from "../../utils/capitalize";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const BasePager: React.FC<BasePagerProps> = (props) => {
  const styleConfig = useBorealStyleConfig();
  const {
    totalItems,
    itemsPerPage,
    currentPage,
    serverControlled = false,
    onPageChange,
    className,
    size = styleConfig.defaultSize,
    theme = styleConfig.defaultTheme,
    variant = styleConfig.defaultVariant,
    rounding = styleConfig.defaultRounding,
    shadow,
    state,
    "aria-label": ariaLabel = "Pagination",
    "aria-describedby": ariaDescribedBy,
    "aria-labelledby": ariaLabelledBy,
    pageListAriaLabel: pageListAriaLabel = "Page list",
    previousButtonAriaLabel = "Go to previous page",
    nextButtonAriaLabel = "Go to next page",
    getPageAriaLabel = (pageNumber, isActive) =>
      isActive ? `Current page, page ${pageNumber}` : `Go to page ${pageNumber}`,
    getLiveRegionMessage = (activePage, totalPages) =>
      `Page ${activePage} of ${totalPages}`,
    liveRegionAriaLive = "polite",
    "data-testid": dataTestId,
    testId = dataTestId ?? "pager",
    Button,
    IconButton,
    classMap,
  } = props;
  const generatedId = useId();
  const perPage = Math.max(1, itemsPerPage || 1);
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const page = Math.min(Math.max(1, currentPage || 1), totalPages);

  const pages = serverControlled
    ? []
    : Array.from({ length: totalPages }, (_, i) => i + 1);

  const goTo = (p: number) => {
    const clamped = Math.min(Math.max(1, p), totalPages);
    if (clamped !== page) onPageChange(clamped);
  };

  const wrapperClass = combineClassNames(
    classMap.wrapper,
    classMap[theme],
    state && classMap[state],
    className,
  );

  const buttonBaseClass = combineClassNames(
    classMap.button,
    getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
    rounding && classMap[`round${capitalize(rounding)}`],
    size && classMap[size],
  );

  const liveRegionId = `${generatedId}-status`;
  const pageListId = `${generatedId}-page-list`;

  return (
    <nav
      aria-label={ariaLabelledBy ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy ?? liveRegionId}
      className={wrapperClass}
      data-testid={testId}
    >
      <p
        id={liveRegionId}
        className="sr_only"
        aria-live={liveRegionAriaLive}
        aria-atomic="true"
        data-testid={`${testId}-status`}
      >
        {getLiveRegionMessage(page, totalPages)}
      </p>

      <div className={classMap.controls}>
        <IconButton
          icon={ArrowLeftIcon}
          theme={theme}
          state={state}
          variant={variant}
          size={size}
          shadow={shadow}
          rounding={rounding}
          className={combineClassNames(
            classMap.controlButton,
            size && classMap[size],
          )}
          disabled={page <= 1}
          aria-label={previousButtonAriaLabel}
          title="Previous page"
          onClick={() => goTo(page - 1)}
          aria-controls={pageListAriaLabel ? pageListId : undefined}
          data-testid={`${testId}-prev`}
          type="button"
        />
      </div>

      <ul
        id={pageListId}
        className={classMap.controls}
        aria-label={pageListAriaLabel}
        data-testid={`${testId}-page-list`}
      >
        {serverControlled ? (
          <li
            className={classMap.buttonWrapper}
            data-testid={`${testId}-page-${page}`}
          >
            <Button
              labelClassName={classMap.label}
              theme={theme}
              state={state}
              variant={variant}
              size={size}
              rounding={rounding}
              shadow={shadow}
              onClick={() => goTo(page)}
              aria-label={getPageAriaLabel(page, true)}
              aria-current="page"
              aria-describedby={liveRegionId}
              disabled
              className={combineClassNames(buttonBaseClass, classMap.active)}
              data-testid={`${testId}-button-${page}`}
              type="button"
            >
              {page}
            </Button>
          </li>
        ) : (
          pages.map((p) => {
            const isActive = p === page;

            return (
              <li
                key={p}
                className={classMap.buttonWrapper}
                data-testid={`${testId}-page-${p}`}
              >
                <Button
                  labelClassName={classMap.label}
                  theme={theme}
                  state={state}
                  variant={variant}
                  size={size}
                  rounding={rounding}
                  shadow={shadow}
                  onClick={() => goTo(p)}
                  aria-label={getPageAriaLabel(p, isActive)}
                  aria-current={isActive ? "page" : undefined}
                  aria-describedby={isActive ? liveRegionId : undefined}
                  disabled={isActive}
                  className={combineClassNames(
                    buttonBaseClass,
                    isActive && classMap.active,
                  )}
                  data-testid={`${testId}-button-${p}`}
                  type="button"
                >
                  {p}
                </Button>
              </li>
            );
          })
        )}
      </ul>

      <div className={classMap.controls}>
        <IconButton
          icon={ArrowRightIcon}
          theme={theme}
          state={state}
          variant={variant}
          rounding={rounding}
          shadow={shadow}
          size={size}
          className={combineClassNames(
            classMap.controlButton,
            size && classMap[size],
          )}
          disabled={page >= totalPages}
          aria-label={nextButtonAriaLabel}
          title="Next page"
          onClick={() => goTo(page + 1)}
          aria-controls={pageListAriaLabel ? pageListId : undefined}
          data-testid={`${testId}-next`}
          type="button"
        />
      </div>
    </nav>
  );
};

BasePager.displayName = "BasePager";
export default BasePager;
