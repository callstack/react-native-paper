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
import { useLocale } from '../../core/locale';
import { useInternalTheme } from '../../core/theming';
import { tokens } from '../../theme/tokens';
import type { ThemeProp } from '../../theme/types';
import getMinInteractiveSizeHitSlop, {
  MIN_INTERACTIVE_SIZE,
} from '../../utils/getMinInteractiveSizeHitSlop';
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
const CHIP_HIT_SLOP = getMinInteractiveSizeHitSlop({
  height: ChipTokens.containerHeight,
});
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
   * Icon to display as the close button for the `Chip`. The icon appears only when `onClose` is specified.
   */
  closeIcon?: IconSource;
  /**
   * Trailing icon independent of the close button, such as a dropdown arrow that opens more filter options in a menu.
   * It takes the close button's place: when both `trailingIcon` and `onClose` are specified, the trailing icon is shown,
   * `onClose` is ignored, and a warning is logged in development.
   * Without `onTrailingIconPress` the icon is decorative: it isn't focusable or announced, and touches on it press the chip.
   */
  trailingIcon?: IconSource;
  /**
   * Function to execute on trailing icon press. It makes the trailing icon a separate button with its own touch target.
   */
  onTrailingIconPress?: (e: GestureResponderEvent) => void;
  /**
   * Accessibility label for the trailing icon button. Describe what the button does, for example "Sort options".
   * Defaults to "More options".
   */
  trailingIconAccessibilityLabel?: string;
  /**
   * testID for the trailing icon.
   */
  trailingIconTestID?: string;
  /**
   * Whether chip is selected.
   */
  selected?: boolean;
  /**
   * Custom color to use for the label, leading icon, close icon, and outlined border,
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
   * only when this prop is specified.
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
   * Custom background color for the chip, overriding the default background for its mode/selected state. A disabled chip ignores it.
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
 * They can have a leading icon or avatar, and a close button or another trailing icon at the end.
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
  trailingIcon,
  onTrailingIconPress,
  trailingIconAccessibilityLabel = 'More options',
  trailingIconTestID,
  onPress,
  onLongPress,
  onPressOut,
  onPressIn,
  delayLongPress,
  onClose,
  closeIcon,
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
    theme,
    selectedColor,
    customBackgroundColor,
    disabled,
  });

  const hasAvatar = !!avatar && !icon;
  const showSelectedIcon = selected && showSelectedCheck && !icon;
  const showLeadingIcon = !!icon || showSelectedIcon;
  const hasLeading = hasAvatar || showLeadingIcon;
  const hasTrailingIcon = trailingIcon != null;
  const showTrailing = hasTrailingIcon || !!onClose;
  const trailing = hasTrailingIcon
    ? {
        icon: trailingIcon,
        onPress: onTrailingIconPress,
        label: trailingIconAccessibilityLabel,
        testID: trailingIconTestID,
      }
    : {
        icon: closeIcon ?? 'close',
        onPress: onClose,
        label: closeIconAccessibilityLabel,
        testID: closeIconTestID,
      };
  // A trailing icon without a handler is decorative: touches on it go to the
  // chip body underneath.
  const isTrailingButton = showTrailing && !!trailing.onPress;
  const { direction } = useLocale();
  const [closeAtStart, setCloseAtStart] = React.useState<boolean>();

  const hasCloseAndTrailingIcon = hasTrailingIcon && !!onClose;
  React.useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && hasCloseAndTrailingIcon) {
      console.warn(
        'Chip received both `trailingIcon` and `onClose`. It shows the trailing icon and ignores `onClose`: use one trailing action.'
      );
    }
  }, [hasCloseAndTrailingIcon]);

  const { target: trailingFocusTarget, ring: trailingFocusRing } = useFocusRing(
    disabled || !isTrailingButton,
    theme.colors.secondary,
    'outward',
    'descendant'
  );

  const startPadding = hasAvatar
    ? ChipTokens.avatarLeadingPadding
    : hasLeading
      ? ChipTokens.iconLeadingPadding
      : ChipTokens.leadingPadding;
  const endPadding = showTrailing
    ? ChipTokens.trailingIconPadding + ChipTokens.iconSize + TRAILING_ICON_INSET
    : ChipTokens.trailingPadding;
  const trailingIconTouchTargetInset =
    (MIN_INTERACTIVE_SIZE - TRAILING_ICON_AREA_SIZE) / 2;

  // On web the chip's `dir` comes from `direction`, which decides the close
  // button's side, and react-native-web calls `onLayout` only on a resize.
  const closeAtLeft =
    Platform.OS === 'web' ? direction === 'rtl' : closeAtStart;

  const trailingIconHitSlop = {
    top: trailingIconTouchTargetInset,
    bottom: trailingIconTouchTargetInset,
    ...(closeAtLeft !== undefined && {
      [closeAtLeft ? 'left' : 'right']: trailingIconTouchTargetInset,
    }),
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
      mode={elevated && !disabled ? 'elevated' : 'flat'}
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
      {...(Platform.OS === 'web' ? { dir: direction } : null)}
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
        hitSlop={hitSlop ?? CHIP_HIT_SLOP}
      >
        <View
          style={[
            styles.content,
            {
              opacity: contentOpacity,
              paddingStart: startPadding,
              paddingEnd: endPadding,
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
      {isTrailingButton ? (
        <View
          onLayout={(event) =>
            setCloseAtStart(
              event.nativeEvent.layout.x < TRAILING_ICON_AREA_SIZE / 2
            )
          }
          style={styles.trailingIconWrapper}
        >
          <TouchableRipple
            borderless
            centered
            focusRing="none"
            onPress={trailing.onPress}
            disabled={disabled}
            role="button"
            aria-label={trailing.label}
            aria-disabled={disabled}
            testID={trailing.testID}
            hitSlop={trailingIconHitSlop}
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
              source={trailing.icon}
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
      ) : showTrailing ? (
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          testID={trailing.testID}
          style={[
            styles.trailingIconWrapper,
            styles.decorativeTrailingIcon,
            { opacity: contentOpacity },
          ]}
        >
          <Icon
            source={trailing.icon}
            color={trailingIconColor}
            size={ChipTokens.iconSize}
            theme={theme}
          />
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
    marginEnd: ChipTokens.leadingLabelGap,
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
    marginEnd: ChipTokens.leadingLabelGap,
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
    end: 0,
    width: TRAILING_ICON_AREA_SIZE,
    justifyContent: 'center',
    pointerEvents: 'box-none',
  },
  decorativeTrailingIcon: {
    alignItems: 'center',
    pointerEvents: 'none',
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
