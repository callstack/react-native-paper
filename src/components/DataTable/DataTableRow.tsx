import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type {
  GestureResponderEvent,
  StyleProp,
  ViewProps,
  ViewStyle,
} from 'react-native';

import DataTableCell from './DataTableCell';
import {
  DataTableContext,
  DataTableRowContext,
  DataTableRowSlotContext,
} from './DataTableContext';
import type { RegisteredCell } from './DataTableContext';
import {
  HORIZONTAL_PADDING,
  ROW_MIN_HEIGHT,
  ROW_VERTICAL_PADDING,
} from './tokens';
import {
  composeRowLabel,
  getScreenReaderUnitProps,
  hasTabbableDescendant,
} from './utils';
import { useInternalTheme } from '../../core/theming';
import type { ThemeProp } from '../../theme/types';
import hasTouchHandler from '../../utils/hasTouchHandler';
import webAriaProps from '../../utils/webAriaProps';
import TouchableRipple from '../TouchableRipple/TouchableRipple';
import type { Props as TouchableRippleProps } from '../TouchableRipple/TouchableRipple';

export type Props = Omit<
  React.PropsWithoutRef<TouchableRippleProps>,
  'children'
> & {
  /**
   * Content of the `DataTableRow`. Put all content in `DataTable.Cell`s: on
   * iOS and Android a row of plain-text cells is announced as one item. A row
   * with content outside any cell gives one screen reader stop per cell
   * instead, so that content stays reachable. A component of your own that
   * renders cells should render nothing else, since the row can't see the
   * rest of its output.
   */
  children: React.ReactNode;
  /**
   * Function to execute on press.
   *
   * On the web, a pressable row is clickable but is no Tab stop, because a
   * table row cannot also be a button. Put a control in a cell, such as a
   * `Checkbox` or a `Button`, so keyboard and screen reader users can reach
   * the action. In development, a pressable row with nothing to Tab to warns
   * once.
   */
  onPress?: (e: GestureResponderEvent) => void;
  /**
   * Index of this row within the data set, counting from 0. Announced to
   * screen readers as the row's position. On a paginated page, pass the index
   * within the whole set, not within the page.
   */
  index?: number;
  style?: StyleProp<ViewStyle>;
  /**
   * @optional
   */
  theme?: ThemeProp;
  /**
   * `pointerEvents` passed to the `View` container, which is wrapping children within `TouchableRipple`.
   */
  pointerEvents?: ViewProps['pointerEvents'];
};

// Warned once per app, not once per row of every table.
let warnedAboutUnreachableRow = false;

/**
 * A component to show a single row inside of a table.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { DataTable } from 'react-native-paper';
 *
 * const MyComponent = () => (
 *  <DataTable.Row>
 *    <DataTable.Cell numeric>1</DataTable.Cell>
 *    <DataTable.Cell numeric>2</DataTable.Cell>
 *    <DataTable.Cell numeric>3</DataTable.Cell>
 *    <DataTable.Cell numeric>4</DataTable.Cell>
 *  </DataTable.Row>
 * );
 *
 * export default MyComponent;
 * ```
 *
 * @extends TouchableRipple props https://callstack.github.io/react-native-paper/docs/components/TouchableRipple
 */
const DataTableRow = ({
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
  disabled,
  style,
  children,
  pointerEvents,
  index,
  accessible,
  'aria-label': ariaLabel,
  theme: themeOverrides,
  // Ripple props, taken out of `rest` so they don't reach the plain `View`
  // a row without a touch handler renders.
  rippleColor,
  underlayColor,
  background,
  borderless,
  centered,
  ...rest
}: Props) => {
  const theme = useInternalTheme(themeOverrides);
  const table = React.useContext(DataTableContext);
  const borderBottomColor = theme.colors.outlineVariant;

  const rowCount = table?.rowCount;

  React.useEffect(() => {
    if (
      process.env.NODE_ENV !== 'production' &&
      rowCount != null &&
      index == null
    ) {
      console.warn(
        'DataTable.Row needs `index` when the DataTable has `rowCount`, otherwise its position is not announced'
      );
    }
  }, [rowCount, index]);

  const rowRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const tabIndex = rest.tabIndex;

  // A row is no button on the web, so its action needs a control in a cell.
  // Runs after every render, since the content holding a control can change.
  React.useEffect(() => {
    if (
      process.env.NODE_ENV === 'production' ||
      Platform.OS !== 'web' ||
      warnedAboutUnreachableRow ||
      onPress == null ||
      disabled ||
      tabIndex != null
    ) {
      return;
    }

    if (hasTabbableDescendant(rowRef.current) === false) {
      warnedAboutUnreachableRow = true;
      console.warn(
        'DataTable.Row with `onPress` holds nothing keyboard users can reach on the web. Put a control in a cell, such as a `Button` or a `Checkbox`, that does the same as the row'
      );
    }
  });

  const interactive = hasTouchHandler({
    onPress,
    onLongPress,
    onPressIn,
    onPressOut,
  });

  // Table roles convey nothing on iOS or Android, so the label has to.
  const collapsesRow =
    Platform.OS !== 'web' &&
    table?.nativeFocusMode !== 'cell' &&
    accessible !== false;

  // Android also inspects cells of a pressable row in cell focus mode, so a
  // row holding a control stays out of the keyboard order instead of becoming
  // an unnamed stop before it.
  const collectsCells =
    collapsesRow || (Platform.OS === 'android' && interactive);

  const [cells, setCells] = React.useState<ReadonlyMap<string, RegisteredCell>>(
    () => new Map()
  );

  const registerCell = React.useCallback((id: string, cell: RegisteredCell) => {
    setCells((previous) => new Map(previous).set(id, cell));

    return () =>
      setCells((previous) => {
        const next = new Map(previous);
        next.delete(id);
        return next;
      });
  }, []);

  // Collapsing a row is only safe when every cell is plain text and none is
  // separately interactive, or its content would be out of reach.
  const { cellLabels, describable } = React.useMemo(() => {
    const indexed: Array<string | undefined> = [];
    const unindexed: Array<string | undefined> = [];
    let describable = cells.size > 0;

    cells.forEach((cell) => {
      if (!cell.describable) {
        describable = false;
      }

      if (cell.index == null) {
        unindexed.push(cell.label);
      } else {
        indexed[cell.index] = cell.label;
      }
    });

    return { cellLabels: [...indexed, ...unindexed], describable };
  }, [cells]);

  // Each child that is not a cell gets a slot. A slot no cell reports from is
  // content outside any cell, which would be hidden with the cells and
  // announced by nothing, so such a row keeps one stop per cell.
  const { content: slottedChildren, slots } = React.useMemo(
    () =>
      collapsesRow ? slotChildren(children) : { content: children, slots: [] },
    [collapsesRow, children]
  );

  const onlyCells = React.useMemo(() => {
    const reported = new Set<string | undefined>();
    cells.forEach((cell) => reported.add(cell.slot));

    return slots.every((slot) => reported.has(slot));
  }, [cells, slots]);

  const rowIsFocusUnit = collapsesRow && describable && onlyCells;

  // A cell holds something the row can't describe, such as a Checkbox, so the
  // keyboard reaches the row's action through it.
  const holdsControl = collectsCells && cells.size > 0 && !describable;
  // Cells register in their layout effects, which run before the row's own,
  // so once this layout effect has run every cell it holds is known, even none.
  const [cellsReady, setCellsReady] = React.useState(false);

  React.useLayoutEffect(() => {
    if (!collectsCells) {
      return undefined;
    }

    setCellsReady(true);

    return () => setCellsReady(false);
  }, [collectsCells]);

  const cellsKnown = !collectsCells || cellsReady;

  const label =
    ariaLabel ??
    (rowIsFocusUnit
      ? composeRowLabel({
          cellLabels,
          rowIndex: index,
          rowCount: table?.rowCount,
          formatRowPosition: table?.formatRowPosition,
        })
      : undefined);

  const rowContext = React.useMemo(
    () => ({
      header: false,
      rowIsFocusUnit,
      registerCell: collectsCells ? registerCell : undefined,
    }),
    [rowIsFocusUnit, collectsCells, registerCell]
  );

  const structuralProps = {
    // Native maps `button` to a real trait; `row` maps to nothing there.
    role:
      Platform.OS === 'web' || !interactive
        ? ('row' as const)
        : ('button' as const),
    ...webAriaProps({
      'aria-rowindex':
        index == null ? undefined : index + 1 + (table?.hasHeader ? 1 : 0),
    }),
    // Left unset, `Pressable` defaults it to `true`, which would swallow
    // whatever an interactive row holds. A static row has nothing to activate,
    // so it is a screen reader stop without being a keyboard stop.
    ...(accessible !== undefined
      ? { accessible }
      : interactive
        ? { accessible: rowIsFocusUnit }
        : (getScreenReaderUnitProps(rowIsFocusUnit) ?? { accessible: false })),
    'aria-label': label,
    ...(Platform.OS === 'web' && interactive
      ? { tabIndex: -1 as const }
      : null),
    // Same on Android. Android orders keyboard focus by position, and a row
    // focusable around its own control gets skipped in right-to-left layouts.
    // It stays unfocusable until the cells are known: React Native turning
    // `focusable` back off leaves the view focusable.
    ...(Platform.OS === 'android' && interactive
      ? { focusable: cellsKnown && !holdsControl }
      : null),
  };

  const content = (
    <View
      style={styles.content}
      pointerEvents={pointerEvents}
      // The row already announces every cell.
      {...(rowIsFocusUnit
        ? {
            accessibilityElementsHidden: true,
            importantForAccessibility: 'no-hide-descendants' as const,
          }
        : null)}
    >
      {slottedChildren}
    </View>
  );

  return (
    <DataTableRowContext.Provider value={rowContext}>
      {interactive ? (
        <TouchableRipple
          // Rows stack edge to edge, so an outward ring would run into the
          // rows above and below. MD3 has no data table; this follows its
          // lists.
          focusRing="inward"
          ref={rowRef}
          {...structuralProps}
          {...rest}
          onPress={onPress}
          onLongPress={onLongPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          disabled={disabled}
          rippleColor={rippleColor}
          underlayColor={underlayColor}
          background={background}
          borderless={borderless}
          centered={centered}
          theme={theme}
          style={[styles.container, { borderBottomColor }, style]}
        >
          {content}
        </TouchableRipple>
      ) : (
        <View
          {...structuralProps}
          {...rest}
          style={[
            styles.container,
            styles.static,
            { borderBottomColor },
            style,
          ]}
        >
          {content}
        </View>
      )}
    </DataTableRowContext.Provider>
  );
};

DataTableRow.displayName = 'DataTable.Row';

/**
 * Wraps every child that is not a `DataTable.Cell` in a slot its cells report.
 * Fragments are looked into, so content next to a cell in a fragment gets a
 * slot of its own. A component of your own is one slot: the row can't tell
 * what it renders besides its cells.
 */
const slotChildren = (
  children: React.ReactNode,
  prefix = ''
): { content: React.ReactNode; slots: string[] } => {
  const slots: string[] = [];

  const content = React.Children.map(children, (child, index) => {
    if (
      !React.isValidElement<{ children?: React.ReactNode }>(child) ||
      child.type === DataTableCell
    ) {
      return child;
    }

    const slot = `${prefix}${index}`;

    if (child.type === React.Fragment) {
      const inner = slotChildren(child.props.children, `${slot}.`);
      slots.push(...inner.slots);

      return <React.Fragment key={child.key}>{inner.content}</React.Fragment>;
    }

    slots.push(slot);

    return (
      <DataTableRowSlotContext.Provider value={slot}>
        {child}
      </DataTableRowSlotContext.Provider>
    );
  });

  return { content, slots };
};

const styles = StyleSheet.create({
  container: {
    borderStyle: 'solid',
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: ROW_MIN_HEIGHT,
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingVertical: ROW_VERTICAL_PADDING,
  },
  static: {
    position: 'relative',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
  },
});

export default DataTableRow;

// @component-docs ignore-next-line
export { DataTableRow };
