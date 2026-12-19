import * as React from 'react';
import {
  AccessibilityInfo,
  Dimensions,
  findNodeHandle,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { KeyboardEvent as RNKeyboardEvent } from 'react-native';
import type {
  AccessibilityActionEvent,
  ColorValue,
  EmitterSubscription,
  LayoutRectangle,
  NativeEventSubscription,
  ScrollViewProps,
  StyleProp,
  ViewStyle,
} from 'react-native';

import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import useLatestCallback from 'use-latest-callback';

import { MenuRootContext, type MenuItemRef } from './context';
import MenuItem from './MenuItem';
import { MenuTokens, type MenuColorScheme } from './tokens';
import { getMenuContainerBorderRadius, getMenuContainerColor } from './utils';
import { useLocale } from '../../core/locale';
import { useInternalTheme } from '../../core/theming';
import { useMotionDuration } from '../../theme/accessibility/ReduceMotionContext';
import type { Elevation, ThemeProp } from '../../theme/types';
import { addEventListener } from '../../utils/addEventListener';
import { AnchorFocusTargetContext } from '../../utils/anchorFocusTarget';
import { mergeRefs } from '../../utils/mergeRefs';
import { useOverlayDismiss } from '../../utils/useOverlayDismiss';
import Portal from '../Portal/Portal';
import Surface from '../Surface';
import type { SurfaceStyle } from '../Surface';

export type Props = {
  /**
   * Whether the Menu is currently visible.
   */
  visible: boolean;
  /**
   * The anchor to open the menu from. In most cases, it will be a button that opens the menu.
   */
  anchor: React.ReactNode | { x: number; y: number };
  /**
   * Whether the menu should open at the top of the anchor or at its bottom.
   * Applied only when anchor is a node, not an x/y position.
   */
  anchorPosition?: 'top' | 'bottom';
  /**
   * Extra margin to add at the top of the menu to account for translucent status bar on Android.
   * If you are using Expo, we assume translucent status bar and set a height for status bar automatically.
   * Pass `0` or a custom value to and customize it.
   * This is automatically handled on iOS.
   */
  statusBarHeight?: number;
  /**
   * Callback called when Menu is dismissed. The `visible` prop needs to be updated when this is called.
   */
  onDismiss?: () => void;
  /**
   * Accessibility label for the overlay. This is read by the screen reader when the user taps outside the menu.
   */
  dismissAccessibilityLabel?: string;
  /**
   * testID for the overlay that is displayed behind the menu.
   */
  overlayTestID?: string;
  /**
   * Content of the `Menu`.
   */
  children: React.ReactNode;
  /**
   * Style of menu's inner content.
   */
  contentStyle?: StyleProp<SurfaceStyle>;
  style?: StyleProp<ViewStyle>;
  /**
   * Elevation level of the menu's content. Shadow styles are calculated based on this value. The menu background comes from `colorScheme` (`theme.colors.surfaceContainerLow` by default) and is not affected by `elevation`. By default equals `2`.
   * @supported Available in v5.x with theme version 3
   */
  elevation?: Elevation;
  /**
   * Background color of the menu's content. Overrides the container color of
   * the `colorScheme` (`theme.colors.surfaceContainerLow` for `standard`,
   * `theme.colors.tertiaryContainer` for `vibrant`). Item colors are unchanged.
   */
  backgroundColor?: ColorValue;
  /**
   * Mode of the menu's content.
   * - `elevated` - Surface with a shadow corresponding to set `elevation` value.
   * - `flat` - Surface without a shadow.
   *
   * @supported Available in v5.x with theme version 3
   */
  mode?: 'flat' | 'elevated';
  /**
   * Color scheme for the menu surface and its items.
   * - `standard` (default) — `surfaceContainerLow` fill + onSurface content
   * - `vibrant` — M3 Expressive tertiary roles
   */
  colorScheme?: MenuColorScheme;
  /**
   * @optional
   */
  theme?: ThemeProp;
  /**
   * Inner ScrollView prop
   */
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
  /**
   * testID to be used on tests.
   */
  testID?: string;
};

// Minimum padding between the edge of the screen and the menu
const SCREEN_INDENT = MenuTokens.sizes.screenIndent;
// From https://material.io/design/motion/speed.html#duration
const ANIMATION_DURATION = 250;
// From the 'Standard easing' section of https://material.io/design/motion/speed.html#easing
const EASING = Easing.bezier(0.4, 0, 0.2, 1);

const WINDOW_LAYOUT = Dimensions.get('window');

const getKeyboardHeight = (fallback: number) =>
  Keyboard.metrics?.()?.height ?? fallback;
const DEFAULT_ELEVATION: Elevation = MenuTokens.elevation.default;
const DEFAULT_MODE = 'elevated';
const OVERLAY_ACTIONS = [{ name: 'activate' }];

const focusFirstDOMNode = (
  el: React.ComponentRef<typeof View> | null | undefined
) => {
  if (el && Platform.OS === 'web') {
    // When in the browser, we want to focus the first focusable item on toggle
    // For example, when menu is shown, focus the first item in the menu
    // And when menu is dismissed, send focus back to the button to resume tabbing
    if (el instanceof HTMLElement) {
      el.querySelector<HTMLElement>(
        // This is a rough list of selectors that can be focused
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )?.focus();
    }
  }
};

const focusNativeNode = (
  el: React.ComponentRef<typeof View> | null | undefined
) => {
  if (el && Platform.OS !== 'web') {
    // Moves TalkBack / VoiceOver focus; the native node may not be
    // accessible yet right after the animation, so defer one frame.
    requestAnimationFrame(() => {
      AccessibilityInfo.sendAccessibilityEvent(el, 'focus');
      // Input focus for a hardware keyboard. A no-op unless the app enables
      // RN's `enableImperativeFocus` feature flag, and absent on older RN.
      el.focus?.();
    });
  }
};

type MenuItemEntry = { ref: MenuItemRef; disabled: boolean };

type FocusOrder = { items: MenuItemRef[]; tags: Array<number | undefined> };

const NO_ITEMS: FocusOrder = { items: [], tags: [] };

const isSameList = <T,>(a: T[], b: T[]) =>
  a.length === b.length && a.every((it, i) => it === b[i]);

const DOCUMENT_POSITION_PRECEDING = 2;
const DOCUMENT_POSITION_FOLLOWING = 4;

const sortInTreeOrder = (refs: MenuItemRef[]) =>
  [...refs].sort((a, b) => {
    const nodeA = a.current;
    const nodeB = b.current;

    if (
      !nodeA ||
      !nodeB ||
      typeof nodeA.compareDocumentPosition !== 'function'
    ) {
      return 0;
    }

    const position = nodeA.compareDocumentPosition(nodeB);

    if (position & DOCUMENT_POSITION_FOLLOWING) {
      return -1;
    }

    return position & DOCUMENT_POSITION_PRECEDING ? 1 : 0;
  });

type MenuLayerProps = {
  onRequestClose: () => void;
  children: React.ReactNode;
};

/**
 * Where the open menu is drawn. On Android it gets its own window, a
 * transparent `Modal`: a `Portal` shares the screen's window, and React Native
 * can't keep a hardware keyboard's focus inside part of a window, so Tab and
 * the arrow keys would move on to the controls behind the menu, and Enter
 * would press them. The window takes Escape and Back too, through
 * `onRequestClose`.
 */
const MenuLayer = ({ onRequestClose, children }: MenuLayerProps) =>
  Platform.OS === 'android' ? (
    <Modal
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onRequestClose}
    >
      {children}
    </Modal>
  ) : (
    <Portal>{children}</Portal>
  );

type AnchorElementProps = { ref?: React.Ref<React.ComponentRef<typeof View>> };

const withAnchorRef = (
  anchor: React.ReactNode,
  ref: React.RefCallback<React.ComponentRef<typeof View>>
) =>
  React.isValidElement<AnchorElementProps>(anchor) &&
  anchor.type !== React.Fragment
    ? React.cloneElement(anchor, { ref })
    : anchor;

const isCoordinate = (anchor: any): anchor is { x: number; y: number } =>
  !React.isValidElement(anchor) &&
  typeof anchor?.x === 'number' &&
  typeof anchor?.y === 'number';

/**
 * Menus display a list of choices on temporary elevated surfaces. Their placement varies based on the element that opens them.
 *
 * Follows [Material Design 3 menus](https://m3.material.io/components/menus/specs): container
 * `corner.large`, fill `surfaceContainerLow` (elevation controls shadow only), item label
 * `labelLarge`, selected items use `tertiaryContainer` / `onTertiaryContainer`.
 *
 * ## Accessibility
 * When the menu opens, screen reader focus moves to its first enabled item, and when it
 * closes, focus returns to the anchor. This works for Paper's own buttons, such as `Button`,
 * `IconButton` and `Appbar.Action`. For another anchor, forward its `ref` to the node that
 * takes the press, as `Pressable` does; if that anchor contains a Paper button with its own
 * `onPress`, focus returns to that button instead. With an `{ x, y }` anchor there is nothing
 * to return focus to, so move it yourself in `onDismiss` if you need to.
 *
 * On Android, the open menu is a window of its own, so a hardware keyboard stays in it and
 * the screen behind takes no key presses. The first Tab or arrow key goes to the first
 * enabled item, the Up and Down arrow keys move between the enabled items and stop at the
 * ends, Tab wraps around them, and Escape closes the menu, like Back. Keyboard focus returns
 * to the anchor when the menu closes. If the app enables React Native's
 * `enableImperativeFocus` feature flag, focus moves to the first item as soon as the menu
 * opens.
 *
 * ## Usage
 * ```js
 * import * as React from 'react';
 * import { View } from 'react-native';
 * import { Button, Menu, Divider, PaperProvider } from 'react-native-paper';
 *
 * const MyComponent = () => {
 *   const [visible, setVisible] = React.useState(false);
 *
 *   const openMenu = () => setVisible(true);
 *
 *   const closeMenu = () => setVisible(false);
 *
 *   return (
 *     <PaperProvider>
 *       <View
 *         style={{
 *           paddingTop: 50,
 *           flexDirection: 'row',
 *           justifyContent: 'center',
 *         }}>
 *         <Menu
 *           visible={visible}
 *           onDismiss={closeMenu}
 *           anchor={<Button onPress={openMenu}>Show menu</Button>}>
 *           <Menu.Item
 *             leadingIcon="content-paste"
 *             onPress={() => {}}
 *             title="Paste"
 *             supportingText="Insert clipboard"
 *             trailingSupportingText="⌘V"
 *             selected
 *           />
 *           <Menu.Item onPress={() => {}} title="Undo" />
 *           <Divider />
 *           <Menu.Item onPress={() => {}} title="Share" dense />
 *         </Menu>
 *         <Menu
 *           visible={false}
 *           onDismiss={() => {}}
 *           colorScheme="vibrant"
 *           anchor={<Button onPress={() => {}}>Vibrant</Button>}>
 *           <Menu.Item onPress={() => {}} title="Featured" selected />
 *         </Menu>
 *       </View>
 *     </PaperProvider>
 *   );
 * };
 *
 * export default MyComponent;
 * ```
 *
 * ### Note
 * When using `Menu` within a React Native's `Modal` component, you need to wrap all
 * `Modal` contents within a `PaperProvider` in order for the menu to show. This
 * wrapping is not necessary if you use Paper's `Modal` instead.
 */

const Menu = ({
  visible,
  statusBarHeight,
  dismissAccessibilityLabel = 'Close menu',
  overlayTestID,
  testID,
  anchor,
  onDismiss,
  anchorPosition,
  contentStyle,
  style,
  elevation = DEFAULT_ELEVATION,
  backgroundColor,
  mode = DEFAULT_MODE,
  colorScheme = 'standard',
  children,
  theme: themeOverrides,
  keyboardShouldPersistTaps,
}: Props) => {
  const theme = useInternalTheme(themeOverrides);

  const { direction } = useLocale();
  const insets = useSafeAreaInsets();
  const [rendered, setRendered] = React.useState(visible);
  const [left, setLeft] = React.useState(0);
  const [top, setTop] = React.useState(0);
  const [menuLayout, setMenuLayout] = React.useState({ width: 0, height: 0 });
  const [anchorLayout, setAnchorLayout] = React.useState({
    width: 0,
    height: 0,
  });
  const [windowLayout, setWindowLayout] = React.useState({
    width: WINDOW_LAYOUT.width,
    height: WINDOW_LAYOUT.height,
  });

  const opacity = useSharedValue(0);
  const scaleX = useSharedValue(0);
  const scaleY = useSharedValue(0);

  const keyboardHeightRef = React.useRef(0);
  const prevVisible = React.useRef(visible);
  const anchorRef = React.useRef<React.ComponentRef<typeof View> | null>(null);
  const anchorTargetRef = React.useRef<React.ComponentRef<typeof View> | null>(
    null
  );
  const registerAnchorTarget = React.useCallback(
    (node: React.ComponentRef<typeof View> | null) => {
      if (!node || anchorTargetRef.current) {
        return undefined;
      }

      anchorTargetRef.current = node;

      return () => {
        if (anchorTargetRef.current === node) {
          anchorTargetRef.current = null;
        }
      };
    },
    []
  );
  const anchorOwnRef = React.isValidElement<AnchorElementProps>(anchor)
    ? anchor.props.ref
    : undefined;
  const mergedAnchorRef = React.useMemo(
    () => mergeRefs(registerAnchorTarget, anchorOwnRef),
    [registerAnchorTarget, anchorOwnRef]
  );
  const menuRef = React.useRef<React.ComponentRef<typeof View> | null>(null);
  const isShownRef = React.useRef(false);
  const [entries, setEntries] = React.useState<MenuItemEntry[]>([]);
  const [focusOrder, setFocusOrder] = React.useState<FocusOrder>(NO_ITEMS);
  const { items } = focusOrder;
  const focusLinks = React.useMemo(
    () =>
      new Map(
        items.map((item, i) => [
          item,
          {
            nextFocusUp: focusOrder.tags[i - 1],
            nextFocusDown: focusOrder.tags[i + 1],
          },
        ])
      ),
    [items, focusOrder.tags]
  );
  const registerItem = React.useCallback((ref: MenuItemRef) => {
    setEntries((prev) => [...prev, { ref, disabled: false }]);
    return () => setEntries((prev) => prev.filter((it) => it.ref !== ref));
  }, []);
  const setItemDisabled = React.useCallback(
    (ref: MenuItemRef, disabled: boolean) => {
      setEntries((prev) =>
        prev.some((it) => it.ref === ref && it.disabled !== disabled)
          ? prev.map((it) => (it.ref === ref ? { ref, disabled } : it))
          : prev
      );
    },
    []
  );

  React.useEffect(() => {
    const next = sortInTreeOrder(
      entries.filter((it) => !it.disabled).map((it) => it.ref)
    );
    const tags =
      Platform.OS === 'android'
        ? next.map(
            (it) => (it.current && findNodeHandle(it.current)) || undefined
          )
        : [];

    setFocusOrder((prev) =>
      isSameList(prev.items, next) && isSameList(prev.tags, tags)
        ? prev
        : { items: next, tags }
    );
  }, [entries, children]);

  const keyboardDidShow = React.useCallback((e: RNKeyboardEvent) => {
    const keyboardHeight = e.endCoordinates.height;
    keyboardHeightRef.current = keyboardHeight;
  }, []);

  const keyboardDidHide = React.useCallback(() => {
    keyboardHeightRef.current = 0;
  }, []);

  const keyboardDidShowListenerRef: React.RefObject<
    EmitterSubscription | undefined
  > = React.useRef(undefined);
  const keyboardDidHideListenerRef: React.RefObject<
    EmitterSubscription | undefined
  > = React.useRef(undefined);

  const dimensionsSubscriptionRef: React.RefObject<
    NativeEventSubscription | undefined
  > = React.useRef(undefined);

  const handleDismiss = React.useCallback(() => {
    if (visible) {
      onDismiss?.();
    }
  }, [onDismiss, visible]);

  const handleOverlayAction = React.useCallback(
    (e: AccessibilityActionEvent) => {
      if (e.nativeEvent.actionName === 'activate') {
        onDismiss?.();
      }
    },
    [onDismiss]
  );

  // Back and Escape go through the overlay stack, so that a menu opened from a
  // modal closes first and the modal stays. Without `onDismiss` there is
  // nothing to close, and the press is left to whatever is underneath.
  useOverlayDismiss({
    enabled: visible && onDismiss !== undefined,
    dismissable: true,
    onDismiss,
  });

  const removeListeners = React.useCallback(() => {
    dimensionsSubscriptionRef.current?.remove();
  }, []);

  const attachListeners = React.useCallback(() => {
    dimensionsSubscriptionRef.current = addEventListener(
      Dimensions,
      'change',
      handleDismiss
    );
  }, [handleDismiss]);

  const measureMenuLayout = () =>
    new Promise<LayoutRectangle>((resolve) => {
      if (menuRef.current) {
        menuRef.current.measureInWindow((x, y, width, height) => {
          resolve({ x, y, width, height });
        });
      }
    });

  const measureAnchorLayout = React.useCallback(
    () =>
      new Promise<LayoutRectangle>((resolve) => {
        if (isCoordinate(anchor)) {
          resolve({ x: anchor.x, y: anchor.y, width: 0, height: 0 });
          return;
        }

        if (anchorRef.current) {
          anchorRef.current.measureInWindow((x, y, width, height) => {
            resolve({ x, y, width, height });
          });
        }
      }),
    [anchor]
  );

  const handleShowAnimationFinished = useLatestCallback((finished: boolean) => {
    if (!finished || !prevVisible.current) {
      return;
    }

    isShownRef.current = true;
    focusFirstDOMNode(menuRef.current);
    focusNativeNode(items[0]?.current);
  });

  const handleHideAnimationFinished = useLatestCallback((finished: boolean) => {
    if (!finished || prevVisible.current) {
      return;
    }

    scaleX.value = 0;
    scaleY.value = 0;
    setMenuLayout({ width: 0, height: 0 });
    setRendered(false);
    isShownRef.current = false;
    // A position has nothing to return focus to, and focusing the wrapper
    // would undo a focus move the app made in `onDismiss`.
    if (!isCoordinate(anchor)) {
      focusFirstDOMNode(anchorRef.current);
      focusNativeNode(anchorTargetRef.current ?? anchorRef.current);
    }
  });

  const getDuration = useMotionDuration();

  const show = React.useCallback(async () => {
    const windowLayoutResult = Dimensions.get('window');
    const [menuLayoutResult, anchorLayoutResult] = await Promise.all([
      measureMenuLayout(),
      measureAnchorLayout(),
    ]);

    if (!prevVisible.current) {
      return;
    }

    // When visible is true for first render
    // native views can be still not rendered and
    // measureMenuLayout/measureAnchorLayout functions
    // return wrong values e.g { x:0, y: 0, width: 0, height: 0 }
    // so we have to wait until views are ready
    // and rerun this function to show menu
    if (
      !windowLayoutResult.width ||
      !windowLayoutResult.height ||
      !menuLayoutResult.width ||
      !menuLayoutResult.height ||
      (!anchorLayoutResult.width && !isCoordinate(anchor)) ||
      (!anchorLayoutResult.height && !isCoordinate(anchor))
    ) {
      requestAnimationFrame(show);
      return;
    }

    setLeft(anchorLayoutResult.x);
    setTop(anchorLayoutResult.y);
    setAnchorLayout({
      height: anchorLayoutResult.height,
      width: anchorLayoutResult.width,
    });

    setMenuLayout({
      height: menuLayoutResult.height,
      width: menuLayoutResult.width,
    });

    setWindowLayout({
      height:
        windowLayoutResult.height -
        getKeyboardHeight(keyboardHeightRef.current),
      width: windowLayoutResult.width,
    });

    attachListeners();

    requestAnimationFrame(() => {
      if (!prevVisible.current) {
        return;
      }

      const config = {
        duration: getDuration(ANIMATION_DURATION),
        easing: EASING,
        reduceMotion: ReduceMotion.Never,
      };

      scaleX.value = withTiming(menuLayoutResult.width, config);
      scaleY.value = withTiming(menuLayoutResult.height, config);

      opacity.value = withTiming(1, config, (finished) =>
        scheduleOnRN(handleShowAnimationFinished, finished ?? false)
      );
    });
  }, [
    anchor,
    attachListeners,
    getDuration,
    handleShowAnimationFinished,
    measureAnchorLayout,
    opacity,
    scaleX,
    scaleY,
  ]);

  const hide = React.useCallback(() => {
    removeListeners();
    isShownRef.current = false;

    opacity.value = withTiming(
      0,
      {
        duration: getDuration(ANIMATION_DURATION),
        easing: EASING,
        reduceMotion: ReduceMotion.Never,
      },
      (finished) => scheduleOnRN(handleHideAnimationFinished, finished ?? false)
    );
  }, [getDuration, handleHideAnimationFinished, opacity, removeListeners]);

  const updateVisibility = React.useCallback(
    async (display: boolean) => {
      // Menu is rendered in Portal, which updates items asynchronously
      // We need to do the same here so that the ref is up-to-date
      await Promise.resolve();

      if (display && !isShownRef.current) {
        await show();
        return;
      }

      if (!display) {
        hide();
      }
    },
    [hide, show]
  );

  React.useEffect(() => {
    keyboardDidShowListenerRef.current = Keyboard.addListener(
      'keyboardDidShow',
      keyboardDidShow
    );
    keyboardDidHideListenerRef.current = Keyboard.addListener(
      'keyboardDidHide',
      keyboardDidHide
    );
    // iOS does not replay keyboardDidShow for a keyboard that is already open.
    keyboardHeightRef.current = getKeyboardHeight(keyboardHeightRef.current);

    return () => {
      removeListeners();
      keyboardDidShowListenerRef.current?.remove();
      keyboardDidHideListenerRef.current?.remove();
    };
  }, [removeListeners, keyboardDidHide, keyboardDidShow]);

  if (visible && !rendered) {
    // Mount the Portal before attempting to show.
    setRendered(true);
  }

  React.useEffect(() => {
    if (prevVisible.current !== visible) {
      prevVisible.current = visible;

      if (!visible) {
        // Keep the Portal mounted so the hide animation can finish.
        void updateVisibility(false);
      }
    }
  }, [visible, updateVisibility]);

  React.useEffect(() => {
    if (rendered && visible) {
      void updateVisibility(true);
    }
  }, [rendered, visible, updateVisibility]);

  // I don't know why but on Android measure function is wrong by 24
  const additionalVerticalValue = Platform.select({
    android: statusBarHeight ?? insets.top,
    default: 0,
  });

  // We need to translate menu while animating scale to imitate transform origin for scale animation
  let startTranslateX = 0;
  let startTranslateY = 0;

  let leftTransformation = left;
  let topTransformation =
    !isCoordinate(anchorRef.current) && anchorPosition === 'bottom'
      ? top + anchorLayout.height
      : top;

  // Check if menu fits horizontally and if not align it to right.
  if (left <= windowLayout.width - menuLayout.width - SCREEN_INDENT) {
    startTranslateX = -(menuLayout.width / 2);

    // Check if menu position has enough space from left side
    if (leftTransformation < SCREEN_INDENT) {
      leftTransformation = SCREEN_INDENT;
    }
  } else {
    startTranslateX = menuLayout.width / 2;

    leftTransformation += anchorLayout.width - menuLayout.width;

    const right = leftTransformation + menuLayout.width;
    // Check if menu position has enough space from right side
    if (right > windowLayout.width - SCREEN_INDENT) {
      leftTransformation =
        windowLayout.width - SCREEN_INDENT - menuLayout.width;
    }
  }

  // If the menu is larger than available vertical space,
  // calculate the height of scrollable view
  let scrollableMenuHeight = 0;

  // Check if the menu should be scrollable
  if (
    // Check if the menu overflows from bottom side
    topTransformation >=
      windowLayout.height -
        menuLayout.height -
        SCREEN_INDENT -
        additionalVerticalValue &&
    // And bottom side of the screen has more space than top side
    topTransformation <= windowLayout.height - topTransformation
  ) {
    // Scrollable menu should be below the anchor (expands downwards)
    scrollableMenuHeight =
      windowLayout.height -
      topTransformation -
      SCREEN_INDENT -
      additionalVerticalValue;
  } else if (
    // Check if the menu overflows from bottom side
    topTransformation >=
      windowLayout.height -
        menuLayout.height -
        SCREEN_INDENT -
        additionalVerticalValue &&
    // And top side of the screen has more space than bottom side
    topTransformation >= windowLayout.height - top &&
    // And menu overflows from top side
    topTransformation <=
      menuLayout.height -
        anchorLayout.height +
        SCREEN_INDENT -
        additionalVerticalValue
  ) {
    // Scrollable menu should be above the anchor (expands upwards)
    scrollableMenuHeight =
      topTransformation +
      anchorLayout.height -
      SCREEN_INDENT +
      additionalVerticalValue;
  }

  // Scrollable menu max height
  scrollableMenuHeight =
    scrollableMenuHeight > windowLayout.height - 2 * SCREEN_INDENT
      ? windowLayout.height - 2 * SCREEN_INDENT
      : scrollableMenuHeight;

  // Menu is typically positioned below the element that generates it
  // So first check if it fits below the anchor (expands downwards)
  if (
    // Check if menu fits vertically
    topTransformation <=
      windowLayout.height -
        menuLayout.height -
        SCREEN_INDENT -
        additionalVerticalValue ||
    // Or if the menu overflows from bottom side
    (topTransformation >=
      windowLayout.height -
        menuLayout.height -
        SCREEN_INDENT -
        additionalVerticalValue &&
      // And bottom side of the screen has more space than top side
      topTransformation <= windowLayout.height - topTransformation)
  ) {
    startTranslateY = -((scrollableMenuHeight || menuLayout.height) / 2);

    // Check if menu position has enough space from top side
    if (topTransformation < SCREEN_INDENT) {
      topTransformation = SCREEN_INDENT;
    }
  } else {
    startTranslateY = (scrollableMenuHeight || menuLayout.height) / 2;

    topTransformation +=
      anchorLayout.height - (scrollableMenuHeight || menuLayout.height);

    const bottom =
      topTransformation +
      (scrollableMenuHeight || menuLayout.height) +
      additionalVerticalValue;

    // Check if menu position has enough space from bottom side
    if (bottom > windowLayout.height - SCREEN_INDENT) {
      topTransformation =
        scrollableMenuHeight === windowLayout.height - 2 * SCREEN_INDENT
          ? -SCREEN_INDENT * 2
          : windowLayout.height -
            menuLayout.height -
            SCREEN_INDENT -
            additionalVerticalValue;
    }
  }

  const shadowMenuContainerStyle: ViewStyle = scrollableMenuHeight
    ? { height: scrollableMenuHeight }
    : {};

  const positionTransformsStyle = useAnimatedStyle(() => {
    const scaleXProgress = menuLayout.width
      ? scaleX.value / menuLayout.width
      : 0;

    const scaleYProgress = menuLayout.height
      ? scaleY.value / menuLayout.height
      : 0;

    return {
      transform: [
        { translateX: startTranslateX * (1 - scaleXProgress) },
        { translateY: startTranslateY * (1 - scaleYProgress) },
      ],
    };
  });

  const shadowMenuAnimationStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      {
        scaleX: menuLayout.width ? scaleX.value / menuLayout.width : 0,
      },
      {
        scaleY: menuLayout.height ? scaleY.value / menuLayout.height : 0,
      },
    ],
  }));

  const positionStyle = {
    top: isCoordinate(anchor)
      ? topTransformation
      : topTransformation + additionalVerticalValue,
    ...(direction === 'rtl'
      ? { right: leftTransformation }
      : { left: leftTransformation }),
  };

  const pointerEvents = visible ? 'box-none' : 'none';

  const rootContext = React.useMemo(
    () => ({ colorScheme, registerItem, setItemDisabled, focusLinks }),
    [colorScheme, registerItem, setItemDisabled, focusLinks]
  );

  const surfaceBackground = getMenuContainerColor({ theme, colorScheme });

  return (
    <View
      ref={(ref) => {
        anchorRef.current = ref;
      }}
      collapsable={false}
    >
      <AnchorFocusTargetContext.Provider value={registerAnchorTarget}>
        {isCoordinate(anchor) ? null : withAnchorRef(anchor, mergedAnchorRef)}
      </AnchorFocusTargetContext.Provider>
      {rendered ? (
        <MenuLayer onRequestClose={handleDismiss}>
          <Pressable
            aria-label={dismissAccessibilityLabel}
            role="button"
            onPress={onDismiss}
            pointerEvents={visible ? 'auto' : 'none'}
            style={styles.pressableOverlay}
            testID={overlayTestID}
            {...(Platform.OS === 'android' && {
              // The backdrop covers the whole window, so Android's focus
              // search would put it before the items: keep it out of
              // keyboard focus. TalkBack still reaches it as a button, and
              // its double tap arrives as `activate`.
              accessible: false,
              focusable: false,
              accessibilityActions: OVERLAY_ACTIONS,
              onAccessibilityAction: handleOverlayAction,
            })}
          />
          <View
            ref={(ref) => {
              menuRef.current = ref;
            }}
            collapsable={false}
            aria-modal={visible}
            style={[styles.wrapper, positionStyle, style]}
            pointerEvents={pointerEvents}
            onAccessibilityEscape={onDismiss}
          >
            <Animated.View
              pointerEvents={pointerEvents}
              style={positionTransformsStyle}
            >
              <Surface
                mode={mode}
                borderRadius={getMenuContainerBorderRadius(theme)}
                backgroundColor={backgroundColor ?? surfaceBackground}
                style={[
                  styles.shadowMenuContainer,
                  { pointerEvents },
                  shadowMenuContainerStyle,
                  shadowMenuAnimationStyle,
                ]}
                elevation={elevation}
                testID={testID}
                theme={theme}
              >
                <Animated.View
                  style={[
                    styles.menuContent,
                    Boolean(scrollableMenuHeight) && styles.fill,
                    contentStyle,
                  ]}
                >
                  <MenuRootContext.Provider value={rootContext}>
                    {(scrollableMenuHeight && (
                      <ScrollView
                        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
                      >
                        {children}
                      </ScrollView>
                    )) || <React.Fragment>{children}</React.Fragment>}
                  </MenuRootContext.Provider>
                </Animated.View>
              </Surface>
            </Animated.View>
          </View>
        </MenuLayer>
      ) : null}
    </View>
  );
};

Menu.Item = MenuItem;

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
  },
  shadowMenuContainer: {
    opacity: 0,
  },
  menuContent: {
    paddingHorizontal: MenuTokens.sizes.containerPaddingHorizontal,
    paddingVertical: MenuTokens.sizes.containerPaddingVertical,
    marginVertical: MenuTokens.sizes.containerMarginVertical,
  },
  fill: {
    height: '100%',
  },
  pressableOverlay: {
    ...Platform.select({
      web: {
        cursor: 'auto',
      },
    }),
    ...StyleSheet.absoluteFill,
    width: '100%',
  },
});

export default Menu;
