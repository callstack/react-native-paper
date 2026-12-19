import * as React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import Animated from 'react-native-reanimated';

import {
  useHideOnDimensionsChange,
  useTimeout,
  useTooltipFade,
  useTriggerHover,
} from './hooks';
import { releaseSingletonSlot, takeSingletonSlot } from './registry';
import { Tokens } from './tokens';
import { getTooltipPosition } from './utils';
import { useLocale } from '../../core/locale';
import { useInternalTheme } from '../../core/theming';
import type { ThemeProp } from '../../theme/types';
import { useOverlayDismiss } from '../../utils/useOverlayDismiss';
import Portal from '../Portal/Portal';
import Text from '../Typography/Text';

/**
 * Props passed to the `children` render function. Spread them onto the trigger
 * element (and merge with your own handlers when you have them).
 */
export type TooltipTriggerProps = {
  onLongPress?: () => void;
  onPressOut?: () => void;
  delayLongPress?: number;
  onFocus?: () => void;
  onBlur?: () => void;
  'aria-label'?: string;
  'aria-describedby'?: string;
  accessibilityHint?: string;
};

export type Props = {
  /**
   * Render function returning the trigger element. The provided props wire the
   * tooltip's show/hide behavior and must be spread onto the returned element:
   *
   * ```js
   * <Tooltip title="Selected Camera" titleAsAriaLabel>
   *   {(props) => <IconButton {...props} icon="camera" selected onPress={() => {}} />}
   * </Tooltip>
   * ```
   */
  children: (props: TooltipTriggerProps) => React.ReactElement;
  /**
   * The number of milliseconds a user must touch the element before showing the tooltip.
   */
  enterTouchDelay?: number;
  /**
   * The number of milliseconds after the user stops touching an element before hiding the tooltip.
   */
  leaveTouchDelay?: number;
  /**
   * Tooltip title
   */
  title: string;
  /**
   * Uses the title as the trigger's accessible name instead of its description.
   * Set it for a trigger without a visible label, such as an icon button. Leave
   * it off when the trigger has its own name, or the title replaces it.
   */
  titleAsAriaLabel?: boolean;
  /**
   * Specifies the largest possible scale a title font can reach.
   */
  titleMaxFontSizeMultiplier?: number;
  /**
   * TestID used for testing purposes. Applied to the tooltip.
   */
  testID?: string;
  /**
   * @optional
   */
  theme?: ThemeProp;
};

/**
 * Tooltips display informative text when users hover over, focus on, or tap an element.
 *
 * Plain tooltips, when activated, display a text label identifying an element, such as a description of its function. Tooltips should include only short, descriptive text and avoid restating visible UI text.
 *
 * For tooltips with a title, supporting text and action buttons, see `Tooltip.Rich`.
 *
 * The trigger props make the trigger pressable, so the tooltip shows on a long
 * press. A `Card` or `Chip` trigger without `onPress` is still not announced as
 * a button, since activating it does nothing; its tooltip shows on a long
 * press, and on web on hover and keyboard focus.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { IconButton, Tooltip } from 'react-native-paper';
 *
 * const MyComponent = () => (
 *   <Tooltip title="Selected Camera" titleAsAriaLabel>
 *     {(props) => <IconButton {...props} icon="camera" selected onPress={() => {}} />}
 *   </Tooltip>
 * );
 *
 * export default MyComponent;
 * ```
 */
const Tooltip = ({
  children,
  enterTouchDelay = 500,
  leaveTouchDelay = 1500,
  title,
  titleAsAriaLabel = false,
  theme: themeOverrides,
  titleMaxFontSizeMultiplier,
  testID,
}: Props) => {
  const theme = useInternalTheme(themeOverrides);
  const { direction } = useLocale();
  const [visible, setVisible] = React.useState(false);
  const { rendered, measurement, fadeStyle, onLayout, childrenWrapperRef } =
    useTooltipFade(theme, visible);
  const tooltipId = React.useId();
  const showTimer = useTimeout();
  const hideTimer = useTimeout();

  const hide = React.useCallback(() => setVisible(false), []);

  useHideOnDimensionsChange(hide);

  React.useEffect(() => {
    if (!visible) {
      return undefined;
    }
    return () => releaseSingletonSlot(hide);
  }, [visible, hide]);

  // Web: Escape closes it, as focus alone keeps it open
  useOverlayDismiss({
    enabled: visible && Platform.OS === 'web',
    dismissable: true,
    onDismiss: hide,
  });

  const show = React.useCallback(() => {
    showTimer.clear();
    hideTimer.clear();
    takeSingletonSlot(hide);
    setVisible(true);
  }, [showTimer, hideTimer, hide]);

  const handleTouchStart = () => {
    if (Platform.OS === 'web') {
      hideTimer.clear();
      showTimer.schedule(show, enterTouchDelay);
    } else {
      show();
    }
  };

  const handleTouchEnd = () => {
    showTimer.clear();
    hideTimer.schedule(hide, leaveTouchDelay);
  };

  const { hoveringRef, consumeTouchFocus, wrapperProps } = useTriggerHover({
    wrapperRef: childrenWrapperRef,
    onEnter: handleTouchStart,
    onLeave: handleTouchEnd,
  });

  // Web: releasing a click on the hovered trigger mustn't hide the tooltip
  // the hover opened; the pointer leaving does
  const handlePressOut = () => {
    if (Platform.OS === 'web' && hoveringRef.current) {
      return;
    }
    handleTouchEnd();
  };

  const triggerProps: TooltipTriggerProps = {
    // on web too, so touchscreen users can still show it
    onLongPress: handleTouchStart,
    onPressOut: handlePressOut,
    delayLongPress: enterTouchDelay,
    ...(Platform.OS === 'web'
      ? {
          // keyboard focus shows it without the hover delay; a tap's focus
          // doesn't, as a long-press shows it on touch
          onFocus: () => {
            if (!consumeTouchFocus()) show();
          },
          onBlur: handleTouchEnd,
        }
      : {}),
    ...(titleAsAriaLabel
      ? { 'aria-label': title }
      : Platform.OS === 'web'
        ? { 'aria-describedby': tooltipId }
        : { accessibilityHint: title }),
  };

  return (
    <>
      {rendered && (
        <Portal>
          <Animated.View
            nativeID={tooltipId}
            role="tooltip"
            testID={testID}
            onLayout={onLayout}
            pointerEvents="none"
            style={[
              styles.tooltip,
              {
                backgroundColor: theme.colors[Tokens.plain.container],
                ...getTooltipPosition(measurement, direction),
                borderRadius: theme.shapes.corner[Tokens.plain.shape],
              },
              fadeStyle,
            ]}
          >
            <Text
              numberOfLines={Tokens.plain.maxLines}
              selectable={false}
              variant={Tokens.plain.typescale}
              style={{ color: theme.colors[Tokens.plain.content] }}
              maxFontSizeMultiplier={titleMaxFontSizeMultiplier}
            >
              {title}
            </Text>
          </Animated.View>
        </Portal>
      )}
      {Platform.OS === 'web' ? (
        <View
          ref={childrenWrapperRef}
          collapsable={false}
          style={styles.pressContainer}
          {...wrapperProps}
        >
          {children(triggerProps)}
        </View>
      ) : (
        <Pressable
          ref={childrenWrapperRef}
          collapsable={false}
          accessible={false}
          // Pressable is focusable by default, which on Android makes the
          // wrapper a keyboard and TalkBack stop before the trigger
          focusable={false}
          style={styles.pressContainer}
          onLongPress={handleTouchStart}
          onPressOut={handleTouchEnd}
          delayLongPress={enterTouchDelay}
        >
          {children(triggerProps)}
        </Pressable>
      )}
    </>
  );
};

Tooltip.displayName = 'Tooltip';

const styles = StyleSheet.create({
  tooltip: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: Tokens.plain.paddingHorizontal,
    paddingVertical: Tokens.plain.paddingVertical,
    minHeight: Tokens.plain.minHeight,
    minWidth: Tokens.plain.minWidth,
    maxWidth: Tokens.plain.maxWidth,
  },
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  pressContainer: {
    ...(Platform.OS === 'web' && { cursor: 'default' }),
  } as ViewStyle,
});

export default Tooltip;
