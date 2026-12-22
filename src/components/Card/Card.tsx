import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type {
  AccessibilityProps,
  ColorValue,
  GestureResponderEvent,
  StyleProp,
  ViewProps,
  ViewStyle,
} from 'react-native';

import Animated, {
  cubicBezier,
  type AnimatedStyle,
} from 'react-native-reanimated';

import CardActions from './CardActions';
import CardContent from './CardContent';
import CardCover from './CardCover';
import CardTitle from './CardTitle';
import type { Props as CardTitleProps } from './CardTitle';
import { CardSpacing } from './tokens';
import { resolveCardVisuals } from './utils';
import { useInternalTheme } from '../../core/theming';
import { useReduceMotion } from '../../theme/accessibility/ReduceMotionContext';
import type { Elevation, ThemeProp } from '../../theme/types';
import hasTouchHandler from '../../utils/hasTouchHandler';
import { isKeyboardFocusEvent } from '../../utils/isKeyboardFocusEvent';
import { mergeDataSetProps, useFocusRing } from '../../utils/useFocusRing';
import Surface from '../Surface';
import type { SurfaceStyle } from '../Surface';
import TouchableRipple from '../TouchableRipple/TouchableRipple';
import type { Props as TouchableRippleProps } from '../TouchableRipple/TouchableRipple';

/**
 * Every accessibility prop of a View, keyed so the Card's list of routed
 * props cannot silently miss one. React Native types the accessibility
 * handlers outside `AccessibilityProps` and doesn't type `aria-describedby`,
 * which react-native-web supports, so they are added by name.
 */
type RoutedAccessibilityProps = Record<
  | keyof AccessibilityProps
  | 'aria-describedby'
  | 'onAccessibilityAction'
  | 'onAccessibilityEscape'
  | 'onAccessibilityTap'
  | 'onMagicTap',
  unknown
>;
type ConvenienceHeaderProps = {
  /**
   * Title rendered in the Card's header region.
   */
  title?: React.ReactNode;
  /**
   * Subtitle rendered below `title` in the Card's header region.
   */
  subtitle?: React.ReactNode;
  /**
   * Render slot displayed before `title` and `subtitle`.
   */
  leading?: CardTitleProps['left'];
  /**
   * Render slot displayed after `title` and `subtitle`.
   */
  trailing?: CardTitleProps['right'];
  /**
   * Fully custom header region. This cannot be combined with `title`,
   * `subtitle`, `leading`, or `trailing`.
   */
  header?: never;
};

type CustomHeaderProps = {
  /**
   * Fully custom header region. This cannot be combined with `title`,
   * `subtitle`, `leading`, or `trailing`.
   */
  // Optional, so a Card with no header region matches this branch too: with a
  // required `header`, TypeScript rejects a header-less Card whose `variant`
  // is a union, e.g. `variant={variant}`.
  header?: React.ReactNode;
  /**
   * Unavailable when a custom header is supplied.
   */
  title?: never;
  /**
   * Unavailable when a custom header is supplied.
   */
  subtitle?: never;
  /**
   * Unavailable when a custom header is supplied.
   */
  leading?: never;
  /**
   * Unavailable when a custom header is supplied.
   */
  trailing?: never;
};

type CardShapeProps = {
  /**
   * Radius of every Card corner.
   */
  borderRadius?: ViewStyle['borderRadius'];
  /**
   * Radius of the Card's bottom-end corner.
   */
  borderBottomEndRadius?: ViewStyle['borderBottomEndRadius'];
  /**
   * Radius of the Card's bottom-left corner.
   */
  borderBottomLeftRadius?: ViewStyle['borderBottomLeftRadius'];
  /**
   * Radius of the Card's bottom-right corner.
   */
  borderBottomRightRadius?: ViewStyle['borderBottomRightRadius'];
  /**
   * Radius of the Card's bottom-start corner.
   */
  borderBottomStartRadius?: ViewStyle['borderBottomStartRadius'];
  /**
   * Radius of the Card's end-end corner.
   */
  borderEndEndRadius?: ViewStyle['borderEndEndRadius'];
  /**
   * Radius of the Card's end-start corner.
   */
  borderEndStartRadius?: ViewStyle['borderEndStartRadius'];
  /**
   * Radius of the Card's start-end corner.
   */
  borderStartEndRadius?: ViewStyle['borderStartEndRadius'];
  /**
   * Radius of the Card's start-start corner.
   */
  borderStartStartRadius?: ViewStyle['borderStartStartRadius'];
  /**
   * Radius of the Card's top-end corner.
   */
  borderTopEndRadius?: ViewStyle['borderTopEndRadius'];
  /**
   * Radius of the Card's top-left corner.
   */
  borderTopLeftRadius?: ViewStyle['borderTopLeftRadius'];
  /**
   * Radius of the Card's top-right corner.
   */
  borderTopRightRadius?: ViewStyle['borderTopRightRadius'];
  /**
   * Radius of the Card's top-start corner.
   */
  borderTopStartRadius?: ViewStyle['borderTopStartRadius'];
  /**
   * Corner curve used by the Card on iOS.
   */
  borderCurve?: ViewStyle['borderCurve'];
};

type FilledCardProps = {
  /**
   * Material Card variant. `filled` is the default, `elevated` adds hierarchy
   * with a shadow, and `outlined` adds a visible boundary.
   */
  variant?: 'filled';
  /**
   * Resting elevation. Available only when `variant="elevated"`.
   */
  elevation?: never;
  /**
   * Outline color. Available only when `variant="outlined"`.
   */
  borderColor?: never;
};

type ElevatedCardProps = {
  /**
   * Elevated Card variant.
   */
  variant: 'elevated';
  /**
   * Resting shadow elevation for an elevated Card. It applies only at rest:
   * the hovered (2), focused and pressed (1), dragged (4) and disabled (1)
   * elevations of Material 3 replace it in those states.
   */
  elevation?: Elevation;
  /**
   * Outline color. Available only when `variant="outlined"`.
   */
  borderColor?: never;
};

type OutlinedCardProps = {
  /**
   * Outlined Card variant.
   */
  variant: 'outlined';
  /**
   * Outlined Cards do not support custom elevation.
   */
  elevation?: never;
  /**
   * Color of the outline. It replaces the theme color in every state except
   * keyboard focus, where the outline turns `onSurface` as Material 3
   * specifies. The state opacities still apply, so a disabled outline stays
   * at 12%.
   */
  borderColor?: ColorValue;
};

type CardVariantProps = FilledCardProps | ElevatedCardProps | OutlinedCardProps;

export type Props = Omit<ViewProps, 'children' | 'style'> &
  CardShapeProps & {
    /**
     * Media rendered as the first Card region. Use `Card.Cover` for responsive
     * edge-to-edge image media, or pass any React node, array, or fragment.
     */
    media?: React.ReactNode;
    /**
     * Main content rendered after the header. Use `Card.Content` when the
     * standard Card padding is desired.
     */
    content?: React.ReactNode;
    /**
     * Actions rendered as the final Card region. Independent controls belong
     * here only when the Card itself is neutral, without interaction handlers.
     * `Card.Actions` provides the standard action-row layout.
     */
    actions?: React.ReactNode;
    /**
     * Function to execute on long press.
     */
    onLongPress?: () => void;
    /**
     * Function to execute on press.
     */
    onPress?: (e: GestureResponderEvent) => void;
    /**
     * Function to execute as soon as the touchable element is pressed and invoked even before onPress.
     */
    onPressIn?: (e: GestureResponderEvent) => void;
    /**
     * Function to execute as soon as the touch is released even before onPress.
     */
    onPressOut?: (e: GestureResponderEvent) => void;
    /**
     * Function called when the pointer starts hovering over an actionable Card.
     */
    onHoverIn?: TouchableRippleProps['onHoverIn'];
    /**
     * Function called when the pointer stops hovering over an actionable Card.
     */
    onHoverOut?: TouchableRippleProps['onHoverOut'];
    /**
     * The number of milliseconds a user must touch the element before executing `onLongPress`.
     */
    delayLongPress?: number;
    /**
     * If true, disable all interactions for this component.
     */
    disabled?: boolean;
    /**
     * Whether to show the Card's controlled Material dragged presentation.
     * This controls visuals only; gesture recognition, drag lifecycle, list
     * reordering, and drop behavior remain the consumer's responsibility.
     * Material requires a single-pointer alternative to dragging, such as a
     * menu with move and delete actions opened by tapping or long-pressing
     * the Card.
     */
    dragged?: boolean;
    /**
     * Style of the inner region that contains all Card slots. It applies
     * after the Card's own spacing, so `paddingBottom` can replace the `16dp`
     * the Card adds below a last header or content region, for example in a
     * row layout.
     */
    contentStyle?: StyleProp<ViewStyle>;
    /**
     * Layout style for the outer Card shell. Use the dedicated shape props and
     * `variant` or `elevation` for Card visuals.
     */
    style?: StyleProp<SurfaceStyle>;
    /**
     * @optional
     */
    theme?: ThemeProp;
    /**
     * Test ID for the interaction node when the Card is actionable, or the
     * content node when it is neutral.
     */
    testID?: string;
    /**
     * Whether the Card's semantic target is an accessibility element. For an
     * actionable Card this applies to its single interaction target; otherwise
     * it applies to the neutral outer shell.
     */
    accessible?: boolean;
    /**
     * Id of the element that describes the Card, e.g. a tooltip. Like the
     * other accessibility props, it goes to the interaction node of an
     * actionable Card. Used on the web.
     */
    'aria-describedby'?: string;
    /**
     * Reference to the actionable Card interaction node.
     */
    touchableRef?: React.Ref<React.ComponentRef<typeof View>>;
    /**
     * Reference to the outer Card shell.
     */
    ref?: React.Ref<React.ComponentRef<typeof View>>;
  } & (ConvenienceHeaderProps | CustomHeaderProps) &
  CardVariantProps;

const isPopulated = (slot: React.ReactNode) =>
  React.Children.toArray(slot).length > 0;

/**
 * A Card groups related media, header content, body content, and actions. It
 * renders populated regions in the fixed order `media`, header, `content`, and
 * `actions`, regardless of prop order. Slots accept React nodes, including
 * arrays and fragments, and Card does not clone or rewrite them.
 *
 * The header region can be created directly with `title`, `subtitle`, `leading`,
 * and `trailing`, or replaced completely with `header`; the two forms are
 * mutually exclusive. `Card.Title`, `Card.Content`, `Card.Cover`, and
 * `Card.Actions` remain optional layout helpers for their corresponding slots.
 *
 * Use `filled` (the default), `elevated`, or `outlined` for Material 3 emphasis.
 * Only an elevated Card accepts `elevation`. Every variant uses the theme's
 * medium shape by default; the dedicated corner props consistently shape the
 * shadow shell, clipped visual region, outline, state layer, ripple, focus
 * indicator, and edge media.
 *
 * Supplying `onPress`, `onLongPress`, `onPressIn`, or `onPressOut` makes the
 * whole Card one actionable target. With `onPress` it receives button
 * semantics by default; without it, as when the Card is a `Tooltip` trigger,
 * it gets no role, since activating it would do nothing. It routes
 * accessibility props and `touchableRef` to that target, and must not
 * contain independent controls in `actions`. Keep the Card neutral when the
 * controls in `actions` are the interaction targets. A neutral Card remains a
 * grouping container unless accessibility semantics are supplied explicitly.
 * Disabled Cards expose disabled semantics and suppress interaction callbacks.
 * On web, Enter and Space trigger only `onPress`: a Card with only
 * `onLongPress` can be focused but not activated with the keyboard, so give it
 * `onPress` as well, or offer the long-press action somewhere else too.
 *
 * `ref` targets the outer shadow shell. On an actionable Card, `testID` targets
 * the interaction node; on a neutral Card it targets the slot-content node.
 * `dragged` controls Material dragged visuals only; the consumer remains
 * responsible for gesture recognition and drag lifecycle.
 *
 * ## Usage
 *
 * An actionable filled Card represents one action and contains no independent
 * controls:
 *
 * ```tsx
 * import * as React from 'react';
 * import { Avatar, Button, Card, Text } from 'react-native-paper';
 * import { View } from 'react-native';
 *
 * const CardExamples = () => (
 *   <View>
 *   <Card
 *     accessibilityLabel="Open trip details"
 *     onPress={() => console.log('Open trip details')}
 *     media={<Card.Cover source={{ uri: 'https://picsum.photos/700' }} />}
 *     title="Weekend trip"
 *     subtitle="Actionable filled Card"
 *     leading={(props) => <Avatar.Icon {...props} icon="folder" />}
 *     content={<Card.Content>
 *       <Text variant="bodyMedium">View the itinerary.</Text>
 *     </Card.Content>}
 *   />
 *
 *   <Card
 *     variant="elevated"
 *     title="Draft itinerary"
 *     content={<Card.Content>
 *       <Text variant="bodyMedium">Review before saving.</Text>
 *     </Card.Content>}
 *     actions={<Card.Actions>
 *       <Button mode="outlined" onPress={() => console.log('Discard')}>
 *         Discard
 *       </Button>
 *       <Button mode="filled" onPress={() => console.log('Save')}>Save</Button>
 *     </Card.Actions>}
 *   />
 *
 *   <Card
 *     variant="outlined"
 *     header={<Card.Title title="Custom header" subtitle="Outlined Card" />}
 *     content={<Card.Content>
 *       <Text variant="bodyMedium">Supply any React node as the header.</Text>
 *     </Card.Content>}
 *   />
 *   </View>
 * );
 *
 * export default CardExamples;
 * ```
 */

const Card = ({
  variant: cardVariant = 'filled',
  elevation: customElevation,
  borderColor: customBorderColor,
  delayLongPress,
  onPress,
  onLongPress,
  onPressOut,
  onPressIn,
  media,
  header,
  title,
  subtitle,
  leading,
  trailing,
  content: cardContent,
  actions,
  style,
  contentStyle,
  theme: themeOverrides,
  testID,
  accessible,
  disabled,
  dragged = false,
  accessibilityActions,
  role,
  accessibilityRole,
  'aria-label': ariaLabel,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  accessibilityValue,
  'aria-busy': ariaBusy,
  'aria-checked': ariaChecked,
  'aria-describedby': ariaDescribedBy,
  'aria-disabled': ariaDisabled,
  'aria-expanded': ariaExpanded,
  'aria-hidden': ariaHidden,
  'aria-labelledby': ariaLabelledBy,
  'aria-live': ariaLive,
  'aria-modal': ariaModal,
  'aria-selected': ariaSelected,
  'aria-valuemax': ariaValueMax,
  'aria-valuemin': ariaValueMin,
  'aria-valuenow': ariaValueNow,
  'aria-valuetext': ariaValueText,
  accessibilityLabelledBy,
  accessibilityLiveRegion,
  accessibilityElementsHidden,
  accessibilityViewIsModal,
  accessibilityIgnoresInvertColors,
  accessibilityLanguage,
  accessibilityShowsLargeContentViewer,
  accessibilityLargeContentTitle,
  accessibilityRespondsToUserInteraction,
  importantForAccessibility,
  screenReaderFocusable,
  onAccessibilityAction,
  onAccessibilityEscape,
  onAccessibilityTap,
  onMagicTap,
  focusable,
  tabIndex,
  hitSlop,
  onFocus,
  onBlur,
  onHoverIn,
  onHoverOut,
  touchableRef,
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
  ref,
  ...rest
}: Props) => {
  const theme = useInternalTheme(themeOverrides);
  const reduceMotion = useReduceMotion();

  const isDisabled = Boolean(
    disabled || ariaDisabled || accessibilityState?.disabled
  );

  // Hover, focus and press are changes between fixed states, so they live in
  // React state: Reanimated CSS transitions start when React commits the new
  // style, which a value written from a worklet would never do.
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const visuals = resolveCardVisuals({
    theme,
    variant: cardVariant,
    elevation: customElevation,
    disabled: isDisabled,
    dragged,
    pressed,
    focused,
    hovered,
  });
  const transitionDuration = reduceMotion ? 0 : theme.motion.duration.short3;
  const transitionTimingFunction = cubicBezier(...theme.motion.easing.standard);
  // TouchableRipple already draws the pressed state layer (the ripple on
  // Android, the underlay elsewhere), so a second one would double it.
  const stateLayerOpacity =
    visuals.state === 'pressed' ? 0 : visuals.stateLayerOpacity;
  // Focus is the one state where Material changes the outline color, so a
  // custom color gives way to it there.
  const outlineColor =
    visuals.state === 'focused'
      ? visuals.outlineColor
      : (customBorderColor ?? visuals.outlineColor);
  const stateLayerTransitionStyle: AnimatedStyle<ViewStyle> = {
    transitionProperty: 'opacity',
    transitionDuration,
    transitionTimingFunction,
  };
  const outlineTransitionStyle: AnimatedStyle<ViewStyle> = {
    // A PlatformColor outline cannot be interpolated.
    transitionProperty:
      typeof outlineColor === 'string' ? ['borderColor', 'opacity'] : 'opacity',
    transitionDuration,
    transitionTimingFunction,
  };

  const hasPassedTouchHandler = hasTouchHandler({
    onPress,
    onLongPress,
    onPressIn,
    onPressOut,
  });

  // A disabled Card gets no hover, focus or press events, and without a touch
  // handler the interaction node unmounts and sends no hover out or blur, so
  // the flags are cleared here rather than left for a later state to show.
  React.useEffect(() => {
    if (isDisabled || !hasPassedTouchHandler) {
      setHovered(false);
      setFocused(false);
      setPressed(false);
    }
  }, [isDisabled, hasPassedTouchHandler]);

  // The ring goes on the Surface, the Card's visible box (`scope: 'within'`),
  // not on the interaction node: the caller's `style` sizes and pads the
  // Surface, so a ring on the interaction node would stop short of a taller
  // Card's edge or sit inside its padding. On web the ring lights only for a
  // focused direct child, so the interaction node is the Surface's only child.
  //
  // Off without a touch handler too: the interaction node unmounts then, and a
  // focused one sends no blur, so the ring would come back with the handler.
  const { target: focusTarget, ring: focusRing } = useFocusRing(
    isDisabled || !hasPassedTouchHandler,
    theme.colors.secondary,
    'outward',
    'within'
  );
  const hasWarnedAboutActions = React.useRef(false);
  // `React.Children` only tells an empty slot (`[]`, `null`, `false`) from a
  // populated one; it never looks inside the slot.
  const hasActions = isPopulated(actions);

  React.useEffect(() => {
    if (
      process.env.NODE_ENV !== 'production' &&
      hasPassedTouchHandler &&
      hasActions &&
      !hasWarnedAboutActions.current
    ) {
      console.warn(
        'An actionable Card cannot contain actions. Remove the Card interaction handlers or move the independent actions outside the Card.'
      );
      hasWarnedAboutActions.current = true;
    }
  }, [hasActions, hasPassedTouchHandler]);

  const shapeStyle = Object.fromEntries(
    Object.entries({
      borderRadius: borderRadius ?? visuals.shape,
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
    }).filter(([, value]) => value !== undefined)
  );
  const hasConvenienceHeader =
    title != null || subtitle != null || leading != null || trailing != null;
  const headerRegion =
    header ??
    (hasConvenienceHeader ? (
      <CardTitle
        title={title}
        subtitle={subtitle}
        left={leading}
        right={trailing}
      />
    ) : null);
  // Each region pads its own top, so the Card closes the bottom when the
  // last region is the header or the content. An action row pads its own
  // bottom, and media stays flush with the Card's edge.
  const closesBottom =
    !hasActions && (isPopulated(cardContent) || isPopulated(headerRegion));

  const content = (
    <View
      style={[
        styles.content,
        closesBottom && styles.closedContent,
        { opacity: visuals.contentOpacity },
        contentStyle,
      ]}
      testID={hasPassedTouchHandler ? undefined : testID}
    >
      {media}
      {headerRegion}
      {cardContent}
      {actions}
    </View>
  );

  // Activation (a tap, Enter or Space, a screen reader's double tap) calls only
  // `onPress`, so a Card without it, such as a Tooltip trigger, stays pressable
  // and focusable but isn't announced as a button that does nothing.
  const actionableRole =
    role ?? (accessibilityRole === undefined && onPress ? 'button' : undefined);
  // On Android a focusable view is clickable, so TalkBack adds "Double-tap to
  // activate". Without `onPress` there's nothing to activate, so the Card isn't
  // focusable there; TalkBack still reaches it, as it stays `accessible`. On
  // web it stays a tab stop, so keyboard focus still shows a Tooltip.
  const actionableFocusable =
    focusable ?? (Platform.OS === 'android' && !onPress ? false : undefined);
  // Every accessibility prop has to reach the Card's accessible node: the
  // interaction node of an actionable Card, the Surface of a neutral one. A
  // prop missing here would fall through `rest` onto the Surface, so
  // `satisfies` makes the build fail until a new React Native accessibility
  // prop is listed here and destructured above.
  const accessibilityProps = {
    accessible,
    accessibilityActions,
    role,
    accessibilityRole,
    'aria-label': ariaLabel,
    accessibilityLabel,
    accessibilityHint,
    accessibilityState,
    accessibilityValue,
    'aria-busy': ariaBusy,
    'aria-checked': ariaChecked,
    'aria-describedby': ariaDescribedBy,
    'aria-disabled': ariaDisabled,
    'aria-expanded': ariaExpanded,
    'aria-hidden': ariaHidden,
    'aria-labelledby': ariaLabelledBy,
    'aria-live': ariaLive,
    'aria-modal': ariaModal,
    'aria-selected': ariaSelected,
    'aria-valuemax': ariaValueMax,
    'aria-valuemin': ariaValueMin,
    'aria-valuenow': ariaValueNow,
    'aria-valuetext': ariaValueText,
    accessibilityLabelledBy,
    accessibilityLiveRegion,
    accessibilityElementsHidden,
    accessibilityViewIsModal,
    accessibilityIgnoresInvertColors,
    accessibilityLanguage,
    accessibilityShowsLargeContentViewer,
    accessibilityLargeContentTitle,
    accessibilityRespondsToUserInteraction,
    importantForAccessibility,
    screenReaderFocusable,
    onAccessibilityAction,
    onAccessibilityEscape,
    onAccessibilityTap,
    onMagicTap,
  } satisfies RoutedAccessibilityProps;
  const actionableAccessibilityProps = {
    ...accessibilityProps,
    role: actionableRole,
    'aria-disabled': isDisabled,
    accessibilityActions: isDisabled ? undefined : accessibilityActions,
    onAccessibilityAction: isDisabled ? undefined : onAccessibilityAction,
    onAccessibilityEscape: isDisabled ? undefined : onAccessibilityEscape,
    onAccessibilityTap: isDisabled ? undefined : onAccessibilityTap,
    onMagicTap: isDisabled ? undefined : onMagicTap,
  };
  const neutralAccessibilityProps = {
    ...accessibilityProps,
    // When enabled, pass the user's value through unchanged, so a neutral
    // Card without `aria-disabled` does not render `aria-disabled={false}`.
    'aria-disabled': isDisabled || ariaDisabled,
  };
  const handlePressIn = React.useCallback(
    (event: GestureResponderEvent) => {
      setPressed(true);
      onPressIn?.(event);
    },
    [onPressIn]
  );
  const handlePressOut = React.useCallback(
    (event: GestureResponderEvent) => {
      setPressed(false);
      onPressOut?.(event);
    },
    [onPressOut]
  );
  const handleFocus: NonNullable<TouchableRippleProps['onFocus']> =
    React.useCallback(
      (event) => {
        focusTarget.onFocus?.(event);
        // Possibly missing, as `useFocusRing` allows: an app test can fire
        // focus with no event at all.
        const focusEvent: typeof event | undefined = event;
        // Native focus events bubble: a focused descendant, such as a
        // TextInput in the content, reaches this handler too.
        if (!focusEvent || focusEvent.target === focusEvent.currentTarget) {
          setFocused(!focusEvent || isKeyboardFocusEvent(focusEvent));
        }
        onFocus?.(event);
      },
      [focusTarget, onFocus]
    );
  const handleBlur: NonNullable<TouchableRippleProps['onBlur']> =
    React.useCallback(
      (event) => {
        focusTarget.onBlur?.();
        setFocused(false);
        setPressed(false);
        onBlur?.(event);
      },
      [focusTarget, onBlur]
    );
  const handleHoverIn: NonNullable<TouchableRippleProps['onHoverIn']> =
    React.useCallback(
      (event) => {
        setHovered(true);
        onHoverIn?.(event);
      },
      [onHoverIn]
    );
  const handleHoverOut: NonNullable<TouchableRippleProps['onHoverOut']> =
    React.useCallback(
      (event) => {
        setHovered(false);
        onHoverOut?.(event);
      },
      [onHoverOut]
    );

  const layers = (
    <>
      {/* The visual node paints the opaque container. A disabled Card fades
          its disabled color on a layer over it, so the content keeps its own
          opacity and nothing behind the Card, its shadow included, shows
          through. */}
      {visuals.containerOpacity !== 1 ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            shapeStyle,
            {
              backgroundColor: visuals.containerColor,
              opacity: visuals.containerOpacity,
            },
          ]}
        />
      ) : null}
      {content}
      {/* Material draws state layers over the whole Card, media included. A
          neutral Card has no hover, focus or press, so it needs one only for
          the dragged state, which then appears and clears without a fade. */}
      {hasPassedTouchHandler || dragged ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            shapeStyle,
            {
              backgroundColor: visuals.stateLayerColor,
              opacity: stateLayerOpacity,
            },
            stateLayerTransitionStyle,
          ]}
        />
      ) : null}
      {visuals.outlineWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            shapeStyle,
            {
              borderWidth: visuals.outlineWidth,
              borderColor: outlineColor,
              opacity: visuals.outlineOpacity,
            },
            outlineTransitionStyle,
          ]}
        />
      ) : null}
    </>
  );
  const visualStyle = [
    styles.visual,
    shapeStyle,
    {
      backgroundColor:
        visuals.containerOpacity === 1
          ? visuals.containerColor
          : visuals.baseContainerColor,
    },
  ];

  return (
    <Surface
      ref={ref}
      {...shapeStyle}
      // The visual node paints the container. Without a color, Surface would
      // paint `colors.elevation.level{N}` under it.
      backgroundColor="transparent"
      style={[style, ...focusRing.style]}
      theme={theme}
      elevation={visuals.elevation}
      transitionDuration={transitionDuration}
      {...(!hasPassedTouchHandler && neutralAccessibilityProps)}
      onFocus={!hasPassedTouchHandler ? onFocus : undefined}
      onBlur={!hasPassedTouchHandler ? onBlur : undefined}
      focusable={
        hasPassedTouchHandler ? undefined : isDisabled ? false : focusable
      }
      tabIndex={hasPassedTouchHandler ? undefined : isDisabled ? -1 : tabIndex}
      hitSlop={!hasPassedTouchHandler ? hitSlop : undefined}
      {...rest}
      {...mergeDataSetProps(rest, focusRing.dataSetProps)}
    >
      {hasPassedTouchHandler ? (
        <TouchableRipple
          {...actionableAccessibilityProps}
          ref={touchableRef}
          testID={testID}
          borderless={false}
          hoverColor="transparent"
          // Card draws the ring on its Surface instead.
          focusRing="none"
          style={visualStyle}
          theme={theme}
          focusable={isDisabled ? false : actionableFocusable}
          tabIndex={isDisabled ? -1 : tabIndex}
          hitSlop={hitSlop}
          unstable_pressDelay={0}
          disabled={isDisabled}
          delayLongPress={delayLongPress}
          onLongPress={isDisabled ? undefined : onLongPress}
          onPress={isDisabled ? undefined : onPress}
          onPressIn={isDisabled ? undefined : handlePressIn}
          onPressOut={isDisabled ? undefined : handlePressOut}
          onFocus={isDisabled ? undefined : handleFocus}
          onBlur={isDisabled ? undefined : handleBlur}
          onHoverIn={isDisabled ? undefined : handleHoverIn}
          onHoverOut={isDisabled ? undefined : handleHoverOut}
        >
          {layers}
        </TouchableRipple>
      ) : (
        <View style={visualStyle}>{layers}</View>
      )}
    </Surface>
  );
};

Card.displayName = 'Card';

// @component ./CardContent.tsx
Card.Content = CardContent;
// @component ./CardActions.tsx
Card.Actions = CardActions;
// @component ./CardCover.tsx
Card.Cover = CardCover;
// @component ./CardTitle.tsx
Card.Title = CardTitle;

const styles = StyleSheet.create({
  visual: {
    // The Surface paints nothing, so the visual node fills it: a Card taller
    // than its content, sized by `style` or stretched by its parent, keeps its
    // container color, outline, state layers and touch target on every edge.
    flexGrow: 1,
    flexShrink: 1,
    overflow: 'hidden',
  },
  content: {
    flexShrink: 1,
    position: 'relative',
  },
  closedContent: {
    paddingBottom: CardSpacing.regionGap,
  },
});

export default Card;
