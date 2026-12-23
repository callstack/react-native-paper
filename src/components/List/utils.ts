import * as React from 'react';
import { Platform, StyleSheet } from 'react-native';
import type {
  ColorValue,
  StyleProp,
  TextLayoutEvent,
  TextProps,
  ViewStyle,
} from 'react-native';

import { ListTokens } from './tokens';
import type { ColorRole, InternalTheme, ThemeProp } from '../../theme/types';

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
  overlineColor: ColorValue;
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
    overlineColor: pick(ListTokens.overlineColor),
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
 * The selected state for screen readers. On native, `aria-selected` is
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
}): { 'aria-selected'?: boolean } | { 'aria-pressed': boolean } => {
  if (selected === undefined) {
    return {};
  }

  return Platform.OS === 'web' && role === 'button'
    ? { 'aria-pressed': selected }
    : { 'aria-selected': selected };
};

/**
 * Tracks whether the row has three lines of text, which changes its vertical
 * padding and where its leading and trailing elements sit. A row has three
 * lines when its description wraps, or when it has both an overline and a
 * description.
 *
 * A removed description sends no layout event, so the row has three lines only
 * while it has a description.
 */
export const useListRow = (hasDescription: boolean, hasOverline = false) => {
  const [isDescriptionWrapped, setIsDescriptionWrapped] = React.useState(false);
  const isThreeLine = hasDescription && (hasOverline || isDescriptionWrapped);

  const onDescriptionTextLayout = (event: TextLayoutEvent) => {
    setIsDescriptionWrapped(event.nativeEvent.lines.length >= 2);
  };

  const rowContext = React.useMemo(
    () => ({
      verticalPadding: isThreeLine
        ? ListTokens.threeLineVerticalPadding
        : ListTokens.verticalPadding,
    }),
    [isThreeLine]
  );

  return { isThreeLine, onDescriptionTextLayout, rowContext };
};

const getRowHeightStyle = (hasDescription: boolean, hasOverline: boolean) => {
  if (hasDescription && hasOverline) {
    return rowStyles.containerOverlineAndDescription;
  }

  return hasDescription || hasOverline
    ? rowStyles.containerTwoLine
    : rowStyles.containerOneLine;
};

export const getRowContainerStyles = (
  hasDescription: boolean,
  isThreeLine: boolean,
  hasOverline = false
) => [
  rowStyles.container,
  getRowHeightStyle(hasDescription, hasOverline),
  isThreeLine && rowStyles.containerThreeLine,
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
  // A wrapped description fills the 88dp on its own, but an overline's line
  // height is smaller, so this row needs a minimum
  containerOverlineAndDescription: {
    minHeight: ListTokens.threeLineContainerHeight,
  },
  containerThreeLine: {
    paddingVertical: ListTokens.threeLineVerticalPadding,
  },
  disabledContent: {
    opacity: ListTokens.disabledContentOpacity,
  },
});
