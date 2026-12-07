import { Platform } from 'react-native';
import type {
  ColorValue,
  PressableAndroidRippleConfig,
  ViewStyle,
} from 'react-native';

import color from 'color';

import type { PressableProps, PressableStateCallbackType } from './Pressable';
import { tokens } from '../../theme/tokens';
import { getRoleColor } from '../../theme/tokens/sys/color';
import type { InternalTheme } from '../../theme/types';

const stateOpacity = tokens.md.sys.state.opacity;

// The highlight drawn on iOS while pressed. An `underlayColor` is drawn as it
// is. Without one, the opaque ripple color takes the MD3 pressed opacity.
const getUnderlay = ({
  calculatedRippleColor,
  underlayColor,
}: {
  calculatedRippleColor: ColorValue;
  underlayColor?: string;
}) => {
  if (underlayColor != null) {
    return { color: underlayColor, opacity: 1 };
  }

  return { color: calculatedRippleColor, opacity: stateOpacity.pressed };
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

  return theme.colors.onSurface;
};

/**
 * The base colors of a touchable's feedback, and the opacity of the iOS
 * highlight. The ripple color is opaque: the MD3 pressed state layer opacity is
 * applied where it's drawn, so it also works for a `PlatformColor`.
 */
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
  calculatedUnderlayOpacity: number;
} => {
  const calculatedRippleColor = getRippleColor({ theme, rippleColor });
  const underlay = getUnderlay({ calculatedRippleColor, underlayColor });
  return {
    calculatedRippleColor,
    calculatedUnderlayColor: underlay.color,
    calculatedUnderlayOpacity: underlay.opacity,
  };
};

// The `onSurface` of the default light or dark theme, for a ripple color that
// can't take the state layer opacity: on Android with React Native 0.85 or
// older, or a CSS variable on web. It's taken from the palette, so it's always
// a string `color` can parse.
const getFallbackRippleColor = (theme: InternalTheme) =>
  getRoleColor(tokens.md.ref.palette, {
    mode: theme.dark ? 'dark' : 'light',
    role: 'onSurface',
  });

// Multiplies `factor` into the alpha of a color `color` can parse. Throws for
// one it can't.
const applyAlpha = (value: string, factor: number) => {
  const parsed = color(value);
  return parsed
    .alpha(parsed.alpha() * factor)
    .rgb()
    .string();
};

/**
 * Multiplies `factor` into the alpha of a string color, so an opaque color
 * ends up at `factor` and a transparent one stays transparent. Returns
 * `undefined` for a color that isn't a string `color` can parse, such as a
 * `PlatformColor`, or `var(--x)` on web.
 */
export const multiplyAlpha = (
  value: ColorValue,
  factor: number
): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  try {
    return applyAlpha(value, factor);
  } catch {
    return undefined;
  }
};

/**
 * The ripple color for web at the given state layer opacity. A string `color`
 * can't parse, such as `var(--x)`, falls back to the theme's `onSurface`, and
 * then to the default theme's, so the layer always keeps its opacity. A color
 * that isn't a string is returned as it is, and gets no hover layer.
 */
export const getWebStateLayerColor = ({
  theme,
  rippleColor,
  opacity,
}: {
  theme: InternalTheme;
  rippleColor: ColorValue;
  opacity: number;
}): ColorValue => {
  if (typeof rippleColor !== 'string') {
    return rippleColor;
  }

  return (
    multiplyAlpha(rippleColor, opacity) ??
    multiplyAlpha(theme.colors.onSurface, opacity) ??
    applyAlpha(getFallbackRippleColor(theme), opacity)
  );
};

// React Native 0.86 made `android_ripple` take a `PlatformColor` and an
// `alpha`. Older versions throw "Unexpected color given for Ripple color" from
// `Pressable` for a color `processColor` doesn't turn into a number, and
// ignore `alpha`.
const nativeRippleTakesAlpha = () => {
  const { major, minor } = Platform.constants.reactNativeVersion;
  return major > 0 || minor >= 86;
};

const ANDROID_VERSION_S = 31;
const ANDROID_VERSION_TIRAMISU = 33;

// Android 12 and 13 apply the ripple color's alpha twice, in the ripple shader
// and again in the paint it draws with, so an alpha of 0.10 draws at about
// 0.01. Android 14 paints with an opaque color and applies it once.
const nativeRippleSquaresAlpha = () =>
  Platform.OS === 'android' &&
  Platform.Version >= ANDROID_VERSION_S &&
  Platform.Version <= ANDROID_VERSION_TIRAMISU;

// Takes the square root of a string color's alpha, so it draws at its alpha
// where the native ripple squares it.
const unsquareAlpha = (value: string) => {
  const parsed = color(value);
  return parsed.alpha(Math.sqrt(parsed.alpha())).rgb().string();
};

/**
 * The `color` and `alpha` of the native Android ripple, with the MD3 pressed
 * state layer opacity by default.
 *
 * On React Native 0.86 and newer, the color is passed as it is, with the
 * opacity as `alpha`. On older versions, which ignore `alpha`, the opacity is
 * multiplied into the color instead, and a color that can't take it, such as a
 * `PlatformColor` from the dynamic themes, is swapped for the `onSurface` of
 * the default theme.
 *
 * Android 12 and 13 square the ripple's alpha, so there it gets the square
 * root. A string color takes the whole alpha in the color, its own included.
 * A `PlatformColor` is taken as opaque, and gets the root of the opacity as
 * `alpha`.
 */
export const getAndroidRippleColor = ({
  theme,
  rippleColor,
  alpha,
}: {
  theme: InternalTheme;
  rippleColor: ColorValue;
  alpha?: number | null;
}): { color: ColorValue; alpha?: number } => {
  const factor = alpha ?? stateOpacity.pressed;
  const squared = nativeRippleSquaresAlpha();
  const stringColor = multiplyAlpha(rippleColor, factor);

  if (nativeRippleTakesAlpha() && !(squared && stringColor)) {
    return {
      color: rippleColor,
      alpha: squared ? Math.sqrt(factor) : factor,
    };
  }

  const resolved =
    stringColor ?? applyAlpha(getFallbackRippleColor(theme), factor);

  return { color: squared ? unsquareAlpha(resolved) : resolved };
};

/**
 * A caller's own `background` for the native Android ripple, with its color
 * run through `getAndroidRippleColor`: the pressed opacity fills in its
 * `alpha` when it sets none. A `background` without a color is returned as it
 * is, so Android draws its own default ripple color.
 */
export const getAndroidRippleBackground = ({
  theme,
  background,
}: {
  theme: InternalTheme;
  background?: PressableAndroidRippleConfig | null;
}): PressableAndroidRippleConfig | null | undefined => {
  if (background?.color == null) {
    return background;
  }

  // The alpha is left out, as it may go into the color instead.
  const { alpha, ...rest } = background;

  return {
    ...rest,
    ...getAndroidRippleColor({ theme, rippleColor: background.color, alpha }),
  };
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
