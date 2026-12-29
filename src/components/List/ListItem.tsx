import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import type {
  ColorValue,
  GestureResponderEvent,
  StyleProp,
  TextProps,
  TextStyle,
  ViewStyle,
} from 'react-native';

import { ListAccordionContext } from './ListAccordionContext';
import { ListItemContext } from './ListItemContext';
import ListSelectedDisabledLayer from './ListSelectedDisabledLayer';
import { ListTokens } from './tokens';
import {
  ListRowContext,
  getAccessoryStyles,
  getListColors,
  getRowContainerStyles,
  getRowContentStyle,
  getSelectedContainerColor,
  getSelectedStateProps,
  useListRow,
} from './utils';
import type { Style } from './utils';
import { useInternalTheme } from '../../core/theming';
import type { ThemeProp } from '../../theme/types';
import TouchableRipple from '../TouchableRipple/TouchableRipple';
import type { Props as TouchableRippleProps } from '../TouchableRipple/TouchableRipple';
import Text from '../Typography/Text';

type Title =
  | React.ReactNode
  | ((props: {
      selectable: boolean;
      ellipsizeMode: TextProps['ellipsizeMode'];
      color: ColorValue;
      fontSize: number;
    }) => React.ReactNode);

type Description =
  | React.ReactNode
  | ((props: {
      selectable: boolean;
      ellipsizeMode: TextProps['ellipsizeMode'];
      color: ColorValue;
      fontSize: number;
    }) => React.ReactNode);

export type Props = Omit<
  React.PropsWithoutRef<TouchableRippleProps>,
  'children'
> & {
  /**
   * Title text for the list item.
   */
  title: Title;
  /**
   * Description text for the list item or callback which returns a React element to display the description.
   */
  description?: Description;
  /**
   * Element to display in the leading slot. Takes precedence over `left`.
   */
  leading?: React.ReactNode;
  /**
   * Element to display in the trailing slot. Takes precedence over `right`.
   * It is part of the pressable item, so put buttons in `trailingActions`.
   */
  trailing?: React.ReactNode;
  /**
   * Actions to display after the trailing slot, such as one or more
   * `IconButton`s in a fragment. They sit next to the pressable item, not
   * inside it, so each one is its own target for presses, keyboard focus and
   * screen readers. `disabled` does not apply to them.
   */
  trailingActions?: React.ReactNode;
  /**
   * Callback which returns a React element to display on the left side.
   * @deprecated Use `leading` instead. `left` will be removed in 7.0.
   */
  left?: (props: { color: ColorValue; style: Style }) => React.ReactNode;
  /**
   * Callback which returns a React element to display on the right side.
   * @deprecated Use `trailing` instead. `right` will be removed in 7.0.
   */
  right?: (props: { color: ColorValue; style?: Style }) => React.ReactNode;
  /**
   * Whether to highlight the list item as selected.
   */
  selected?: boolean;
  /**
   * Whether the list item is disabled. A disabled item does not respond to
   * presses, and its content is shown at 38% opacity.
   */
  disabled?: boolean;
  /**
   * Function to execute on press.
   */
  onPress?: (e: GestureResponderEvent) => void;
  /**
   * @optional
   */
  theme?: ThemeProp;
  /**
   * Style that is passed to the root TouchableRipple container. With
   * `trailingActions`, it goes to the view around the TouchableRipple and the
   * actions.
   */
  style?: StyleProp<ViewStyle>;
  ref?: React.Ref<React.ComponentRef<typeof View>>;
  /**
   * Style that is passed to the outermost container that wraps the entire content, including left and right items and both title and description.
   */
  containerStyle?: StyleProp<ViewStyle>;
  /**
   * Style that is passed to the content container, which wraps the title and description.
   */
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Style that is passed to Title element.
   */
  titleStyle?: StyleProp<TextStyle>;
  /**
   * Style that is passed to Description element.
   */
  descriptionStyle?: StyleProp<TextStyle>;
  /**
   * Truncate Title text such that the total number of lines does not
   * exceed this number.
   */
  titleNumberOfLines?: number;
  /**
   * Truncate Description text such that the total number of lines does not
   * exceed this number.
   */
  descriptionNumberOfLines?: number;
  /**
   * Ellipsize Mode for the Title.  One of `'head'`, `'middle'`, `'tail'`, `'clip'`.
   *
   * See [`ellipsizeMode`](https://reactnative.dev/docs/text#ellipsizemode)
   */
  titleEllipsizeMode?: TextProps['ellipsizeMode'];
  /**
   * Ellipsize Mode for the Description.  One of `'head'`, `'middle'`, `'tail'`, `'clip'`.
   *
   * See [`ellipsizeMode`](https://reactnative.dev/docs/text#ellipsizemode)
   */
  descriptionEllipsizeMode?: TextProps['ellipsizeMode'];
  /**
   * Specifies the largest possible scale a title font can reach.
   */
  titleMaxFontSizeMultiplier?: number;
  /**
   * Specifies the largest possible scale a description font can reach.
   */
  descriptionMaxFontSizeMultiplier?: number;
  /**
   * TestID used for testing purposes
   */
  testID?: string;
};

/**
 * A component to show tiles inside a List.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { List } from 'react-native-paper';
 *
 * const MyComponent = () => (
 *   <List.Item
 *     title="First Item"
 *     description="Item description"
 *     leading={<List.Icon icon="folder" />}
 *   />
 * );
 *
 * export default MyComponent;
 * ```
 *
 * @extends TouchableRipple props https://callstack.github.io/react-native-paper/docs/components/TouchableRipple
 */
const ListItem = ({
  left,
  right,
  leading,
  trailing,
  trailingActions,
  title,
  description,
  selected,
  disabled,
  onPress,
  theme: themeOverrides,
  style,
  containerStyle,
  contentStyle,
  titleStyle,
  titleNumberOfLines = 1,
  descriptionNumberOfLines = 2,
  titleEllipsizeMode,
  descriptionEllipsizeMode,
  descriptionStyle,
  descriptionMaxFontSizeMultiplier,
  titleMaxFontSizeMultiplier,
  testID,
  ref,
  ...rest
}: Props) => {
  const theme = useInternalTheme(themeOverrides);
  const { hasLeft } = React.useContext(ListAccordionContext);
  const shouldIndent =
    hasLeft && !left && !right && !leading && !trailing && !trailingActions;
  const { isDescriptionMultiline, onDescriptionTextLayout, rowContext } =
    useListRow(!!description);

  const backgroundColor = getSelectedContainerColor({
    theme,
    selected,
    disabled,
  });
  const {
    titleColor,
    descriptionColor,
    leadingIconColor: leadingColor,
    trailingIconColor: trailingColor,
  } = getListColors({ theme, selected, disabled });

  const renderDescription = (
    descriptionColor: ColorValue,
    description?: Description | null
  ) => {
    return typeof description === 'function' ? (
      description({
        selectable: false,
        ellipsizeMode: descriptionEllipsizeMode,
        color: descriptionColor,
        fontSize: theme.fonts.bodyMedium.fontSize,
      })
    ) : (
      <Text
        variant="bodyMedium"
        theme={theme}
        selectable={false}
        numberOfLines={descriptionNumberOfLines}
        ellipsizeMode={descriptionEllipsizeMode}
        style={[{ color: descriptionColor }, descriptionStyle]}
        onTextLayout={onDescriptionTextLayout}
        maxFontSizeMultiplier={descriptionMaxFontSizeMultiplier}
      >
        {description}
      </Text>
    );
  };

  const renderTitle = () => {
    return typeof title === 'function' ? (
      title({
        selectable: false,
        ellipsizeMode: titleEllipsizeMode,
        color: titleColor,
        fontSize: theme.fonts.bodyLarge.fontSize,
      })
    ) : (
      <Text
        variant="bodyLarge"
        theme={theme}
        selectable={false}
        ellipsizeMode={titleEllipsizeMode}
        numberOfLines={titleNumberOfLines}
        style={[{ color: titleColor }, titleStyle]}
        maxFontSizeMultiplier={titleMaxFontSizeMultiplier}
      >
        {title}
      </Text>
    );
  };

  const leadingContext = React.useMemo(
    () => ({ color: leadingColor, slot: 'leading' as const }),
    [leadingColor]
  );
  const trailingContext = React.useMemo(
    () => ({ color: trailingColor, slot: 'trailing' as const }),
    [trailingColor]
  );

  const renderLeading = () => {
    const accessoryStyle = getAccessoryStyles(
      isDescriptionMultiline,
      description
    );

    if (leading) {
      return (
        <ListItemContext.Provider value={leadingContext}>
          <View style={accessoryStyle}>{leading}</View>
        </ListItemContext.Provider>
      );
    }

    return left ? left({ color: leadingColor, style: accessoryStyle }) : null;
  };

  const renderTrailing = () => {
    const accessoryStyle = getAccessoryStyles(
      isDescriptionMultiline,
      description
    );

    if (trailing) {
      return (
        <ListItemContext.Provider value={trailingContext}>
          <View style={accessoryStyle}>{trailing}</View>
        </ListItemContext.Provider>
      );
    }

    return right
      ? right({ color: trailingColor, style: accessoryStyle })
      : null;
  };

  // A caller's own `role` or `accessibilityRole` wins, and the selected state
  // follows it. React Native gives `role` precedence over `accessibilityRole`,
  // so a default `role` would hide the caller's `accessibilityRole`.
  const role =
    rest.role ?? (onPress && !rest.accessibilityRole ? 'button' : undefined);

  const containerStyles = [{ backgroundColor }, style];
  const selectedDisabledLayer =
    selected && disabled ? <ListSelectedDisabledLayer theme={theme} /> : null;

  const item = (
    <TouchableRipple
      // Before `rest`, so a caller's own value wins
      focusRing="inward"
      role={role}
      {...getSelectedStateProps({
        selected,
        role: role ?? rest.accessibilityRole,
      })}
      aria-disabled={disabled}
      {...rest}
      ref={ref}
      style={[
        getRowContainerStyles(!!description, isDescriptionMultiline),
        shouldIndent && styles.indent,
        ...(trailingActions ? [styles.itemWithActions] : containerStyles),
      ]}
      onPress={onPress}
      disabled={disabled}
      theme={theme}
      testID={testID}
    >
      {trailingActions ? null : selectedDisabledLayer}
      <View style={[styles.row, getRowContentStyle(disabled), containerStyle]}>
        {renderLeading()}
        <View style={[styles.item, styles.content, contentStyle]}>
          {renderTitle()}

          {description
            ? renderDescription(descriptionColor, description)
            : null}
        </View>
        {renderTrailing()}
      </View>
    </TouchableRipple>
  );

  return (
    <ListRowContext.Provider value={rowContext}>
      {trailingActions ? (
        <View style={[styles.containerWithActions, ...containerStyles]}>
          {selectedDisabledLayer}
          {item}
          <View
            style={[
              styles.trailingActions,
              isDescriptionMultiline && styles.trailingActionsThreeLine,
            ]}
          >
            <ListItemContext.Provider value={trailingContext}>
              {trailingActions}
            </ListItemContext.Provider>
          </View>
        </View>
      ) : (
        item
      )}
    </ListRowContext.Provider>
  );
};

ListItem.displayName = 'List.Item';

const styles = StyleSheet.create({
  indent: {
    paddingStart: 40,
  },
  row: {
    width: '100%',
    flexDirection: 'row',
  },
  item: {
    paddingStart: ListTokens.leadingSpace,
  },
  content: {
    flexShrink: 1,
    flexGrow: 1,
    justifyContent: 'center',
  },
  containerWithActions: {
    flexDirection: 'row',
  },
  itemWithActions: {
    flex: 1,
  },
  trailingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingEnd: ListTokens.trailingSpace,
  },
  trailingActionsThreeLine: {
    alignItems: 'flex-start',
    paddingVertical: ListTokens.threeLineVerticalPadding,
  },
});

export default ListItem;
