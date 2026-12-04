import {
  Children,
  Fragment,
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useImperativeHandle,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  ChipGroupProps,
  ChipGroupRef,
  ClosableChildProps,
  InjectedDefaults,
} from "./ChipGroup.types";
import type { ChipProps } from "../Chip.types";
import { combineClassNames } from "@/utils/classNames";
import { useBorealStyleConfig } from "@/config/BorealStyleProvider";

export type ChipGroupBaseProps = ChipGroupProps & {
  ChipComponent: React.ElementType;
  classMap: Record<string, string>;
};

const ChipGroupBase = forwardRef<ChipGroupRef, ChipGroupBaseProps>(
  (
    props,
    ref,
  ) => {
    const styleConfig = useBorealStyleConfig();
    const {
      chips,
      children,
      onRemove,
      placement = "topCenter",
      size = styleConfig.defaultSize,
      className,
      ChipComponent,
      classMap,
      "data-testid": dataTestId,
      testId = dataTestId ?? "chip-group",
    } = props;
    const isChildrenMode = children != null;
    const generatedId = useId().replace(/:/g, "");
    const normalizeChips = useCallback(
      (nextChips: ChipProps[] = []) =>
        nextChips.map((chip, index) => ({
          ...chip,
          id: chip.id || `${generatedId}-${index}`,
        })),
      [generatedId],
    );

    const [visibleChips, setVisibleChips] = useState<ChipProps[]>(() =>
      isChildrenMode ? [] : normalizeChips(chips),
    );
    const childCloseFnsRef = useRef<Array<(() => void) | null>>([]);

    useEffect(() => {
      if (isChildrenMode) return;
      setVisibleChips(normalizeChips(chips));
    }, [chips, isChildrenMode, normalizeChips]);

    const handleClose = useCallback(
      (id: string) => {
        setVisibleChips((prev) => prev.filter((c) => c.id !== id));
        onRemove?.(id);
      },
      [onRemove],
    );

    useImperativeHandle(ref, () => ({
      closeAllChips: () => {
        if (!isChildrenMode) {
          visibleChips.forEach((chip) => chip.id && handleClose(chip.id));
          return;
        }

        childCloseFnsRef.current.forEach((fn) => fn?.());
      },
    }));

    const containerClassName = combineClassNames(
      classMap.container,
      classMap[placement],
      className,
    );
    const renderedChildren = useMemo(() => {
      if (!isChildrenMode) return null;

      const closers: Array<(() => void) | null> = [];

      const mapped = Children.map(children, (child) => {
        if (!isValidElement(child)) {
          closers.push(null);
          return child;
        }

        if (child.type === Fragment) {
          closers.push(null);
          return child;
        }

        const childProps = child.props as ClosableChildProps;
        const injectedProps: InjectedDefaults = {
          ...(childProps.size == null ? { size } : null),
          ...(childProps.placement == null ? { placement } : null),
        };
        const onClose = childProps.onClose || childProps.onRemove;
        closers.push(typeof onClose === "function" ? onClose : null);

        return cloneElement(child, injectedProps);
      });

      childCloseFnsRef.current = closers;
      return mapped;
    }, [children, isChildrenMode, placement, size]);

    return (
      <div
        className={containerClassName}
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        data-testid={testId}
      >
        <ul className={classMap.list}>
          {!isChildrenMode &&
            visibleChips.map((chip, index) => {
              const chipPosition = chip.placement || placement;
              const chipPositionClass = classMap[chipPosition];

              return (
                <li key={chip.id}>
                  <ChipComponent
                    id={chip.id}
                    message={chip.message}
                    icon={chip.icon}
                    theme={chip.theme}
                    state={chip.state}
                    size={chip.size || size}
                    rounding={chip.rounding}
                    shadow={chip.shadow}
                    visible={true}
                    onClose={() => handleClose(chip.id!)}
                    autoClose={chip.autoClose}
                    duration={chip.duration}
                    placement={chipPosition}
                    usePortal={false}
                    stackIndex={index}
                    className={combineClassNames(
                      classMap.chip,
                      chip.className,
                      chipPositionClass,
                    )}
                    data-testid={chip["data-testid"]}
                  />
                </li>
              );
            })}

          {isChildrenMode &&
            Children.map(renderedChildren, (child, index) => (
              <li key={(isValidElement(child) ? child.key : null) ?? index}>
                {child}
              </li>
            ))}
        </ul>
      </div>
    );
  },
);

ChipGroupBase.displayName = "ChipGroupBase";
export default ChipGroupBase;
