import * as React from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';

import useLatestCallback from 'use-latest-callback';

type ConditionalValue =
  | {
      /**
       * Whether more than one row can be selected.
       */
      multiSelect: true;
      /**
       * Values of the selected rows, or the value of the selected row without `multiSelect`. Pass `null` when no row is selected.
       */
      value: string[];
      /**
       * Function to execute on selection change. With `multiSelect` it receives the values of all selected rows, otherwise the value of the pressed row.
       */
      onValueChange: (value: string[]) => void;
    }
  | {
      /**
       * Whether more than one row can be selected.
       */
      multiSelect?: false;
      /**
       * Values of the selected rows, or the value of the selected row without `multiSelect`. Pass `null` when no row is selected.
       */
      value: string | null;
      /**
       * Function to execute on selection change. With `multiSelect` it receives the values of all selected rows, otherwise the value of the pressed row.
       */
      onValueChange: (value: string) => void;
    };

export type Props = ViewProps & {
  /**
   * React elements containing the rows. A `List.Item` or `List.Accordion` with a `value` can be selected.
   */
  children: React.ReactNode;
} & ConditionalValue;

export type ListSelectionGroupContextType = {
  multiSelect: boolean;
  selectedValues: string[];
  onRowPress: (value: string) => void;
};

export const ListSelectionGroupContext =
  React.createContext<ListSelectionGroupContextType | null>(null);

/**
 * List.SelectionGroup allows to select one or several rows of a list. Give each `List.Item` or `List.Accordion` that can be selected a `value`.
 * A selected row is highlighted, and screen readers announce the rows as radio buttons, or as checkboxes with `multiSelect`.
 *
 * Pressing a `List.Accordion` with a `value` selects it, and its trailing icon becomes a separate button that expands it.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { List } from 'react-native-paper';
 *
 * const MyComponent = () => {
 *   const [delivery, setDelivery] = React.useState('standard');
 *   const [toppings, setToppings] = React.useState(['olives']);
 *
 *   return (
 *     <>
 *       <List.SelectionGroup
 *         aria-label="Delivery"
 *         value={delivery}
 *         onValueChange={setDelivery}
 *       >
 *         <List.Item title="Standard" value="standard" />
 *         <List.Item title="Express" value="express" />
 *       </List.SelectionGroup>
 *
 *       <List.SelectionGroup
 *         aria-label="Toppings"
 *         multiSelect
 *         value={toppings}
 *         onValueChange={setToppings}
 *       >
 *         <List.Item title="Olives" value="olives" />
 *         <List.Item title="Basil" value="basil" />
 *       </List.SelectionGroup>
 *     </>
 *   );
 * };
 *
 * export default MyComponent;
 *```
 *
 * @extends View props https://reactnative.dev/docs/view#props
 */
const ListSelectionGroup = ({
  children,
  multiSelect,
  value,
  onValueChange,
  ...rest
}: Props) => {
  const onRowPress = useLatestCallback((rowValue: string) => {
    if (multiSelect) {
      onValueChange(
        value.includes(rowValue)
          ? value.filter((selectedValue) => selectedValue !== rowValue)
          : [...value, rowValue]
      );
    } else {
      onValueChange(rowValue);
    }
  });

  const context = React.useMemo(
    () => ({
      multiSelect: Boolean(multiSelect),
      selectedValues:
        value === null ? [] : typeof value === 'string' ? [value] : value,
      onRowPress,
    }),
    [multiSelect, value, onRowPress]
  );

  return (
    <ListSelectionGroupContext.Provider value={context}>
      <View role={multiSelect ? 'group' : 'radiogroup'} {...rest}>
        {children}
      </View>
    </ListSelectionGroupContext.Provider>
  );
};

ListSelectionGroup.displayName = 'List.SelectionGroup';

export default ListSelectionGroup;
