import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import type {
  ColorValue,
  GestureResponderEvent,
  LayoutChangeEvent,
  PressableAndroidRippleConfig,
  StyleProp,
  TextStyle,
  ViewProps,
  ViewStyle,
} from 'react-native';

import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type CSSStyle,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ListAccordionContext } from './ListAccordionContext';
import { ListAccordionGroupContext } from './ListAccordionGroup';
import ListSelectedDisabledLayer from './ListSelectedDisabledLayer';
import { ListTokens } from './tokens';
import type { Style } from './utils';
import {
  ListRowContext,
  getAccessoryStyles,
  getListColors,
  getRowContainerStyles,
  getRowContentStyle,
  getSelectedContainerColor,
  getSelectedStateProps,
  useListRow,
  useListSelection,
} from './utils';
import { useLocale } from '../../core/locale';
import { useInternalTheme } from '../../core/theming';
import { useReduceMotion } from '../../theme/accessibility/ReduceMotionContext';
import { getTransition } from '../../theme/tokens/sys/motion';
import type { ThemeProp } from '../../theme/types';
import MaterialCommunityIcon from '../MaterialCommunityIcon';
import TouchableRipple from '../TouchableRipple/TouchableRipple';
import type { Props as TouchableRippleProps } from '../TouchableRipple/TouchableRipple';
import Text from '../Typography/Text';

type ContentPhase = 'collapsed' | 'expanded' | 'collapsing';

export type Props = {
  /**
   * Title text for the list accordion.
   */
  title: React.ReactNode;
  /**
   * Description text for the list accordion.
   */
  description?: React.ReactNode;
  /**
   * Callback which returns a React element to display on the left side.
   */
  left?: (props: { color: ColorValue; style: Style }) => React.ReactNode;
  /**
   * Callback which returns a React element to display on the right side.
   */
  right?: (props: { isExpanded: boolean }) => React.ReactNode;
  /**
   * Whether the accordion is expanded
   * If this prop is provided, the accordion will behave as a "controlled component".
   * You'll need to update this prop when you want to toggle the component or on `onPress`.
   */
  expanded?: boolean;
  /**
   * Whether to highlight the accordion as selected. Ignored when a `List.SelectionGroup` selects the accordion by its `value`.
   */
  selected?: boolean;
  /**
   * Value of the accordion in a `List.SelectionGroup`. Pressing the accordion selects it, and its trailing icon becomes a separate button that expands it.
   * The button is named after `aria-label`, or after `title` when it is a string. Has no effect outside of a `List.SelectionGroup`.
   */
  value?: string;
  /**
   * Whether the accordion is disabled. A disabled accordion does not expand or
   * collapse on press, and its header content is shown at 38% opacity.
   */
  disabled?: boolean;
  /**
   * Function to execute on press. When the accordion has a `value` in a `List.SelectionGroup`, it is executed on press of the trailing button.
   */
  onPress?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute on long press.
   */
  onLongPress?: (e: GestureResponderEvent) => void;
  /**
   * The number of milliseconds a user must touch the element before executing `onLongPress`.
   */
  delayLongPress?: number;
  /**
   * Content of the section.
   */
  children: React.ReactNode;
  /**
   * @optional
   */
  theme?: ThemeProp;
  /**
   * Type of background drawable to display the feedback (Android).
   * https://reactnative.dev/docs/pressable#rippleconfig
   */
  background?: PressableAndroidRippleConfig;
  /**
   * Style that is passed to the root TouchableRipple container.
   */
  style?: StyleProp<ViewStyle>;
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
   * Specifies the largest possible scale a title font can reach.
   */
  titleMaxFontSizeMultiplier?: number;
  /**
   * Specifies the largest possible scale a description font can reach.
   */
  descriptionMaxFontSizeMultiplier?: number;
  /**
   * Id is used for distinguishing specific accordion when using List.AccordionGroup. Property is required when using List.AccordionGroup and has no impact on behavior when using standalone List.Accordion.
   */
  id?: string | number;
  /**
   * TestID used for testing purposes
   */
  testID?: string;
  /**
   * Accessibility label for the TouchableRipple. This is read by the screen reader when the user taps the touchable.
   */
  'aria-label'?: string;
  /**
   * `pointerEvents` passed to the `View` container
   */
  pointerEvents?: ViewProps['pointerEvents'];
  /**
   * Amount of space between the touchable area and the edge of the component.
   * This can be used to enlarge the touchable area beyond the visible component.
   */
  hitSlop?: TouchableRippleProps['hitSlop'];
};

/**
 * A component used to display an expandable list item.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { List } from 'react-native-paper';
 *
 * const MyComponent = () => {
 *   const [expanded, setExpanded] = React.useState(true);
 *
 *   const handlePress = () => setExpanded(!expanded);
 *
 *   return (
 *     <List.Section title="Accordions">
 *       <List.Accordion
 *         title="Uncontrolled Accordion"
 *         left={props => <List.Icon {...props} icon="folder" />}>
 *         <List.Item title="First item" />
 *         <List.Item title="Second item" />
 *       </List.Accordion>
 *
 *       <List.Accordion
 *         title="Controlled Accordion"
 *         left={props => <List.Icon {...props} icon="folder" />}
 *         expanded={expanded}
 *         onPress={handlePress}>
 *         <List.Item title="First item" />
 *         <List.Item title="Second item" />
 *       </List.Accordion>
 *     </List.Section>
 *   );
 * };
 *
 * export default MyComponent;
 * ```
 */
const ListAccordion = ({
  left,
  right,
  title,
  description,
  children,
  theme: themeOverrides,
  titleStyle,
  descriptionStyle,
  titleNumberOfLines = 1,
  descriptionNumberOfLines = 2,
  style,
  containerStyle,
  contentStyle,
  id,
  testID,
  background,
  onPress,
  onLongPress,
  delayLongPress,
  expanded: expandedProp,
  selected: selectedProp,
  value,
  disabled,
  'aria-label': ariaLabel,
  pointerEvents = 'none',
  titleMaxFontSizeMultiplier,
  descriptionMaxFontSizeMultiplier,
  hitSlop,
}: Props) => {
  const theme = useInternalTheme(themeOverrides);
  const { direction } = useLocale();
  const [expanded, setExpanded] = React.useState<boolean>(
    expandedProp || false
  );
  const { isDescriptionMultiline, onDescriptionTextLayout, rowContext } =
    useListRow(!!description);

  const handlePressAction = (e: GestureResponderEvent) => {
    onPress?.(e);

    if (expandedProp === undefined) {
      // Only update state of the `expanded` prop was not passed
      // If it was passed, the component will act as a controlled component
      setExpanded((expanded) => !expanded);
    }
  };

  const expandedInternal = expandedProp !== undefined ? expandedProp : expanded;

  const groupContext = React.useContext(ListAccordionGroupContext);
  if (groupContext !== null && (id === undefined || id === null || id === '')) {
    throw new Error(
      'List.Accordion is used inside a List.AccordionGroup without specifying an id prop.'
    );
  }
  const isExpanded = groupContext
    ? groupContext.expandedId === id
    : expandedInternal;

  const reduceMotion = useReduceMotion();
  const reanimatedReduceMotion = reduceMotion
    ? ReduceMotion.Always
    : ReduceMotion.Never;

  const timingConfig = React.useMemo(
    () => ({
      duration: theme.motion.duration.medium2,
      easing: Easing.bezier(...theme.motion.easing.emphasized),
      reduceMotion: reanimatedReduceMotion,
    }),
    [
      theme.motion.duration.medium2,
      theme.motion.easing.emphasized,
      reanimatedReduceMotion,
    ]
  );

  const chevronStyle: CSSStyle<ViewStyle> = {
    transform: [{ rotate: isExpanded ? '180deg' : '0deg' }],
    ...getTransition<ViewStyle>(
      theme,
      ['transform'],
      'medium2',
      'emphasized',
      reduceMotion
    ),
  };

  const [contentPhase, setContentPhase] = React.useState<ContentPhase>(
    isExpanded ? 'expanded' : 'collapsed'
  );
  // A shared value, so a nested accordion that animates does not re-render
  // this one on every frame
  const contentHeight = useSharedValue(0);

  if (isExpanded && contentPhase !== 'expanded') {
    setContentPhase('expanded');
  } else if (!isExpanded && contentPhase === 'expanded') {
    setContentPhase('collapsing');
  }

  const contentProgress = useSharedValue(isExpanded ? 1 : 0);

  React.useEffect(() => {
    // Only a finished collapse re-renders, to unmount the content. A finished
    // expand changes nothing in React state: `contentTransitionStyle` and
    // `contentMeasureStyle` switch to the expanded layout on the UI thread.
    const finishCollapse = (finished: boolean) => {
      if (!finished || isExpanded) {
        return;
      }

      setContentPhase((phase) =>
        phase === 'collapsing' ? 'collapsed' : phase
      );
    };

    contentProgress.value = withTiming(
      isExpanded ? 1 : 0,
      timingConfig,
      (finished) => scheduleOnRN(finishCollapse, finished ?? false)
    );
  }, [isExpanded, contentProgress, timingConfig]);

  const contentTransitionStyle = useAnimatedStyle(() => {
    const settled = isExpanded && contentProgress.value === 1;

    return {
      height: settled ? 'auto' : contentProgress.value * contentHeight.value,
      opacity: contentProgress.value,
      // Clip only while animating, so shadows and badges in the expanded
      // content are not cut off
      overflow: settled ? 'visible' : 'hidden',
    };
  });

  // While it animates, the content is measured out of the layout flow, where
  // its height isn't limited to the wrapper's. It leaves the flow in the same
  // frame as the wrapper's height changes from `auto` to a number: switched
  // in a regular style, it would leave a frame earlier, and the wrapper would
  // shrink to nothing for that frame when a collapse starts.
  const contentMeasureStyle = useAnimatedStyle(() => ({
    position:
      isExpanded && contentProgress.value === 1 ? 'relative' : 'absolute',
  }));

  const onContentLayout = (event: LayoutChangeEvent) => {
    contentHeight.value = event.nativeEvent.layout.height;
  };

  const selection = useListSelection({ value, disabled });
  const selected = selection ? selection.selected : selectedProp;

  const { titleColor, descriptionColor, leadingIconColor, expandIconColor } =
    getListColors({ theme, selected, disabled });

  const handlePress =
    groupContext && id !== undefined
      ? () => groupContext.onAccordionPress(id)
      : handlePressAction;

  const hasLeft = left != null;
  const accordionContext = React.useMemo(() => ({ hasLeft }), [hasLeft]);

  const rowContent = (
    <>
      {left
        ? left({
            color: leadingIconColor,
            style: getAccessoryStyles(isDescriptionMultiline, description),
          })
        : null}
      <View style={[styles.contentItem, styles.content, contentStyle]}>
        <Text
          variant="bodyLarge"
          theme={theme}
          selectable={false}
          numberOfLines={titleNumberOfLines}
          style={[
            {
              color: titleColor,
            },
            titleStyle,
          ]}
          maxFontSizeMultiplier={titleMaxFontSizeMultiplier}
        >
          {title}
        </Text>
        {description ? (
          <Text
            variant="bodyMedium"
            theme={theme}
            selectable={false}
            numberOfLines={descriptionNumberOfLines}
            style={[
              {
                color: descriptionColor,
              },
              descriptionStyle,
            ]}
            onTextLayout={onDescriptionTextLayout}
            maxFontSizeMultiplier={descriptionMaxFontSizeMultiplier}
          >
            {description}
          </Text>
        ) : null}
      </View>
    </>
  );

  const trailingItem = (
    <View style={styles.trailingItem}>
      {right ? (
        right({
          isExpanded: isExpanded,
        })
      ) : (
        <Animated.View style={chevronStyle}>
          <MaterialCommunityIcon
            name="chevron-down"
            color={expandIconColor}
            size={24}
            direction={direction}
          />
        </Animated.View>
      )}
    </View>
  );

  return (
    <View>
      <View
        style={{
          backgroundColor:
            getSelectedContainerColor({ theme, selected, disabled }) ??
            theme.colors[ListTokens.containerColor],
        }}
      >
        {selected && disabled ? (
          <ListSelectedDisabledLayer theme={theme} />
        ) : null}
        <ListRowContext.Provider value={rowContext}>
          {selection ? (
            <View style={[styles.selectableHeader, style]}>
              <TouchableRipple
                style={[
                  getRowContainerStyles(!!description, isDescriptionMultiline),
                  styles.selectableRow,
                ]}
                focusRing="inward"
                {...selection.keyHandlers}
                {...selection.pressProps}
                disabled={disabled}
                onLongPress={onLongPress}
                delayLongPress={delayLongPress}
                role={selection.role}
                {...getSelectedStateProps(selection)}
                aria-disabled={disabled}
                aria-label={ariaLabel}
                testID={testID}
                theme={theme}
                background={background}
                borderless
                hitSlop={hitSlop}
              >
                <View
                  style={[
                    styles.row,
                    getRowContentStyle(disabled),
                    containerStyle,
                  ]}
                  pointerEvents={pointerEvents}
                >
                  {rowContent}
                </View>
              </TouchableRipple>
              <TouchableRipple
                style={styles.expandButton}
                focusRing="inward"
                onPress={handlePress}
                disabled={disabled}
                role="button"
                aria-expanded={isExpanded}
                aria-disabled={disabled}
                aria-label={
                  ariaLabel ?? (typeof title === 'string' ? title : undefined)
                }
                theme={theme}
                background={background}
                borderless
              >
                <View
                  style={getRowContentStyle(disabled)}
                  pointerEvents={pointerEvents}
                >
                  {trailingItem}
                </View>
              </TouchableRipple>
            </View>
          ) : (
            <TouchableRipple
              style={[
                getRowContainerStyles(!!description, isDescriptionMultiline),
                style,
              ]}
              // A full-width row, like List.Item: an outward ring would run into
              // the rows around it.
              focusRing="inward"
              onPress={handlePress}
              disabled={disabled}
              onLongPress={onLongPress}
              delayLongPress={delayLongPress}
              role="button"
              aria-expanded={isExpanded}
              {...getSelectedStateProps({ selected, role: 'button' })}
              aria-disabled={disabled}
              aria-label={ariaLabel}
              testID={testID}
              theme={theme}
              background={background}
              borderless
              hitSlop={hitSlop}
            >
              <View
                style={[
                  styles.row,
                  getRowContentStyle(disabled),
                  containerStyle,
                ]}
                pointerEvents={pointerEvents}
              >
                {rowContent}
                {trailingItem}
              </View>
            </TouchableRipple>
          )}
        </ListRowContext.Provider>
      </View>

      {contentPhase !== 'collapsed' ? (
        <Animated.View style={contentTransitionStyle}>
          <Animated.View
            onLayout={onContentLayout}
            style={[styles.measuredContent, contentMeasureStyle]}
          >
            <ListAccordionContext.Provider value={accordionContext}>
              {children}
            </ListAccordionContext.Provider>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
};

ListAccordion.displayName = 'List.Accordion';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  contentItem: {
    paddingStart: ListTokens.leadingSpace,
  },
  trailingItem: {
    alignSelf: 'center',
    paddingStart: ListTokens.leadingSpace,
  },
  // Offsets for when `contentMeasureStyle` positions the content absolutely
  measuredContent: {
    top: 0,
    left: 0,
    right: 0,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  selectableHeader: {
    flexDirection: 'row',
  },
  selectableRow: {
    flex: 1,
    paddingEnd: 0,
  },
  expandButton: {
    justifyContent: 'center',
    paddingEnd: ListTokens.trailingSpace,
  },
});

export default ListAccordion;
