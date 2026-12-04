import React, {
  KeyboardEvent,
  MouseEvent,
  JSX,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BaseMenuProps, MenuItem, MenuPosition } from "./Menu.types";
import { combineClassNames } from "../../utils/classNames";
import { mergeSafeRel, sanitizeNavigationHref } from "../../utils/navigationSecurity";
import { capitalize } from "../../utils/capitalize";
import { getShadowClassName } from "../../config/boreal-style-config";
import {
  getMenuItemPath as getItemPath,
  getParentMenuPath as getParentPath,
  getWrappedMenuIndex,
  isDisabledMenuElement as isDisabledElement,
  isMenuPathOpen as isPathOpen,
  MENU_VIEWPORT_MARGIN as VIEWPORT_MARGIN,
  resolveMenuNavigationIntent,
  ROOT_MENU_PANEL_PATH as ROOT_PANEL_PATH,
} from "../../utils/menuNavigation";
import { useFloatingPanelSync } from "../../hooks/useFloatingPanelSync";
import { useOutsideInteraction } from "../../hooks/useOutsideInteraction";
import {
  clampFloatingPanelCoordinates,
  getFloatingPanelSizeLimits,
  readFloatingPanelViewport,
  resolveNestedPanelLayout,
} from "../../utils/floatingPanelGeometry";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const STACKED_MENU_QUERY = "(max-width: 479.98px)";

type PanelStyle = React.CSSProperties & Record<string, string>;
type PanelLayout = {
  placement?: "left" | "right";
  style: PanelStyle;
};

const hasSubmenuItems = (item: MenuItem) =>
  Array.isArray(item.items) && item.items.length > 0;

const isStackedMenuViewport = () =>
  window.innerWidth <= 479.98 ||
  (typeof window.matchMedia === "function" &&
    window.matchMedia(STACKED_MENU_QUERY).matches);

const BaseMenu: React.FC<BaseMenuProps> = (props: BaseMenuProps): JSX.Element => {
  const styleConfig = useBorealStyleConfig();
  const {
    items,
    children,
    trigger,
    open,
    defaultOpen = false,
    position,
    activation = trigger ? "click" : "contextmenu",
    onOpenChange,
    onPositionChange,
    closeOnSelect = true,
    focusFirstItemOnOpen = true,
    theme = styleConfig.defaultTheme,
    variant = styleConfig.defaultVariant,
    rounding = styleConfig.defaultRounding,
    shadow,
    state,
    className,
    targetClassName,
    triggerClassName,
    menuClassName,
    itemClassName,
    id,
    menuId,
    "aria-label": ariaLabel = "Context menu",
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "data-testid": dataTestId,
    testId = dataTestId ?? "menu",
    triggerProps,
    menuProps,
    onKeyDown,
    classMap,
    ...rest
  } = props;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [internalPosition, setInternalPosition] = useState<MenuPosition>(
    position ?? { x: 0, y: 0 },
  );
  const [openSubmenuPath, setOpenSubmenuPath] = useState<string | null>(null);
  const [panelLayouts, setPanelLayouts] = useState<Record<string, PanelLayout>>(
    {},
  );

  const wrapperRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();

  const isControlled = open !== undefined;
  const isOpen = open ?? uncontrolledOpen;
  const resolvedMenuId = menuId ?? `${generatedId}-menu`;
  const resolvedPosition = position ?? internalPosition;
  const resolvedPositionX = resolvedPosition.x;
  const resolvedPositionY = resolvedPosition.y;
  const hasCustomTriggerContent = React.isValidElement(trigger);

  const setOpenState = useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen);
      }

      if (!nextOpen) {
        setOpenSubmenuPath(null);
      }

      onOpenChange?.(nextOpen);
    },
    [isControlled, onOpenChange],
  );

  const setMenuPosition = useCallback(
    (nextPosition: MenuPosition) => {
      if (!position) {
        setInternalPosition(nextPosition);
      }

      onPositionChange?.(nextPosition);
    },
    [onPositionChange, position],
  );

  const openAt = useCallback(
    (nextPosition: MenuPosition) => {
      setMenuPosition(nextPosition);
      setOpenState(true);
    },
    [setMenuPosition, setOpenState],
  );

  const closeMenu = useCallback(() => {
    setOpenState(false);
    triggerRef.current?.focus();
  }, [setOpenState]);

  const getEnabledItemsInPanel = useCallback((panel?: HTMLElement | null) => {
    if (!panel) return [];

    return Array.from(
      panel.querySelectorAll<HTMLElement>('[data-menu-item="true"]'),
    ).filter((element) => {
      const ownerPanel = element.closest("[data-menu-panel]");
      return ownerPanel === panel && !isDisabledElement(element);
    });
  }, []);

  const focusItemInPanel = useCallback(
    (panel: HTMLElement | null, nextIndex: number) => {
      const enabledItems = getEnabledItemsInPanel(panel);
      if (enabledItems.length === 0) return;

      const resolvedIndex = getWrappedMenuIndex(
        nextIndex,
        enabledItems.length,
      );
      enabledItems[resolvedIndex]?.focus();
    },
    [getEnabledItemsInPanel],
  );

  const focusFirstItemInPanel = useCallback(
    (panel?: HTMLElement | null) => {
      getEnabledItemsInPanel(panel)[0]?.focus();
    },
    [getEnabledItemsInPanel],
  );

  const updatePanelLayouts = useCallback(() => {
    if (!isOpen || !menuRef.current) {
      setPanelLayouts({});
      return;
    }

    const viewport = readFloatingPanelViewport();
    const sizeLimits = getFloatingPanelSizeLimits(
      viewport,
      VIEWPORT_MARGIN,
    );
    const maxHeight = `${sizeLimits.maxHeight}px`;
    const maxWidth = `${sizeLimits.maxWidth}px`;
    const panels = [
      menuRef.current,
      ...Array.from(
        menuRef.current.querySelectorAll<HTMLElement>("[data-menu-panel]"),
      ),
    ];
    const nextLayouts: Record<string, PanelLayout> = {};

    panels.forEach((panel) => {
      const path = panel.dataset.menuPanelPath ?? ROOT_PANEL_PATH;
      const rect = panel.getBoundingClientRect();
      const style: PanelStyle = {
        "--menu-panel-max-height": maxHeight,
        "--menu-panel-max-width": maxWidth,
      };

      if (path === ROOT_PANEL_PATH) {
        const coordinates = clampFloatingPanelCoordinates({
          requested: { x: resolvedPositionX, y: resolvedPositionY },
          panelWidth: rect.width,
          panelHeight: rect.height,
          viewport,
          padding: VIEWPORT_MARGIN,
        });

        style.left = `${Math.round(coordinates.x)}px`;
        style.top = `${Math.round(coordinates.y)}px`;
        nextLayouts[path] = { style };
        return;
      }

      const wrapper = panel.closest<HTMLElement>(
        '[data-menu-item-wrapper="true"]',
      );
      const wrapperRect = wrapper?.getBoundingClientRect();
      const panelWidth = Math.max(rect.width, panel.offsetWidth, 160);
      const { placement, offsetY } = resolveNestedPanelLayout({
        panelRect: rect,
        anchorRect: wrapperRect,
        panelWidth,
        viewport,
        padding: VIEWPORT_MARGIN,
      });

      style["--menu-panel-offset-y"] = `${Math.round(offsetY)}px`;
      nextLayouts[path] = { placement, style };
    });

    setPanelLayouts(nextLayouts);
  }, [isOpen, resolvedPositionX, resolvedPositionY]);

  useFloatingPanelSync({
    open: isOpen,
    updatePosition: updatePanelLayouts,
  });

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePanelLayouts();
  }, [isOpen, items, openSubmenuPath, updatePanelLayouts]);

  useLayoutEffect(() => {
    if (
      !isOpen ||
      !openSubmenuPath ||
      !menuRef.current ||
      !isStackedMenuViewport()
    ) {
      return;
    }

    const scrollOpenedSubmenuIntoView = () => {
      const openedSubmenu = Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>("[data-menu-panel]") ??
          [],
      ).find((panel) => panel.dataset.menuPanelPath === openSubmenuPath);

      openedSubmenu?.scrollIntoView?.({ block: "nearest" });
    };

    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(scrollOpenedSubmenuIntoView);
    } else {
      window.setTimeout(scrollOpenedSubmenuIntoView);
    }
  }, [isOpen, openSubmenuPath]);

  useEffect(() => {
    if (!isOpen || !focusFirstItemOnOpen) return;
    focusFirstItemInPanel(menuRef.current);
  }, [focusFirstItemOnOpen, focusFirstItemInPanel, isOpen]);

  useOutsideInteraction({
    active: isOpen,
    insideRefs: [wrapperRef],
    onOutsideInteraction: closeMenu,
  });

  const menuClassNames = useMemo(
    () =>
      combineClassNames(
        classMap.menu,
        classMap[theme],
        state && classMap[state],
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
        rounding && classMap[`round${capitalize(rounding)}`],
        menuClassName,
        menuProps?.className,
      ),
    [
      classMap,
      variant,
      menuClassName,
      menuProps?.className,
      rounding,
      shadow,
      state,
      theme,
      styleConfig.defaultShadow,
    ],
  );

  const submenuClassNames = (isSubmenuOpen: boolean) =>
    combineClassNames(
      classMap.menu,
      classMap.submenu,
      isSubmenuOpen && classMap.submenuOpen,
      classMap[theme],
      state && classMap[state],
      (variant === "glass" || variant === "glassOutline") && classMap.glass,
      getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
      rounding && classMap[`round${capitalize(rounding)}`],
    );

  const rootPanelAttributes = panelLayouts[ROOT_PANEL_PATH];

  const handleContextMenu = (event: MouseEvent<HTMLDivElement>) => {
    rest.onContextMenu?.(event);

    if (
      event.defaultPrevented ||
      !["contextmenu", "both"].includes(activation)
    ) {
      return;
    }

    event.preventDefault();
    openAt({ x: event.clientX, y: event.clientY });
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    rest.onClick?.(event);

    if (event.defaultPrevented || !["click", "both"].includes(activation)) {
      return;
    }

    const eventTarget = event.target as Node;
    if (
      menuRef.current?.contains(eventTarget) ||
      triggerRef.current?.contains(eventTarget)
    ) {
      return;
    }

    const rect = targetRef.current?.getBoundingClientRect();
    openAt({
      x: rect?.left ?? event.clientX,
      y: rect?.bottom ?? event.clientY,
    });
  };

  const handleTriggerClick = (event: MouseEvent<HTMLElement>) => {
    triggerProps?.onClick?.(event as unknown as MouseEvent<HTMLButtonElement>);
    if (event.defaultPrevented) return;

    event.stopPropagation();
    const rect = triggerRef.current?.getBoundingClientRect();
    openAt({
      x: rect?.left ?? event.clientX,
      y: rect?.bottom ?? event.clientY,
    });
  };

  const setTriggerNode = useCallback(
    (node: HTMLElement | null) => {
      triggerRef.current = node;

      if (!hasCustomTriggerContent) return;

      const triggerElement = trigger as React.ReactElement<{
        ref?: React.Ref<HTMLElement>;
      }>;
      const triggerElementRef = triggerElement.props.ref;

      if (typeof triggerElementRef === "function") {
        triggerElementRef(node);
      } else if (triggerElementRef && "current" in triggerElementRef) {
        triggerElementRef.current = node;
      }
    },
    [hasCustomTriggerContent, trigger],
  );

  const renderTrigger = () => {
    if (!trigger) return null;

    if (hasCustomTriggerContent) {
      const triggerElement = trigger as React.ReactElement<
        {
          className?: string;
          onClick?: (event: MouseEvent<HTMLElement>) => void;
          ref?: React.Ref<HTMLElement>;
        } & Record<string, unknown>
      >;

      return React.cloneElement(triggerElement, {
        ref: setTriggerNode,
        className: combineClassNames(
          triggerElement.props.className,
          triggerClassName,
          triggerProps?.className,
        ),
        "aria-haspopup": "menu",
        "aria-expanded": isOpen,
        "aria-controls": resolvedMenuId,
        "data-testid": `${testId}-trigger`,
        onClick: (event: MouseEvent<HTMLElement>) => {
          triggerElement.props.onClick?.(event);
          if (event.defaultPrevented) return;

          handleTriggerClick(event);
        },
      });
    }

    return (
      <button
        {...triggerProps}
        ref={setTriggerNode}
        type={triggerProps?.type ?? "button"}
        className={combineClassNames(
          classMap.trigger,
          classMap.triggerPlain,
          triggerClassName,
          triggerProps?.className,
        )}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={resolvedMenuId}
        data-testid={`${testId}-trigger`}
        onClick={(event) => handleTriggerClick(event)}
      >
        {trigger}
      </button>
    );
  };

  const handleItemSelect = (
    event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>,
    item: MenuItem,
  ) => {
    event.stopPropagation();

    if (item.disabled || hasSubmenuItems(item)) return;

    item.onSelect?.(event);
    item.onClick?.();

    if (!event.defaultPrevented && closeOnSelect) {
      closeMenu();
    }
  };

  const focusSubmenuPanel = (submenuId: string) => {
    const focusPanel = () => {
      const panel = document.getElementById(submenuId);
      if (panel instanceof HTMLElement) {
        focusFirstItemInPanel(panel);
      }
    };

    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(focusPanel);
    } else {
      window.setTimeout(focusPanel);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;

    if (
      !isOpen &&
      (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))
    ) {
      event.preventDefault();
      const rect = targetRef.current?.getBoundingClientRect();
      openAt({
        x: rect?.left ?? VIEWPORT_MARGIN,
        y: rect?.bottom ?? VIEWPORT_MARGIN,
      });
      return;
    }

    if (!isOpen) return;

    const activeElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const currentPanel =
      (activeElement?.closest("[data-menu-panel]") as HTMLElement | null) ??
      menuRef.current;
    const enabledItems = getEnabledItemsInPanel(currentPanel);
    const currentIndex = activeElement
      ? enabledItems.indexOf(activeElement)
      : -1;
    const panelPath = currentPanel?.dataset.menuPanelPath;
    const submenuPath = activeElement?.dataset.menuItemPath;
    const submenuId = activeElement?.getAttribute("aria-controls");
    const activeItem =
      activeElement?.dataset.menuItem === "true" ? activeElement : null;
    const intent = resolveMenuNavigationIntent({
      key: event.key,
      currentIndex,
      itemCount: enabledItems.length,
      activeHasSubmenu:
        activeElement?.dataset.menuHasSubmenu === "true" &&
        Boolean(submenuPath && submenuId),
      activeItemAvailable: Boolean(
        activeItem && !isDisabledElement(activeItem),
      ),
      isSubmenuPanel: Boolean(panelPath && panelPath !== ROOT_PANEL_PATH),
    });

    switch (intent.type) {
      case "dismiss":
        event.preventDefault();
        closeMenu();
        return;
      case "tab-dismiss":
        closeMenu();
        return;
      case "focus":
        event.preventDefault();
        focusItemInPanel(currentPanel, intent.index);
        return;
      case "open-submenu":
        event.preventDefault();
        setOpenSubmenuPath(submenuPath!);
        focusSubmenuPanel(submenuId!);
        return;
      case "close-submenu": {
        event.preventDefault();
        const closingPanelPath = panelPath!;
        const parentPath = getParentPath(closingPanelPath);
        setOpenSubmenuPath(parentPath);
        const parentTrigger = wrapperRef.current?.querySelector<HTMLElement>(
          `[data-menu-item-path="${closingPanelPath}"][data-menu-item="true"]`,
        );
        parentTrigger?.focus();
        return;
      }
      case "activate":
        event.preventDefault();
        activeItem!.click();
        return;
      case "none":
        return;
    }
  };

  const renderItemContent = (item: MenuItem, hasSubmenu: boolean) => (
    <>
      <span className={classMap.itemContent}>
        {item.icon && (
          <span className={classMap.icon} aria-hidden="true">
            {item.icon}
          </span>
        )}
        {item.label && <span className={classMap.label}>{item.label}</span>}
      </span>
      {item.shortcut && (
        <span className={classMap.shortcut} aria-hidden="true">
          {item.shortcut}
        </span>
      )}
      {hasSubmenu && (
        <span className={classMap.submenuIndicator} aria-hidden="true">
          {">"}
        </span>
      )}
    </>
  );

  const renderMenuItems = (
    menuItems: MenuItem[],
    parentPath = "",
  ): React.ReactNode =>
    menuItems.map((item, index) => {
      const itemPath = getItemPath(parentPath, index);
      const itemType = item.type ?? "item";
      const itemTestId = item["data-testid"] ?? item.testId;

      if (itemType === "separator") {
        return (
          <div
            key={item.id ?? itemPath}
            role="separator"
            className={classMap.separator}
            data-testid={itemTestId ?? `${testId}-${itemPath}-separator`}
          />
        );
      }

      if (itemType === "label") {
        return (
          <div
            key={item.id ?? itemPath}
            role="none"
            className={combineClassNames(classMap.sectionLabel, item.className)}
            data-testid={itemTestId ?? `${testId}-${itemPath}-label`}
          >
            {item.label}
          </div>
        );
      }

      const hasSubmenu = hasSubmenuItems(item);
      const submenuOpen = hasSubmenu && isPathOpen(openSubmenuPath, itemPath);
      const submenuId =
        item.submenuId ?? `${resolvedMenuId}-${itemPath}-submenu`;
      const role = item.role ?? "menuitem";
      const openSubmenu = (preserveDescendant = true) => {
        if (hasSubmenu && !item.disabled) {
          setOpenSubmenuPath((currentPath) =>
            preserveDescendant &&
            currentPath &&
            isPathOpen(currentPath, itemPath)
              ? currentPath
              : itemPath,
          );
        }
      };
      const openDirectSubmenu = () => openSubmenu(false);
      const closeChildSubmenus = () => {
        if (isStackedMenuViewport()) return;
        if (hasSubmenu) return;

        setOpenSubmenuPath((currentPath) => {
          if (!currentPath) return currentPath;
          if (!parentPath) return null;

          return isPathOpen(currentPath, parentPath) ? parentPath : currentPath;
        });
      };
      const handleDirectItemHover = () => {
        if (isStackedMenuViewport()) return;

        if (hasSubmenu) {
          openSubmenu();
          return;
        }

        closeChildSubmenus();
      };
      const handleSubmenuTriggerEnter = () => {
        if (isStackedMenuViewport()) return;
        openSubmenu();
      };
      const handleSubmenuTriggerOver = () => {
        if (isStackedMenuViewport()) return;
        openDirectSubmenu();
      };
      const handleDirectItemFocus = () => {
        if (!hasSubmenu) closeChildSubmenus();
      };
      const handleSubmenuTriggerFocus = () => undefined;
      const handleSubmenuWrapperOver = (
        event:
          | React.MouseEvent<HTMLDivElement>
          | React.PointerEvent<HTMLDivElement>,
      ) => {
        if (isStackedMenuViewport()) return;

        const target = event.target as HTMLElement;
        const currentPanel = event.currentTarget.closest("[data-menu-panel]");
        const targetPanel = target.closest("[data-menu-panel]");
        const targetWrapper = target.closest('[data-menu-item-wrapper="true"]');

        if (targetPanel && targetPanel !== currentPanel) return;
        if (targetWrapper !== event.currentTarget) return;

        if (hasSubmenu) {
          openDirectSubmenu();
        } else {
          closeChildSubmenus();
        }
      };
      const commonProps = {
        id: item.id,
        className: combineClassNames(
          classMap.item,
          item.destructive && classMap.destructive,
          item.inset && classMap.inset,
          hasSubmenu && classMap.submenuTrigger,
          item.disabled && classMap.disabled,
          itemClassName,
          item.className,
        ),
        role,
        title: item.title,
        "aria-label": item["aria-label"],
        "aria-describedby": item["aria-describedby"],
        "aria-current": item["aria-current"],
        "aria-disabled": item.disabled || undefined,
        "aria-checked":
          role === "menuitemcheckbox" || role === "menuitemradio"
            ? item.checked
            : undefined,
        "aria-haspopup": hasSubmenu ? ("menu" as const) : undefined,
        "aria-expanded": hasSubmenu ? submenuOpen : undefined,
        "aria-controls": hasSubmenu ? submenuId : undefined,
        "data-menu-item": "true",
        "data-menu-item-path": itemPath,
        "data-menu-has-submenu": hasSubmenu ? "true" : undefined,
        "data-testid": itemTestId,
      };
      const safeItemHref = sanitizeNavigationHref(item.href);

      return (
        <div
          key={item.id ?? itemPath}
          className={combineClassNames(
            classMap.itemWrapper,
            hasSubmenu && classMap.hasSubmenu,
          )}
          role="presentation"
          data-menu-item-wrapper="true"
          data-menu-item-path={itemPath}
          onPointerEnter={handleDirectItemHover}
          onPointerOver={handleSubmenuWrapperOver}
          onMouseEnter={handleDirectItemHover}
          onMouseOver={handleSubmenuWrapperOver}
          onFocus={handleDirectItemFocus}
        >
          {hasSubmenu ? (
            <button
              type="button"
              disabled={item.disabled}
              {...commonProps}
              onPointerEnter={handleSubmenuTriggerEnter}
              onPointerOver={handleSubmenuTriggerOver}
              onMouseEnter={handleSubmenuTriggerEnter}
              onMouseOver={handleSubmenuTriggerOver}
              onFocus={handleSubmenuTriggerFocus}
              onClick={(event) => {
                event.stopPropagation();
                openDirectSubmenu();
              }}
            >
              {renderItemContent(item, true)}
            </button>
          ) : safeItemHref ? (
            <a
              href={item.disabled ? undefined : safeItemHref}
              target={item.disabled ? undefined : item.target}
              rel={mergeSafeRel(item.target, item.rel)}
              {...commonProps}
              onFocus={closeChildSubmenus}
              onClick={(event) => {
                event.stopPropagation();
                if (item.disabled) {
                  event.preventDefault();
                  return;
                }
                handleItemSelect(event, item);
              }}
            >
              {renderItemContent(item, false)}
            </a>
          ) : (
            <button
              type="button"
              disabled={item.disabled}
              {...commonProps}
              onFocus={closeChildSubmenus}
              onClick={(event) => handleItemSelect(event, item)}
            >
              {renderItemContent(item, false)}
            </button>
          )}

          {hasSubmenu && submenuOpen && (
            <div
              id={submenuId}
              role="menu"
              aria-label={
                item.submenuAriaLabel ??
                (typeof item.label === "string" ? item.label : undefined)
              }
              className={submenuClassNames(submenuOpen)}
              data-menu-panel="true"
              data-menu-panel-path={itemPath}
              data-placement={panelLayouts[itemPath]?.placement}
              data-testid={
                itemTestId
                  ? `${itemTestId}-submenu`
                  : `${testId}-${itemPath}-submenu`
              }
              style={panelLayouts[itemPath]?.style}
            >
              {renderMenuItems(item.items ?? [], itemPath)}
            </div>
          )}
        </div>
      );
    });

  return (
    <div
      {...rest}
      id={id}
      ref={wrapperRef}
      className={combineClassNames(classMap.wrapper, className)}
      role="presentation"
      data-testid={testId}
      onContextMenu={handleContextMenu}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {renderTrigger()}

      {children && (
        <div
          ref={targetRef}
          className={combineClassNames(classMap.target, targetClassName)}
          role={activation === "manual" ? undefined : "button"}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={activation === "manual" ? undefined : 0}
          data-testid={`${testId}-target`}
        >
          {children}
        </div>
      )}

      {isOpen && (
        <div
          {...menuProps}
          id={resolvedMenuId}
          ref={menuRef}
          role="menu"
          aria-label={ariaLabelledBy ? undefined : ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          className={menuClassNames}
          data-menu-panel="true"
          data-menu-panel-path={ROOT_PANEL_PATH}
          data-testid={`${testId}-menu`}
          style={{
            ...rootPanelAttributes?.style,
            ...menuProps?.style,
          }}
        >
          {renderMenuItems(items)}
        </div>
      )}
    </div>
  );
};

BaseMenu.displayName = "BaseMenu";
export default BaseMenu;
