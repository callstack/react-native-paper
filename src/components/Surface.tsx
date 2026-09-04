import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { ColorValue, StyleProp, ViewProps, ViewStyle } from 'react-native';

import Animated, {
  cubicBezier,
  isSharedValue,
  type SharedValue,
  type AnimatedStyle,
  type CSSTransitionTimingFunction,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { useInternalTheme } from '../core/theming';
import { useReduceMotion } from '../theme/accessibility/ReduceMotionContext';
import { androidElevationLevels, shadow } from '../theme/tokens/sys/elevation';
import type { Elevation, ThemeProp } from '../theme/types';

type AnimatedStyleProp<Key extends keyof ViewStyle> = Extract<
  AnimatedStyle<Required<Pick<ViewStyle, Key>>>,
  Record<Key, unknown>
>[Key];

type BorderRadius = AnimatedStyleProp<'borderRadius'>;

export type SurfaceVisualProps = {
  /**
   * Background color of the Surface. Overrides the color derived from
   * `elevation`.
   */
  backgroundColor?: ColorValue;
  /**
   * Radius of every corner.
   */
  borderRadius?: BorderRadius;
  /**
   * Radius of the bottom-end corner.
   */
  borderBottomEndRadius?: BorderRadius;
  /**
   * Radius of the bottom-left corner.
   */
  borderBottomLeftRadius?: BorderRadius;
  /**
   * Radius of the bottom-right corner.
   */
  borderBottomRightRadius?: BorderRadius;
  /**
   * Radius of the bottom-start corner.
   */
  borderBottomStartRadius?: BorderRadius;
  /**
   * Radius of the end-end corner.
   */
  borderEndEndRadius?: BorderRadius;
  /**
   * Radius of the end-start corner.
   */
  borderEndStartRadius?: BorderRadius;
  /**
   * Radius of the start-end corner.
   */
  borderStartEndRadius?: BorderRadius;
  /**
   * Radius of the start-start corner.
   */
  borderStartStartRadius?: BorderRadius;
  /**
   * Radius of the top-end corner.
   */
  borderTopEndRadius?: BorderRadius;
  /**
   * Radius of the top-left corner.
   */
  borderTopLeftRadius?: BorderRadius;
  /**
   * Radius of the top-right corner.
   */
  borderTopRightRadius?: BorderRadius;
  /**
   * Radius of the top-start corner.
   */
  borderTopStartRadius?: BorderRadius;
  /**
   * Corner curve on iOS.
   */
  borderCurve?: ViewStyle['borderCurve'];
};

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

export type SurfaceStyle = DistributiveOmit<
  AnimatedStyle<ViewStyle>,
  keyof SurfaceVisualProps | 'elevation'
>;

export type Props = Omit<ViewProps, 'pointerEvents' | 'style'> &
  SurfaceVisualProps & {
    /**
     * Duration of the background, elevation, and shadow transitions in
     * milliseconds.
     */
    transitionDuration?: number;
    /**
     * @internal
     * Duration of the `borderRadius` transition in milliseconds. Undefined
     * means no transition.
     */
    shapeTransitionDuration?: number;
    /**
     * @internal
     * Timing function of the `borderRadius` transition.
     */
    shapeTransitionTimingFunction?: CSSTransitionTimingFunction;
    /**
     * Style of the Surface.
     *
     * This doesn't support all View style properties:
     * - Background color and border radius should be specified via props instead.
     * - `overflow: 'hidden'` is not supported with `elevation` as it can clip the shadow.
     *    To achieve the same effect, wrap the content in a child View with the overflow style.
     */
    style?: StyleProp<SurfaceStyle>;
    /**
     * @supported Available in v5.x with theme version 3
     * Changes shadows and background on iOS and Android.
     * Used to create UI hierarchy between components.
     *
     * Note: If `mode` is set to `flat`, Surface doesn't have a shadow.
     *
     * Note: In version 2 the `elevation` prop was accepted via `style` prop i.e. `style={{ elevation: 4 }}`.
     * It's no longer supported with theme version 3 and you should use `elevation` property instead.
     * A Reanimated shared value can drive elevation without a React render.
     */
    elevation?: Elevation | SharedValue<Elevation>;
    /**
     * @supported Available in v5.x with theme version 3
     * Mode of the Surface.
     * - `elevated` - Surface with a shadow and background color corresponding to set `elevation` value.
     * - `flat` - Surface without a shadow, with the background color corresponding to set `elevation` value.
     */
    mode?: 'flat' | 'elevated';
    /**
     * @optional
     */
    theme?: ThemeProp;
    /**
     * Content of the `Surface`.
     */
    children: React.ReactNode;
    /**
     * TestID used for testing purposes
     */
    testID?: string;
    ref?: React.Ref<React.ComponentRef<typeof View>>;
  };

type StaticSurfaceProps = Omit<Props, 'elevation'> & {
  elevation?: Elevation;
  animatedSurfaceStyle?: AnimatedStyle<ViewStyle>;
  animatedAmbientStyle?: AnimatedStyle<ViewStyle>;
};

/**
 * Surface is a basic container that can give depth to an element with elevation shadow.
 *
 * On Android, Surface uses the native `elevation` style,
 * and falls back to shadows that approximate the elevation on other platforms.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { Surface, Text } from 'react-native-paper';
 * import { StyleSheet } from 'react-native';
 *
 * const MyComponent = () => (
 *   <Surface style={styles.surface} elevation={4} borderRadius={8}>
 *      <Text>Surface</Text>
 *   </Surface>
 * );
 *
 * export default MyComponent;
 *
 * const styles = StyleSheet.create({
 *   surface: {
 *     height: 80,
 *     width: 80,
 *     padding: 8,
 *     alignItems: 'center',
 *     justifyContent: 'center',
 *   },
 * });
 * ```
 */
const StaticSurface = ({
  elevation = 1,
  children,
  theme: overriddenTheme,
  style,
  backgroundColor: customBackgroundColor,
  borderRadius,
  borderBottomEndRadius,
  borderBottomLeftRadius,
  borderBottomRightRadius,
  borderBottomStartRadius,
  borderEndEndRadius,
  borderEndStartRadius,
  borderStartEndRadius,
  borderStartStartRadius,
  borderTopEndRadius,
  borderTopLeftRadius,
  borderTopRightRadius,
  borderTopStartRadius,
  borderCurve = 'continuous',
  testID,
  mode = 'elevated',
  transitionDuration: customTransitionDuration,
  shapeTransitionDuration,
  shapeTransitionTimingFunction,
  animatedSurfaceStyle,
  animatedAmbientStyle,
  ref,
  ...rest
}: StaticSurfaceProps) => {
  const theme = useInternalTheme(overriddenTheme);
  const reduceMotion = useReduceMotion();

  const { colors } = theme;

  const backgroundColor =
    customBackgroundColor ?? colors.elevation?.[`level${elevation}`];

  const backgroundStyle = { backgroundColor };

  const previousBackgroundColor = React.useRef(backgroundColor);
  React.useEffect(() => {
    previousBackgroundColor.current = backgroundColor;
  });

  // A CSS transition can't animate a value set by the animated style.
  const transitionsRadius =
    shapeTransitionDuration !== undefined && typeof borderRadius === 'number';
  const radiusStyles = transitionsRadius ? [{ borderRadius }] : [];

  const shapeProps = {
    ...(transitionsRadius ? null : { borderRadius }),
    borderBottomEndRadius,
    borderBottomLeftRadius,
    borderBottomRightRadius,
    borderBottomStartRadius,
    borderEndEndRadius,
    borderEndStartRadius,
    borderStartEndRadius,
    borderStartStartRadius,
    borderTopEndRadius,
    borderTopLeftRadius,
    borderTopRightRadius,
    borderTopStartRadius,
    borderCurve,
  };

  // Reanimated styles can't be shared between different views
  // So we need to create two separate styles for the surface and shadow layers
  const visualStyle = useSurfaceVisualStyle(shapeProps);
  const shadowVisualStyle = useSurfaceVisualStyle(shapeProps);

  const isElevated = mode === 'elevated';

  const transitionDuration =
    customTransitionDuration ??
    (reduceMotion ? 0 : theme.motion.duration.short3);
  const transitionTimingFunction = cubicBezier(...theme.motion.easing.standard);
  // Reanimated can't animate a PlatformColor or DynamicColorIOS, and a
  // transition starts from the previous render's background, so the background
  // transitions only between two string colors. A theme switch from or to a
  // dynamic theme changes it at once.
  const colorTransitionProperty =
    typeof previousBackgroundColor.current === 'string' &&
    typeof backgroundColor === 'string'
      ? ['backgroundColor' as const]
      : [];

  const getTransitionStyles = (
    shadowProperties: (
      | 'boxShadow'
      | 'elevation'
      | 'shadowOpacity'
      | 'shadowOffset'
      | 'shadowRadius'
    )[]
  ) => {
    const properties = [...colorTransitionProperty, ...shadowProperties];
    const transitionStyle: AnimatedStyle<ViewStyle> = {
      transitionTimingFunction:
        transitionsRadius && shapeTransitionTimingFunction !== undefined
          ? [
              ...properties.map(() => transitionTimingFunction),
              shapeTransitionTimingFunction,
            ]
          : transitionTimingFunction,
      transitionProperty: transitionsRadius
        ? [...properties, 'borderRadius']
        : properties,
    };
    const transitionDurationStyle: AnimatedStyle<ViewStyle> = {
      transitionDuration:
        transitionsRadius && shapeTransitionDuration !== undefined
          ? [
              ...properties.map(() => transitionDuration),
              shapeTransitionDuration,
            ]
          : transitionDuration,
    };
    return { transitionStyle, transitionDurationStyle };
  };

  if (Platform.OS === 'web') {
    const [elevationShadow] = shadow(elevation, theme.colors.shadow);

    const { transitionStyle, transitionDurationStyle } = getTransitionStyles([
      'boxShadow',
    ]);

    return (
      <Animated.View
        {...rest}
        ref={ref}
        testID={testID}
        style={[
          transitionStyle,
          styles.container,
          style,
          transitionDurationStyle,
          backgroundStyle,
          visualStyle,
          ...radiusStyles,
          isElevated ? elevationShadow : null,
          ...(animatedSurfaceStyle ? [animatedSurfaceStyle] : []),
        ]}
      >
        {children}
      </Animated.View>
    );
  }

  if (Platform.OS === 'android') {
    const elevationAndroid = androidElevationLevels[elevation];

    const { transitionStyle, transitionDurationStyle } = getTransitionStyles([
      'elevation',
    ]);

    return (
      <Animated.View
        {...rest}
        testID={testID}
        ref={ref}
        style={[
          transitionStyle,
          style,
          transitionDurationStyle,
          backgroundStyle,
          visualStyle,
          ...radiusStyles,
          isElevated && { elevation: elevationAndroid },
          ...(animatedSurfaceStyle ? [animatedSurfaceStyle] : []),
        ]}
      >
        {children}
      </Animated.View>
    );
  }

  const [spotShadow, ambientShadow] = shadow(elevation, theme.colors.shadow);

  const { transitionStyle, transitionDurationStyle } = getTransitionStyles([
    'shadowOpacity',
    'shadowOffset',
    'shadowRadius',
  ]);

  return (
    <Animated.View
      {...rest}
      ref={ref}
      style={[
        transitionStyle,
        style,
        transitionDurationStyle,
        backgroundStyle,
        visualStyle,
        ...radiusStyles,
        isElevated && spotShadow,
        ...(animatedSurfaceStyle ? [animatedSurfaceStyle] : []),
      ]}
      testID={testID}
    >
      {isElevated ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.shadow,
            transitionStyle,
            transitionDurationStyle,
            backgroundStyle,
            shadowVisualStyle,
            ...radiusStyles,
            ambientShadow,
            ...(animatedAmbientStyle ? [animatedAmbientStyle] : []),
          ]}
        />
      ) : null}
      {children}
    </Animated.View>
  );
};

const AnimatedElevationSurface = ({
  elevation,
  theme: themeOverrides,
  backgroundColor: customBackgroundColor,
  mode = 'elevated',
  ...rest
}: Props & { elevation: SharedValue<Elevation> }) => {
  const theme = useInternalTheme(themeOverrides);
  const elevationShadows = React.useMemo(
    () =>
      ([0, 1, 2, 3, 4, 5] as const).map((level) =>
        shadow(level, theme.colors.shadow)
      ),
    [theme.colors.shadow]
  );
  const animatedSurfaceStyle = useAnimatedStyle<ViewStyle>(() => {
    const level = elevation.value;
    const backgroundStyle =
      customBackgroundColor == null
        ? { backgroundColor: theme.colors.elevation?.[`level${level}`] }
        : {};

    if (mode === 'flat') {
      return backgroundStyle;
    }
    if (Platform.OS === 'android') {
      return {
        ...backgroundStyle,
        elevation: androidElevationLevels[level],
      };
    }

    return { ...backgroundStyle, ...elevationShadows[level][0] };
  }, [customBackgroundColor, elevation, elevationShadows, mode, theme.colors]);
  const animatedAmbientStyle = useAnimatedStyle<ViewStyle>(() => {
    if (mode === 'flat') {
      return {};
    }

    return elevationShadows[elevation.value][1] ?? {};
  }, [elevation, elevationShadows, mode]);

  return (
    <StaticSurface
      {...rest}
      backgroundColor={customBackgroundColor}
      elevation={0}
      mode={mode}
      theme={theme}
      animatedSurfaceStyle={animatedSurfaceStyle}
      animatedAmbientStyle={animatedAmbientStyle}
    />
  );
};

const Surface = (props: Props) => {
  const elevation = props.elevation ?? 1;

  return isSharedValue<Elevation>(elevation) ? (
    <AnimatedElevationSurface {...props} elevation={elevation} />
  ) : (
    <StaticSurface {...props} elevation={elevation} />
  );
};

const useSurfaceVisualStyle = ({
  borderRadius,
  borderBottomEndRadius,
  borderBottomLeftRadius,
  borderBottomRightRadius,
  borderBottomStartRadius,
  borderEndEndRadius,
  borderEndStartRadius,
  borderStartEndRadius,
  borderStartStartRadius,
  borderTopEndRadius,
  borderTopLeftRadius,
  borderTopRightRadius,
  borderTopStartRadius,
  borderCurve,
}: Omit<SurfaceVisualProps, 'backgroundColor'>) =>
  useAnimatedStyle<ViewStyle>(() =>
    Object.fromEntries(
      Object.entries({
        borderRadius,
        borderBottomEndRadius,
        borderBottomLeftRadius,
        borderBottomRightRadius,
        borderBottomStartRadius,
        borderEndEndRadius,
        borderEndStartRadius,
        borderStartEndRadius,
        borderStartStartRadius,
        borderTopEndRadius,
        borderTopLeftRadius,
        borderTopRightRadius,
        borderTopStartRadius,
        borderCurve,
      }).map(([property, value]) => [
        property,
        isSharedValue(value) ? value.value : value,
      ])
    )
  );

const styles = StyleSheet.create({
  container: {
    pointerEvents: 'auto',
  },
  shadow: {
    pointerEvents: 'none',
  },
});

export default Surface;
