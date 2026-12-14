import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

import {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import useLatestCallback from 'use-latest-callback';

import Button from './Button/Button';
import type { Props as ButtonProps } from './Button/Button';
import type { IconSource } from './Icon';
import IconButton from './IconButton/IconButton';
import MaterialCommunityIcon from './MaterialCommunityIcon';
import Surface from './Surface';
import type { SurfaceStyle } from './Surface';
import Text from './Typography/Text';
import { useLocale } from '../core/locale';
import { useInternalTheme } from '../core/theming';
import { useMotionDuration } from '../theme/accessibility/ReduceMotionContext';
import type { Elevation, ThemeProp } from '../theme/types';
import { FocusRingColorContext } from '../utils/useFocusRing';

export type Props = Omit<ViewProps, 'style'> & {
  /**
   * Whether the Snackbar is currently visible.
   */
  visible: boolean;
  /**
   * Label and press callback for the action button. It should contain the following properties:
   * - `label` - Label of the action button
   * - `onPress` - Callback that is called when action button is pressed.
   */
  action?: Omit<React.PropsWithoutRef<ButtonProps>, 'children'> & {
    label: string;
  };
  /**
   * @supported Available in v5.x with theme version 3
   * Icon to display when `onIconPress` is defined. Default will be `close` icon.
   */
  icon?: IconSource;
  /**
   * Function to execute on icon button press. The icon button appears only when this prop is specified.
   */
  onIconPress?: () => void;
  /**
   * @supported Available in v5.x with theme version 3
   * Accessibility label for the icon button. This is read by the screen reader when the user taps the button.
   */
  iconAccessibilityLabel?: string;
  /**
   * testID for the icon button.
   */
  iconTestID?: string;
  /**
   * The duration for which the Snackbar is shown, in milliseconds. Pass
   * `Infinity` to keep it open until it is dismissed.
   *
   * A Snackbar with an `action` should use `Infinity`, as the Material Design
   * accessibility guidance says: someone who reads slowly, uses a screen
   * reader or moves to the action with a keyboard can otherwise lose the
   * action before they reach it. The timer also doesn't run while focus is
   * inside the Snackbar.
   */
  duration?: number;
  /**
   * Callback called when Snackbar is dismissed. The `visible` prop needs to be updated when this is called.
   */
  onDismiss: () => void;
  /**
   * Text content of the Snackbar.
   */
  children: React.ReactNode;
  /**
   * @supported Available in v5.x with theme version 3
   * Changes Snackbar shadow and background on iOS and Android.
   */
  elevation?: Elevation;
  /**
   * Specifies the largest possible scale a text font can reach.
   */
  maxFontSizeMultiplier?: number;
  /**
   * Style for the wrapper of the snackbar
   */
  wrapperStyle?: StyleProp<ViewStyle>;
  /**
   * Style for the content of the snackbar
   */
  contentStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<SurfaceStyle>;
  ref?: React.Ref<React.ComponentRef<typeof View>>;
  /**
   * @optional
   */
  theme?: ThemeProp;
  /**
   * TestID used for testing purposes
   */
  testID?: string;
};

const DURATION_SHORT = 4000;
const DURATION_MEDIUM = 7000;
const DURATION_LONG = 10000;

/**
 * Snackbars provide brief feedback about an operation through a message rendered at the bottom of the container in which it's wrapped.
 *
 * Note: To display it as a popup, regardless of the parent's position, wrap it with a `Portal` component – refer to the example in the "More Examples` section.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { View, StyleSheet } from 'react-native';
 * import { Button, Snackbar } from 'react-native-paper';
 *
 * const MyComponent = () => {
 *   const [visible, setVisible] = React.useState(false);
 *
 *   const onToggleSnackBar = () => setVisible(!visible);
 *
 *   const onDismissSnackBar = () => setVisible(false);
 *
 *   return (
 *     <View style={styles.container}>
 *       <Button onPress={onToggleSnackBar}>{visible ? 'Hide' : 'Show'}</Button>
 *       <Snackbar
 *         visible={visible}
 *         onDismiss={onDismissSnackBar}
 *         // A snackbar with an action stays until it is dismissed, so
 *         // nobody loses the action before they reach it.
 *         duration={Infinity}
 *         action={{
 *           label: 'Undo',
 *           onPress: () => {
 *             // Do something
 *           },
 *         }}>
 *         Hey there! I'm a Snackbar.
 *       </Snackbar>
 *     </View>
 *   );
 * };
 *
 * const styles = StyleSheet.create({
 *   container: {
 *     flex: 1,
 *     justifyContent: 'space-between',
 *   },
 * });
 *
 * export default MyComponent;
 * ```
 */
const Snackbar = ({
  visible,
  action,
  icon,
  onIconPress,
  iconAccessibilityLabel = 'Close icon',
  iconTestID,
  duration = DURATION_MEDIUM,
  onDismiss,
  children,
  elevation = 2,
  style,
  wrapperStyle,
  contentStyle,
  theme: themeOverrides,
  maxFontSizeMultiplier,
  testID,
  ...rest
}: Props) => {
  const theme = useInternalTheme(themeOverrides);

  const { direction } = useLocale();

  const { bottom, right, left } = useSafeAreaInsets();

  const opacity = useSharedValue(0);

  const hideTimeout = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const isMounted = React.useRef(true);
  // the timer runs only once the show animation is done, and never while
  // focus is inside: a keyboard user on the action would lose it, and focus
  const shown = React.useRef(false);
  const focusInside = React.useRef(false);

  const [hidden, setHidden] = React.useState(!visible);

  const getDuration = useMotionDuration();

  if (visible && hidden) {
    setHidden(false);
  }

  const clearHideTimeout = useLatestCallback(() => {
    if (hideTimeout.current) {
      clearTimeout(hideTimeout.current);
      hideTimeout.current = undefined;
    }
  });

  const startHideTimeout = useLatestCallback(() => {
    clearHideTimeout();

    const isInfinity =
      duration === Number.POSITIVE_INFINITY ||
      duration === Number.NEGATIVE_INFINITY;

    if (shown.current && !focusInside.current && !isInfinity) {
      hideTimeout.current = setTimeout(onDismiss, duration);
    }
  });

  const handleShowAnimationFinished = useLatestCallback((finished: boolean) => {
    if (!finished || !visible || !isMounted.current) {
      return;
    }

    shown.current = true;
    startHideTimeout();
  });

  // focus and blur bubble up from the action, the close button and any
  // focusable content. blur comes before the focus that follows it, so moving
  // between them restarts and clears the timer right away. leaving starts the
  // full duration again
  const handleFocus = () => {
    focusInside.current = true;
    clearHideTimeout();
  };

  const handleBlur = () => {
    focusInside.current = false;
    startHideTimeout();
  };

  React.useEffect(() => {
    shown.current = false;
    clearHideTimeout();

    opacity.value = withTiming(
      visible ? 1 : 0,
      {
        duration: getDuration(visible ? 200 : 100),
        easing: visible ? Easing.out(Easing.ease) : Easing.inOut(Easing.ease),
        reduceMotion: ReduceMotion.Never,
      },
      (finished) => {
        if (visible) {
          scheduleOnRN(handleShowAnimationFinished, finished ?? false);
        } else if (finished) {
          scheduleOnRN(setHidden, true);
        }
      }
    );
  }, [
    clearHideTimeout,
    getDuration,
    handleShowAnimationFinished,
    opacity,
    visible,
  ]);

  // unmounting the content takes focus away without a blur event
  React.useEffect(() => {
    if (hidden) {
      focusInside.current = false;
    }
  }, [hidden]);

  React.useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;

      if (hideTimeout.current) {
        clearTimeout(hideTimeout.current);
      }
    };
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      {
        scale: visible ? interpolate(opacity.value, [0, 1], [0.9, 1]) : 1,
      },
    ],
  }));

  const { colors } = theme;

  if (hidden) {
    return null;
  }

  const {
    style: actionStyle,
    label: actionLabel,
    onPress: onPressAction,
    ...actionProps
  } = action || {};

  const buttonTextColor = colors.inversePrimary;
  const textColor = colors.inverseOnSurface;
  const backgroundColor = colors.inverseSurface;

  const isIconButton = Boolean(onIconPress);

  const marginLeft = action ? -12 : -16;

  const wrapperPaddings = {
    paddingBottom: bottom,
    paddingHorizontal: Math.max(left, right),
  };

  const content =
    typeof children === 'string' ? (
      <Text
        variant="bodyMedium"
        style={[styles.content, { color: textColor }]}
        maxFontSizeMultiplier={maxFontSizeMultiplier}
      >
        {children}
      </Text>
    ) : (
      <View style={[styles.content, contentStyle]}>
        {/* View is added to allow multiple lines support for Text component as children */}
        <View>{children}</View>
      </View>
    );

  return (
    <View
      pointerEvents="box-none"
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={[styles.wrapper, wrapperPaddings, wrapperStyle]}
    >
      <Surface
        aria-live="polite"
        theme={theme}
        backgroundColor={backgroundColor}
        borderRadius={theme.shapes.corner.extraSmall}
        style={[styles.container, animatedStyle, style]}
        testID={testID}
        elevation={elevation}
        {...rest}
      >
        {content}
        {(action || isIconButton) && (
          // `secondary` barely shows on `inverseSurface`, so the action and
          // close button ring in `inversePrimary`, the action label's color.
          <FocusRingColorContext.Provider value={colors.inversePrimary}>
            <View style={[styles.actionsContainer, { marginLeft }]}>
              {action ? (
                <Button
                  onPress={(event) => {
                    onPressAction?.(event);
                    onDismiss();
                  }}
                  style={[styles.button, actionStyle]}
                  textColor={buttonTextColor}
                  mode="text"
                  theme={theme}
                  {...actionProps}
                >
                  {actionLabel}
                </Button>
              ) : null}
              {isIconButton ? (
                <IconButton
                  role="button"
                  borderless
                  onPress={onIconPress}
                  iconColor={colors.inverseOnSurface}
                  theme={theme}
                  icon={
                    icon ||
                    (({ size, color }) => {
                      return (
                        <MaterialCommunityIcon
                          name="close"
                          color={color}
                          size={size}
                          direction={direction}
                        />
                      );
                    })
                  }
                  aria-label={iconAccessibilityLabel}
                  style={styles.icon}
                  testID={iconTestID}
                />
              ) : null}
            </View>
          </FocusRingColorContext.Provider>
        )}
      </Surface>
    </View>
  );
};

/**
 * Show the Snackbar for a short duration.
 */
Snackbar.DURATION_SHORT = DURATION_SHORT;

/**
 * Show the Snackbar for a medium duration.
 */
Snackbar.DURATION_MEDIUM = DURATION_MEDIUM;

/**
 * Show the Snackbar for a long duration.
 */
Snackbar.DURATION_LONG = DURATION_LONG;

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    margin: 8,
    minHeight: 48,
    pointerEvents: 'box-none',
  },
  content: {
    marginHorizontal: 16,
    marginVertical: 14,
    flex: 1,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    minHeight: 48,
  },
  button: {
    marginRight: 8,
    marginLeft: 4,
  },
  icon: {
    width: 40,
    height: 40,
    margin: 0,
  },
});

export default Snackbar;
