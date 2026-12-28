import * as React from 'react';
import { Platform, StyleSheet } from 'react-native';
import type {
  ColorValue,
  GestureResponderEvent,
  NativeSyntheticEvent,
  StyleProp,
  TargetedEvent,
  TextLayoutEvent,
  TextProps,
  ViewStyle,
} from 'react-native';

import { ListSelectionGroupContext } from './ListSelectionGroup';
import { ListTokens } from './tokens';
import type { ColorRole, InternalTheme, ThemeProp } from '../../theme/types';
import { useSpaceKeyPress } from '../../utils/useSpaceKeyPress';

type Description =
  | React.ReactNode
  | ((props: {
      selectable: boolean;
      ellipsizeMode: TextProps['ellipsizeMode'];
      color: string;
      fontSize: number;
    }) => React.ReactNode);

export type ListChildProps = {
  left?: React.ReactNode;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  theme?: ThemeProp;
};

export type Style = {
  marginStart?: number;
  marginEnd?: number;
  marginVertical?: number;
  alignSelf?: 'flex-start' | 'center';
};

export const getAccessoryStyles = (
  alignToTop: boolean,
  description: Description
): Style => {
  const style: Style = {
    marginStart: ListTokens.leadingSpace,
    marginEnd: 0,
    alignSelf: alignToTop ? 'flex-start' : 'center',
  };

  return description ? style : { ...style, marginVertical: 0 };
};

/**
 * Rows change their vertical padding with the number of lines, so a leading
 * element taller than the default slot needs to know how much of the MD3
 * height the row already covers.
 */
export const ListRowContext = React.createContext<{ verticalPadding: number }>({
  verticalPadding: ListTokens.verticalPadding,
});

/**
 * Text and icon colors for a `List.Item` or `List.Accordion` row. Disabled
 * wins over selected, as in the MD3 tokens.
 */
export const getListColors = ({
  theme,
  selected,
  disabled,
}: {
  theme: InternalTheme;
  selected?: boolean;
  disabled?: boolean;
}): {
  titleColor: ColorValue;
  descriptionColor: ColorValue;
  leadingIconColor: ColorValue;
  trailingIconColor: ColorValue;
  expandIconColor: ColorValue;
} => {
  const pick = (role: ColorRole) => {
    if (disabled) {
      return theme.colors[ListTokens.disabledContentColor];
    }

    return theme.colors[selected ? ListTokens.selectedContentColor : role];
  };

  return {
    titleColor: pick(ListTokens.headlineColor),
    descriptionColor: pick(ListTokens.supportingTextColor),
    leadingIconColor: pick(ListTokens.leadingIconColor),
    trailingIconColor: pick(ListTokens.trailingIconColor),
    expandIconColor: pick(ListTokens.expandTrailingIconColor),
  };
};

/**
 * Background of a selected row. A selected, disabled row gets an `onSurface`
 * layer at 38% opacity instead, which `ListSelectedDisabledLayer` draws.
 */
export const getSelectedContainerColor = ({
  theme,
  selected,
  disabled,
}: {
  theme: InternalTheme;
  selected?: boolean;
  disabled?: boolean;
}): ColorValue | undefined =>
  selected && !disabled
    ? theme.colors[ListTokens.selectedContainerColor]
    : undefined;

/**
 * The selected state for screen readers. A radio button or a checkbox is
 * checked rather than selected. For other roles on native, `aria-selected` is
 * announced as "selected". On web, `aria-selected` is not valid on
 * `role="button"` and goes unannounced, so a button row uses `aria-pressed`,
 * as `IconButton` does. React Native's types have no `aria-pressed`.
 */
export const getSelectedStateProps = ({
  selected,
  role,
}: {
  selected?: boolean;
  role?: string;
}):
  | { 'aria-selected'?: boolean }
  | { 'aria-pressed': boolean }
  | { 'aria-checked': boolean } => {
  if (selected === undefined) {
    return {};
  }

  if (role === 'radio' || role === 'checkbox') {
    return { 'aria-checked': selected };
  }

  return Platform.OS === 'web' && role === 'button'
    ? { 'aria-pressed': selected }
    : { 'aria-selected': selected };
};

/**
 * Makes a row with a `value` selectable in a `List.SelectionGroup`. Returns
 * `null` for any other row.
 */
export const useListSelection = ({
  value,
  disabled,
  onPress,
  onBlur,
}: {
  value?: string;
  disabled?: boolean;
  onPress?: (e: GestureResponderEvent) => void;
  onBlur?: ((e: NativeSyntheticEvent<TargetedEvent>) => void) | null;
}) => {
  const group = React.useContext(ListSelectionGroupContext);

  const handlePress =
    group !== null && value !== undefined
      ? (e: GestureResponderEvent) => {
          onPress?.(e);
          group.onRowPress(value);
        }
      : undefined;

  const { keyHandlers, onBlur: handleSpaceKeyBlur } = useSpaceKeyPress({
    onPress: disabled ? undefined : handlePress,
  });

  if (group === null || value === undefined) {
    return null;
  }

  return {
    selected: group.selectedValues.includes(value),
    role: group.multiSelect ? ('checkbox' as const) : ('radio' as const),
    keyHandlers,
    pressProps: {
      onPress: handlePress,
      onBlur: (e: NativeSyntheticEvent<TargetedEvent>) => {
        handleSpaceKeyBlur(e);
        onBlur?.(e);
      },
    },
  };
};

/**
 * Tracks whether the description wraps to more lines, which changes the
 * row's vertical padding and where its leading and trailing elements sit.
 *
 * A removed description sends no layout event, so the row is multiline only
 * while it has a description.
 */
export const useListRow = (hasDescription: boolean) => {
  const [isDescriptionWrapped, setIsDescriptionWrapped] = React.useState(false);
  const isDescriptionMultiline = hasDescription && isDescriptionWrapped;

  const onDescriptionTextLayout = (event: TextLayoutEvent) => {
    setIsDescriptionWrapped(event.nativeEvent.lines.length >= 2);
  };

  const rowContext = React.useMemo(
    () => ({
      verticalPadding: isDescriptionMultiline
        ? ListTokens.threeLineVerticalPadding
        : ListTokens.verticalPadding,
    }),
    [isDescriptionMultiline]
  );

  return { isDescriptionMultiline, onDescriptionTextLayout, rowContext };
};

export const getRowContainerStyles = (
  hasDescription: boolean,
  isDescriptionMultiline: boolean
) => [
  rowStyles.container,
  hasDescription ? rowStyles.containerTwoLine : rowStyles.containerOneLine,
  isDescriptionMultiline && rowStyles.containerThreeLine,
];

/**
 * Fades the content of a disabled row: text, icons and custom elements.
 */
export const getRowContentStyle = (disabled?: boolean) =>
  disabled ? rowStyles.disabledContent : null;

const rowStyles = StyleSheet.create({
  container: {
    paddingVertical: ListTokens.verticalPadding,
    paddingEnd: ListTokens.trailingSpace,
    justifyContent: 'center',
  },
  containerOneLine: {
    minHeight: ListTokens.oneLineContainerHeight,
  },
  containerTwoLine: {
    minHeight: ListTokens.twoLineContainerHeight,
  },
  containerThreeLine: {
    paddingVertical: ListTokens.threeLineVerticalPadding,
  },
  disabledContent: {
    opacity: ListTokens.disabledContentOpacity,
  },
});
