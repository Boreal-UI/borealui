import {
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useCallback,
  useRef,
  useState,
  KeyboardEvent,
  UIEvent,
  CSSProperties,
  Fragment,
} from "react";
import { combineClassNames } from "../../utils/classNames";
import { DataTableBaseProps, Column } from "./DataTable.types";
import { capitalize } from "../../utils/capitalize";
import { getShadowClassName } from "../../config/boreal-style-config";
import {
  filterRows,
  findDuplicateRowKeys,
  paginateRows,
  resolvePagination,
  resolveRows,
  sortRows,
} from "./dataTableRows";
import { clampVirtualScrollTop, resolveVirtualWindow } from "./dataTableVirtualization";
import { useBorealStyleConfig } from "../../config/BorealStyleProvider";

const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const parsePixelWidth = (value: string | undefined, fallback = 160): number => {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const interactiveSelector = [
  "a[href]", "button", "input", "select", "textarea", "label", "summary",
  "iframe", "object", "embed", "audio[controls]", "video[controls]",
  '[contenteditable]:not([contenteditable="false"])', "[tabindex]",
  ...[
    "button", "link", "checkbox", "radio", "switch", "textbox", "searchbox",
    "combobox", "listbox", "slider", "spinbutton", "menuitem",
    "menuitemcheckbox", "menuitemradio", "option", "treeitem", "tab",
  ].map((role) => `[role="${role}"]`),
].join(",");

const isNestedInteractive = (target: EventTarget, row: HTMLTableRowElement) => {
  if (!(target instanceof Element) || target === row) return false;
  // Match ancestors too: icons/spans inside controls are interactive targets.
  // A row's own tabIndex must not turn ordinary cell content into a control.
  const interactive = target.closest(interactiveSelector);
  return Boolean(interactive && interactive !== row && row.contains(interactive));
};

function DataTableBase<T extends object>(props: DataTableBaseProps<T>) {
  const styleConfig = useBorealStyleConfig();
  const {
    columns,
    data,
    onRowClick,
    scrollRegionProps,
    selectableRows = false,
    selectedRowKeys,
    defaultSelectedRowKeys = [],
    onSelectionChange,
    selectAllAriaLabel = "Select all rows",
    getRowSelectAriaLabel,
    filterable = false,
    filterValue,
    defaultFilterValue,
    onFilterChange,
    filterPlaceholder = "Filter table",
    filterAriaLabel = "Filter table rows",
    toolbarTitle,
    toolbarActions,
    bulkActions,
    toolbarClassName,
    filterInputClassName,
    bulkToolbarClassName,
    paginationClassName,
    columnMenuClassName,
    classMap,
    theme = styleConfig.defaultTheme,
    rounding = styleConfig.defaultRounding,
    shadow,
    state,
    variant = styleConfig.defaultVariant,
    className,
    tableClassName,
    minWidth,
    tableLayout = "auto",
    theadClassName,
    tbodyClassName,
    rowClassName,
    cellClassName,
    striped = true,
    wrapCells = false,
    defaultSortKey,
    defaultSortOrder = "asc",
    serverSort = false,
    onSortChange,
    rowKey,
    caption = "Data table",
    hideCaption = true,
    getSortAriaLabel,
    getSortAnnouncement,
    getRowAriaLabel,
    getRowAriaDescription,
    emptyMessage = "No data available",
    loading = false,
    loadingMessage = "Loading data",
    colCount,
    rowCount,
    pagination = false,
    currentPage,
    defaultPage = 1,
    itemsPerPage = 10,
    totalItems,
    serverPagination = false,
    onPageChange,
    columnVisibility = false,
    visibleColumnKeys,
    defaultVisibleColumnKeys,
    onColumnVisibilityChange,
    columnReorder = false,
    columnOrder,
    defaultColumnOrder,
    onColumnOrderChange,
    columnResize = false,
    columnWidths,
    defaultColumnWidths = {},
    onColumnWidthsChange,
    columnPinning = false,
    pinnedColumnKeys,
    defaultPinnedColumnKeys = [],
    onPinnedColumnKeysChange,
    renderExpandedRow,
    expandedRowKeys,
    defaultExpandedRowKeys = [],
    onExpandedRowsChange,
    onCellEdit,
    virtualized = false,
    virtualRowHeight = 48,
    virtualViewportHeight = 360,
    virtualOverscan = 4,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "data-testid": dataTestId,
    testId = dataTestId ?? "data-table",
  } = props;
  const generatedId = useId();
  const [sortKey, setSortKey] = useState<keyof T | undefined>(defaultSortKey);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(defaultSortOrder);
  const [sortAnnouncement, setSortAnnouncement] = useState("");
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<
    Array<string | number>
  >(defaultSelectedRowKeys);
  const [internalFilter, setInternalFilter] = useState(
    defaultFilterValue ?? "",
  );
  const [internalPage, setInternalPage] = useState(defaultPage);
  const [internalVisibleColumnKeys, setInternalVisibleColumnKeys] = useState<
    Array<keyof T>
  >(defaultVisibleColumnKeys ?? columns.map((column) => column.key));
  const [internalColumnOrder, setInternalColumnOrder] = useState<
    Array<keyof T>
  >(defaultColumnOrder ?? columns.map((column) => column.key));
  const [internalColumnWidths, setInternalColumnWidths] =
    useState<Partial<Record<keyof T, string>>>(defaultColumnWidths);
  const [internalPinnedColumnKeys, setInternalPinnedColumnKeys] = useState<
    Array<keyof T>
  >(defaultPinnedColumnKeys);
  const [internalExpandedRowKeys, setInternalExpandedRowKeys] = useState<
    Array<string | number>
  >(defaultExpandedRowKeys);
  const [editingCell, setEditingCell] = useState<{
    rowKey: string | number;
    columnKey: keyof T;
  } | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const previousVirtualScopeRef = useRef({ filter: "", page: 1, size: itemsPerPage });
  const scrollFrameRef = useRef<number | null>(null);
  const pendingScrollTopRef = useRef(0);
  const previousDataRef = useRef(data);
  const warnedMissingRowKeyRef = useRef(false);
  const warnedDuplicateRowKeyRef = useRef(false);

  const captionId = `${generatedId}-caption`;
  const liveRegionId = `${generatedId}-live-region`;

  const computedAriaDescribedBy = [
    ariaDescribedBy,
    caption ? captionId : undefined,
    liveRegionId,
  ]
    .filter(Boolean)
    .join(" ");

  const selectedKeys = selectedRowKeys ?? internalSelectedKeys;
  const filterQuery = filterValue ?? internalFilter;
  const page = currentPage ?? internalPage;
  const resolvedVisibleColumnKeys =
    visibleColumnKeys ?? internalVisibleColumnKeys;
  const resolvedColumnOrder = columnOrder ?? internalColumnOrder;
  const resolvedColumnWidths = columnWidths ?? internalColumnWidths;
  const resolvedPinnedColumnKeys = pinnedColumnKeys ?? internalPinnedColumnKeys;
  const resolvedExpandedRowKeys = expandedRowKeys ?? internalExpandedRowKeys;
  const selectedKeySet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const pinnedColumnKeySet = useMemo(
    () => new Set(resolvedPinnedColumnKeys),
    [resolvedPinnedColumnKeys],
  );
  const expandedRowKeySet = useMemo(
    () => new Set(resolvedExpandedRowKeys),
    [resolvedExpandedRowKeys],
  );

  const resolvedSourceData = useMemo(
    () => resolveRows(data, rowKey),
    [data, rowKey],
  );

  const duplicateRowKeys = useMemo(() => {
    if (!rowKey) return [];

    return findDuplicateRowKeys(resolvedSourceData);
  }, [resolvedSourceData, rowKey]);

  const hasIdentitySensitiveFeatures =
    selectableRows ||
    Boolean(bulkActions) ||
    Boolean(renderExpandedRow) ||
    Boolean(onCellEdit) ||
    columns.some((column) => column.editable) ||
    selectedRowKeys !== undefined ||
    defaultSelectedRowKeys.length > 0 ||
    expandedRowKeys !== undefined ||
    defaultExpandedRowKeys.length > 0;

  useEffect(() => {
    if (
      process.env.NODE_ENV === "development" &&
      !rowKey &&
      hasIdentitySensitiveFeatures &&
      !warnedMissingRowKeyRef.current
    ) {
      warnedMissingRowKeyRef.current = true;
      console.warn(
        "Boreal UI DataTable: stateful row features are being used without rowKey. Provide a stable, unique rowKey to preserve row identity across data replacement and server pagination.",
      );
    }
  }, [hasIdentitySensitiveFeatures, rowKey]);

  useEffect(() => {
    if (
      process.env.NODE_ENV === "development" &&
      duplicateRowKeys.length > 0 &&
      !warnedDuplicateRowKeyRef.current
    ) {
      warnedDuplicateRowKeyRef.current = true;
      console.warn(
        `Boreal UI DataTable: rowKey returned duplicate values (${duplicateRowKeys.join(
          ", ",
        )}). Row keys must be unique for reliable row state.`,
      );
    }
  }, [duplicateRowKeys]);

  useEffect(() => {
    const previousData = previousDataRef.current;
    previousDataRef.current = data;

    if (rowKey || previousData === data) return;

    const preservesSourceRecords =
      previousData.length === data.length &&
      previousData.every((row, index) => row === data[index]);

    if (!preservesSourceRecords) {
      if (selectedRowKeys === undefined) setInternalSelectedKeys([]);
      if (expandedRowKeys === undefined) setInternalExpandedRowKeys([]);
      setEditingCell(null);
    }
  }, [data, expandedRowKeys, rowKey, selectedRowKeys]);

  const orderedColumns = useMemo(() => {
    const byKey = new Map(columns.map((column) => [column.key, column]));
    const orderedKeySet = new Set(resolvedColumnOrder);
    const visibleKeySet = new Set(resolvedVisibleColumnKeys);
    const ordered = resolvedColumnOrder
      .map((key) => byKey.get(key))
      .filter((column): column is Column<T> => Boolean(column));
    const missing = columns.filter((column) => !orderedKeySet.has(column.key));
    const nextColumns = [...ordered, ...missing];

    if (!columnVisibility) return nextColumns;
    return nextColumns.filter((column) => visibleKeySet.has(column.key));
  }, [
    columns,
    columnVisibility,
    resolvedColumnOrder,
    resolvedVisibleColumnKeys,
  ]);

  const visibleColumns = useMemo(() => {
    const pinnedColumns = orderedColumns.filter((column) =>
      pinnedColumnKeySet.has(column.key),
    );

    return [
      ...pinnedColumns,
      ...orderedColumns.filter((column) => !pinnedColumnKeySet.has(column.key)),
    ];
  }, [orderedColumns, pinnedColumnKeySet]);

  const columnStyles = useMemo<CSSProperties[]>(() => {
    let pinnedOffset = selectableRows ? 48 : renderExpandedRow ? 48 : 0;

    return visibleColumns.map((column) => {
      const isPinned = pinnedColumnKeySet.has(column.key);
      const style: CSSProperties = {
        width: resolvedColumnWidths[column.key] ?? column.width,
        minWidth: column.minWidth,
        maxWidth: column.maxWidth,
        left: isPinned ? pinnedOffset : undefined,
      };

      if (isPinned) {
        pinnedOffset += parsePixelWidth(
          resolvedColumnWidths[column.key] ?? column.width ?? column.minWidth,
          160,
        );
      }

      return style;
    });
  }, [
    pinnedColumnKeySet,
    renderExpandedRow,
    resolvedColumnWidths,
    selectableRows,
    visibleColumns,
  ]);

  const filteredData = useMemo(
    () => filterRows(resolvedSourceData, columns, filterable, filterQuery),
    [columns, filterable, filterQuery, resolvedSourceData],
  );

  const sortedData = useMemo(
    () => sortRows(filteredData, sortKey, sortOrder, serverSort),
    [filteredData, sortKey, sortOrder, serverSort],
  );

  const totalRows = totalItems ?? sortedData.length;
  const { perPage, pageCount, clampedPage, pageOffset } = resolvePagination(
    totalRows,
    itemsPerPage,
    page,
  );

  const paginatedData = useMemo(
    () =>
      paginateRows(
        sortedData,
        pagination,
        serverPagination,
        pageOffset,
        perPage,
      ),
    [pageOffset, pagination, perPage, serverPagination, sortedData],
  );

  const {
    startIndex: virtualStartIndex,
    endIndex: virtualEndIndex,
    topSpacer: virtualTopSpacer,
    bottomSpacer: virtualBottomSpacer,
  } = resolveVirtualWindow(
    paginatedData.length,
    virtualized,
    scrollTop,
    virtualRowHeight,
    virtualViewportHeight,
    virtualOverscan,
  );
  const renderedData = virtualized
    ? paginatedData.slice(virtualStartIndex, virtualEndIndex)
    : paginatedData;

  useClientLayoutEffect(() => {
    const previous = previousVirtualScopeRef.current;
    previousVirtualScopeRef.current = { filter: filterQuery, page: clampedPage, size: perPage };
    const viewport = viewportRef.current;
    if (!virtualized || !viewport) return;
    const reset = previous.filter !== filterQuery || previous.page !== clampedPage || previous.size !== perPage;
    const next = reset ? 0 : clampVirtualScrollTop(paginatedData.length, viewport.scrollTop, virtualRowHeight, virtualViewportHeight);
    if (scrollFrameRef.current !== null) {
      window.cancelAnimationFrame(scrollFrameRef.current);
      scrollFrameRef.current = null;
    }
    viewport.scrollTop = next;
    pendingScrollTopRef.current = next;
    setScrollTop(next);
  }, [clampedPage, filterQuery, paginatedData.length, perPage, virtualRowHeight, virtualViewportHeight, virtualized]);

  const selectedRows = useMemo(
    () =>
      !bulkActions || selectedKeySet.size === 0
        ? []
        : sortedData
            .filter(({ key }) => selectedKeySet.has(key))
            .map(({ row }) => row),
    [bulkActions, selectedKeySet, sortedData],
  );

  const updateSelection = (nextKeys: Array<string | number>) => {
    if (!selectedRowKeys) {
      setInternalSelectedKeys(nextKeys);
    }

    const nextKeySet = new Set(nextKeys);
    const nextRows = sortedData
      .filter(({ key }) => nextKeySet.has(key))
      .map(({ row }) => row);
    onSelectionChange?.(nextKeys, nextRows);
  };

  const handleFilterChange = (value: string) => {
    if (filterValue === undefined) {
      setInternalFilter(value);
      setInternalPage(1);
    }
    onFilterChange?.(value);
  };

  const goToPage = (nextPage: number) => {
    const next = Math.min(Math.max(1, nextPage), pageCount);
    if (currentPage === undefined) {
      setInternalPage(next);
    }
    onPageChange?.(next, {
      page: next,
      itemsPerPage: perPage,
      offset: (next - 1) * perPage,
      pageCount,
    });
  };

  const allVisibleKeys = selectableRows
    ? paginatedData.map(({ key }) => key)
    : [];
  const allVisibleKeySet = new Set(allVisibleKeys);
  const allVisibleSelected =
    allVisibleKeys.length > 0 &&
    allVisibleKeys.every((key) => selectedKeySet.has(key));
  const someVisibleSelected = !allVisibleSelected && allVisibleKeys.some(key => selectedKeySet.has(key));
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someVisibleSelected;
  }, [someVisibleSelected]);

  const toggleAllRows = () => {
    if (allVisibleSelected) {
      updateSelection(selectedKeys.filter((key) => !allVisibleKeySet.has(key)));
      return;
    }

    updateSelection(Array.from(new Set([...selectedKeys, ...allVisibleKeys])));
  };

  const toggleRow = (key: string | number) => {
    updateSelection(
      selectedKeySet.has(key)
        ? selectedKeys.filter((selectedKey) => selectedKey !== key)
        : [...selectedKeys, key],
    );
  };

  const toggleExpandedRow = (key: string | number) => {
    const nextKeys = expandedRowKeySet.has(key)
      ? resolvedExpandedRowKeys.filter((expandedKey) => expandedKey !== key)
      : [...resolvedExpandedRowKeys, key];
    const nextKeySet = new Set(nextKeys);

    if (!expandedRowKeys) setInternalExpandedRowKeys(nextKeys);
    onExpandedRowsChange?.(
      nextKeys,
      sortedData
        .filter(({ key: candidateKey }) => nextKeySet.has(candidateKey))
        .map(({ row }) => row),
    );
  };

  const announceSortChange = useCallback(
    (column: Column<T>, nextOrder: "asc" | "desc"): void => {
      const message = getSortAnnouncement
        ? getSortAnnouncement(column, nextOrder)
        : `${column.label} sorted ${nextOrder === "asc" ? "ascending" : "descending"}`;

      setSortAnnouncement(message);
    },
    [getSortAnnouncement],
  );

  const handleSort = (column: Column<T>): void => {
    const nextOrder =
      column.key === sortKey && sortOrder === "asc" ? "desc" : "asc";

    setSortKey(column.key);
    setSortOrder(nextOrder);
    announceSortChange(column, nextOrder);

    if (serverSort && onSortChange) {
      onSortChange(column.key, nextOrder);
    }
  };

  const handleSortKeyDown =
    (column: Column<T>) =>
    (e: KeyboardEvent<HTMLButtonElement>): void => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSort(column);
      }
    };

  const handleRowKeyDown =
    (row: T) =>
    (e: KeyboardEvent<HTMLTableRowElement>): void => {
      if (!onRowClick || e.defaultPrevented || e.target !== e.currentTarget) return;

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onRowClick(row);
      }
    };

  const updateColumnOrder = (nextOrder: Array<keyof T>) => {
    if (!columnOrder) setInternalColumnOrder(nextOrder);
    onColumnOrderChange?.(nextOrder);
  };

  const moveColumn = (columnKey: keyof T, direction: -1 | 1) => {
    const currentOrder = visibleColumns.map((column) => column.key);
    const index = currentOrder.indexOf(columnKey);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= currentOrder.length) return;

    const nextVisibleOrder = [...currentOrder];
    [nextVisibleOrder[index], nextVisibleOrder[nextIndex]] = [
      nextVisibleOrder[nextIndex],
      nextVisibleOrder[index],
    ];
    const nextVisibleKeySet = new Set(nextVisibleOrder);
    const hiddenKeys = columns
      .map((column) => column.key)
      .filter((key) => !nextVisibleKeySet.has(key));

    updateColumnOrder([...nextVisibleOrder, ...hiddenKeys]);
  };

  const updateVisibleColumns = (key: keyof T, checked: boolean) => {
    const nextKeys = checked
      ? [...resolvedVisibleColumnKeys, key]
      : resolvedVisibleColumnKeys.filter((columnKey) => columnKey !== key);

    if (!visibleColumnKeys) setInternalVisibleColumnKeys(nextKeys);
    onColumnVisibilityChange?.(nextKeys);
  };

  const resizeColumn = (column: Column<T>, delta: number) => {
    const currentWidth =
      resolvedColumnWidths[column.key] ?? column.width ?? column.minWidth;
    const nextWidth = `${Math.max(64, parsePixelWidth(currentWidth) + delta)}px`;
    const nextWidths = { ...resolvedColumnWidths, [column.key]: nextWidth };

    if (!columnWidths) setInternalColumnWidths(nextWidths);
    onColumnWidthsChange?.(nextWidths);
  };

  const togglePinnedColumn = (key: keyof T) => {
    const nextKeys = resolvedPinnedColumnKeys.includes(key)
      ? resolvedPinnedColumnKeys.filter((columnKey) => columnKey !== key)
      : [...resolvedPinnedColumnKeys, key];

    if (!pinnedColumnKeys) setInternalPinnedColumnKeys(nextKeys);
    onPinnedColumnKeysChange?.(nextKeys);
  };

  const handleVirtualScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    pendingScrollTopRef.current = event.currentTarget.scrollTop;

    if (scrollFrameRef.current !== null) return;

    if (typeof window === "undefined" || !window.requestAnimationFrame) {
      setScrollTop(pendingScrollTopRef.current);
      return;
    }

    scrollFrameRef.current = window.requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      setScrollTop(pendingScrollTopRef.current);
    });
  }, []);

  useEffect(
    () => () => {
      if (scrollFrameRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(scrollFrameRef.current);
      }
    },
    [],
  );

  const getRowClassName = (row: T, index: number): string | undefined => {
    if (typeof rowClassName === "function") {
      return rowClassName(row, index);
    }

    return rowClassName;
  };

  const getCellClassName = (
    value: unknown,
    row: T,
    column: Column<T>,
    rowIndex: number,
  ): string | undefined => {
    return cellClassName?.(value, row, column, rowIndex);
  };

  const getHeaderScope = (column: Column<T>): "col" | "colgroup" =>
    column.scope ?? "col";

  const getHeaderId = (column: Column<T>): string =>
    column.id ?? `${generatedId}-header-${String(column.key)}`;

  const getColumnAriaLabel = (
    column: Column<T>,
    isActive: boolean,
  ): string | undefined => {
    if (!column.sortable) {
      return column.srLabel;
    }

    if (getSortAriaLabel) {
      return getSortAriaLabel(column, sortOrder, isActive);
    }

    const baseLabel = column.srLabel ?? column.label;

    if (isActive) {
      return `${baseLabel}, sorted ${sortOrder === "asc" ? "ascending" : "descending"}. Activate to sort ${sortOrder === "asc" ? "descending" : "ascending"}.`;
    }

    return `${baseLabel}. Activate to sort ascending.`;
  };

  const renderCellContent = (row: T, column: Column<T>): React.ReactNode => {
    const value = row[column.key];

    if (column.render) {
      return column.render(value, row);
    }

    if (typeof value === "object" && value !== null) {
      return JSON.stringify(value);
    }

    return String(value ?? "");
  };

  const commitCellEdit = (
    row: T,
    rowIndex: number,
    resolvedRowKey: string | number,
    column: Column<T>,
    value: unknown,
  ) => {
    onCellEdit?.(value, {
      row,
      rowIndex,
      column,
      rowKey: resolvedRowKey,
    });
    setEditingCell(null);
  };

  useEffect(() => {
    if (!sortKey) {
      setSortAnnouncement("");
      return;
    }

    const activeColumn = columns.find((column) => column.key === sortKey);
    if (!activeColumn) return;

    announceSortChange(activeColumn, sortOrder);
  }, [announceSortChange, columns, sortKey, sortOrder]);

  useEffect(() => {
    if (page > pageCount && currentPage === undefined) {
      setInternalPage(pageCount);
    }
  }, [currentPage, page, pageCount]);

  const tableClass = useMemo(
    () =>
      combineClassNames(
        classMap.table,
        classMap[theme],
        state && classMap[state],
        (variant === "outline" || variant === "glassOutline") &&
          classMap.outline,
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        tableClassName,
      ),
    [classMap, theme, state, variant, tableClassName],
  );

  const wrapperClass = useMemo(
    () =>
      combineClassNames(
        classMap.wrapper,
        classMap[theme],
        state && classMap[state],
        (variant === "glass" || variant === "glassOutline") && classMap.glass,
        getShadowClassName(classMap, theme, shadow, styleConfig.defaultShadow),
        rounding && classMap[`round${capitalize(rounding)}`],
        striped && classMap.striped,
        virtualized && classMap.virtualized,
        className,
      ),
    [
      classMap,
      theme,
      state,
      variant,
      shadow,
      rounding,
      striped,
      virtualized,
      className,
      styleConfig.defaultShadow,
    ],
  );

  const controlColumnCount =
    (selectableRows ? 1 : 0) + (renderExpandedRow ? 1 : 0);
  const colSpan = visibleColumns.length + controlColumnCount;
  const hasToolbar =
    toolbarTitle ||
    toolbarActions ||
    filterable ||
    columnVisibility ||
    bulkActions;

  const renderPagination = () => {
    if (!pagination) return null;

    return (
      <nav
        className={combineClassNames(classMap.pagination, paginationClassName)}
        aria-label="Table pagination"
        data-testid={`${testId}-pagination`}
      >
        <button
          type="button"
          className={classMap.paginationButton}
          disabled={clampedPage <= 1}
          onClick={() => goToPage(clampedPage - 1)}
          data-testid={`${testId}-pagination-prev`}
        >
          Previous
        </button>
        <span
          className={classMap.paginationStatus}
          aria-live="polite"
          data-testid={`${testId}-pagination-status`}
        >
          Page {clampedPage} of {pageCount}
        </span>
        <button
          type="button"
          className={classMap.paginationButton}
          disabled={clampedPage >= pageCount}
          onClick={() => goToPage(clampedPage + 1)}
          data-testid={`${testId}-pagination-next`}
        >
          Next
        </button>
      </nav>
    );
  };

  return (
    <div
      {...scrollRegionProps}
      className={combineClassNames(wrapperClass, scrollRegionProps?.className)}
      data-testid={testId}
      role={scrollRegionProps?.role ?? "region"}
      tabIndex={scrollRegionProps?.tabIndex ?? 0}
      aria-labelledby={
        scrollRegionProps?.["aria-labelledby"] ??
        (scrollRegionProps?.["aria-label"] !== undefined
          ? undefined
          : caption ? captionId : ariaLabelledBy)
      }
      aria-label={
        scrollRegionProps?.["aria-label"] ??
        (caption || ariaLabelledBy ? undefined : ariaLabel ?? "Data table")
      }
    >
      <div
        className={classMap.scrollArea}
        style={virtualized && tableLayout === "auto" ? { width: "max-content" } : undefined}
      >
        {hasToolbar ? (
          <div
            className={combineClassNames(classMap.toolbar, toolbarClassName)}
            data-testid={`${testId}-toolbar`}
          >
            {toolbarTitle ? (
              <div className={classMap.toolbarTitle}>{toolbarTitle}</div>
            ) : null}
            {filterable ? (
              <input
                type="search"
                value={filterQuery}
                placeholder={filterPlaceholder}
                aria-label={filterAriaLabel}
                onChange={(event) => handleFilterChange(event.target.value)}
                className={combineClassNames(
                  classMap.filterInput,
                  filterInputClassName,
                )}
                data-testid={`${testId}-filter`}
              />
            ) : null}
            {columnVisibility ? (
              <details
                className={combineClassNames(
                  classMap.columnMenu,
                  columnMenuClassName,
                )}
                data-testid={`${testId}-column-menu`}
              >
                <summary className={classMap.columnMenuTrigger}>
                  Columns
                </summary>
                <div className={classMap.columnMenuPanel}>
                  {columns.map((column) => {
                    const checked = resolvedVisibleColumnKeys.includes(
                      column.key,
                    );
                    const wouldHideLast =
                      checked && resolvedVisibleColumnKeys.length <= 1;

                    return (
                      <label
                        key={String(column.key)}
                        className={classMap.columnMenuItem}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={wouldHideLast}
                          onChange={(event) =>
                            updateVisibleColumns(
                              column.key,
                              event.target.checked,
                            )
                          }
                          data-testid={`${testId}-toggle-column-${String(
                            column.key,
                          )}`}
                        />
                        <span>{column.label}</span>
                      </label>
                    );
                  })}
                </div>
              </details>
            ) : null}
            {toolbarActions ? (
              <div className={classMap.toolbarActions}>{toolbarActions}</div>
            ) : null}
          </div>
        ) : null}

        {bulkActions && selectedKeys.length > 0 ? (
          <div
            className={combineClassNames(
              classMap.bulkToolbar,
              bulkToolbarClassName,
            )}
            data-testid={`${testId}-bulk-toolbar`}
          >
            <span>{selectedKeys.length} selected</span>
            <div className={classMap.toolbarActions}>
              {bulkActions(selectedKeys, selectedRows)}
            </div>
          </div>
        ) : null}

        <div
          id={liveRegionId}
          className="sr_only"
          aria-live="polite"
          aria-atomic="true"
        >
          {loading ? loadingMessage : sortAnnouncement}
        </div>

        <div
          className={classMap.viewport}
          ref={viewportRef}
          style={
            virtualized
              ? { maxHeight: virtualViewportHeight, overflowY: "auto" }
              : undefined
          }
          onScroll={virtualized ? handleVirtualScroll : undefined}
          data-testid={virtualized ? `${testId}-virtual-viewport` : undefined}
        >
          <table
            className={tableClass}
            style={{ minWidth, tableLayout }}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={computedAriaDescribedBy || undefined}
            aria-colcount={colCount ?? colSpan}
            aria-rowcount={rowCount ?? totalRows}
          >
            {caption ? (
              <caption
                id={captionId}
                className={
                  hideCaption ? "sr_only" : undefined
                }
              >
                {caption}
              </caption>
            ) : null}

            <thead className={theadClassName}>
              <tr>
                {renderExpandedRow ? (
                  <th scope="col" className={classMap.selectionCell}>
                    <span className="sr_only">
                      Expand row
                    </span>
                  </th>
                ) : null}
                {selectableRows ? (
                  <th scope="col" className={classMap.selectionCell}>
                    <input
                      type="checkbox"
                      ref={selectAllRef}
                      aria-label={selectAllAriaLabel}
                      aria-checked={someVisibleSelected ? "mixed" : allVisibleSelected}
                      checked={allVisibleSelected}
                      onChange={toggleAllRows}
                      data-testid={`${testId}-select-all`}
                    />
                  </th>
                ) : null}
                {visibleColumns.map((column, columnIndex) => {
                  const isActive = sortKey === column.key;
                  const isPinned = pinnedColumnKeySet.has(column.key);

                  return (
                    <th
                      key={String(column.key)}
                      id={getHeaderId(column)}
                      scope={getHeaderScope(column)}
                      style={columnStyles[columnIndex]}
                      aria-sort={
                        column.sortable
                          ? isActive
                            ? sortOrder === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                          : undefined
                      }
                      className={combineClassNames(
                        column.sortable && classMap.sortable,
                        classMap.headerCell,
                        isPinned && classMap.pinnedCell,
                        (column.wrap ?? wrapCells) && classMap.wrapCell,
                        column.headerClassName,
                      )}
                    >
                      <div className={classMap.headerContent}>
                        {column.sortable ? (
                          <button
                            type="button"
                            className={combineClassNames(
                              classMap.sortButton,
                              column.sortButtonClassName,
                            )}
                            onClick={() => handleSort(column)}
                            onKeyDown={handleSortKeyDown(column)}
                            aria-label={getColumnAriaLabel(column, isActive)}
                            data-testid={`${testId}-sort-${String(column.key)}`}
                          >
                            <span>{column.label}</span>
                            <span
                              className={classMap.sortIcon}
                              aria-hidden="true"
                            >
                              {isActive
                                ? sortOrder === "asc"
                                  ? "▲"
                                  : "▼"
                                : "⇅"}
                            </span>
                          </button>
                        ) : (
                          <span aria-label={column.srLabel}>
                            {column.label}
                          </span>
                        )}
                        {columnReorder || columnResize || columnPinning ? (
                          <span className={classMap.columnControls}>
                            {columnReorder ? (
                              <>
                                <button
                                  type="button"
                                  className={classMap.columnControlButton}
                                  disabled={columnIndex === 0}
                                  onClick={() => moveColumn(column.key, -1)}
                                  aria-label={`Move ${column.label} column left`}
                                  data-testid={`${testId}-move-${String(
                                    column.key,
                                  )}-left`}
                                >
                                  ‹
                                </button>
                                <button
                                  type="button"
                                  className={classMap.columnControlButton}
                                  disabled={
                                    columnIndex === visibleColumns.length - 1
                                  }
                                  onClick={() => moveColumn(column.key, 1)}
                                  aria-label={`Move ${column.label} column right`}
                                  data-testid={`${testId}-move-${String(
                                    column.key,
                                  )}-right`}
                                >
                                  ›
                                </button>
                              </>
                            ) : null}
                            {columnResize ? (
                              <>
                                <button
                                  type="button"
                                  className={classMap.columnControlButton}
                                  onClick={() => resizeColumn(column, -24)}
                                  aria-label={`Resize ${column.label} column narrower`}
                                  data-testid={`${testId}-resize-${String(
                                    column.key,
                                  )}-narrower`}
                                >
                                  −
                                </button>
                                <button
                                  type="button"
                                  className={classMap.columnControlButton}
                                  onClick={() => resizeColumn(column, 24)}
                                  aria-label={`Resize ${column.label} column wider`}
                                  data-testid={`${testId}-resize-${String(
                                    column.key,
                                  )}-wider`}
                                >
                                  +
                                </button>
                              </>
                            ) : null}
                            {columnPinning ? (
                              <button
                                type="button"
                                className={classMap.columnControlButton}
                                aria-pressed={isPinned}
                                onClick={() => togglePinnedColumn(column.key)}
                                aria-label={`${isPinned ? "Unpin" : "Pin"} ${column.label} column`}
                                data-testid={`${testId}-pin-${String(column.key)}`}
                              >
                                ⌖
                              </button>
                            ) : null}
                          </span>
                        ) : null}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className={tbodyClassName}>
              {loading ? (
                <tr>
                  <td
                    className={classMap.emptyCell}
                    colSpan={colSpan}
                    aria-live="polite"
                  >
                    {loadingMessage}
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td
                    className={classMap.emptyCell}
                    colSpan={colSpan}
                    aria-live="polite"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                <>
                  {virtualTopSpacer > 0 ? (
                    <tr
                      aria-hidden="true"
                      data-testid={`${testId}-virtual-top`}
                    >
                      <td
                        style={{ height: virtualTopSpacer, padding: 0 }}
                        colSpan={colSpan}
                      />
                    </tr>
                  ) : null}
                  {renderedData.map((resolvedRow, visibleIndex) => {
                    const { row, key } = resolvedRow;
                    const index = virtualStartIndex + visibleIndex;
                    const absoluteIndex = serverPagination
                      ? index
                      : pageOffset + index;
                    const rowAriaLabel = getRowAriaLabel?.(row, absoluteIndex);
                    const rowAriaDescription = getRowAriaDescription?.(
                      row,
                      absoluteIndex,
                    );
                    const expanded = expandedRowKeySet.has(key);

                    return (
                      <Fragment key={key}>
                        <tr
                          key={key}
                          className={combineClassNames(
                            onRowClick && classMap.clickable,
                            striped &&
                              absoluteIndex % 2 === 1 &&
                              classMap.striped,
                            getRowClassName(row, absoluteIndex),
                          )}
                          onClick={(event) => {
                            if (
                              !event.defaultPrevented &&
                              !isNestedInteractive(event.target, event.currentTarget)
                            ) {
                              onRowClick?.(row);
                            }
                          }}
                          onKeyDown={handleRowKeyDown(row)}
                          tabIndex={onRowClick ? 0 : undefined}
                          aria-label={onRowClick ? rowAriaLabel : undefined}
                          aria-description={
                            onRowClick ? rowAriaDescription : undefined
                          }
                          data-testid={`${testId}-row-${key}`}
                          data-selected={selectableRows && selectedKeySet.has(key) ? "true" : undefined}
                        >
                          {renderExpandedRow ? (
                            <td className={classMap.selectionCell}>
                              <button
                                type="button"
                                className={classMap.expandButton}
                                aria-expanded={expanded}
                                aria-label={`${expanded ? "Collapse" : "Expand"} row ${absoluteIndex + 1}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleExpandedRow(key);
                                }}
                                data-testid={`${testId}-expand-row-${key}`}
                              >
                                {expanded ? "−" : "+"}
                              </button>
                            </td>
                          ) : null}
                          {selectableRows ? (
                            <td className={classMap.selectionCell}>
                              <input
                                type="checkbox"
                                aria-label={
                                  getRowSelectAriaLabel?.(row, absoluteIndex) ??
                                  `Select row ${absoluteIndex + 1}`
                                }
                                checked={selectedKeySet.has(key)}
                                onChange={(event) => {
                                  event.stopPropagation();
                                  toggleRow(key);
                                }}
                                onClick={(event) => event.stopPropagation()}
                                data-testid={`${testId}-select-row-${key}`}
                              />
                            </td>
                          ) : null}
                          {visibleColumns.map((column, columnIndex) => {
                            const cellKey = String(column.key);
                            const value = row[column.key];
                            const content = renderCellContent(row, column);
                            const headerId = getHeaderId(column);
                            const shouldWrap = column.wrap ?? wrapCells;
                            const isPinned = pinnedColumnKeySet.has(column.key);
                            const isEditing =
                              editingCell?.rowKey === key &&
                              editingCell.columnKey === column.key;

                            const resolvedCellClassName = combineClassNames(
                              classMap.cell,
                              isPinned && classMap.pinnedCell,
                              column.editable && classMap.editableCell,
                              shouldWrap && classMap.wrapCell,
                              column.cellClassName,
                              getCellClassName(
                                value,
                                row,
                                column,
                                absoluteIndex,
                              ),
                            );

                            const cellContent =
                              column.editable && isEditing ? (
                                column.renderEditor ? (
                                  column.renderEditor({
                                    value,
                                    row,
                                    rowIndex: absoluteIndex,
                                    column,
                                    commit: (nextValue) =>
                                      commitCellEdit(
                                        row,
                                        absoluteIndex,
                                        key,
                                        column,
                                        nextValue,
                                      ),
                                    cancel: () => setEditingCell(null),
                                  })
                                ) : (
                                  <input
                                    className={classMap.cellEditor}
                                    defaultValue={String(value ?? "")}
                                    type={column.editInputType ?? "text"}
                                    ref={(input) => input?.focus()}
                                    aria-label={
                                      column.getEditAriaLabel?.(
                                        row,
                                        value,
                                        absoluteIndex,
                                      ) ?? `Edit ${column.label}`
                                    }
                                    onClick={(event) => event.stopPropagation()}
                                    onKeyDown={(event) => {
                                      if (event.key === "Enter") {
                                        commitCellEdit(
                                          row,
                                          absoluteIndex,
                                          key,
                                          column,
                                          event.currentTarget.value,
                                        );
                                      }
                                      if (event.key === "Escape") {
                                        setEditingCell(null);
                                      }
                                    }}
                                    onBlur={(event) =>
                                      commitCellEdit(
                                        row,
                                        absoluteIndex,
                                        key,
                                        column,
                                        event.currentTarget.value,
                                      )
                                    }
                                    data-testid={`${testId}-editor-${key}-${cellKey}`}
                                  />
                                )
                              ) : column.editable ? (
                                <button
                                  type="button"
                                  className={classMap.editButton}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    setEditingCell({
                                      rowKey: key,
                                      columnKey: column.key,
                                    });
                                  }}
                                  data-testid={`${testId}-edit-${key}-${cellKey}`}
                                >
                                  {content}
                                </button>
                              ) : (
                                content
                              );

                            if (column.isRowHeader) {
                              return (
                                <th
                                  key={cellKey}
                                  scope="row"
                                  headers={headerId}
                                  data-label={column.label}
                                  style={columnStyles[columnIndex]}
                                  className={combineClassNames(
                                    resolvedCellClassName,
                                    column.rowHeaderClassName,
                                  )}
                                >
                                  {cellContent}
                                </th>
                              );
                            }

                            return (
                              <td
                                key={cellKey}
                                headers={headerId}
                                data-label={column.label}
                                style={columnStyles[columnIndex]}
                                className={resolvedCellClassName}
                              >
                                {cellContent}
                              </td>
                            );
                          })}
                        </tr>
                        {renderExpandedRow && expanded ? (
                          <tr
                            key={`${key}-expanded`}
                            className={classMap.expandedRow}
                            data-testid={`${testId}-expanded-row-${key}`}
                          >
                            <td
                              className={classMap.expandedCell}
                              colSpan={colSpan}
                            >
                              {renderExpandedRow(row, absoluteIndex)}
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                  {virtualBottomSpacer > 0 ? (
                    <tr
                      aria-hidden="true"
                      data-testid={`${testId}-virtual-bottom`}
                    >
                      <td
                        style={{ height: virtualBottomSpacer, padding: 0 }}
                        colSpan={colSpan}
                      />
                    </tr>
                  ) : null}
                </>
              )}
            </tbody>
          </table>
        </div>

        {renderPagination()}
      </div>
    </div>
  );
}

DataTableBase.displayName = "DataTableBase";
export default DataTableBase;
