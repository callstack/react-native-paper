import { Platform, processColor } from 'react-native';
import type {
  ColorValue,
  PressableAndroidRippleConfig,
  ViewStyle,
} from 'react-native';

import color from 'color';

import type { PressableProps, PressableStateCallbackType } from './Pressable';
import { tokens } from '../../theme/tokens';
import type { InternalTheme } from '../../theme/types';

const stateOpacity = tokens.md.sys.state.opacity;

const getUnderlayColor = ({
  calculatedRippleColor,
  underlayColor,
}: {
  calculatedRippleColor: ColorValue;
  underlayColor?: string;
}) => {
  if (underlayColor != null) {
    return underlayColor;
  }

  return calculatedRippleColor;
};

const getRippleColor = ({
  theme,
  rippleColor,
}: {
  theme: InternalTheme;
  rippleColor?: ColorValue;
}) => {
  if (rippleColor) {
    return rippleColor;
  }

  return theme.colors.stateLayerPressed;
};

export const getTouchableRippleColors = ({
  theme,
  rippleColor,
  underlayColor,
}: {
  theme: InternalTheme;
  rippleColor?: ColorValue;
  underlayColor?: string;
}): {
  calculatedRippleColor: ColorValue;
  calculatedUnderlayColor: ColorValue;
} => {
  const calculatedRippleColor = getRippleColor({ theme, rippleColor });
  return {
    calculatedRippleColor,
    calculatedUnderlayColor: getUnderlayColor({
      calculatedRippleColor,
      underlayColor,
    }),
  };
};

// React Native 0.86 made `android_ripple` take a `PlatformColor`. Older
// versions throw "Unexpected color given for Ripple color" from `Pressable`
// for a color `processColor` doesn't turn into a number, and so do
// 0.86.0-rc.0 and rc.1, cut before that change.
const nativeRippleTakesPlatformColor = () => {
  const { major, minor, patch, prerelease } =
    Platform.constants.reactNativeVersion;

  if (major === 0 && minor === 86 && patch === 0) {
    return prerelease !== 'rc.0' && prerelease !== 'rc.1';
  }

  return major > 0 || minor >= 86;
};

// The check `Pressable` makes before it throws on those older versions.
const isAcceptedRippleColor = (value: ColorValue) => {
  const processed = processColor(value);
  return processed == null || typeof processed === 'number';
};

/**
 * The color the native Android ripple is given. On React Native 0.85 and
 * older, a color `Pressable` would throw for, such as a `PlatformColor` from
 * the dynamic themes, is swapped for the theme's pressed state layer, or left
 * out when that one can't be used either, so Android draws its own default
 * ripple.
 */
export const getAndroidRippleColor = ({
  theme,
  rippleColor,
}: {
  theme: InternalTheme;
  rippleColor: ColorValue;
}): ColorValue | undefined => {
  if (nativeRippleTakesPlatformColor() || isAcceptedRippleColor(rippleColor)) {
    return rippleColor;
  }

  const fallback = theme.colors.stateLayerPressed;
  return isAcceptedRippleColor(fallback) ? fallback : undefined;
};

/**
 * A caller's own `background` for the native Android ripple, with its color
 * run through `getAndroidRippleColor`. It is returned as it is when that color
 * can be used, and otherwise copied with the fallback color, keeping its other
 * fields.
 */
export const getAndroidRippleBackground = ({
  theme,
  background,
}: {
  theme: InternalTheme;
  background?: PressableAndroidRippleConfig | null;
}) => {
  if (background?.color == null) {
    return background;
  }

  const color = getAndroidRippleColor({ theme, rippleColor: background.color });
  return color === background.color ? background : { ...background, color };
};

// The plain View a touchable renders without a handler has nothing to press, so
// its render prop and style function always see this idle state. Matches the
// state shape Pressable passes.
export const IDLE_STATE: PressableStateCallbackType = {
  pressed: false,
  hovered: false,
  focused: false,
};

export const resolveChildren = (
  children: PressableProps['children'],
  state: PressableStateCallbackType
) => (typeof children === 'function' ? children(state) : children);

/**
 * Returns the ripple / state layer color for a component's content: the
 * content color at the pressed-state opacity (per Material Design 3).
 *
 * When the content color is not a plain string (e.g. an Android Material You
 * `PlatformColor`), or is a string `color` can't parse (e.g. `var(--x)` or
 * `currentColor` on web), `undefined` is returned so `TouchableRipple` falls
 * back to its own default state-layer color.
 */
export const getRippleColorFromContent = ({
  contentColor,
}: {
  contentColor: ColorValue;
}): ColorValue | undefined => {
  if (typeof contentColor !== 'string') {
    return undefined;
  }

  try {
    return color(contentColor).alpha(stateOpacity.pressed).rgb().string();
  } catch {
    return undefined;
  }
};

/**
 * The hover layer of a touchable on web. It is a background image, so it
 * paints on top of a background color that `style` sets, such as the color of
 * a selected row, and it keeps the border radius of the touchable.
 *
 * While the touchable is hovered, this layer replaces a `backgroundImage` that
 * `style` sets. A color that is not a string cannot go in a CSS gradient, so
 * it gets no hover layer.
 */
export const getHoverStyle = (hoverColor: ColorValue): ViewStyle | undefined =>
  typeof hoverColor === 'string'
    ? { backgroundImage: `linear-gradient(${hoverColor}, ${hoverColor})` }
    : undefined;
