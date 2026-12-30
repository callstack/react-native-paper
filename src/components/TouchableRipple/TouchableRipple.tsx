import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type {
  ColorValue,
  GestureResponderEvent,
  StyleProp,
  ViewStyle,
} from 'react-native';

import type { PressableProps, PressableStateCallbackType } from './Pressable';
import { Pressable } from './Pressable';
import {
  IDLE_STATE,
  getHoverStyle,
  getTouchableRippleColors,
  getWebStateLayerColor,
  resolveChildren,
} from './utils';
import { SettingsContext } from '../../core/settings';
import type { Settings } from '../../core/settings';
import { useInternalTheme } from '../../core/theming';
import { tokens } from '../../theme/tokens';
import type { ThemeProp } from '../../theme/types';
import hasTouchHandler, {
  getNonControlA11yProps,
} from '../../utils/hasTouchHandler';
import type { FocusRingPlacement } from '../../utils/useFocusRing';
import { mergeDataSetProps, useFocusRing } from '../../utils/useFocusRing';

const stateOpacity = tokens.md.sys.state.opacity;

export type Props = PressableProps & {
  /**
   * Whether to render the ripple outside the view bounds.
   *
   * On web this prop has no effect: the ripple is always clipped to the
   * touchable's shape, and the touchable doesn't clip its content, since that
   * would also clip the touch target. Children that need a rounded shape there
   * carry the radius themselves.
   */
  borderless?: boolean;
  /**
   * Type of background drawable to display the feedback (Android). Its
   * `color` gets the MD3 pressed opacity (0.10) as its `alpha` when it sets
   * none. On React Native 0.85 or older, which ignore `alpha`, the opacity is
   * put into the color instead, and a `color` that can't take it, such as a
   * `PlatformColor`, falls back to the default theme's `onSurface`.
   * https://reactnative.dev/docs/pressable#rippleconfig
   */
  background?: Object;
  /**
   * Whether to start the ripple at the center (Web).
   */
  centered?: boolean;
  /**
   * Whether to prevent interaction with the touchable.
   */
  disabled?: boolean;
  /**
   * Where to draw the MD3 keyboard focus indicator.
   *
   * - `outward` - just outside the bounds. The MD3 default.
   * - `inward` - just inside, for controls a clipping ancestor would trim or
   *   that sit flush against a neighbour.
   * - `none` - no indicator. On web the browser's own focus outline still
   *   shows, so a control that draws its own indicator also needs
   *   `outline: 'none'` there.
   *
   * The ring shows only while the touchable can be pressed: not when it is
   * disabled or has no touch handler. There is no ring on iOS.
   */
  focusRing?: FocusRingPlacement;
  /**
   * Function to execute on press. Without it, `onLongPress`, `onPressIn`,
   * `onPressOut` and `disabled`, the touchable renders as a plain view that
   * isn't a control, and a press goes to its parent. To turn the touchable off
   * at runtime, pass `disabled` instead of removing the handler: going between
   * having a handler or `disabled` and having neither renders another element
   * and remounts the children.
   */
  onPress?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute on long press.
   */
  onLongPress?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute immediately when a touch is engaged, before `onPressOut` and `onPress`.
   */
  onPressIn?: (e: GestureResponderEvent) => void;
  /**
   * Function to execute when a touch is released.
   */
  onPressOut?: (e: GestureResponderEvent) => void;
  /**
   * Color of the ripple effect, `theme.colors.onSurface` by default. Pass an
   * opaque color, such as the color of the content: the MD3 pressed opacity
   * (0.10) is applied on top, multiplied into the color's own alpha, and the
   * hover layer on web takes the hovered opacity (0.08). It also colors the
   * highlight on iOS when there's no `underlayColor`. On Android with React
   * Native 0.85 or older, a color the native ripple can't take, such as a
   * `PlatformColor`, falls back to the default theme's `onSurface`. On web, a
   * color the opacity can't be put into, such as a CSS variable, falls back to
   * `theme.colors.onSurface`, and then to the default theme's `onSurface`.
   */
  rippleColor?: ColorValue;
  /**
   * Color of the underlay for the highlight effect (Android < 5.0 and iOS).
   * Drawn as it is, without the pressed opacity.
   */
  underlayColor?: string;
  /**
   * @internal
   * Color of the hover feedback on web. Set this to `transparent` when the
   * caller renders its own state layer.
   */
  hoverColor?: ColorValue;
  /**
   * Content of the `TouchableRipple`: any React node, including several
   * children, fragments and `null`. Can be a function that receives the
   * pressable state. `hovered` and `focused` are only available on the web.
   * Without a touch handler and without `disabled`, the state is always idle.
   */
  children:
    | ((state: PressableStateCallbackType) => React.ReactNode)
    | React.ReactNode;
  style?:
    | StyleProp<ViewStyle>
    | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>)
    | undefined;
  ref?: React.Ref<React.ComponentRef<typeof View>>;
  /**
   * @optional
   */
  theme?: ThemeProp;
};

/**
 * A wrapper for views that should respond to touches.
 * Provides a material "ink ripple" interaction effect for supported platforms (>= Android Lollipop).
 * On unsupported platforms, it falls back to a highlight effect.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { View } from 'react-native';
 * import { Text, TouchableRipple } from 'react-native-paper';
 *
 * const MyComponent = () => (
 *   <TouchableRipple
 *     onPress={() => console.log('Pressed')}
 *     rippleColor="rgb(0, 0, 0)"
 *   >
 *     <Text>Press anywhere</Text>
 *   </TouchableRipple>
 * );
 *
 * export default MyComponent;
 * ```
 *
 * @extends Pressable props https://reactnative.dev/docs/Pressable#props
 */
const TouchableRipple = ({
  style,
  background: _background,
  // consumed so it does not reach the DOM; the ripple container clips regardless
  borderless: _borderless = false,
  disabled: disabledProp,
  rippleColor,
  underlayColor: _underlayColor,
  hoverColor: customHoverColor,
  children,
  theme: themeOverrides,
  hitSlop,
  focusRing = 'outward',
  ref,
  ...rest
}: Props) => {
  const theme = useInternalTheme(themeOverrides);
  const { calculatedRippleColor } = getTouchableRippleColors({
    theme,
    rippleColor,
  });
  // The ripple color is opaque: the pressed and hovered layers take the MD3
  // state layer opacities here.
  const pressedColor = getWebStateLayerColor({
    theme,
    rippleColor: calculatedRippleColor,
    opacity: stateOpacity.pressed,
  });
  const hoverColor =
    customHoverColor ??
    getWebStateLayerColor({
      theme,
      rippleColor: calculatedRippleColor,
      opacity: stateOpacity.hovered,
    });
  const { rippleEffectEnabled } = React.useContext<Settings>(SettingsContext);

  const { onPress, onLongPress, onPressIn, onPressOut } = rest;

  const hasPassedTouchHandler = hasTouchHandler({
    onPress,
    onLongPress,
    onPressIn,
    onPressOut,
  });

  // With no touch handler and no explicit disabled this is not a control, so it
  // renders as a plain View. A Pressable is wrong here either way: keep the old
  // disabled flag and it gets announced as a disabled control, drop the flag and
  // it starts claiming the touch, swallowing taps meant for whatever wraps it.
  const isControl = hasPassedTouchHandler || Boolean(disabledProp);
  const isInteractive = hasPassedTouchHandler && !disabledProp;

  const handlePressIn = React.useCallback(
    (e: any) => {
      onPressIn?.(e);

      if (rippleEffectEnabled) {
        const { centered } = rest;

        const button = e.currentTarget;
        const dimensions = button.getBoundingClientRect();

        let touchX;
        let touchY;

        const { changedTouches, touches } = e.nativeEvent;
        const touch = touches?.[0] ?? changedTouches?.[0];

        // If centered or it was pressed using keyboard - enter or space
        if (centered || !touch) {
          touchX = dimensions.width / 2;
          touchY = dimensions.height / 2;
        } else {
          touchX = touch.locationX ?? e.pageX;
          touchY = touch.locationY ?? e.pageY;
        }

        // Get the size of the button to determine how big the ripple should be
        const size = centered
          ? // If ripple is always centered, we don't need to make it too big
            Math.min(dimensions.width, dimensions.height) * 1.5
          : // Otherwise make it twice as big so clicking on one end spreads ripple to other
            Math.max(dimensions.width, dimensions.height) * 2;

        // Create a container for our ripple effect so we don't need to change the parent's style
        const container = document.createElement('span');

        container.setAttribute('data-paper-ripple', '');

        Object.assign(container.style, {
          position: 'absolute',
          pointerEvents: 'none',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          // Follows the touchable's corner, which can animate while the
          // ripple is held, rather than the one it had when pressed.
          borderRadius: 'inherit',
          overflow: 'hidden',
        });

        // Create span to show the ripple effect
        const ripple = document.createElement('span');

        Object.assign(ripple.style, {
          position: 'absolute',
          pointerEvents: 'none',
          backgroundColor: pressedColor,
          borderRadius: '50%',

          /* Transition configuration */
          transitionProperty: 'transform, opacity',
          transitionDuration: `${Math.min(size * 1.5, 350)}ms`,
          transitionTimingFunction: 'linear',
          transformOrigin: 'center',

          /* We'll animate these properties */
          transform: 'translate3d(-50%, -50%, 0) scale3d(0.1, 0.1, 0.1)',
          opacity: '0.5',

          // Position the ripple where cursor was
          left: `${touchX}px`,
          top: `${touchY}px`,
          width: `${size}px`,
          height: `${size}px`,
        });

        // Finally, append it to DOM
        container.appendChild(ripple);
        button.appendChild(container);

        // rAF runs in the same frame as the event handler
        // Use double rAF to ensure the transition class is added in next frame
        // This will make sure that the transition animation is triggered
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            Object.assign(ripple.style, {
              transform: 'translate3d(-50%, -50%, 0) scale3d(1, 1, 1)',
              opacity: '1',
            });
          });
        });
      }
    },
    [onPressIn, rest, rippleEffectEnabled, pressedColor]
  );

  const handlePressOut = React.useCallback(
    (e: any) => {
      onPressOut?.(e);

      if (rippleEffectEnabled) {
        const containers: NodeListOf<HTMLElement> =
          e.currentTarget.querySelectorAll('[data-paper-ripple]');

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            containers.forEach((container) => {
              const ripple = container.firstElementChild;
              if (!(ripple instanceof HTMLSpanElement)) {
                return;
              }

              Object.assign(ripple.style, {
                transitionDuration: '250ms',
                opacity: 0,
              });

              // Finally remove the span after the transition
              setTimeout(() => {
                const { parentNode } = container;

                if (parentNode) {
                  parentNode.removeChild(container);
                }
              }, 500);
            });
          });
        });
      }
    },
    [onPressOut, rippleEffectEnabled]
  );

  // No JS focus tracking here: the ring is real CSS, driven by the browser's
  // own `:focus-visible`, keyed off the `data-focus-ring` attribute spread
  // onto the Pressable below. `onFocus`/`onBlur` reach the caller unmodified
  // via `rest`, nothing to intercept.
  //
  // Called above the non-control early return, so the hook runs on every
  // render. Keyed off `!isInteractive`, which on the Pressable is the same as
  // `disabled`. Web keeps no focus state, so this only mirrors the native
  // file. The plain View below takes none of the ring props.
  const { ring } = useFocusRing(
    !isInteractive,
    theme.colors.secondary,
    focusRing
  );

  if (!isControl) {
    // No cursor of its own: inside a clickable parent, the parent's applies
    return (
      <View
        {...rest}
        ref={ref}
        {...getNonControlA11yProps(rest)}
        style={[
          styles.nonControl,
          typeof style === 'function' ? style(IDLE_STATE) : style,
        ]}
      >
        {resolveChildren(children, IDLE_STATE)}
      </View>
    );
  }

  return (
    <Pressable
      {...rest}
      ref={ref}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={Boolean(disabledProp)}
      {...mergeDataSetProps(rest, ring.dataSetProps)}
      style={(state) => [
        styles.touchable,
        !isInteractive && styles.disabled,
        typeof style === 'function' ? style(state) : style,
        // After `style`, so a background set there does not hide the hover.
        state.hovered && isInteractive && getHoverStyle(hoverColor),
        // RNW's own `state.focused` fires for mouse clicks too, which is
        // exactly the distinction `:focus-visible` exists to make.
        // https://github.com/necolas/react-native-web/issues/1849
        ...ring.style,
      ]}
    >
      {(state) => {
        const touchTargetStyle: ViewStyle | undefined =
          hitSlop == null
            ? undefined
            : typeof hitSlop === 'number'
              ? {
                  position: 'absolute',
                  top: -hitSlop,
                  bottom: -hitSlop,
                  left: -hitSlop,
                  right: -hitSlop,
                }
              : {
                  position: 'absolute',
                  top: -(hitSlop.top ?? 0),
                  bottom: -(hitSlop.bottom ?? 0),
                  left: -(hitSlop.left ?? 0),
                  right: -(hitSlop.right ?? 0),
                };

        return (
          <>
            {isInteractive && touchTargetStyle && (
              <View aria-hidden style={touchTargetStyle} />
            )}
            {resolveChildren(children, state)}
          </>
        );
      }}
    </Pressable>
  );
};

/**
 * Whether ripple effect is supported.
 */
TouchableRipple.supported = true;

const styles = StyleSheet.create({
  touchable: {
    position: 'relative',
    ...(Platform.OS === 'web' && {
      cursor: 'pointer',
      // Eases a `backgroundColor` change from `style`, such as a row that
      // becomes selected. The hover layer is a gradient, which CSS can't
      // transition, so hover shows at once, as in Material Web (15ms).
      transition: '150ms background-color',
    }),
  },
  nonControl: {
    position: 'relative',
  },
  disabled: {
    ...(Platform.OS === 'web' && {
      cursor: 'auto',
    }),
  },
});

export default TouchableRipple;
