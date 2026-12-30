import * as React from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

import type { DataTableColumn, DataTableLayout } from './columns';
import DataTableCell from './DataTableCell';
import { ColumnsContext } from './DataTableColumnsContext';
import { DataTableContext } from './DataTableContext';
import type { NativeFocusMode } from './DataTableContext';
import DataTableHeader, {
  DataTableHeader as _DataTableHeader,
} from './DataTableHeader';
import DataTablePagination, {
  DataTablePagination as _DataTablePagination,
} from './DataTablePagination';
import DataTableRow, { DataTableRow as _DataTableRow } from './DataTableRow';
import DataTableTitle, {
  DataTableTitle as _DataTableTitle,
} from './DataTableTitle';
import { defaultFormatRowPosition } from './utils';
import type { FormatRowPosition } from './utils';
import webAriaProps from '../../utils/webAriaProps';

export type Props = ViewProps & {
  /**
   * Content of the `DataTable`. On the web, a `DataTable.Pagination` passed
   * directly as a child is rendered next to the table element instead of
   * inside it, where only rows are valid.
   */
  children: React.ReactNode;
  /**
   * Shared column definitions. The header and every row read width and
   * alignment from here. Every `DataTable.Title` and `DataTable.Cell` then
   * needs `column`.
   */
  columns?: readonly DataTableColumn[];
  /**
   * How columns are distributed.
   * - `fluid` (default) shares the table's width through flex;
   * - `fixed` keeps declared widths and lets the row overflow, for use inside
   * a horizontal `ScrollView`.
   */
  layout?: DataTableLayout;
  /**
   * Total number of rows in the data set, which can be larger than the number
   * rendered when the table is paginated or virtualized. Announced to screen
   * readers as the row count. Pass `index` on every `DataTable.Row` with it.
   */
  rowCount?: number;
  /**
   * Whether the table has a `DataTable.Header`. On the web the header is the
   * first row, so it shifts the position of every data row by one.
   */
  hasHeader?: boolean;
  /**
   * Where a screen reader stops when moving through the table on iOS and
   * Android, respectively. Defaults to `row`, which announces a whole row at
   * once.
   */
  nativeFocusMode?: NativeFocusMode;
  /**
   * Wording of a row's position within the table, used when a row is announced
   * as a whole. Pass `null` to leave the position out.
   */
  formatRowPosition?: FormatRowPosition | null;
  style?: StyleProp<ViewStyle>;
};

/**
 * Data tables allow displaying sets of data.
 *
 * ## Usage
 * ```tsx
 * import * as React from 'react';
 * import { DataTable } from 'react-native-paper';
 *
 * const columns = [
 *   { key: 'name', flex: 2 },
 *   { key: 'calories', numeric: true },
 *   { key: 'fat', numeric: true },
 * ];
 *
 * const MyComponent = () => {
 *   const [page, setPage] = React.useState<number>(0);
 *   const [numberOfItemsPerPageList] = React.useState([2, 3, 4]);
 *   const [itemsPerPage, onItemsPerPageChange] = React.useState(
 *     numberOfItemsPerPageList[0]
 *   );
 *
 *   const [items] = React.useState([
 *    {
 *      key: 1,
 *      name: 'Cupcake',
 *      calories: 356,
 *      fat: 16,
 *    },
 *    {
 *      key: 2,
 *      name: 'Eclair',
 *      calories: 262,
 *      fat: 16,
 *    },
 *    {
 *      key: 3,
 *      name: 'Frozen yogurt',
 *      calories: 159,
 *      fat: 6,
 *    },
 *    {
 *      key: 4,
 *      name: 'Gingerbread',
 *      calories: 305,
 *      fat: 3.7,
 *    },
 *   ]);
 *
 *   const from = page * itemsPerPage;
 *   const to = Math.min((page + 1) * itemsPerPage, items.length);
 *
 *   React.useEffect(() => {
 *     setPage(0);
 *   }, [itemsPerPage]);
 *
 *   return (
 *     <DataTable
 *       aria-label="Nutrition"
 *       columns={columns}
 *       rowCount={items.length}
 *     >
 *       <DataTable.Header>
 *         <DataTable.Title column="name">Dessert</DataTable.Title>
 *         <DataTable.Title column="calories">Calories</DataTable.Title>
 *         <DataTable.Title column="fat">Fat</DataTable.Title>
 *       </DataTable.Header>
 *
 *       {items.slice(from, to).map((item, i) => (
 *         <DataTable.Row key={item.key} index={from + i}>
 *           <DataTable.Cell column="name">{item.name}</DataTable.Cell>
 *           <DataTable.Cell column="calories">{item.calories}</DataTable.Cell>
 *           <DataTable.Cell column="fat">{item.fat}</DataTable.Cell>
 *         </DataTable.Row>
 *       ))}
 *
 *       <DataTable.Pagination
 *         page={page}
 *         numberOfPages={Math.ceil(items.length / itemsPerPage)}
 *         onPageChange={(page) => setPage(page)}
 *         label={`${from + 1}-${to} of ${items.length}`}
 *         numberOfItemsPerPageList={numberOfItemsPerPageList}
 *         numberOfItemsPerPage={itemsPerPage}
 *         onItemsPerPageChange={onItemsPerPageChange}
 *         showFastPaginationControls
 *         selectPageDropdownLabel={'Rows per page'}
 *       />
 *     </DataTable>
 *   );
 * };
 *
 * export default MyComponent;
 * ```
 */
const DataTable = ({
  children,
  columns,
  layout = 'fluid',
  rowCount,
  hasHeader = true,
  nativeFocusMode = 'row',
  formatRowPosition = defaultFormatRowPosition,
  style,
  ...rest
}: Props) => {
  // In an effect, so it warns once per change instead of on every render.
  React.useEffect(() => {
    if (
      process.env.NODE_ENV !== 'production' &&
      layout === 'fixed' &&
      columns?.some((column) => column.width == null && column.minWidth == null)
    ) {
      console.warn(
        'DataTable with layout="fixed" needs a `width` or `minWidth` on every column, otherwise columns collapse to their content'
      );
    }
  }, [layout, columns]);

  const { fontScale } = useWindowDimensions();

  const [columnLabels, setColumnLabels] = React.useState<
    ReadonlyArray<string | undefined>
  >([]);

  // Every title registered for each column, latest last. Two titles can claim
  // the same column, and the label falls back to the earlier one when the
  // later one goes.
  const columnLabelEntries = React.useRef(
    new Map<number, Array<{ label: string }>>()
  );

  const registerColumnLabel = React.useCallback(
    (index: number, label: string) => {
      const entries = columnLabelEntries.current;
      const entry = { label };

      const update = () => {
        const current = entries.get(index);

        setColumnLabels((previous) => {
          const next = [...previous];
          next[index] = current?.[current.length - 1]?.label;
          return next;
        });
      };

      entries.set(index, [...(entries.get(index) ?? []), entry]);
      update();

      return () => {
        const remaining = (entries.get(index) ?? []).filter(
          (other) => other !== entry
        );

        if (remaining.length > 0) {
          entries.set(index, remaining);
        } else {
          entries.delete(index);
        }

        update();
      };
    },
    []
  );

  const tableContext = React.useMemo(
    () => ({
      rowCount,
      columnLabels,
      registerColumnLabel:
        Platform.OS === 'web' ? undefined : registerColumnLabel,
      hasHeader,
      nativeFocusMode,
      formatRowPosition,
      fontScale,
    }),
    [
      rowCount,
      columnLabels,
      registerColumnLabel,
      hasHeader,
      nativeFocusMode,
      formatRowPosition,
      fontScale,
    ]
  );

  const columnsContext = React.useMemo(
    () =>
      columns
        ? {
            columns,
            indexByKey: new Map(
              columns.map((column, index) => [column.key, index])
            ),
            layout,
          }
        : null,
    [columns, layout]
  );

  const { 'aria-label': ariaLabel, accessibilityLabel, ...otherProps } = rest;

  const isWeb = Platform.OS === 'web';

  const nameProps = isWeb
    ? { 'aria-label': ariaLabel, accessibilityLabel }
    : null;

  // `aria-*` props describe the table, so they stay on it when pagination
  // moves the view props to a wrapper. `aria-hidden` goes with the wrapper, so
  // it hides the pagination too.
  const { ariaProps, viewProps } = splitAriaProps(otherProps);

  const tableProps = {
    role: 'table' as const,
    ...nameProps,
    ...ariaProps,
    ...webAriaProps({
      'aria-rowcount':
        rowCount == null ? undefined : rowCount + (hasHeader ? 1 : 0),
      'aria-colcount': columns?.length,
    }),
  };

  // A table may only contain rows on the web, so pagination goes next to it.
  const { leading, body, trailing } = isWeb
    ? splitPagination(children)
    : { leading: [], body: children, trailing: [] };

  const content =
    leading.length > 0 || trailing.length > 0 ? (
      <View {...viewProps} style={[layout === 'fluid' && styles.fluid, style]}>
        {leading}
        <View {...tableProps}>{body}</View>
        {trailing}
      </View>
    ) : (
      <View
        {...tableProps}
        {...viewProps}
        style={[layout === 'fluid' && styles.fluid, style]}
      >
        {children}
      </View>
    );

  return (
    <DataTableContext.Provider value={tableContext}>
      {columnsContext ? (
        <ColumnsContext.Provider value={columnsContext}>
          {content}
        </ColumnsContext.Provider>
      ) : (
        content
      )}
    </DataTableContext.Provider>
  );
};

const splitAriaProps = (props: ViewProps) => {
  const ariaProps: Record<string, unknown> = {};
  const viewProps: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(props)) {
    const describesTable = key.startsWith('aria-') && key !== 'aria-hidden';

    (describesTable ? ariaProps : viewProps)[key] = value;
  }

  return { ariaProps, viewProps: viewProps as ViewProps };
};

/**
 * Splits direct `DataTable.Pagination` children from the table's rows. Those
 * before the first row go above the table, the rest below it.
 */
const splitPagination = (children: React.ReactNode) => {
  const leading: React.ReactNode[] = [];
  const body: React.ReactNode[] = [];
  const trailing: React.ReactNode[] = [];

  React.Children.toArray(children).forEach((child) => {
    if (React.isValidElement(child) && child.type === DataTablePagination) {
      (body.length === 0 ? leading : trailing).push(child);
    } else {
      body.push(child);
    }
  });

  return { leading, body, trailing };
};

// @component ./DataTableHeader.tsx
DataTable.Header = DataTableHeader;

// @component ./DataTableTitle.tsx
DataTable.Title = DataTableTitle;

// @component ./DataTableRow.tsx
DataTable.Row = DataTableRow;

// @component ./DataTableCell.tsx
DataTable.Cell = DataTableCell;

// @component ./DataTablePagination.tsx
DataTable.Pagination = DataTablePagination;

const styles = StyleSheet.create({
  fluid: {
    width: '100%',
  },
});

export default DataTable;
