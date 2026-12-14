import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type {
  ColorValue,
  GestureResponderEvent,
  PressableAndroidRippleConfig,
  StyleProp,
  TextProps,
  TextStyle,
  ViewProps,
  ViewStyle,
} from 'react-native';

import { ChipTokens } from './tokens';
import { getChipColors } from './utils';
import { useInternalTheme } from '../../core/theming';
import { tokens } from '../../theme/tokens';
import type { ThemeProp } from '../../theme/types';
import hasTouchHandler from '../../utils/hasTouchHandler';
import { isKeyboardFocusEvent } from '../../utils/isKeyboardFocusEvent';
import { mergeDataSetProps, useFocusRing } from '../../utils/useFocusRing';
import type { IconSource } from '../Icon';
import Icon from '../Icon';
import Surface from '../Surface';
import TouchableRipple from '../TouchableRipple/TouchableRipple';
import type { Props as TouchableRippleProps } from '../TouchableRipple/TouchableRipple';
import Text from '../Typography/Text';

const TRAILING_ICON_AREA_SIZE = ChipTokens.containerHeight;
const TRAILING_ICON_INSET = (TRAILING_ICON_AREA_SIZE - ChipTokens.iconSize) / 2;
const TRAILING_FOCUS_RING_SIZE =
  24 - 2 * tokens.md.sys.state.focusIndicator.outerOffset;

export type Props = Omit<ViewProps, 'style'> & {
  /**
   * Mode of the chip.
   * - `flat` - chip with a filled container.
   * - `outlined` - chip with an outline when unselected.
   */
  mode?: 'flat' | 'outlined';
  /**
   * Text content of the `Chip`.
   */
  children: React.ReactNode;
  /**
   * Leading icon to display for the `Chip`. Takes precedence over `avatar` when both are specified.
   */
  icon?: IconSource;
  /**
   * Leading avatar to display for the `Chip`, rendered as is inside a clipped 24dp circle. Size it to 24dp yourself, for example `<Avatar.Image size={24} />` or an `<Image>` with a 24x24 `style`: an unsized `<Image>` keeps its natural size and is cropped to the circle. Ignored when `icon` is also specified.
   */
  avatar?: React.ReactNode;
  /**
   * Trailing icon to display for the `Chip`, independent of the close button (e.g. a dropdown or info icon).
   * Takes precedence over `onClose`'s close icon when both are specified.
   */
  trailingIcon?: IconSource;
  /**
   * Function to execute when the trailing icon is pressed. Only called when `trailingIcon` is specified.
   * Without it the trailing icon is decorative: not focusable and not announced as a button.
   */
  onTrailingIconPress?: (e: GestureResponderEvent) => void;
  /**
   * Accessibility label for the trailing icon. This is read by the screen reader when the user taps the trailing icon.
   */
  trailingIconAccessibilityLabel?: string;
  /**
   * testID for the trailing icon button.
   */
  trailingIconTestID?: string;
  /**
   * Icon to display as the close button for the `Chip`, rendered in the trailing icon slot. The icon appears only
   * when `onClose` is specified and `trailingIcon` is not.
   */
  closeIcon?: IconSource;
  /**
   * Whether chip is selected.
   */
  selected?: boolean;
  /**
   * Custom color to use for the label, leading icon, trailing icon, and outlined border,
   * overriding the default selected/unselected theme colors. A disabled chip ignores it.
   */
  selectedColor?: ColorValue;
  /**
   * Whether to display default check icon on selected chip.
   * Note: Check will not be shown if `icon` is specified. If specified, `icon` will be shown regardless of `selected`.
   */
  showSelectedCheck?: boolean;
  /**
   * Whether the chip is disabled. A disabled chip is greyed out and `onPress` is not called on touch.
   */
  disabled?: boolean;
  /**
   * Type of background drawable to display the feedback (Android).
   * https://reactnative.dev/docs/pressable#rippleconfig
   */
  background?: PressableAndroidRippleConfig;
  /**
   * Accessibility label for the chip. This is read by the screen reader when the user taps the chip.
   */
  'aria-label'?: string;
  /**
   * Accessibility label for the close icon. This is read by the screen reader when the user taps the close icon.
   * Ignored when `trailingIcon` is also specified — use `trailingIconAccessibilityLabel` instead.
   */
  closeIconAccessibilityLabel?: string;
  /**
   * testID for the close icon button.
   */
  closeIconTestID?: string;
  /**
   * Function to execute on press.
   */
  onPress?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute on long press.
   */
  onLongPress?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute as soon as the touchable element is pressed and invoked even before onPress.
   */
  onPressIn?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute as soon as the touch is released even before onPress.
   */
  onPressOut?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute on close button press, indicating the chip should be removed. The close button appears
   * only when this prop is specified and `trailingIcon` is not.
   */
  onClose?: () => void;
  /**
   * The number of milliseconds a user must touch the element before executing `onLongPress`.
   */
  delayLongPress?: number;
  /**
   * Whether the chip should have elevation.
   */
  elevated?: boolean;
  /**
   * Custom background color for the chip, overriding the default background for its mode/selected state.
   */
  backgroundColor?: ColorValue;
  /**
   * Custom border radius for the chip.
   */
  borderRadius?: number;
  /**
   * Style of chip's text.
   */
  textStyle?: StyleProp<TextStyle>;
  /**
   * Style of the chip's container. Background color and border radius should be specified via
   * the `backgroundColor`/`borderRadius` props instead.
   */
  style?: StyleProp<Omit<ViewStyle, 'backgroundColor' | 'borderRadius'>>;
  /**
   * Sets additional distance outside of element in which a press can be detected.
   * Defaults to extending the touch target to 48dp tall; a custom value replaces that default.
   */
  hitSlop?: TouchableRippleProps['hitSlop'];
  /**
   * @optional
   */
  theme?: ThemeProp;
  /**
   * Pass down testID from chip props to touchable for Detox tests.
   */
  testID?: string;
  /**
   * Ellipsize Mode for the label text.
   */
  ellipsizeMode?: TextProps['ellipsizeMode'];
  /**
   * Specifies the largest possible scale a text font can reach.
   */
  maxFontSizeMultiplier?: number;
  /**
   * Reference to the chip container.
   */
  ref?: React.Ref<React.ComponentRef<typeof View>>;
};

/**
 * Chips are compact elements that can represent inputs, attributes, or actions.
 * They can have a leading icon or avatar, and a trailing icon (a close button or a custom action) on the right.
 * They are typically used to:
 * <ul>
 *  <li>Present multiple options </li>
 *  <li>Represent attributes active or chosen </li>
 *  <li>Present filter options </li>
 *  <li>Trigger actions related to primary content </li>
 * </ul>
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { Chip } from 'react-native-paper';
 *
 * const MyComponent = () => (
 *   <Chip icon="information" onPress={() => console.log('Pressed')}>Example Chip</Chip>
 * );
 *
 * export default MyComponent;
 * ```
 */
const Chip = ({
  mode = 'outlined',
  children,
  icon,
  avatar,
  selected = false,
  disabled = false,
  background,
  'aria-label': ariaLabel,
  role = 'button',
  closeIconAccessibilityLabel = 'Close',
  closeIconTestID,
  onPress,
  onLongPress,
  onPressOut,
  onPressIn,
  delayLongPress,
  onClose,
  closeIcon,
  trailingIcon,
  onTrailingIconPress,
  trailingIconAccessibilityLabel = 'Trailing icon',
  trailingIconTestID,
  textStyle,
  style,
  theme: themeOverrides,
  testID,
  selectedColor,
  showSelectedCheck = true,
  ellipsizeMode,
  elevated = false,
  backgroundColor: customBackgroundColor,
  borderRadius: borderRadiusProp,
  maxFontSizeMultiplier,
  hitSlop,
  ...rest
}: Props) => {
  const theme = useInternalTheme(themeOverrides);
  const isOutlined = mode === 'outlined';

  const hasPassedTouchHandler = hasTouchHandler({
    onPress,
    onLongPress,
    onPressIn,
    onPressOut,
  });
  const isTouchableDisabled = disabled || !hasPassedTouchHandler;

  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  // A chip that can't be pressed has no element left to send `onHoverOut` or
  // `onBlur`, so clear both when it stops being pressable.
  React.useEffect(() => {
    if (isTouchableDisabled) {
      setHovered(false);
      setFocused(false);
    }
  }, [isTouchableDisabled]);

  const borderRadius = borderRadiusProp ?? theme.shapes.corner.small;

  // The body's ring goes on the Surface, the chip's visible box
  // (`scope: 'within'`), not on the ripple that takes focus, so it follows the
  // chip's border box. Off whenever the body can't be pressed.
  const { target: bodyFocusTarget, ring: bodyFocusRing } = useFocusRing(
    isTouchableDisabled,
    theme.colors.secondary,
    'outward',
    'within'
  );

  const {
    borderColor,
    textColor,
    iconColor,
    trailingIconColor,
    contentOpacity,
    backgroundColor,
    rippleColor,
    focusedColor,
    avatarSelectedBackgroundColor,
    avatarSelectedCheckColor,
  } = getChipColors({
    isOutlined,
    selected,
    elevated,
    theme,
    selectedColor,
    customBackgroundColor,
    disabled,
  });

  const hasAvatar = !!avatar && !icon;
  const showSelectedIcon = selected && showSelectedCheck && !icon;
  const showLeadingIcon = !!icon || showSelectedIcon;
  const hasLeading = hasAvatar || showLeadingIcon;
  const hasTrailingIcon = !!trailingIcon;
  const hasClose = !hasTrailingIcon && !!onClose;
  const showTrailingIcon = hasTrailingIcon || hasClose;
  const onTrailingPress = hasTrailingIcon ? onTrailingIconPress : onClose;
  const isTrailingInteractive = !!onTrailingPress;

  // The ring follows the glyph's round shape, so it goes on a childless circle
  // inside the trailing touchable (`'descendant'`), not on the touchable
  // itself: Android draws a ring on the view holding the icon as a square.
  // Off without a trailing control too: a focused node that unmounts sends no
  // blur.
  const { target: trailingFocusTarget, ring: trailingFocusRing } = useFocusRing(
    disabled || !isTrailingInteractive,
    theme.colors.secondary,
    'outward',
    'descendant'
  );

  const leftPadding = hasAvatar
    ? ChipTokens.avatarLeadingPadding
    : hasLeading
      ? ChipTokens.iconLeadingPadding
      : ChipTokens.leadingPadding;
  const rightPadding = showTrailingIcon
    ? ChipTokens.trailingIconPadding + ChipTokens.iconSize + TRAILING_ICON_INSET
    : ChipTokens.trailingPadding;
  const touchTargetInset =
    (ChipTokens.minimumTouchTarget - ChipTokens.containerHeight) / 2;
  const touchTargetHitSlop = {
    top: touchTargetInset,
    bottom: touchTargetInset,
  };
  const trailingIconTouchTargetInset =
    (ChipTokens.minimumTouchTarget - TRAILING_ICON_AREA_SIZE) / 2;
  // No slop on the left: it would overlap the chip body's touch area, and the
  // later sibling would take presses meant for the label.
  const trailingIconHitSlop = {
    top: trailingIconTouchTargetInset,
    bottom: trailingIconTouchTargetInset,
    right: trailingIconTouchTargetInset,
  };
  const trailingIconAndroidRipple =
    Platform.OS === 'android'
      ? {
          color: rippleColor,
          borderless: true,
          radius: TRAILING_ICON_AREA_SIZE / 2,
        }
      : undefined;

  return (
    <Surface
      backgroundColor={backgroundColor}
      borderRadius={borderRadius}
      style={[styles.container, { borderColor }, style, ...bodyFocusRing.style]}
      elevation={
        disabled
          ? 0
          : elevated
            ? hovered
              ? ChipTokens.elevatedHoverElevation
              : ChipTokens.elevatedElevation
            : ChipTokens.flatElevation
      }
      {...rest}
      {...mergeDataSetProps(rest, bodyFocusRing.dataSetProps)}
      theme={theme}
    >
      <TouchableRipple
        borderless
        background={background}
        rippleColor={rippleColor}
        style={[
          { borderRadius },
          styles.touchable,
          focused ? { backgroundColor: focusedColor } : undefined,
          ...bodyFocusTarget.style,
        ]}
        focusRing="none"
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onFocus={(e) => {
          bodyFocusTarget.onFocus?.(e);
          if (e.target !== e.currentTarget || !isKeyboardFocusEvent(e)) return;
          setFocused(true);
        }}
        onBlur={() => {
          bodyFocusTarget.onBlur?.();
          setFocused(false);
        }}
        delayLongPress={delayLongPress}
        disabled={disabled}
        aria-label={ariaLabel}
        role={role}
        aria-selected={selected}
        aria-disabled={disabled}
        testID={testID}
        theme={theme}
        hitSlop={hitSlop ?? touchTargetHitSlop}
      >
        <View
          style={[
            styles.content,
            {
              opacity: contentOpacity,
              paddingLeft: leftPadding,
              paddingRight: rightPadding,
            },
          ]}
        >
          {hasAvatar ? (
            <View style={styles.avatarWrapper}>
              {avatar}
              {showSelectedIcon ? (
                <View
                  style={[
                    styles.avatarSelectedOverlay,
                    { backgroundColor: avatarSelectedBackgroundColor },
                  ]}
                >
                  <Icon
                    source="check"
                    color={avatarSelectedCheckColor}
                    size={ChipTokens.iconSize}
                    theme={theme}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
          {showLeadingIcon && !hasAvatar ? (
            <View style={styles.leadingIcon}>
              <Icon
                source={icon ?? 'check'}
                color={iconColor}
                size={ChipTokens.iconSize}
                theme={theme}
              />
            </View>
          ) : null}
          <Text
            variant={ChipTokens.labelTypescale}
            selectable={false}
            numberOfLines={1}
            style={[styles.labelText, { color: textColor }, textStyle]}
            ellipsizeMode={ellipsizeMode}
            maxFontSizeMultiplier={maxFontSizeMultiplier}
          >
            {children}
          </Text>
        </View>
      </TouchableRipple>
      {showTrailingIcon ? (
        <View
          pointerEvents={isTrailingInteractive ? undefined : 'none'}
          style={styles.trailingIconWrapper}
        >
          <TouchableRipple
            borderless
            centered
            focusRing="none"
            onPress={onTrailingPress}
            disabled={isTrailingInteractive ? disabled : undefined}
            role={isTrailingInteractive ? 'button' : undefined}
            aria-label={
              isTrailingInteractive
                ? hasTrailingIcon
                  ? trailingIconAccessibilityLabel
                  : closeIconAccessibilityLabel
                : undefined
            }
            aria-disabled={isTrailingInteractive ? disabled : undefined}
            testID={hasTrailingIcon ? trailingIconTestID : closeIconTestID}
            hitSlop={isTrailingInteractive ? trailingIconHitSlop : undefined}
            background={trailingIconAndroidRipple}
            rippleColor={rippleColor}
            onFocus={trailingFocusTarget.onFocus}
            onBlur={trailingFocusTarget.onBlur}
            {...trailingFocusTarget.dataSetProps}
            style={[
              styles.closeButton,
              // Web's hit slop is a child element, which this would clip. The
              // web ripple clips itself to the button's radius.
              Platform.OS !== 'web' && styles.closeButtonClip,
              ...trailingFocusTarget.style,
              disabled ? { opacity: contentOpacity } : null,
            ]}
            theme={theme}
          >
            <Icon
              source={hasTrailingIcon ? trailingIcon : (closeIcon ?? 'close')}
              color={trailingIconColor}
              size={ChipTokens.iconSize}
              theme={theme}
            />
            <View
              pointerEvents="none"
              style={[styles.trailingFocusRing, ...trailingFocusRing.style]}
              {...trailingFocusRing.dataSetProps}
            />
          </TouchableRipple>
        </View>
      ) : null}
    </Surface>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: ChipTokens.outlineWidth,
    borderStyle: 'solid',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  touchable: {
    flexShrink: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  content: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  avatarWrapper: {
    width: ChipTokens.avatarSize,
    height: ChipTokens.avatarSize,
    borderRadius: ChipTokens.avatarSize / 2,
    marginRight: ChipTokens.leadingLabelGap,
    overflow: 'hidden',
  },
  avatarSelectedOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leadingIcon: {
    width: ChipTokens.iconSize,
    height: ChipTokens.iconSize,
    marginRight: ChipTokens.leadingLabelGap,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelText: {
    textAlignVertical: 'center',
    includeFontPadding: false,
    flexShrink: 1,
    paddingVertical: ChipTokens.labelVerticalPadding,
  },
  trailingIconWrapper: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: TRAILING_ICON_AREA_SIZE,
    justifyContent: 'center',
  },
  trailingFocusRing: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: TRAILING_FOCUS_RING_SIZE,
    height: TRAILING_FOCUS_RING_SIZE,
    marginTop: -TRAILING_FOCUS_RING_SIZE / 2,
    marginLeft: -TRAILING_FOCUS_RING_SIZE / 2,
    borderRadius: TRAILING_FOCUS_RING_SIZE / 2,
  },
  closeButton: {
    height: TRAILING_ICON_AREA_SIZE,
    borderRadius: TRAILING_ICON_AREA_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonClip: {
    overflow: 'hidden',
  },
});

export default Chip;
