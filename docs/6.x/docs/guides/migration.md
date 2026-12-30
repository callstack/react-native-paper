---
title: Migration from Paper 5.x to 6.x
---

## General changes

### Requirements

Paper 6 requires React 19 and React Native's New Architecture. Its components take `ref` as a regular prop, which React passes to function components from React 19 on, and Reanimated 4, which Paper now uses for its animations, supports only the New Architecture. Paper's peer dependencies still accept any version of `react` and `react-native`, so npm and Yarn don't warn on React 18 or on the old architecture: check both before you upgrade. An app on the old architecture stays on 5.x until it moves to the New Architecture. The minimum React Native version, and the Reanimated and Worklets versions for each, are in [Getting Started](./getting-started#installation).

### Animations

React Native Paper 6 uses [Reanimated](https://docs.swmansion.com/react-native-reanimated/) for most animations instead of the built-in React Native `Animated` API. So make sure to install `react-native-reanimated` and `react-native-worklets`, then complete the Reanimated setup:

- In an Expo app, follow the Expo tab under [Installation](./getting-started#installation): upgrade to Expo SDK 56 or later, the first SDK whose versions meet Paper's minimums, then install both with `npx expo install`.
- In a Community CLI app, install the pair that matches your React Native version, as listed in [Reanimated and Worklets versions](./getting-started#reanimated-and-worklets-versions).

The following props now accept animated styles returned from `useAnimatedStyle`. They no longer accept `Animated.Value` or `Animated.AnimatedInterpolation` where these were previously supported:

- `Appbar` and `Appbar.Header`: `style`
- `Appbar.Action` and `Appbar.BackAction`: `style`
- `Badge`: `style`
- `Banner`: `style`
- `Button`: `style`
- `Card`: `style`
- `Chip`: `style`
- `Dialog`: `style`
- `Drawer.CollapsedItem`: `style`
- `FAB` and `FAB.Extended`: `style`
- `IconButton`: `style`
- `Menu`: `contentStyle`
- `Modal`: `contentContainerStyle`
- `Searchbar`: `style`
- `Snackbar`: `style`
- `Surface`: `style`

So you can use Reanimated's `useSharedValue` and `useAnimatedStyle` to animate these components instead of the React Native `Animated` API.

```tsx
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Card, Text } from 'react-native-paper';

const MyComponent = () => {
  const opacity = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return <Card content={<Text>Animated Card</Text>} style={animatedStyle} />;
};
```

### Package format

Paper 6 ships ES modules only. The CommonJS build (`lib/commonjs`) is gone, and so are the `react-native` and `source` fields that pointed Metro at `src`: the package's `main` is `lib/module/index.js` and its types are `lib/typescript/src/index.d.ts`. Metro and Expo need no change. Jest doesn't transform `node_modules` by default, so a test that imports Paper fails with `SyntaxError: Unexpected token 'export'` until Paper is in `transformIgnorePatterns`, as [Testing with Jest](./testing) shows. Deep imports such as `react-native-paper/lib/commonjs/...` no longer resolve: only what `react-native-paper` exports is public API.

If your app uses the `react-native-paper/babel` plugin, clear Metro's cache after upgrading (`npx expo start --clear`, or `npx react-native start --reset-cache`). For a production build, use `npx expo export --clear`, or pass `--reset-cache` to `npx react-native bundle`. Files Metro cached before the upgrade can still point at Paper's old file paths, and the build then fails with `Unable to resolve module react-native-paper/lib/module/...`.

### `PaperProvider` is required

In 5.x, most components rendered without a `PaperProvider` and used the default theme. In 6.x, most of them, such as `Text`, `Button`, `IconButton`, `TextInput`, `Icon` and `ProgressBar`, throw `useLocale must be used within a LocaleProvider` outside it. Wrap your app in `PaperProvider`, as [Usage](./getting-started#usage) in the getting started guide shows.

`PaperProvider` also provides the safe area context, so outside it, `Appbar.Header` throws `No safe area value available` first, unless your app renders its own `SafeAreaProvider`.

Tests that render a Paper component on its own fail the same way. Render it inside `PaperProvider`, for example with the `wrapper` option of React Native Testing Library:

```tsx
import { render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

test('shows the greeting', async () => {
  await render(<Greeting />, { wrapper: PaperProvider });

  expect(screen.getByText('Hello')).toBeOnTheScreen();
});
```

### Icons

Paper 6 draws the icons its components take by name only with `@react-native-vector-icons/material-design-icons`. 5.x also fell back to `@expo/vector-icons` and to the old `react-native-vector-icons`, so an app that relied on either of them now draws `□` for every icon and logs a warning until it installs `@react-native-vector-icons/material-design-icons`, as [Getting Started](./getting-started#installation) shows for Expo and Community CLI apps. Icons you pass as a component or a render function, from any icon set, are unaffected.

### Reduce motion

The `animation` theme key and its `scale` were removed. The new `reduceMotion` prop of `PaperProvider` turns Paper's animations on or off instead:

- `'auto'` (default): follows the reduce motion setting of the device.
- `'on'`: turns Paper's animations off.
- `'off'`: keeps Paper's animations on, even when the device setting is on.

In 5.x, `PaperProvider` set the `scale` itself and replaced any `scale` in the theme passed to it, so a `scale` of `0` only turned animations off in a nested `ThemeProvider` or a component's `theme` prop. To turn animations off, for example in tests, remove that `scale` and pass `reduceMotion="on"` to `PaperProvider`:

```diff
-<PaperProvider>
-  <ThemeProvider theme={{ ...LightTheme, animation: { scale: 0 } }}>
-    <App />
-  </ThemeProvider>
+<PaperProvider reduceMotion="on">
+  <App />
 </PaperProvider>
```

If your app was written for a 6.0 alpha build, which also read a `scale` set on `PaperProvider`, remove it from that theme too.

Other `scale` values, which made animations slower or faster, have no replacement in 6.0. A `scale` in a component's `theme` prop, such as `theme={{ animation: { scale: 2 } }}`, does nothing now, and it can no longer turn animations back on while reduce motion is on. Paper ignores an `animation` left in your theme. TypeScript reports it in a theme object written inline in the `theme` prop of `PaperProvider`, `ThemeProvider` or a component, or typed as `Theme`, but not in an untyped variable that also holds other theme keys.

In 5.x, `PaperProvider` also followed the device setting only when you passed no `theme`. In 6.x, `'auto'` follows the device setting with every theme, so if your app passes a custom theme, Paper's animations now stop when the user turns on reduce motion. 6.x also reads the setting when the app starts, while 5.x only reacted when it changed.

To follow the same preference in your own components, use the `useReduceMotion()` hook, which returns `true` when reduce motion is on. See [Reduce motion](./theming#reduce-motion) in the theming guide.

### Elevation

The `elevation` prop no longer accepts a React Native `Animated.Value` in the following components:

- `Banner`
- `Card` (`variant="elevated"` only)
- `Searchbar`
- `Snackbar`
- `Surface`

You can use an elevation level from `0` to `5` instead. Changes to the elevation level are animated automatically.

### Styles

The following component style props no longer support overriding their background color or border radius:

- `Appbar` and `Appbar.Header`
- `Avatar.Icon`, `Avatar.Image` and `Avatar.Text`: background color
- `Banner`
- `Button`
- `Card`
- `Chip`
- `Dialog`
- `IconButton`
- `Menu`: `contentStyle`
- `Searchbar`
- `Snackbar`

You can use the component's color prop where available, or override the corresponding theme colors. See the component sections below for details.

`Appbar`, `Appbar.Header`, `Banner`, `Button`, `Card`, `Chip`, `Dialog`, `Searchbar`, `Snackbar` and the `contentStyle` of `Menu` render on `Surface`, so as with [Surface](#surface), TypeScript reports `backgroundColor` and the border radius keys only in a style object written inline in the prop. A style kept in a variable type checks, so search your app's styles for them too.

Components no longer read values from the `style` prop to derive other styles, since this is not possible with animated styles. The affected props have been replaced with dedicated props:

- `Appbar` and `Appbar.Header`: `backgroundColor` and the border radius props (`borderRadius`, `borderTopLeftRadius` etc.) replace `style.backgroundColor` and the border radius in `style`
- `Avatar.Icon`, `Avatar.Image` and `Avatar.Text`: `backgroundColor` replaces `style.backgroundColor`
- `Banner`: `backgroundColor` replaces `style.backgroundColor`
- `Button`: `iconSize` replaces `labelStyle.fontSize` for the size of the icon and the loading indicator
- `Button`: `textColor` replaces `labelStyle.color` for the color of the icon and the loading indicator
- `Card`: `borderColor` replaces `style.borderColor` for the outline color
- `Menu`: `backgroundColor` replaces `contentStyle.backgroundColor`

`Tooltip` no longer reads positioning styles from the wrapped element. Apply them to a parent `View` wrapping the `Tooltip`, see [Tooltip](#tooltip).

#### Logical spacing

`Appbar.Content`, `DataTable.Pagination`, `List.Item`, `List.Accordion`, `List.Image` and `Menu.Item` now use logical spacing (`marginStart`, `marginEnd`, `paddingStart`, `paddingEnd`) instead of `marginLeft`, `marginRight`, `paddingLeft` and `paddingRight`. On Android and iOS, logical properties take precedence over physical ones, so a physical override such as `contentStyle={{ paddingLeft: 80 }}` on `List.Item` or `style={{ marginLeft: 80 }}` on `Appbar.Content` no longer takes effect. Use the logical property (`paddingStart`, `paddingEnd`, `marginStart`, `marginEnd`) instead.

The `style` that `List.Item` passes to its `left` and `right` render functions, and `List.Accordion` to its `left` one, now holds `marginStart` and `marginEnd` instead of `marginLeft` and `marginRight`. A renderer that reads `style.marginLeft` or `style.marginRight`, or overrides them after spreading `style`, such as `style={[props.style, { marginLeft: 0 }]}`, uses `marginStart` and `marginEnd` instead.

### Ripple color

These components no longer take a `rippleColor` prop. They derive the ripple color from their content color, as Material Design 3 specifies:

- `Button`
- `Checkbox.Item`
- `Chip`
- `Drawer.Item`
- `List.Accordion`
- `Menu.Item`
- `RadioButton.Item`
- `Searchbar`
- `SegmentedButtons`: the `rippleColor` of an item in `buttons`
- `Snackbar`

TypeScript reports an error, and in JavaScript the prop is ignored. `FAB`, `FAB.Group` and `AnimatedFAB` changed too, see [FAB](#fab). To use your own ripple color, build the pressable element with `TouchableRipple`, which keeps its `rippleColor` prop:

```tsx
<TouchableRipple rippleColor="#FF0000" onPress={onPress}>
  <Text>Press me</Text>
</TouchableRipple>
```

Pass an opaque color: `TouchableRipple` applies the pressed opacity itself, see [TouchableRipple](#touchableripple).

Components built on `TouchableRipple` that extend its props still take `rippleColor`, such as `IconButton` (and so `Appbar.Action` and `TextInput.Icon`), `List.Item` and `DataTable.Row`.

### Test IDs

Hardcoded default test IDs have been removed for the components listed below:

- `AnimatedFAB`: `animated-fab`
- `Appbar.Content`: `appbar-content`
- `Appbar.Header`: `appbar-header`
- `BottomNavigation` and `BottomNavigation.Bar`: `bottom-navigation` and `bottom-navigation-bar`. Both components are removed, see [BottomNavigation](#bottomnavigation).
- `Button`: `button`
- `Card`: `card`
- `Chip`: `chip`
- `Drawer.CollapsedItem`: `drawer-collapsed-item`
- `FAB`: `fab`, also on the buttons of `FAB.Group`
- `IconButton`: `icon-button`
- `Menu`: `menu`
- `Menu.Item`: `menu-item`
- `Modal`: `modal`
- `ProgressBar`: `progress-bar`
- `Searchbar`: `search-bar`
- `Surface`: `surface`
- `TextInput`: `text-input-flat` or `text-input-outlined`, by `mode`

You can specify a `testID` explicitly to restore each component's own test ID. On `TextInput`, the `testID` goes to the input. You can also find a field by its label, for example with `getByLabelText`.

These components used to also derive test IDs for internal, implementation-only elements by appending a suffix to the `testID` prop (e.g. `${testID}-container`, `${testID}-icon`, `${testID}-outline`). They have been removed entirely.

If you were relying on internal test IDs, update your tests not to rely on internal implementation details and only interact with elements or assert content your users can reach, e.g.: query by role, label, text etc., or `testID` props accepted by the component.

Snapshots also change with the focus ring: `Checkbox.Item`, `RadioButton.Item`, `Switch` and `Drawer.CollapsedItem` render a ring overlay view even when they can't ring, `FAB` and `Switch` no longer render ring views of their own, and on web Paper's pressables carry `data-focus-ring` attributes and an inline `--rnp-focus-ring-color` style. Queries by role, label or text are unaffected.

Some components now accept explicit `testID` props for their interactable elements:

- `Chip`: `closeIconTestID` for the close icon button.
- `Dialog` and `Modal`: `overlayTestID` for the overlay displayed behind the content.
- `Menu`: `overlayTestID` for the overlay displayed behind the menu.
- `Searchbar`: `searchTestID`, `clearTestID`, and `trailingTestID` for the search, clear, and trailing icon buttons.
- `Snackbar`: `iconTestID` for the icon button.

### Refs

From React Native 0.87, `View`, `Text`, and `TextInput` are function components in React Native's types, so `React.Ref<View>` no longer refers to an instance. Component refs, such as the ones on `Button`, `Card`, `Chip`, and `Surface`, are now typed with `React.ComponentRef`. This works on older React Native versions too.

Type your refs the same way:

```diff
- const ref = React.useRef<View>(null);
+ const ref = React.useRef<React.ComponentRef<typeof View>>(null);

  <Button ref={ref}>Press me</Button>;
```

For `TextInput` and `Searchbar`, keep using `TextInputHandles`. It now keeps its methods, such as `focus` and `clear`, on React Native 0.87 and later.

### Theme

#### Exports and types

Paper 6 exports four themes: `LightTheme`, `DarkTheme`, `DynamicLightTheme` and `DynamicDarkTheme`. The 5.x theme exports were removed:

- **`MD3LightTheme`** and **`DefaultTheme`** → **`LightTheme`**
- **`MD3DarkTheme`** → **`DarkTheme`**
- **`MD2LightTheme`**, **`MD2DarkTheme`** and **`MD2Colors`** have no replacement, as Material Design 2 is no longer supported.

In JavaScript, the old names import as `undefined` without an error: spreading `...MD3LightTheme` adds nothing, and reading `MD3LightTheme.colors` throws.

```diff
-import { MD3LightTheme } from 'react-native-paper';
+import { LightTheme } from 'react-native-paper';

 const theme = {
-  ...MD3LightTheme,
+  ...LightTheme,
   colors: {
-    ...MD3LightTheme.colors,
+    ...LightTheme.colors,
     primary: 'tomato',
   },
 };
```

Watch for `DarkTheme` in particular. 5.x had no `DarkTheme` export, so in a JavaScript app an import of it was `undefined` and Paper used its default theme instead. In 6.x the same import is the Material Design 3 dark theme, so the app can look different after the upgrade. React Navigation and `adaptNavigationTheme` also use the names `LightTheme`, `DarkTheme` and `DefaultTheme`, so when a file uses both, import Paper's themes under other names, e.g. `LightTheme as PaperLightTheme`.

`adaptNavigationTheme` now maps React Navigation's `card` color to `surfaceContainer` instead of `elevation.level2`. With `LightTheme` and `DarkTheme` the color is the same; a custom theme that set `elevation.level2` to change the navigation cards sets `surfaceContainer` now.

If your app builds its Android dynamic colors from another library's scheme, such as `@pchmn/expo-material3-theme` (`{ ...LightTheme, colors: theme.light }`), it still type checks, but the scheme has none of the `*Fixed` roles that 6.x adds (see [Color roles](#color-roles)), so those roles keep Paper's default colors instead of the system's. Paper 6 has its own Android dynamic themes, `DynamicLightTheme` and `DynamicDarkTheme`, which map those roles to the system colors too. Use them instead, and `isDynamicColorSupported` to pick your own theme on devices without dynamic colors. See [Sync dynamic colors with system colors](./theming#sync-dynamic-colors-with-system-colors). The dynamic themes keep the fixed `elevation` levels of `LightTheme` and `DarkTheme`, so a surface that should follow the system colors, such as one styled with `colors.elevation.level2`, reads a `surfaceContainer` role instead, as [Color roles](#color-roles) maps them.

The theme types were renamed too:

- **`MD3Theme`** → **`Theme`**
- **`MD3Elevation`** → **`Elevation`**
- **`MD3TypescaleKey`** → **`TypescaleKey`**
- **`ThemeBase`** and **`MD2Theme`** were removed. Use `Theme` instead.

The `shadow` and `overlay` style helpers were removed. Use `Surface`'s `elevation` prop for a shadow, and the `surfaceContainer*` color roles instead of an overlay color.

`IconSource`, the type of icon props such as `IconButton`'s `icon`, isn't exported from the package root. You can get it from the root through `IconButtonProps`:

```tsx
import type { IconButtonProps } from 'react-native-paper';

type IconSource = IconButtonProps['icon'];
```

If you import it from Paper's type declarations instead, the path changed:

```diff
-import type { IconSource } from 'react-native-paper/lib/typescript/components/Icon';
+import type { IconSource } from 'react-native-paper/lib/typescript/src/components/Icon';
```

`Icon`'s `source` prop now uses this type too, see [Icon](#icon).

#### `MD3Colors`

`MD3Colors` was renamed to `Palette`. It has every key `MD3Colors` had, such as `Palette.tertiary70`, plus new tones such as `primary98` and `neutral94`. The `neutral` tones from `neutral10` to `neutral99` are slightly different colors.

```diff
-import { MD3Colors } from 'react-native-paper';
+import { Palette } from 'react-native-paper';

-const color = MD3Colors.tertiary70;
+const color = Palette.tertiary70;
```

#### Color roles

The 6.x color scheme has new roles, and three 5.x roles were removed:

| Roles                                                                                                                           | In 6.x                                                      |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `surfaceContainerLowest`, `surfaceContainerLow`, `surfaceContainer`, `surfaceContainerHigh`, `surfaceContainerHighest`          | Added                                                       |
| `surfaceDim`, `surfaceBright`                                                                                                   | Added                                                       |
| `primaryFixed`, `primaryFixedDim`, `onPrimaryFixed`, `onPrimaryFixedVariant`, and the same roles for `secondary` and `tertiary` | Added                                                       |
| `surfaceDisabled`, `onSurfaceDisabled`                                                                                          | Removed: disabled states use `onSurface` at a lower opacity |
| `backdrop`                                                                                                                      | Removed: the `Modal` overlay uses `scrim` at 32% opacity    |

If your app was written for a 6.0 alpha build, `theme.colors.stateLayerPressed` was removed: it was `onSurface` with the pressed opacity (0.10) baked in, and `TouchableRipple` now applies that opacity itself. Use `onSurface`, or the color of the content the ripple is on, see [TouchableRipple](#touchableripple).

Components read the new roles: for example, a filled `TextInput` and the `Switch` track use `surfaceContainerHighest`, `Dialog` and `Searchbar` use `surfaceContainerHigh`, and `NavigationBar` uses `surfaceContainer`. `PaperProvider` fills a role your theme doesn't set from `LightTheme` or `DarkTheme`, without a warning, so in an app with its own 5.x color scheme these components take Paper's default colors. Regenerate your scheme with every role, for example with the [Material Theme Builder](https://material-foundation.github.io/material-theme-builder/), or add the new roles to it.

The default colors of `LightTheme` and `DarkTheme` changed slightly. `background` and `surface` are `neutral98` in light (`neutral99` in 5.x) and `neutral6` in dark (`neutral10`), and the `elevation` levels are neutral tones instead of tints of `primary` (`level2` is `neutral94` in light). Nothing changes in your code, but expect snapshot and screenshot diffs.

A scheme exported for 5.x by an older Material Theme Builder has `elevation.level0` to `level5` but no container roles. Each level is closest to one of them, and in `LightTheme` and `DarkTheme` the two are the same color:

| 5.x level | Closest 6.x role          |
| --------- | ------------------------- |
| `level1`  | `surfaceContainerLow`     |
| `level2`  | `surfaceContainer`        |
| `level3`  | `surfaceContainerHigh`    |
| `level4`  | `surfaceContainerHigh`    |
| `level5`  | `surfaceContainerHighest` |

The other new surface roles have no 5.x level. In `LightTheme`, `surfaceContainerLowest` is white, `surfaceBright` is the same as `surface` and `surfaceDim` is darker. In `DarkTheme`, `surfaceContainerLowest` is a shade darker than `surface`, `surfaceDim` is the same as `surface` and `surfaceBright` is lighter. Set them the same way from your scheme's `surface`.

#### Color types

Theme colors are typed `ColorValue` instead of `string`, because the colors of `DynamicLightTheme` and `DynamicDarkTheme` are `PlatformColor` values. So passing one to a prop or a variable typed `string` fails with `TS2322`. Type your own props and variables as `ColorValue`:

```diff
+import type { ColorValue } from 'react-native';
+
 type StatusDotProps = {
-  color: string;
+  color: ColorValue;
 };
```

If a library prop only takes a `string`, check which theme you pass. The colors of `LightTheme`, `DarkTheme` and themes built from them are strings at runtime, so you can cast them, e.g. `theme.colors.error as string`. The colors of `DynamicLightTheme` and `DynamicDarkTheme` are objects on Android 12 and later, so pass such a prop a color of your own instead.

#### `roundness`

The `roundness` theme property was removed. Corner radii are now set in `theme.shapes.corner`, a scale of roles from `extraSmall` (4) to `extraExtraLarge` (48), and each component uses one fixed role. Paper ignores a `roundness` left in your theme. TypeScript reports it in a theme object written inline in the `theme` prop of `PaperProvider`, `ThemeProvider` or a component, or typed as `Theme`, but not in an untyped variable that also holds other theme keys.

In 5.x, each of these components multiplied `roundness` by a fixed number, and the 6.x defaults match the 5.x corners with the default `roundness` of 4. To port a custom `roundness`, set each role to your `roundness` times its multiplier:

| Role             | Default | 5.x multiplier | Components                                     |
| ---------------- | ------- | -------------- | ---------------------------------------------- |
| `extraSmall`     | 4       | 1              | `Snackbar`, `Tooltip`                          |
| `small`          | 8       | 2              | `Chip`                                         |
| `medium`         | 12      | 3              | `Card`                                         |
| `large`          | 16      | 4              | `FAB` and `FAB.Extended` at the default `size` |
| `largeIncreased` | 20      | 5              | `SegmentedButtons`                             |
| `extraLarge`     | 28      | 7              | `Dialog`, `Searchbar` (`mode="contained"`)     |

`Button` (5.x multiplier 5) is a full pill by default and doesn't read a corner role at rest. With `shape="square"` it reads the corner of its `size`, as listed in the Button section's [Style](#style) notes: `medium` at the default `small` size.

While pressed, `Button` and `IconButton` morph to a corner role of their `size`, round or square: `small` at `extra-small` and `small`, `medium` at `medium`, and `large` at `large` and `extra-large`. `IconButton` with `shape="square"`, or a round one toggled on, reads `medium` at `extra-small` and `small`, `large` at `medium`, and `extraLarge` at `large` and `extra-large`. So porting a custom `roundness` to these roles changes their pressed and square corners too.

`Drawer.Item` (5.x multiplier 7) doesn't read a corner role either: its active indicator is always a full pill, as in the Material 3 navigation drawer.

`FAB` and `FAB.Extended` use the role of their `size`: `large` (16) by default, `largeIncreased` for `size="medium"` and `extraLarge` for `size="large"`. The multiplier comes from a 5.x `FAB`, with or without a `label`. A 5.x `AnimatedFAB`, which `FAB.Extended` also replaces, had a fixed corner of 16 and didn't follow `roundness`, so porting a custom `roundness` to `large` changes it. `TextInput` no longer follows the theme: its corners are always 4.

A component's `theme` prop is merged deeply, so you can set only the role you need:

```diff
-<Button theme={{ roundness: 2 }}>Press me</Button>
+<Button shape="square" theme={{ shapes: { corner: { medium: 10 } } }}>
+  Press me
+</Button>
```

`PaperProvider` merges its `theme` deeply too, so a custom theme only needs the roles it changes:

```diff
-import { MD3LightTheme, PaperProvider } from 'react-native-paper';
+import { LightTheme, PaperProvider } from 'react-native-paper';

 const theme = {
-  ...MD3LightTheme,
-  roundness: 2,
+  ...LightTheme,
+  shapes: {
+    corner: {
+      extraSmall: 2,
+      small: 4,
+      medium: 6,
+      large: 8,
+      largeIncreased: 10,
+      extraLarge: 14,
+    },
+  },
 };

 <PaperProvider theme={theme}>{children}</PaperProvider>;
```

#### Removed keys

The 6.x theme has no `version`, `isV3`, `mode` or `animation` keys. Paper 6 only supports Material Design 3, so `version` and `isV3` have nothing to select. `mode` and `animation.defaultAnimationDuration` have no replacement, and `animation.scale` is replaced by the `reduceMotion` prop of `PaperProvider`, see [Reduce motion](#reduce-motion). Remove `version: 3` and `isV3` from your custom theme objects:

```diff
 const theme = {
   ...LightTheme,
-  version: 3,
-  isV3: true,
   colors: {
     ...LightTheme.colors,
     primary: 'tomato',
   },
 };
```

As with `roundness`, Paper ignores these keys, and TypeScript reports them in the same cases. Code that reads `theme.isV3` gets `undefined` once the key is gone, so a check like `theme.isV3 ? a : b` takes the Material Design 2 branch. Keep only the Material Design 3 branch.

#### `configureFonts`

`configureFonts` only takes `config` now. The `isV3` option is gone, and so are the Material Design 2 fonts that `configureFonts({ isV3: false })` returned. In JavaScript the option is ignored, so that call returns the Material Design 3 typescale.

```diff
-const fonts = configureFonts({ config: fontConfig, isV3: true });
+const fonts = configureFonts({ config: fontConfig });
```

Two type styles now use the Material Design 3 letter spacing: `displayLarge` is -0.25 (0 in 5.x) and `bodyLarge` is 0.5 (0.15 in 5.x), so text in those variants can wrap differently.

#### `ThemeProvider`

`ThemeProvider` now merges its `theme` deeply onto the theme above it, as `PaperProvider` and a component's `theme` prop do, so a nested theme only needs the keys it changes. In 5.x it replaced the theme above it, so a partial theme made Paper's components throw when they rendered.

```diff
 <PaperProvider>
   <ThemeProvider
-    theme={{
-      ...LightTheme,
-      colors: { ...LightTheme.colors, primary: 'tomato' },
-    }}
+    theme={{ colors: { primary: 'tomato' } }}
   >
     <App />
   </ThemeProvider>
 </PaperProvider>
```

A full theme, such as `DarkTheme` or the theme `useTheme()` returns, gives the same result as before, except that custom keys of the theme above it are kept. The `theme` prop is now typed as a partial `Theme`, as on `PaperProvider`, so TypeScript reports a value that isn't a theme, such as a number, and keys the theme doesn't have, such as `roundness`. To keep a partial theme in a variable, type it as [Simple built-in theme overrides](./theming#simple-built-in-theme-overrides) shows. The `theme` prop of a component returned by `withTheme` gets the same type, and the component you wrap must take a `Theme` in its `theme` prop. A `ThemeProvider` without a `theme` now passes the theme above it on. In 5.x it gave its children the default light theme. To keep that, pass `theme={LightTheme}`.

### Accessibility props

Components now use React Native's `aria-*` props and `role` instead of the `accessibility*` props. `accessibilityLabel` is now `aria-label`, the `accessibilityRole` of `Button` is now `role`, and the `accessibilityState` of `FAB` and `Menu.Item` is now `aria-checked` and `aria-selected`.

`Checkbox.Item`, `RadioButton.Item`, `FAB`, `Menu.Item`, `List.Accordion` and `Switch` no longer accept `accessibilityLabel`, so TypeScript reports an error. Components whose props extend React Native's view props, such as `Button`, `Chip`, `DataTable.Pagination`, `Drawer.Item` and `Drawer.CollapsedItem`, still compile with the old props, but pass them to their outer container instead of the element they used to label.

Props that label a part of a component keep their names, e.g. `closeIconAccessibilityLabel` on `Chip` and `dismissAccessibilityLabel` on `Modal`.

Keys inside data objects changed the same way: the `routes` of `NavigationBar` (`BottomNavigation` in 5.x) and the `buttons` of `SegmentedButtons` now take `'aria-label'`. The old `accessibilityLabel` key is ignored, and TypeScript doesn't report it in `routes`.

```diff
 <Checkbox.Item
   label="Notify me"
   status="checked"
-  accessibilityLabel="Notifications"
+  aria-label="Notifications"
 />

 const routes = [
-  { key: 'music', title: 'Music', focusedIcon: 'music', accessibilityLabel: 'Music tab' },
+  { key: 'music', title: 'Music', focusedIcon: 'music', 'aria-label': 'Music tab' },
 ];
```

### Touch targets

`IconButton`, `Chip`, `SegmentedButtons` and `TextInput.Icon` now reach the 48dp minimum touch target through an invisible hit slop, without changing their layout or what they draw. A tap up to 4dp outside an `IconButton`, 8dp above or below a `Chip`, or 12dp around a `TextInput.Icon` now presses it. So controls placed closer together than that share the space between them, and the one that comes later in the tree takes the tap there: two rows of `SegmentedButtons` that touch, for example. Leave space between such controls, or pass your own `hitSlop`, which replaces the computed one. An ancestor with `overflow: 'hidden'` or a scroll view clips the slop.

### TouchableRipple without a press handler

A `TouchableRipple`, and anything built on it, is no longer a disabled control when it has no touch handler. Without `onPress`, `onLongPress`, `onPressIn` or `onPressOut`, and without `disabled`, it renders a plain view: assistive tech doesn't announce it as disabled, it isn't a keyboard stop, and it never takes the press, so a `Pressable` around it gets it. On Android and iOS a wrapping `Pressable` already got the press, except around a read-only radio (see below). On web it's new for components with the `button` role, such as `Button`, `Chip`, `IconButton` and `FAB`, which used to stop the press. `DataTable.Title` works the same way.

Without a handler or `disabled`, an activatable role becomes `none`: a `role` or `accessibilityRole` of `button`, `link`, `menuitem` or `tab`, and an `accessibilityRole` of `imagebutton` or `togglebutton`. The role stays when the touchable reports a toggle state with `aria-checked`, `aria-pressed` or `accessibilityState.checked`, also when the value is `false`. A selection doesn't keep the role: Android and iOS still report it, and on web `aria-selected` is dropped with the role. Every other role, such as `checkbox`, `radio` or `switch`, stays too, so a read-only `Checkbox` is still a checkbox and keeps its state.

```tsx
// Still a toggle (pressed on web, checked on Android and iOS),
// but does nothing when activated
<Button mode="outlined" selected>Bold</Button>
// No longer a button; still reports selected on Android and iOS
<Chip selected>Info</Chip>
```

On web, an `IconButton` or icon-only `FAB` labelled with `aria-label`, with no handler, no `disabled` and no toggle state, is an image named by its label, since the plain view there can't carry a name. An image can't carry a selection either, so its `aria-selected` is dropped too.

`hitSlop` applies only to a touchable that can be pressed. Without a handler, or with `disabled`, a touchable takes no touches outside its bounds, so it doesn't take them from its neighbors.

`RadioButton` and `RadioButton.Item` with no press handler and no `RadioButton.Group` no longer take the press. They stay read-only radios, a row around them gets the press, and on web they're no longer a tab stop.

To have something look and announce disabled, pass `disabled`, which keeps the control and its role. Pass it to switch interactivity off at runtime too, instead of removing `onPress`. A touchable renders another element whenever it goes between having a handler or `disabled` and having neither, so its children remount and lose their state and focus. That includes toggling `disabled` on a touchable with no handler. `FAB.Menu` does this for its trigger: a trigger without `onPress` is a disabled button while the menu is closed, so it keeps its element when the menu opens.

```diff
-<Button onPress={isSaving ? undefined : save}>Save</Button>
+<Button onPress={save} disabled={isSaving}>Save</Button>
```

App tests change with it: a display-only element is no longer found by a role it lost, such as `button`, and is no longer disabled. Find it by its text or label instead.

In a disabled `TextInput`, every `TextInput.Icon` takes the disabled color, also over `iconColor` and the error color. One with a handler is a disabled `IconButton`, and an `opacity` in its `style` doesn't apply.

### Focus indicator

Interactive components now draw the Material Design 3 keyboard focus indicator: a 3dp ring in `theme.colors.secondary`, 2dp outside the component. On web it shows when an element gets focus from the keyboard (`:focus-visible`), and on Android when it gets focus from a hardware keyboard or D-pad. Clicking or touching an element shows no ring. iOS shows no ring.

`Snackbar` rings its action and close button in `theme.colors.inversePrimary`, the color of its action label, because `secondary` barely shows on its `inverseSurface` background. If a component's background is the ring color, such as an `Appbar` with a `secondary` background, the rings of the controls on it don't show: give those controls a `theme` with a contrasting `secondary`. `Appbar.Action`, `Appbar.BackAction` and `Appbar.Content` read the `theme` of the `Appbar` they are rendered in from context, and the actions get it inside a `Tooltip` or a `View` too, so you can give that `theme` to the `Appbar` instead of to each control. See [Parts read from the `Appbar`](#parts-read-from-the-appbar). A `theme` prop on `IconButton`, `TextInput.Icon`, `Menu.Item` or `DataTable.Row`, and the `theme` of an `Appbar` around `Appbar.Action` and `Appbar.BackAction`, now reaches the `TouchableRipple` inside them, so their ripple and disabled colors follow that theme too, not only the ring.

Components that fill a clipping container or touch their neighbours draw the ring 3dp inside their edge instead: `List.Item`, `List.Accordion`, `Checkbox.Item`, `RadioButton.Item`, `Menu.Item`, the `FAB.Menu` items, `Drawer.Item`, the `NavigationBar` tabs, `DataTable.Row`, `DataTable.Cell`, `DataTable.Title` and `SegmentedButtons`. `Drawer.CollapsedItem` draws it around its icon and label, 2dp clear of the active indicator. `FAB` and `Switch` draw this ring instead of their own, and `Checkbox` keeps its circular ring around the state layer.

A `TouchableRipple`, and every component built on it, rings only while it can be pressed. A disabled one shows no ring. One with no touch handler and no `disabled` is the plain view described in [TouchableRipple without a press handler](#touchableripple-without-a-press-handler): it isn't a keyboard stop, so it never rings. This applies to `TouchableRipple` only: a `Drawer.CollapsedItem` without `onPress` is still a keyboard stop and rings. A `Switch` without `onValueChange` is read-only, so it isn't a keyboard stop and never rings, as [Switches without `onValueChange`](#switches-without-onvaluechange) explains.

An outward ring sits outside the component, so a scroll view or a container with `overflow: 'hidden'` clips it, and a neighbour that touches the component can cover it. Chips in a horizontal `ScrollView`, or a `TouchableRipple` that fills the width of a scroll view, show only part of the ring. Give the container 5dp of padding, or pass `focusRing="inward"` where the component takes it:

```tsx
<ScrollView horizontal contentContainerStyle={{ padding: 5 }}>
  <Chip onPress={showMusic}>Music</Chip>
</ScrollView>

<TouchableRipple focusRing="inward" onPress={openSettings}>
  <Text>Settings</Text>
</TouchableRipple>
```

`TouchableRipple` takes a new `focusRing` prop, and so do the components whose props include it, such as `IconButton`, `List.Item`, `DataTable.Row` and `DataTable.Cell`. It is `'outward'`, `'inward'` or `'none'`. `'none'` draws no ring, but on web it leaves the browser's own focus outline, so a component that draws its own indicator also needs `outline: 'none'` on web.

On web the ring comes from a stylesheet that Paper adds to the page, and on these elements it takes precedence over your own `:focus-visible` outline styles. There is no app-wide switch to turn the ring off. Its color follows `theme.colors.secondary`, from the theme or a component's `theme` prop.

On web, `Button`, `Card`, the `Chip` body, `FAB`, `FAB.Extended` and the `FAB.Menu` trigger and items draw the ring with the CSS `:has()` selector. A browser without it (Chrome before 105, Safari before 15.4, Firefox before 121) shows its own focus outline just inside their edge instead.

### Libraries built on Paper

Libraries built on Paper may not support 6.x yet. For example, `react-native-paper-dates` 0.24.2 still uses `HelperText`, the 5.x theme exports and `theme.roundness`, so its `DatePickerInput`, and `DatePickerModal` in its type-in mode, crash when they show a validation error.

A library that reads `theme.animation.scale` to turn its own animations off should read `useReduceMotion()` instead. The 6.x theme has no `animation` key, so `theme.animation.scale` throws.

## Components

### Chip

#### Default mode

- The default **`mode`** changed from **`"flat"`** to **`"outlined"`**.

```tsx
// Before (v5) - no mode passed, rendered flat
<Chip onPress={() => {}}>Example Chip</Chip>

// After (v6) - no mode passed, renders outlined; pass mode="flat" to keep the old look
<Chip mode="flat" onPress={() => {}}>Example Chip</Chip>
```

#### Removed props

- **`compact`** The chip is 32dp tall by default (the label's 20dp line height, 5dp of vertical padding above and below it, and the 1dp border). To change the size, set `lineHeight` and `paddingVertical` in `textStyle`.
- **`showSelectedOverlay`** A selected chip shows a check icon (`showSelectedCheck`, on by default). With an `avatar`, the avatar is replaced by a check on an `onSecondaryContainer` circle while the chip is selected, and comes back when it is deselected.

#### Avatar

The **`avatar`** prop still exists, but it is rendered as is inside a clipped 24dp circle; Chip no longer injects a `style` into it. Size the avatar to 24dp yourself. An unsized `<Image>` keeps its natural size, so the circle shows a cropped corner of it (or a flat color).

```diff
- <Chip avatar={<Image source={source} />}>Example Chip</Chip>
+ <Chip avatar={<Image source={source} style={{ width: 24, height: 24 }} />}>Example Chip</Chip>
```

`<Avatar.Image size={24} source={source} />` works too.

#### New props

- **`backgroundColor`** / **`borderRadius`** replace overriding the chip's background color or border radius through `style`. `style` no longer accepts `backgroundColor` or `borderRadius`. A disabled chip ignores `backgroundColor` and uses the disabled container color.

```tsx
// Before (v5)
<Chip onPress={() => {}} style={{ backgroundColor: 'purple', borderRadius: 16 }}>Example Chip</Chip>

// After (v6)
<Chip onPress={() => {}} backgroundColor="purple" borderRadius={16}>Example Chip</Chip>
```

#### Colors and states

- **`selectedColor`** now also tints the close icon and the border of an unselected outlined chip, at full strength (the border used to be at 29% opacity). A disabled chip ignores it.
- An unselected `flat` chip uses `surfaceContainerLow` instead of `secondaryContainer` (also when `elevated`), with an `onSurfaceVariant` label and a `primary` leading icon.
- A selected chip uses the `secondaryContainer` color in both modes (outlined chips used to stay on `surface`).
- Disabled flat and selected chips use `onSurface` at 12% for the container (a flat chip used `surfaceContainerLow`). A disabled unselected outlined chip keeps a transparent container and uses `onSurface` at 12% for the outline (it used `surfaceContainer`).
- The ripple and the focus fill follow the content color: `onSecondaryContainer` for a selected chip and `onSurfaceVariant` for an unselected one, or `selectedColor` when it is set. They used to be `onSurface`.
- A chip body that gets keyboard focus on web and Android gets the focus state layer fill, together with the [focus indicator](#focus-indicator). iOS shows no fill.
- On web, an `elevated` chip with a press handler rises from level 1 to level 2 on hover. Pressing no longer raises it: in 5.x it rose to level 2 while pressed, so on iOS and Android it now stays at level 1. A disabled chip has no elevation (a disabled `elevated` chip kept level 1).

#### Close button and touch targets

- The close button (`onClose`) is now a 32dp circle flush with the trailing edge of the chip, instead of a column. In a taller chip it stays a 32dp circle, centered vertically. Its touch target is 48dp tall and extends 8dp past the trailing edge (not over the label), and taps in that area that used to activate the chip's `onPress` now activate `onClose`.
- The chip's own touch target is 48dp tall by default. A custom **`hitSlop`** replaces that default entirely.

#### Direction on web

On web, a chip sets its own `dir` from Paper's direction (the `direction` of `PaperProvider` or of the nearest `LocaleProvider`), so it mirrors with that direction, not with the page's `dir`: keep the two in step, as the web setup in [RTL support](./rtl#how-it-works) shows.

### Appbar

`Appbar.Content` no longer takes `subtitle` or `subtitleStyle`, which were deprecated in 5.x. In 5.x they only rendered with a Material Design 2 theme, so removing them doesn't change how a Material Design 3 app looks.

```diff
-<Appbar.Content title="Inbox" subtitle="3 unread messages" />
+<Appbar.Content title="Inbox" />
```

- The `style` props for `Appbar` and `Appbar.Header` no longer configure the background color or border radius. Use the `backgroundColor` prop and the border radius props (`borderRadius`, `borderTopLeftRadius`, `borderCurve` etc.) instead.
- The `style.elevation` property is no longer supported. Use the `elevated` prop to control Appbar elevation.
- The default height of `Appbar` now includes the `safeAreaInsets`, so the content area keeps the height of the selected `mode`.
- The `height` specified in `style` for `Appbar.Header` now includes the status bar height. Previously, the status bar height was added to it automatically.

e.g.:

```diff
<Appbar.Header
- style={{ backgroundColor: 'red', borderBottomLeftRadius: 16 }}
+ backgroundColor="red"
+ borderBottomLeftRadius={16}
>
  <Appbar.Content title="Title" />
</Appbar.Header>
```

To keep the height of the content row when setting `height` in `style`, add the top inset from `useSafeAreaInsets()` of `react-native-safe-area-context`:

```diff
+const { top } = useSafeAreaInsets();
+
<Appbar.Header
- style={{ height: 80 }}
+ style={{ height: 80 + top }}
>
  <Appbar.Content title="Title" />
</Appbar.Header>
```

#### Parts read from the `Appbar`

`Appbar` no longer inspects its children and clones them to pass `color`, `theme`, `mode` and `style`. `Appbar.BackAction`, `Appbar.Content` and `Appbar.Action` now read the `dark` and `theme` props and the `mode` of the `Appbar` they are rendered in from context. This means `Appbar.Action` and `Appbar.BackAction` can be wrapped in other components, for example in a `Tooltip` or a `View`, and still get the colors and the theme of the `Appbar`. `Appbar.Content` positions the title in the `Appbar`, so render it directly in the `Appbar`, not in a wrapper.

Only these three parts read the colors and the theme of the `Appbar`. Other children, such as a custom icon or an inline SVG, never got them, and they still need an explicit `color` or `theme`. A `Tooltip` was the exception: the `Appbar` passed it its `theme`, and now it doesn't, so pass `theme` to a `Tooltip` that needs the theme of the `Appbar`.

The parts are rendered in the order they are given, so render the leading actions first, then `Appbar.Content`, then the trailing actions. Previously, `Appbar.BackAction` and the actions with `isLeading` were moved before the rest. The `isLeading` prop now only selects the icon color of the action (`onSurface` instead of `onSurfaceVariant`).

- `Appbar.Content` always has a `12dp` margin before its title. Previously, the margin was only added when the title was the first item after `Appbar.BackAction`.
- The `mode` prop of `Appbar.Content`, which was for internal use, is removed.

#### Layout of the modes

- In the `medium` and `large` modes, `Appbar` now lays out the actions in a single row and `Appbar.Content` places the title below them, instead of the `Appbar` rendering a row for the actions and a row for the title. The actions of all modes are centered vertically in a `64dp` row, so those of `medium` moved down by `4dp` and those of `large` moved up by `6dp`.
- In the `center-aligned` mode, the title is centered by measuring the width of the items on each side of it, so any actions, in any order, and custom children are taken into account. Previously, the actions before the title only counted as leading when they were `Appbar.BackAction` or had `isLeading`, and custom children were not counted. The title is centered when each side is at most two actions wide, as before.

#### Theme

`Appbar` now passes its `theme` to its parts in every mode. In 5.x, the `medium` and `large` modes didn't, so a bar with its own `theme` drew the icons, the title and the focus rings of these parts with the theme of the app. For example, a dark-themed bar in a light app drew dark icons and a dark title on its dark background.

A `theme` set on a part is merged over the `theme` of the `Appbar`, so it takes precedence for the values it sets and the rest comes from the `Appbar`. In 5.x, the `theme` of the `Appbar` overrode it.

#### Material 3 Expressive

- The `mode` prop of `Appbar` and `Appbar.Header` accepts two new values: `medium-flexible` and `large-flexible`. Their height is the minimum height (`112` and `120`), and they grow when the title wraps onto a second line.
- `Appbar.Action` has new `variant` and `width` props. `variant="filled"` and `variant="tonal"` render the action in a container, and `width="wide"` makes the container wider. Without `selected` the action shows the primary or the secondary container color. Pass `selected` to make it a toggle, with the selected and unselected colors of the icon button.
- `Appbar` and `Appbar.Header` have a new `isScrolled` prop. Set it when the content below has scrolled, to switch the container to the `surfaceContainer` color. Unlike `elevated`, it doesn't add elevation.

```tsx
<Appbar.Header mode="large-flexible" isScrolled={isScrolled}>
  <Appbar.BackAction onPress={() => {}} />
  <Appbar.Content title="Photos" />
  <Appbar.Action
    icon="share"
    variant="filled"
    width="wide"
    onPress={() => {}}
  />
</Appbar.Header>
```

#### Back icon

`Appbar.BackAction` now renders its icon through the `icon` in `PaperProvider`'s `settings`. On Android and web it always does, and on iOS only when you set a custom `icon`, otherwise the bundled chevron is kept. A custom renderer now receives `name: 'arrow-left'` and a `direction` for it, so make sure your icon set handles that name and mirrors it when `direction` is `'rtl'`.

```tsx
// Before (v5): Appbar.BackAction ignored settings.icon
<PaperProvider settings={{ icon: (props) => <Ionicons {...props} /> }}>

// After (v6): it receives 'arrow-left', which Ionicons calls 'arrow-back'
<PaperProvider
  settings={{
    icon: ({ name, direction, ...props }) => (
      <Ionicons
        {...props}
        name={
          (name === 'arrow-left'
            ? 'arrow-back'
            : name) as React.ComponentProps<typeof Ionicons>['name']
        }
        style={{ transform: [{ scaleX: direction === 'rtl' ? -1 : 1 }] }}
      />
    ),
  }}
>
```

Paper passes `name` as a `string`, so with an icon set that types `name` as its own glyph names, as Ionicons does, cast it as above. The cast only quiets TypeScript, so map every name Paper passes that your icon set calls differently, as for `arrow-left`.

#### Bottom bar

Using `Appbar` as a bottom bar is deprecated. Material Design 3 moves the bottom bar to toolbars. It continues to work in 6.x, and will be replaced by the `Toolbar` component once it is available.

### Avatar

The `style` prop for `Avatar.Icon`, `Avatar.Image` and `Avatar.Text` no longer configures the background color. Use the `backgroundColor` prop instead.

The default background color is now `theme.colors.primaryContainer`, and the default icon or text color is `theme.colors.onPrimaryContainer`. `Avatar.Icon` and `Avatar.Text` no longer derive their icon or text color from the background color. Pass a matching `color` when you set a custom `backgroundColor`.

e.g.:

```diff
<Avatar.Text
  label="XD"
- style={{ backgroundColor: 'red' }}
+ backgroundColor="red"
+ color="white"
/>
```

`Avatar.Text` uses the `titleMedium` type style: a font weight of 500 and a letter spacing of 0.15. Its font size and line height still scale with `size`.

### Badge

`Badge` no longer takes `size`. Without children it is a 6dp dot, and with children a 16dp pill. In 5.x both were 20dp by default. TypeScript reports `size`, and in JavaScript it's ignored. There is no replacement for another size, so remove the prop:

```diff
-<Badge size={24}>3</Badge>
+<Badge>3</Badge>
```

### Banner

Showing and hiding use the `standardDecelerate` and `standardAccelerate` easing curves instead of ease-in-out.

The banner background is now `theme.colors.surfaceContainerLow` by default and no longer depends on the `elevation` prop, which only controls the shadow. If you customized `theme.colors.elevation.level1` to change the banner background, customize `theme.colors.surfaceContainerLow` instead. With `LightTheme` and `DarkTheme`, the rendered color at the default `elevation` of `1` is unchanged. A banner with `elevation={0}` is no longer transparent. With `DynamicLightTheme` and `DynamicDarkTheme` on Android 14 and newer, the banner now uses the system surface color. On Android 12 and 13, only the `DynamicDarkTheme` banner does. To change the background of a single banner, use the new `backgroundColor` prop.

```diff
const theme = {
  ...LightTheme,
  colors: {
    ...LightTheme.colors,
-   elevation: {
-     ...LightTheme.colors.elevation,
-     level1: '#ffd8e4',
-   },
+   surfaceContainerLow: '#ffd8e4',
  },
};
```

`Banner` no longer takes `children`. Pass the text as the `message` string, and anything that isn't plain text, such as a `TextInput`, as `content`. TypeScript reports `children`, and in JavaScript they're ignored:

```diff
-<Banner visible={visible} actions={actions}>
-  There was a problem processing a transaction on your credit card.
-</Banner>
+<Banner
+  visible={visible}
+  actions={actions}
+  message="There was a problem processing a transaction on your credit card."
+/>
```

The message is plain text, so rich inline text such as bold words or links goes. Put it in `content`, which renders below the message, outside the message's `Text` and outside the live region. A `TextInput` in `content` keeps its focus while you type on iOS, which it didn't inside the message:

```diff
-<Banner visible={visible} actions={actions}>
-  Confirm your email
-  <TextInput label="Email" value={email} onChangeText={setEmail} />
-</Banner>
+<Banner
+  visible={visible}
+  actions={actions}
+  message="Confirm your email"
+  content={<TextInput label="Email" value={email} onChangeText={setEmail} />}
+/>
```

A hidden `Banner` is now inert while it animates out, then its message, content and actions unmount. The content loses its local state on hide.

`onShowAnimationFinished` and `onHideAnimationFinished` run only after a `visible` change whose animation finished, not on mount or when interrupted. Under [reduce motion](#reduce-motion) the animation takes 0 ms and still counts as finished.

At most 2 actions render, the rest are ignored with a dev warning. On a window 600dp or wider the actions sit next to the message, and drop below it when they would leave it less than half the banner's width. The breakpoint follows the window, not the banner.

The message no longer has the `alert` role. Screen readers announce it politely when the banner goes from hidden to visible, not when it mounts visible or when `message` or `urgent` changes. The content isn't announced. Set the new `urgent` prop for messages that should interrupt:

```diff
-<Banner visible={visible} actions={actions}>
-  Your payment failed.
-</Banner>
+<Banner
+  visible={visible}
+  actions={actions}
+  message="Your payment failed."
+  urgent
+/>
```

In tests with React Native Testing Library, `getByRole('alert')` no longer finds the banner, with or without `urgent`. Find the message by its text instead:

```diff
-screen.getByRole('alert');
+screen.getByText('Your payment failed.');
```

The icon is hidden from screen readers. Set `iconAccessibilityLabel` if it carries its own meaning.

When a focused action is removed, focus moves to the action that takes its place, or the one before it, or the message:

- **Web:** keyboard focus moves. On hide, focus returns to the element that had it when the banner showed.
- **iOS and Android:** the screen reader cursor moves if the action was just pressed. Keyboard focus doesn't move, and nothing is restored on hide.

### Tooltip

The trigger is now a render function. Spread the props it receives onto the trigger element, so the tooltip can attach its handlers and accessibility props without cloning the element:

```diff
- <Tooltip title="Print">
-   <Appbar.Action icon="printer" onPress={handlePrint} />
- </Tooltip>
+ <Tooltip title="Print">
+   {(props) => (
+     <Appbar.Action {...props} icon="printer" onPress={handlePrint} />
+   )}
+ </Tooltip>
```

On iOS and Android, the 5.x tooltip pressed its child itself: its wrapper called the child's `onPress` without an event, so a tap beside the child, where the wrapper stretched past it in a column, pressed it too. Now the trigger's own `onPress` runs, with its event, and a tap beside the trigger presses nothing.

`Tooltip` no longer reads positioning styles such as `position: 'absolute'` from the `style` of the wrapped element. Apply them to a parent `View` wrapping the `Tooltip` instead.

e.g.:

```diff
- <Tooltip title="Add">
-   <FAB icon="plus" style={{ position: 'absolute', right: 16, bottom: 16 }} />
- </Tooltip>
+ <View style={{ position: 'absolute', right: 16, bottom: 16 }}>
+   <Tooltip title="Add">
+     {(props) => <FAB {...props} icon="plus" />}
+   </Tooltip>
+ </View>
```

The tooltip now follows the Material Design 3 plain tooltip:

- It uses the `inverseSurface` container and `inverseOnSurface` text in the `bodySmall` type style, instead of `onSurface` and `surface` in `labelLarge`.
- It has 8dp horizontal padding, a 24dp minimum height and a 40dp minimum width, and long titles wrap onto up to three lines at a 320dp width, instead of being cut to one line.
- It fades in and out, and appears 4dp away from the trigger, below it or above it when there's no room. It keeps at least 8dp from the left and right screen edges, and from the top one when it's too tall for either side.
- In right-to-left layouts it is placed from the trailing edge.

Only one tooltip is open at a time. Opening a tooltip, plain or rich (`Tooltip.Rich`, below), closes any other open one. In 5.x each `Tooltip` opened and closed on its own.

On web, the tooltip also opens when the trigger gets keyboard focus, at once rather than after the `enterTouchDelay` that hover waits for, and Escape closes it while focus stays on the trigger. The trigger is described by the tooltip through `aria-describedby`. On iOS and Android, the trigger gets the title as its `accessibilityHint`. For a trigger without a visible label, such as an icon button, set `titleAsAriaLabel` so the title becomes its `aria-label` on every platform instead.

`Tooltip.Rich` is new. It shows an optional title, supporting text and action buttons, and uses the same render function for its trigger. Pressing the trigger toggles the tooltip, so the trigger's own `onPress` replaces it. Use a trigger without an `onPress`, or call both:

```tsx
<Tooltip.Rich
  title="Add to library"
  content="Save this item to read it later."
  actions={({ dismiss }) => (
    <Button mode="text" onPress={dismiss}>
      Learn more
    </Button>
  )}
>
  {(props) => (
    <IconButton
      {...props}
      icon="information-outline"
      aria-label="More info"
      onPress={() => {
        props.onPress?.();
        handleInfoPress();
      }}
    />
  )}
</Tooltip.Rich>
```

While a rich tooltip is open on iOS and Android, a press on another rich tooltip's trigger only switches the tooltips, so that trigger's own `onPress` doesn't run.

On iOS and Android, its trigger gets the title and the content as its `accessibilityHint`. For an element `content`, that's the text it passes as `children`, so text a custom component renders itself isn't read. Give an icon-only trigger its own `aria-label`.

A rich tooltip closes on a press outside it, on a press on an action that calls `dismiss`, on another press on the trigger, when the screen size changes and on the VoiceOver escape gesture on iOS. The Android back button isn't taken by the tooltip, so it still goes back. On web it opens on hover and on keyboard focus, and closes on Escape and when the pointer or the focus leaves both the trigger and the tooltip. The down arrow key on the trigger moves focus into the actions, and focus that was in the tooltip goes back to the trigger when it closes.

### BottomNavigation

`BottomNavigation` has been removed. Paper no longer ships a component that owns your tab scenes; the Material 3 navigation bar is now `NavigationBar`, a standalone bar you render next to your own navigator (React Navigation, or your own state).

| v5                                                                    | v6                                                                       |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `BottomNavigation`, `BottomNavigation.Bar`                            | `NavigationBar`                                                          |
| `BottomNavigationProps`, `BottomNavigationRoute`                      | `NavigationBarProps`, `NavigationBarRoute`                               |
| `BottomNavigation.SceneMap`, `renderScene`, `onIndexChange`           | render the active scene yourself, alongside the bar                      |
| `getLazy`, `route.lazy`                                               | removed (the bar no longer owns the scenes)                              |
| `sceneAnimationEnabled`, `sceneAnimationType`, `sceneAnimationEasing` | removed with the scene container                                         |
| `shifting`                                                            | removed (including the active-icon shift and inactive-label transitions) |
| `barStyle`                                                            | `style`                                                                  |
| `style` (the whole `BottomNavigation`, scenes and bar)                | wrap your scenes and the bar in your own `View` (`style` styles the bar) |
| `animationEasing`                                                     | removed (the indicator uses M3 motion from the theme)                    |
| `barStyle` with `Animated.Value`                                      | `style` with static styles only                                          |
| `getColor`, `route.color`                                             | removed (they only colored the Material Design 2 shifting bar)           |
| `${testID}-bar`, or `barTestID` in the 6.0 alphas                     | `testID` on `NavigationBar`                                              |
| n/a                                                                   | new `variant` (`'stacked' \| 'horizontal'`) for the item layout          |

The bar is 64dp tall instead of 80dp, which is the height of the M3 flexible navigation bar. If your app moves a `FAB` or a `Snackbar` up by the height of the bar, change that offset. The label of the active tab uses `secondary` instead of `onSurface`.

```diff
+ const scenes = { home: HomeScreen, settings: SettingsScreen };
+ const ActiveScene = scenes[routes[index].key as keyof typeof scenes];
+
- <BottomNavigation
-   navigationState={{ index, routes }}
-   onIndexChange={setIndex}
-   renderScene={BottomNavigation.SceneMap(scenes)}
- />
+ <>
+   <ActiveScene />
+   <NavigationBar
+     navigationState={{ index, routes }}
+     onTabPress={({ route }) => setIndex(routes.findIndex((r) => r.key === route.key))}
+   />
+ </>
```

This renders only the active route, so a screen unmounts when you leave its tab, unlike v5 which kept the visited screens mounted. If your app depends on that state, render `NavigationBar` as the [`tabBar` of React Navigation's bottom tabs](./navigation-bar#quick-example), which keeps screens mounted.

`onTabPress` & `onTabLongPress` callbacks receive only pressed `route`. The v5 event object also carried `preventDefault()` & `defaultPrevented`, so code that reads them now throws `preventDefault is not a function`. The bar never navigates on its own, so navigator's own `tabPress` event decides whether press is handled. The sample uses the `tabBar` props of React Navigation 7. React Navigation 8 doesn't pass `insets` and needs `data` on `tabPress`, see [Using NavigationBar with React Navigation](./navigation-bar#quick-example):

```diff
  tabBar={({ navigation, state, descriptors, insets }) => (
    <NavigationBar
      navigationState={state}
      safeAreaInsets={insets}
-     onTabPress={({ route, preventDefault }) => {
+     onTabPress={({ route }) => {
        const event = navigation.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });

-       if (event.defaultPrevented) {
-         preventDefault();
-       } else {
+       if (!event.defaultPrevented) {
          navigation.dispatch({
            ...CommonActions.navigate(route.name, route.params),
            target: state.key,
          });
        }
      }}
    />
  )}
```

The `animationEasing` prop is gone along with animation it configured. Active indicator now follows the motion from theme (`theme.motion`) and honors reduce motion preference.

The `style` prop does not accept `Animated.Value` or `Animated.AnimatedInterpolation`. Pass static styles.

`NavigationBar` also does not set a default `testID`. If your tests looked up `bottom-navigation-bar` (or its `-container` / `-content` / `-content-wrapper` children), pass a `testID` explicitly.

The `react-native-paper/react-navigation` entry point is removed, with `createMaterialBottomTabNavigator` and its `MaterialBottomTab*` types (deprecated since 5.14.0). Use `@react-navigation/bottom-tabs` with `NavigationBar` as its `tabBar`, as [Using NavigationBar with React Navigation](./navigation-bar#quick-example) shows.

### Card

Paper 6 replaces the Card's `mode` and arbitrary-children interfaces with Material 3 variants and explicit slots. These interfaces were removed; they are not deprecated APIs. Migrate each Card directly to the new contract.

#### Variants and default

Replace `mode` with `variant`:

| Paper 5                               | Paper 6                               |
| ------------------------------------- | ------------------------------------- |
| `mode="contained"`                    | `variant="filled"`                    |
| `mode="elevated"`                     | `variant="elevated"`                  |
| `mode="outlined"`                     | `variant="outlined"`                  |
| no `mode` (the 5.x default, elevated) | `variant="elevated"` to keep the look |

The default variant is now `filled`, where 5.x defaulted to `elevated`, so a Card that passed no `mode` loses its shadow and takes the filled container color. Pass `variant="elevated"` to keep the 5.x look. The `elevation` prop is accepted only with `variant="elevated"`, and it sets the resting elevation only: a hovered, focused, pressed, dragged or disabled Card takes the Material 3 elevation of that state.

#### Colors and shape

Each variant paints a theme color: `filled` uses `surfaceContainerHighest`, `elevated` uses `surfaceContainerLow`, and `outlined` uses `surface` with an `outlineVariant` outline (5.x used `outline`). Card has no background color prop, and its `style` no longer sets the background color or the corner radius. To change a color, override the theme color, for example for one Card:

```tsx
<Card
  theme={{ colors: { surfaceContainerHighest: '#e8def8' } }}
  title="Card title"
/>
```

Set the corners with the Card's own props: `borderRadius`, the per-corner props such as `borderTopStartRadius`, and `borderCurve`. They shape the shadow, the outline, the state layers, the focus indicator and the clipped media together. `Card.Cover` keeps its own rounding, so pass it a matching `style.borderRadius`:

```diff
<Card
- style={{ borderRadius: 24 }}
+ borderRadius={24}
  title="Card title"
/>
```

#### Replace nested composition with slots

Arbitrary Card children were removed. Paper 6 renders the explicit regions in the deterministic order `media`, header, `content`, and `actions`, regardless of the order in which props are written. Arrays, fragments, conditional values, and custom wrappers can be passed inside a slot without changing region placement.

For the common header form, move `Card.Title` values to `title`, `subtitle`, `leading`, and `trailing`. Move the remaining regions to their corresponding slots:

```tsx
// Before (v5)
<Card mode="contained" onPress={openDetails}>
  <Card.Cover source={{ uri: coverUri }} />
  <Card.Title title="Weekend trip" subtitle="2 days" />
  <Card.Content>
    <Text variant="bodyMedium">View the itinerary.</Text>
  </Card.Content>
</Card>

// After (v6)
<Card
  aria-label="Open weekend trip details"
  onPress={openDetails}
  media={<Card.Cover source={{ uri: coverUri }} />}
  title="Weekend trip"
  subtitle="2 days"
  content={
    <Card.Content>
      <Text variant="bodyMedium">View the itinerary.</Text>
    </Card.Content>
  }
/>
```

Use `header` when the complete header is custom. It is mutually exclusive with `title`, `subtitle`, `leading`, and `trailing`:

```tsx
<Card
  variant="outlined"
  header={<TripHeader trip={trip} />}
  content={
    <Card.Content>
      <Text>{trip.summary}</Text>
    </Card.Content>
  }
/>
```

`Card.Content`, `Card.Cover`, `Card.Title`, and `Card.Actions` remain available as layout helpers inside the new slots. They are not arbitrary Card children.

#### `Card.Content` padding

`Card.Content` pads the same way wherever it sits. `Card.Title`, `Card.Content` and `Card.Actions` pad their own top and sides with `16dp`, media stays flush with the Card's edges, and the Card adds `16dp` below a header or content region that comes last. An action row instead ends `8dp` below its buttons. `Card.Title` no longer has a minimum height: it sizes from its content.

Used outside a Card, `Card.Content` has no bottom padding. Add it with the `style` prop:

```tsx
<Card.Content style={{ paddingBottom: 16 }}>
  <Text>Shown outside a Card</Text>
</Card.Content>
```

#### Horizontal layout

To place the regions in a row, set `flexDirection` in `contentStyle`, which styles the wrapper around the slots. Also set `paddingBottom: 0`, so the media in the row reaches the Card's bottom edge instead of sitting above the `16dp` the Card adds below its last region:

```tsx
<Card
  contentStyle={{ flexDirection: 'row', paddingBottom: 0 }}
  media={<Card.Cover source={cover} style={{ width: 72, height: 72 }} />}
  title="Card title"
/>
```

#### Outline color

The `borderColor` in `style` no longer changes the outline color of an outlined Card. Use the `borderColor` prop instead. It is accepted only with `variant="outlined"`:

```diff
<Card
- mode="outlined"
- style={{ borderColor: 'red' }}
+ variant="outlined"
+ borderColor="red"
  title="Card title"
/>
```

#### `Card.Cover`

Use the `aspectRatio` prop to size a cover responsively. It replaces the default height of `194`:

```tsx
<Card media={<Card.Cover source={cover} aspectRatio={16 / 9} />} />
```

`Card.Cover` rounds all four corners with the theme's `corner.medium`, and the Card also clips its media to the Card's shape. Pass `borderRadius` in the cover's `style` to change the rounding.

`Card.Cover` no longer wraps its image in a `View`. Its `style` is now typed as `ImageStyle` and applies to the `Image` itself instead of a wrapper `View`. To style the area around the cover, wrap the cover in your own `View`:

```diff
- <Card.Cover source={cover} style={{ padding: 8 }} />
+ <View style={{ padding: 8 }}>
+   <Card.Cover source={cover} />
+ </View>
```

#### `Card.Actions` no longer styles its buttons

`Card.Actions` no longer assigns `mode="outlined"` to its first button and `mode="contained"` (now `mode="filled"`) to the rest, or `compact` to every button under an MD2 theme. It only lays its children out in a row; set each `Button`'s `mode` explicitly to keep the old look. `compact` was removed from `Button`; see [`Button`](#button) for its `size` replacement:

```tsx
// Before (v5): Card.Actions styled the buttons automatically
<Card.Actions>
  <Button onPress={discard}>Discard</Button>
  <Button onPress={save}>Save</Button>
</Card.Actions>

// After (v6): set mode explicitly
<Card.Actions>
  <Button mode="outlined" onPress={discard}>Discard</Button>
  <Button mode="filled" onPress={save}>Save</Button>
</Card.Actions>
```

`Card.Actions` no longer accepts `theme`. Set the theme on the buttons instead:

```diff
-<Card.Actions theme={theme}>
-  <Button mode="filled" onPress={save}>Save</Button>
+<Card.Actions>
+  <Button mode="filled" theme={theme} onPress={save}>Save</Button>
 </Card.Actions>
```

`Card.Actions` is also padded **16dp** at the start and end, the Material Design 3 Card padding, 16dp above and 8dp below, instead of 8dp on every side. To keep the 5.x spacing, pass `style={{ paddingHorizontal: 8, paddingTop: 8 }}`.

#### Choose one interaction model

Give the Card an interaction handler when the whole Card represents one action. It becomes one accessibility target with button semantics by default, so do not place independent controls in any of its slots: not in `actions`, and not an `IconButton` in `trailing`.

When buttons or other controls perform independent actions, keep the Card itself neutral and put those controls in `actions`:

```tsx
<Card
  variant="elevated"
  title="Draft itinerary"
  content={
    <Card.Content>
      <Text>Review before saving.</Text>
    </Card.Content>
  }
  actions={
    <Card.Actions>
      <Button mode="outlined" onPress={discard}>
        Discard
      </Button>
      <Button mode="filled" onPress={save}>
        Save
      </Button>
    </Card.Actions>
  }
/>
```

Paper 6 warns in development if whole-Card interaction handlers and a populated `actions` slot are combined. It doesn't warn about controls in the other slots. A neutral Card remains a grouping container unless you provide accessibility semantics explicitly. `aria-disabled` and `accessibilityState={{ disabled: true }}` now disable a Card as `disabled` does: it ignores presses and leaves the focus order. The `dragged` prop controls the Material dragged presentation only; drag gestures and lifecycle remain application responsibilities.

Card refs and test IDs now target documented nodes: `ref` targets the outer shell, `touchableRef` targets the actionable interaction node, and `testID` targets the interaction node for actionable Cards or the slot-content node for neutral Cards.

### Surface

- The `elevation` prop no longer accepts a React Native `Animated.Value`. Any `elevation` changes are animated automatically.
- The `style` prop no longer configures elevation, background color, or border radius. Use these props instead:
  - `elevation`
  - `backgroundColor`
  - `borderRadius`
  - `borderBottomEndRadius`
  - `borderBottomLeftRadius`
  - `borderBottomRightRadius`
  - `borderBottomStartRadius`
  - `borderEndEndRadius`
  - `borderEndStartRadius`
  - `borderStartEndRadius`
  - `borderStartStartRadius`
  - `borderTopEndRadius`
  - `borderTopLeftRadius`
  - `borderTopRightRadius`
  - `borderTopStartRadius`
  - `borderCurve`
- The `pointerEvents` prop is no longer supported as it's deprecated in React Native Web. You can specify `pointerEvents` in the `style` prop instead.
- The `overflow: 'hidden'` style is no longer supported in `style` as it can clip shadows. You can nest a `View` inside the `Surface` and apply `overflow: 'hidden'` to that instead.
- The default `testID` for `Surface` was removed. You can specify a `testID` explicitly if you need it.

e.g.:

```diff
<Surface
- style={{
-   backgroundColor: 'red',
-   borderRadius: 8,
-   overflow: 'hidden',
- }}
+ backgroundColor="red"
+ borderRadius={8}
>
+ <View style={{ overflow: 'hidden' }}>
    <Text>Content</Text>
+ </View>
</Surface>
```

TypeScript reports `backgroundColor` and the border radius keys only in a style object written inline in `style`. A style kept in a variable, such as one typed `ViewStyle` or a `StyleSheet.create` entry that also sets other keys, type checks, and `Surface` ignores its `backgroundColor` without a warning, and on Android and iOS its border radius too. The web still applies that border radius. Since TypeScript won't find these, search your app's `Surface` styles for them and move them to the props.

### Modal

`Modal` now uses a `Portal` internally and doesn't require an explicit `Portal` wrapper. So you need to remove any existing `Portal` wrappers around `Modal`:

```diff
-<Portal>
-  <Modal visible={visible} onDismiss={hideModal}>
-    <Text>Content</Text>
-  </Modal>
-</Portal>
+<Modal visible={visible} onDismiss={hideModal}>
+  <Text>Content</Text>
+</Modal>
```

`Modal` renders in the portal host that `PaperProvider` includes, so it needs a `PaperProvider` above it, as [`PaperProvider` is required](#paperprovider-is-required) explains. Its content also no longer sees React context provided between `PaperProvider` and the `Modal`, such as a Redux or React Query provider, a navigation context, or a `RadioButton.Group` that wraps the `Modal` instead of sitting inside its content. `Portal` passes on only Paper's own theme, settings, direction and reduce motion. Put such providers above `PaperProvider`, as [Usage](./getting-started#usage) shows, or render a `Portal.Host` inside them. The same applies to `Dialog`.

- The `contentContainerStyle` prop no longer configures the background color or any border radius property. We have added new props for these:
  - `contentBackgroundColor`
  - `contentBorderRadius`
- We have added the `contentElevation` prop to configure the elevation of the modal content.

e.g.:

```diff
<Modal
  visible={visible}
- contentContainerStyle={{
-   backgroundColor: 'white',
-   borderRadius: 8,
-   padding: 20,
- }}
+ contentBackgroundColor="white"
+ contentBorderRadius={8}
+ contentElevation={2}
+ contentContainerStyle={{ padding: 20 }}
>
  <Text>Content</Text>
</Modal>
```

The modal content now has the `dialog` role, so it needs an accessible name. You can provide one with the new `aria-label` prop:

```diff
-<Modal visible={visible} onDismiss={hideModal}>
+<Modal visible={visible} onDismiss={hideModal} aria-label="Example modal">
   <Text>Content</Text>
 </Modal>
```

The overlay behind the content is now hidden from assistive technology. Instead, when the modal is `dismissable`, screen reader users can dismiss it with a visually hidden button inside the dialog.

While a modal is open, the rest of the app and any portal content below it are hidden from assistive technology (`aria-hidden`, and `inert` on web), so screen readers stay in the modal. React Native Testing Library skips hidden elements by default, so a test that queries the screen behind an open `Modal` or `Dialog` stops finding it: close the modal first, or pass `{ includeHiddenElements: true }`.

The `overlayAccessibilityLabel` prop was renamed to `dismissAccessibilityLabel`, which is used for the button's accessibility label:

```diff
<Modal
  visible={visible}
  onDismiss={hideModal}
- overlayAccessibilityLabel="Close"
+ dismissAccessibilityLabel="Close"
>
  <Text>Content</Text>
</Modal>
```

Previously, the Android back button dismissed the modal when `dismissable` was `true`, even if `dismissableBackButton` was `false`. The `dismissableBackButton` prop can now prevent the modal from being dismissed via the back button independently of the `dismissable` prop.

The Escape key on web now dismisses the modal too, and `dismissableBackButton` controls it together with the back button. When several modals are open, back and Escape dismiss only the topmost one. When `dismissableBackButton` is `false`, back is absorbed and nothing is dismissed, rather than passed on to the content behind the modal. Escape dismisses nothing either, but it still reaches your own key handlers. A handler that calls `preventDefault()` on the key keeps the modal open. Escape also works while a text field has focus, and is ignored while an input method editor (IME) composition is active.

Opening a modal now moves focus into it, and closing it hands focus back:

- **Web:** focus returns to the element that had it before the modal opened. With `restoreFocusRef`, it goes there instead, unless that element is gone by then, such as a list row the modal deleted. Then focus returns to the element that had it before.
- **iOS and Android:** focus comes back only with `restoreFocusRef`. Without it, nothing is restored.

You can choose the elements with the new `initialFocusRef` and `restoreFocusRef` props. They accept the ref of any element or component with a `focus()` method, such as a `TextInput`. A component handle has `focus()` called. On iOS, a host element such as a `View` or `Pressable` gets screen reader focus, not keyboard focus. TalkBack on Android doesn't follow these props: when the modal opens, it moves its focus to the first element inside the modal by itself:

```tsx
const inputRef = React.useRef<TextInputHandles>(null);
const buttonRef = React.useRef<React.ComponentRef<typeof View>>(null);

<Modal
  visible={visible}
  onDismiss={hideModal}
  aria-label="Rename file"
  initialFocusRef={inputRef}
  restoreFocusRef={buttonRef}
>
  <TextInput ref={inputRef} label="Name" />
</Modal>;
```

### Dialog

`Dialog` now uses a `Portal` internally and doesn't require an explicit `Portal` wrapper. So you need to remove any existing `Portal` wrappers around `Dialog`:

```diff
-<Portal>
-  <Dialog visible={visible} onDismiss={hideDialog}>
-    <Dialog.Title>Alert</Dialog.Title>
-  </Dialog>
-</Portal>
+<Dialog visible={visible} onDismiss={hideDialog} title="Alert" />
```

`Dialog.Title` and the other parts move to props, as [Prop-based API](#prop-based-api) shows.

The dialog now has the `dialog` role. Its accessible name is set automatically from the `title` prop. A string title is used as the `aria-label` on all platforms. Any other title is linked through `aria-labelledby`, which applies on web only, so on iOS and Android the dialog has no name unless you set `aria-label`. You can specify a different name with the new `aria-label` prop, e.g. when the dialog has no title:

```jsx
<Dialog
  visible={visible}
  onDismiss={hideDialog}
  content="Are you sure?"
  aria-label="Delete file"
/>
```

`Dialog` follows the same back button, Escape key and focus behavior as `Modal`, including the `initialFocusRef` and `restoreFocusRef` props. As with `Modal`, focus returns on iOS and Android only when you pass `restoreFocusRef`.

When the dialog is `dismissable`, screen reader users can dismiss it with a visually hidden button inside the dialog. You can change the button's accessibility label with the new `dismissAccessibilityLabel` prop.

- The default elevation changed from level `1` to level `3`.
- The `style` prop no longer configures the background color or border radius. You can override `theme.colors.surfaceContainerHigh` and `theme.shapes.corner.extraLarge` using the `theme` prop instead.

#### Prop-based API

`Dialog` no longer takes `children`. The `icon`, `title`, `content` and `actions` props are the only way to build a dialog, so move each `Dialog.Icon`, `Dialog.Title`, `Dialog.Content` and `Dialog.Actions` to its prop.

**Removed**

- **`children`** was removed from `Dialog`. A dialog with children renders none of them.
- **`Dialog.Icon`**, **`Dialog.Title`**, **`Dialog.Content`**, **`Dialog.Actions`** and **`Dialog.ScrollArea`** were removed, with the `DialogActionsProps` and `DialogIconProps` types. `DialogTitleProps`, `DialogContentProps` and `DialogScrollAreaProps` stay, for typing `titleProps`, `contentProps` and `scrollAreaProps`.

Use the dedicated props instead:

- **`Dialog.Icon`** → **`icon`**
- **`Dialog.Title`** → **`title`**
- **`Dialog.Content`** → **`content`**
- **`Dialog.Actions`** → **`actions`**
- **`Dialog.ScrollArea`** → **`scrollable`**

The new **`actions`** prop is more customizable because it accepts **`React.ReactNode[]`**. Unlike the previous `Dialog.Actions` children behavior, the dialog no longer injects **`compact`** and **`uppercase`** into action components automatically. The passed components are laid out in the dialog's actions row, 8dp apart.

**New props**

- **`scrollable`** renders the dialog content inside a scrollable area.
- **`contentProps`** passes props to the `View` that holds the content when `scrollable` is not enabled.
- **`scrollAreaProps`** passes props to the `View` that holds the `ScrollView` and its dividers when `scrollable` is enabled.
- **`scrollViewProps`** passes props to the internal `ScrollView` when `scrollable` is enabled.
- **`aria-label`** overrides the title as the dialog's accessible name. Set it when the `title` isn't a string, since iOS and Android can't use `aria-labelledby`.
- **`aria-labelledby`** is the `nativeID` of an element that provides the dialog's accessible name. It takes precedence over the title and is applied on web only.

```tsx
// Before (v5)
<Portal>
  <Dialog visible={visible} onDismiss={hideDialog}>
    <Dialog.Title>Alert</Dialog.Title>
    <Dialog.Content>
      <Text variant="bodyMedium">This is a simple dialog</Text>
    </Dialog.Content>
    <Dialog.Actions>
      <Button onPress={hideDialog}>Done</Button>
    </Dialog.Actions>
  </Dialog>
</Portal>

// After (v6)
<Dialog
  visible={visible}
  onDismiss={hideDialog}
  title="Alert"
  content="This is a simple dialog"
  actions={[
    <Button key="done" mode="text" onPress={hideDialog}>
      Done
    </Button>,
  ]}
/>
```

A dialog without `content` still renders the content area with its 24dp bottom padding, so a dialog with only a `title` and `actions` has 40dp between them instead of 16dp in 5.x, and one with only `actions` places them 48dp below the top of the dialog instead of 24dp. To keep the 5.x spacing, pass `contentProps={{ style: { paddingBottom: 0 } }}`.

#### Dialog actions

The dialog no longer injects `compact` on its action buttons, and the default [`Button`](#button) mode is now `filled`. Add `mode="text"` to each button. At the default `small` size, the buttons are **40dp** tall, the Material Design 3 size for dialog actions. The `compact` text buttons in 5.x were **38dp** tall. For a more compact look, also add `size="extra-small"`, which is **32dp** tall:

```tsx
// Before (v5)
<Dialog.Actions>
  <Button onPress={hide}>Done</Button>
</Dialog.Actions>

// After (v6)
<Dialog
  actions={[
    <Button key="done" mode="text" onPress={hide}>
      Done
    </Button>,
  ]}
/>
```

The actions row takes no `style`, so a `style` passed to `Dialog.Actions` has no replacement. The row places the actions at its end, 8dp apart, with 24dp of padding at the sides and the bottom.

#### Scrollable content

`Dialog.ScrollArea` becomes the `scrollable` prop. The dialog renders its own `ScrollView`, so the children of your `ScrollView` move to `content`, its props to `scrollViewProps`, and the scroll area's `style` to `scrollAreaProps`:

```tsx
// Before (v5)
<Dialog visible={visible} onDismiss={hideDialog}>
  <Dialog.Title>Terms</Dialog.Title>
  <Dialog.ScrollArea style={{ paddingHorizontal: 0 }}>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 24 }}>
      <Text variant="bodyMedium">{terms}</Text>
    </ScrollView>
  </Dialog.ScrollArea>
</Dialog>

// After (v6)
<Dialog
  visible={visible}
  onDismiss={hideDialog}
  title="Terms"
  content={terms}
  scrollable
  scrollAreaProps={{ style: { paddingHorizontal: 0 } }}
  scrollViewProps={{ contentContainerStyle: { paddingHorizontal: 24 } }}
/>
```

A scroll area that held a `FlatList` or another list component has no replacement, since `scrollable` always renders a `ScrollView`.

#### Icon color and size

The icon is 24dp, in `theme.colors.secondary`. `Dialog.Icon`'s `color` and `size` have no matching props: to change them, pass a function to `icon` that renders an `Icon`:

```tsx
// Before (v5)
<Dialog.Icon icon="alert" color={colors.error} size={32} />

// After (v6)
<Dialog
  icon={() => <Icon source="alert" color={colors.error} size={32} />}
/>
```

#### Layout

- The dialog is now 280dp to 560dp wide and centered. In 5.x it took the full width of the screen less the side inset, so on tablets and the web it is now narrower.
- With an `icon`, the title is centered under it. Set `textAlign` in `titleProps.style` to align it differently.
- The dividers of the scroll area use `outlineVariant` instead of `surfaceVariant`.
- The side inset of at least 26dp is now padding on the wrapper around the dialog, not a horizontal margin on the dialog, so a `marginHorizontal` in `style` adds to it instead of replacing it.
- If your app was written for a 6.0 alpha build: the 24dp space at the top now belongs to the first part (the icon, title or content) instead of being padding on the dialog, so a `paddingTop` in `style` adds to it instead of replacing it, as in 5.x.

#### Parts outside a `Dialog`

`Dialog.Content` and `Dialog.Actions` also worked outside a `Dialog`, for example in a `Modal`. There, use a `View` with their 5.x styles instead, and add `mode="text"` to the buttons as [Dialog actions](#dialog-actions) explains:

```tsx
// Before (v5)
<Dialog.Content>
  <Text variant="bodyMedium">Delete this file?</Text>
</Dialog.Content>
<Dialog.Actions>
  <Button onPress={hide}>Cancel</Button>
  <Button onPress={remove}>Delete</Button>
</Dialog.Actions>

// After (v6)
<View style={{ paddingHorizontal: 24, paddingBottom: 24 }}>
  <Text variant="bodyMedium">Delete this file?</Text>
</View>
<View
  style={{
    flexDirection: 'row',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: 8,
    paddingHorizontal: 24,
    paddingBottom: 24,
  }}
>
  <Button mode="text" onPress={hide}>Cancel</Button>
  <Button mode="text" onPress={remove}>Delete</Button>
</View>
```

If your 5.x style set its own `gap`, drop `columnGap` from the copied style or set it to your value. On Android and iOS, `columnGap` wins over `gap`, so a `{ gap: 12 }` added after it still leaves 8dp between the buttons there. On the web the later of the two wins, so the same style gives 12.

### Menu

`Menu` and `Menu.Item` now follow the Material Design 3 menu specs. The menu background is now `theme.colors.surfaceContainerLow` by default and no longer depends on the `elevation` prop, which only controls the shadow. If you customized `theme.colors.elevation.level2` to change the menu background, customize `theme.colors.surfaceContainerLow` instead. A menu with `elevation={0}` is no longer transparent. With `DynamicLightTheme` and `DynamicDarkTheme` on Android 14 and newer, the menu now uses the system surface color. To change the background of a single menu, use the new `backgroundColor` prop, which also overrides the `vibrant` color scheme's container.

```diff
const theme = {
  ...LightTheme,
  colors: {
    ...LightTheme.colors,
-   elevation: {
-     ...LightTheme.colors.elevation,
-     level2: '#ffd8e4',
-   },
+   surfaceContainerLow: '#ffd8e4',
  },
};
```

The menu corners are 16dp instead of 4dp. Item titles use `labelLarge` instead of `bodyLarge`, and items have 4dp corners, or 12dp when `selected`. Items sit 4dp in from the menu's sides, so a menu is 8dp wider than its widest item: from 120dp to 288dp, where a 5.x menu was 128dp to 280dp. The leading and trailing icons of `Menu.Item` are 20dp instead of 24dp.

New: `Menu` takes `colorScheme` (`standard` or `vibrant`), and `Menu.Item` takes `selected`, `supportingText` and `trailingSupportingText`.

The `overlayAccessibilityLabel` prop was renamed to `dismissAccessibilityLabel`:

```diff
<Menu
  visible={visible}
  onDismiss={closeMenu}
  anchor={anchor}
- overlayAccessibilityLabel="Close"
+ dismissAccessibilityLabel="Close"
>
  <Menu.Item title="Item" />
</Menu>
```

On web, a menu now closes on the Escape key when it is pressed down, instead of when it is released. Back and Escape dismiss only the topmost overlay, so a menu opened from a `Modal` or `Dialog` closes first and leaves the modal open.

When the menu opens, screen reader focus moves to its first enabled item, and when it closes, focus returns to the anchor. This works for Paper's own buttons, such as `Button`, `IconButton` and `Appbar.Action`. For another anchor, forward its `ref` to the node that takes the press, as `Pressable` does; if that anchor contains a Paper button with its own `onPress`, focus returns to that button instead. With an `{ x, y }` anchor there is nothing to return focus to, so move it yourself in `onDismiss` if you need to. On iOS, a menu opened at an `{ x, y }` anchor doesn't move VoiceOver focus into the menu yet: focus stays where it was.

On Android, a hardware keyboard can't reach an open menu unless the app enables React Native's `enableImperativeFocus` feature flag, which is off by default: Tab and the arrow keys keep moving through the controls behind the menu. With the flag, keyboard focus moves to the first enabled item when the menu opens, and the Up and Down arrow keys move between the enabled items and skip disabled ones. Up on the first item and Down on the last item can move focus out of the menu, and the menu doesn't trap Tab.

On Android, an open menu now also keeps the back press: it calls `onDismiss`, and the screen behind no longer goes back. Previously the press reached that screen as well. Without an `onDismiss`, the menu leaves the press to whatever is underneath, so pass one to close the menu on back.

### RadioButton

`RadioButton` renders one Material 3 circular radio control on every platform. The platform-specific components and their prop types are gone. On iOS checked controls no longer render a checkmark; they use the same ring-and-dot indicator as other platforms. `RadioButton` now also forwards `TouchableRipple` props (`accessible`, `onFocus`, `onBlur`, ...). `borderless` has no effect.

The control now occupies a 48×48dp layout box instead of 36×36dp, so rows containing it may become 12dp taller. The 20dp radio indicator is unchanged. `RadioButton.Item` rows grow from 52dp to 64dp.

`RadioButton.Item` now caps its label at 1.5 times its font size by default (`labelMaxFontSizeMultiplier` is `1.5`), as `Checkbox.Item` already did. In 5.x the label followed the system font size without a cap. To keep that, pass `labelMaxFontSizeMultiplier={0}`.

#### Interaction state colors

Interaction states are now painted as a Material Design 3 state layer on every platform, so the tint follows the spec: hover & focus fill a flat 40dp layer behind the indicator with `primary` when checked and `onSurface` when not, and press inverts the two. An `error` radio stays on `error` throughout and `color`/`uncheckedColor` replace the role they already override on the ring, so custom radio no longer picks up `primary` halo. The platform ripple is turned off to make room for it: like `Checkbox`, `RadioButton` always paints its own press and ignores `rippleColor`, `background` and `underlayColor`. Setting `rippleEffectEnabled: false` on the `settings` prop of `PaperProvider` still turns off the pressed state layer.

| v5                                               | v6                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------ |
| `RadioButton.Android`, `RadioButton.IOS`         | `RadioButton`                                                            |
| `RadioButtonAndroidProps`, `RadioButtonIOSProps` | `RadioButtonProps`                                                       |
| `RadioButton.Item` `mode="android" \| "ios"`     | `mode` removed; `RadioButton.Item` always renders `RadioButton`          |
| n/a                                              | new `error` (uses `theme.colors.error`) and `style` (touch-target style) |

```diff
- <RadioButton.IOS value="first" status="checked" onPress={select} />
+ <RadioButton value="first" status="checked" onPress={select} />
```

### Searchbar

The `Searchbar` modes use the latest Material 3 terminology in Paper 6.x:

- **`mode="bar"`** → **`mode="contained"`**
- **`mode="view"`** → **`mode="divided"`**

```tsx
// Before (v5)
<Searchbar mode="bar" value={query} onChangeText={setQuery} />
<Searchbar mode="view" value={query} onChangeText={setQuery} />

// After (v6)
<Searchbar mode="contained" value={query} onChangeText={setQuery} />
<Searchbar mode="divided" value={query} onChangeText={setQuery} />
```

Material 3 Expressive doesn't recommend the `divided` style, so prefer
`contained` for new screens.

The input and placeholder colors were swapped. The input text now uses
`onSurface` and the placeholder uses `onSurfaceVariant`, as Material 3 specifies.
The leading icon also changed from `onSurfaceVariant` to `onSurface`. To keep
the 5.x colors, pass them through `inputStyle`, `placeholderTextColor` and
`iconColor`:

```tsx
<Searchbar
  value={query}
  onChangeText={setQuery}
  inputStyle={{ color: colors.onSurfaceVariant }}
  placeholderTextColor={colors.onSurface}
  iconColor={colors.onSurfaceVariant}
/>
```

`iconColor` now tints only the leading icon. The clear icon follows
`trailingIconColor`, so pass that as well to keep a custom 5.x tint on it.

The default `contained` mode adds 24dp horizontal margins and animates them to
12dp while focused. To keep a full-width Searchbar, provide a margin for that
axis; it replaces the built-in margin and disables the focus animation:

```tsx
<Searchbar
  value={query}
  onChangeText={setQuery}
  style={{ marginHorizontal: 0 }}
/>
```

Only a margin naming that axis - `marginHorizontal`, `marginInline`,
`marginStart`, `marginEnd`, `marginInlineStart`, `marginInlineEnd`,
`marginLeft` or `marginRight` - replaces the animated one. The `margin`
shorthand is less specific, so the horizontal margins keep animating around it.
Use `marginVertical` when you only need vertical spacing and want to keep the
animated horizontal margins.

The misspelled `traileringIcon` props have been renamed:

- **`traileringIcon`** → **`trailingIcon`**
- **`traileringIconColor`** → **`trailingIconColor`**
- **`traileringIconAccessibilityLabel`** → **`trailingIconAccessibilityLabel`**
- **`onTraileringIconPress`** → **`onTrailingIconPress`**

```diff
<Searchbar
- traileringIcon="microphone"
- traileringIconColor={colors.onSurfaceVariant}
- traileringIconAccessibilityLabel="microphone button"
- onTraileringIconPress={onMicrophonePress}
+ trailingIcon="microphone"
+ trailingIconColor={colors.onSurfaceVariant}
+ trailingIconAccessibilityLabel="microphone button"
+ onTrailingIconPress={onMicrophonePress}
/>
```

### Snackbar

The message is passed via the `message` prop instead of `children`:

```diff
<Snackbar
  visible={visible}
  onDismiss={onDismiss}
+ message="Changes saved"
  action={{ label: 'Undo', onPress: () => {} }}
->
-  Changes saved
-</Snackbar>
+/>
```

Passing arbitrary nodes as the message is no longer supported, so compose the
message as a string. The `contentStyle` prop was renamed to `messageStyle`, and
it styles the message text rather than a wrapper around arbitrary children.

The message shows at most two lines. Longer text, which used to wrap onto as
many lines as it needed, is now truncated, so keep the message short.

The `action` prop no longer accepts every `Button` prop. Only `label`,
`onPress`, `'aria-label'`, `testID` and `style` are used, and other keys,
such as `labelStyle`, `numberOfLines`, `accessibilityLabel` or `hitSlop`, are
ignored. As with the other [accessibility props](#accessibility-props), the
action's label for screen readers is now `'aria-label'`. The action button's
own horizontal margins were replaced by the MD3 layout, so a `style` that
compensated for them may need to be removed.

```diff
<Snackbar
  visible={visible}
  onDismiss={onDismiss}
  message="Changes saved"
  action={{
    label: 'Undo',
    onPress: () => {},
-   accessibilityLabel: 'Undo deleting the item',
+   'aria-label': 'Undo deleting the item',
-   labelStyle: { fontWeight: 'bold' },
-   compact: true,
  }}
/>
```

The default `elevation` changed from `2` to `3`. Pass `elevation={2}` to keep
the previous shadow.

The Snackbar now renders in a `Portal` on its own, so it overlays all other
content, and you no longer need to wrap it in a `Portal`. It needs a
`Portal.Host`, which `PaperProvider` already provides, and it's pinned to the
bottom of the Portal host rather than of its parent. Set `portal={false}` to
keep it inside the parent instead, for example when the Snackbar should appear
above a React Native `Modal`, or on iOS in a React Navigation screen with
`presentation: 'modal'`. Both sit above the root Portal host.

```diff
-<Portal>
-  <Snackbar visible={visible} onDismiss={onDismiss} message="Changes saved" />
-</Portal>
+<Snackbar visible={visible} onDismiss={onDismiss} message="Changes saved" />
```

Pinned to the bottom of the Portal host, the Snackbar covers a bottom tab bar.
Lift it above the tab bar with `wrapperStyle`, or pass `portal={false}` to
render it inside the screen. The wrapper pads the bottom by the safe area
inset, which a tab bar's height already includes:

```tsx
<Snackbar
  visible={visible}
  onDismiss={onDismiss}
  message="Changes saved"
  wrapperStyle={{ bottom: tabBarHeight, paddingBottom: 0 }}
/>
```

The bar is at most 600dp wide and is centered on wide windows. The 8dp gap
to the screen edges is now the padding of the wrapper, so a horizontal margin
in `style` no longer has any effect. Change the gap with `wrapperStyle`
instead. The wrapper's padding also holds the safe area insets, so add them
back if the window has any:

```diff
<Snackbar
  visible={visible}
  onDismiss={onDismiss}
  message="Changes saved"
- style={{ marginHorizontal: 16 }}
+ wrapperStyle={{ paddingHorizontal: 16 }}
/>
```

### Divider

| v5          | v6                                         |
| ----------- | ------------------------------------------ |
| `leftInset` | `startInset`                               |
| `bold`      | removed, dividers are 1dp thick by default |
| -           | `orientation="vertical"`                   |

#### Thickness

Dividers are 1dp thick now, which is what the Material Design 3 spec asks for. In v5 the default was `StyleSheet.hairlineWidth`, thinner than 1dp on most screens, and `bold` was the only way to get a full 1dp line. The `bold` prop is gone.

```diff
- <Divider bold />
+ <Divider />
```

If you want the hairline back, set it in `style`:

```diff
- <Divider />
+ <Divider style={{ height: StyleSheet.hairlineWidth }} />
```

On a vertical divider, set `width` instead:

```tsx
<Divider orientation="vertical" style={{ width: StyleSheet.hairlineWidth }} />
```

#### Inset

`leftInset` set `marginLeft`, so in RTL the inset stayed on the left instead of moving to the leading edge. Use `startInset` instead. It insets the leading edge and follows the writing direction.

```diff
- <Divider leftInset />
+ <Divider startInset />
```

`horizontalInset` still insets both edges by 16dp. Both insets are now `marginStart` and `marginEnd`, so to change one, set `marginStart` or `marginEnd` in `style`. On Android and iOS, a `marginLeft`, `marginRight` or `marginHorizontal` in `style` no longer overrides an inset, because the start and end margins take precedence there.

```diff
- <Divider horizontalInset style={{ marginLeft: 72 }} />
+ <Divider horizontalInset style={{ marginStart: 72 }} />
```

#### Orientation

Dividers can be vertical now. A vertical divider is 1dp wide and stretches to the height of its parent, so the parent has to lay its children out in a row.

```tsx
<View style={{ flexDirection: 'row' }}>
  <Text>Lemon</Text>
  <Divider orientation="vertical" />
  <Text>Mango</Text>
</View>
```

`startInset` and `horizontalInset` apply to horizontal dividers only. To space a vertical divider, use `style`:

```tsx
<Divider orientation="vertical" style={{ marginVertical: 16 }} />
```

#### Accessibility

Dividers are decorative, so screen readers skip them and they stay out of the focus order. If a divider means something on its own, opt back in:

```diff
- <Divider />
+ <Divider accessible aria-hidden={false} role="separator" />
```

This also affects tests: `aria-hidden` excludes the divider from `getByTestId` and similar queries by default. Pass `{ includeHiddenElements: true }` to the query, or opt the divider into the accessibility tree as shown above.

```diff
- getByTestId('divider')
+ getByTestId('divider', { includeHiddenElements: true })
```

### TouchableRipple

`borderless` has no effect on web. The web ripple is always clipped to the touchable's shape, including when `centered` is set, and the touchable no longer clips its own content. A child that needs a clipped or rounded shape should carry that shape itself.

`hitSlop` now works on web: the touchable renders an invisible target that extends past its bounds. An ancestor with `overflow: 'hidden'` or a scroll view clips it, as on Android.

`TouchableRipple` draws the keyboard focus ring and takes a new `focusRing` prop. See [Focus indicator](#focus-indicator).

`rippleColor` is now the base color of the ripple, and `TouchableRipple` applies the Material Design 3 pressed opacity (0.10) on top of it: as the ripple's `alpha` on Android, on the highlight on iOS, and in the color on web, where the hover layer takes the hover opacity (0.08). The opacity multiplies the color's own alpha, so a translucent color you passed in 5.x now draws much fainter. Pass the opaque color instead:

```diff
-<TouchableRipple rippleColor="rgba(0, 0, 0, .32)" onPress={onPress}>
+<TouchableRipple rippleColor="rgb(0, 0, 0)" onPress={onPress}>
```

The default ripple color is `theme.colors.onSurface`. The opacity also fills in the `alpha` of a `background` whose `color` is set and that sets no `alpha` of its own. An `underlayColor` is drawn on iOS as it is, without the opacity. On Android with React Native 0.85 or older, which ignore the ripple's `alpha`, the opacity goes into the color, and a color that can't take it, such as a `PlatformColor`, is swapped for the `onSurface` of `LightTheme` or `DarkTheme`.

`rippleColor` can't make the pressed layer stronger than the Material Design 3 opacity, since the opacity multiplies its alpha. To keep a 5.x ripple that was stronger, pass an `underlayColor` for iOS, which is drawn as it is, and a `background` with its own `alpha` for Android: the opacity only fills in an `alpha` that the `background` doesn't set. On React Native 0.85 or older, that `alpha` goes into the color instead. The `background` replaces the ripple that `TouchableRipple` builds from its props, so set `borderless` and `foreground` in it if you need them. On web, which uses only `rippleColor`, there is no way to make the pressed layer stronger.

```diff
-<TouchableRipple rippleColor="rgba(203, 218, 241, 0.3)" onPress={onPress}>
+<TouchableRipple
+  rippleColor="rgb(203, 218, 241)"
+  underlayColor="rgba(203, 218, 241, 0.3)"
+  background={{ color: 'rgb(203, 218, 241)', alpha: 0.3 }}
+  onPress={onPress}
+>
```

On web, the hover layer is now a CSS background image. It paints on top of a `backgroundColor` that you set through `style`. While the touchable is hovered, it replaces a `backgroundImage`, such as a gradient, that you set through `style`. The hover layer no longer fades in and out. It shows and hides at once, as in Material Web.

### Drawer

The `Drawer` API is unchanged in Paper 6.x, except that `Drawer.Item` and `Drawer.CollapsedItem` take `aria-label` instead of `accessibilityLabel`. Both still accept `accessibilityLabel`, since they take React Native's view props, but it labels their outer view instead of the destination, as [Accessibility props](#accessibility-props) explains. No other props were renamed, removed, or given new defaults. `Drawer.Item`, `Drawer.CollapsedItem` and `Drawer.Section` were realigned with the current Material Design 3 navigation drawer spec, so their appearance changes:

- **Trailing padding.** `Drawer.Item` reserved 36dp between the drawer edge and its content on the trailing side, and 28dp on the leading side. Both are now 28dp, as the spec requires. The active indicator keeps its size. The label and the `right` content get 8dp more room.
- **Active label weight.** The label of an active `Drawer.Item` now uses the prominent `labelLargeEmphasized` weight (700). Inactive labels are unchanged at 500.
- **Indicator shape.** The active indicator of `Drawer.Item` is always a full pill. In 5.x its corner was 7 times `roundness`, and in the 6.0 alphas it read `theme.shapes.corner.extraLarge`, so a custom corner no longer changes it. With the default theme it looks the same.
- **Section divider colour.** `Drawer.Section` drew its divider in a fixed grey that ignored the theme and was wrong in dark mode. It now uses `theme.colors.outlineVariant`, like every other `Divider`.
- **Focus indicator.** `Drawer.Item` and `Drawer.CollapsedItem` gain a keyboard focus ring in `theme.colors.secondary`. It appears only on keyboard focus, not on press.
- **Disabled state.** Disabled `Drawer.Item` and `Drawer.CollapsedItem` destinations are now dimmed to 38% opacity. In 5.x they looked the same as enabled ones.
- **Active destination on web.** On web, the active `Drawer.Item` or `Drawer.CollapsedItem` is marked with `aria-current="page"` instead of `aria-selected`, which isn't valid on a button. iOS and Android still use `aria-selected`.

If you were pixel-matching a drawer against Paper 5.x, the first two points are the ones that will shift your layout.

### TextInput

The Paper 6.x `TextInput` is a complete rewrite with a new API. Import the component the same way, but note that the props and behavior have changed significantly.

#### Types

```tsx
import { TextInput, type TextInputProps } from 'react-native-paper';
```

#### Variant

- **`mode="flat"`** → **`variant="filled"`**
- **`mode="outlined"`** → **`variant="outlined"`**

```tsx
// Before (v5)
<TextInput mode="flat" label="Filled" />
<TextInput mode="outlined" label="Outlined" />

// After (v6)
<TextInput variant="filled" label="Filled" />
<TextInput variant="outlined" label="Outlined" />
```

#### Adornments

- **`left` / `right`** → **`startAccessory` / `endAccessory`**
- **`TextInput.Affix`** → **`prefix` / `suffix`**, or **`TextInput.Icon`**, or **`startAccessory` / `endAccessory`**

`startAccessory` and `endAccessory` follow the writing direction. In RTL, `startAccessory` sits on the right on every platform, while v5's `left` stayed on the left on web.

To keep an accessory in a helper outside the JSX, type its props with `TextInputAccessoryProps`, which the package exports:

```tsx
import { TextInput, type TextInputAccessoryProps } from 'react-native-paper';

const renderSearchButton = (props: TextInputAccessoryProps) => (
  <TextInput.Icon {...props} icon="magnify" />
);

<TextInput label="Search" endAccessory={renderSearchButton} />;
```

```tsx
// Before (v5)
<TextInput
  left={<TextInput.Icon icon="email" />}
  right={<TextInput.Affix text={`${value.length}/80`} />}
/>

// After (v6)
<TextInput
  startAccessory={(p) => <TextInput.Icon {...p} icon="email" />}
  endAccessory={(p) => <CustomComponent {...p} />}
  maxLength={100}
  prefix="$"
  suffix="/100"
  counter
/>
```

`TextInput.Icon` without a press handler is decorative: it is hidden from
assistive technology and is not a keyboard focus stop. An icon with `onPress`,
`onLongPress`, `onPressIn` or `onPressOut` requires an `aria-label` or
`accessibilityLabel` that names its action, and warns in development without
one:

```tsx
const [value, setValue] = React.useState('');

// Before (v5)
<TextInput
  label="Search"
  value={value}
  onChangeText={setValue}
  left={<TextInput.Icon icon="magnify" />}
  right={<TextInput.Icon icon="close" onPress={() => setValue('')} />}
/>

// After (v6)
<TextInput
  label="Search"
  value={value}
  onChangeText={setValue}
  startAccessory={(props) => <TextInput.Icon {...props} icon="magnify" />}
  endAccessory={(props) => (
    <TextInput.Icon
      {...props}
      icon="close"
      aria-label="Clear search"
      onPress={() => setValue('')}
    />
  )}
/>
```

#### Icon size

`TextInput.Icon`'s `size` is renamed `iconSize`, as on `IconButton`, where `size` is now a named container scale.

```tsx
// Before (v5)
<TextInput right={<TextInput.Icon icon="magnify" size={20} />} />

// After (v6)
<TextInput
  endAccessory={(props) => (
    <TextInput.Icon {...props} icon="magnify" iconSize={20} />
  )}
/>
```

#### Label and supporting text

- **`label: React.Element | string`** → **`string`**
- **`HelperText`** was removed; use **`supportingText`**.

```tsx
// Before (v5)
<>
  <TextInput
    label="Email"
    error={hasError}
    disabled={isDisabled}
  />
  <HelperText type="error" visible={hasError}>
    Enter a valid email
  </HelperText>
</>

// After (v6)
<TextInput
  label="Email"
  error={hasError}
  disabled={isDisabled}
  supportingText={hasError ? 'Enter a valid email' : undefined}
/>
```

`HelperText`'s `type` moves to the field. `type="error"` becomes `error` on the `TextInput`, which also draws the error outline and icon and announces the message. `type="info"` becomes `supportingText` alone.

`supportingText` has no `visible` prop: it shows whenever you pass it, whatever `error` is, so pass the message only while it applies. The field then grows by a line when the message appears, where a hidden 5.x `HelperText` kept its height. An empty string doesn't keep that line either.

A `HelperText` that isn't tied to one input, such as an error under a group of inputs, has no `supportingText` to move to. Render a `Text` in the theme's error color instead:

```tsx
import { Text, useTheme } from 'react-native-paper';

const GroupError = ({ visible }: { visible: boolean }) => {
  const { colors } = useTheme();

  if (!visible) {
    return null;
  }

  return (
    <Text variant="bodySmall" style={{ color: colors.error }}>
      Enter at least one phone number
    </Text>
  );
};
```

Supporting text, the character counter, `prefix` and `suffix` describe the field
instead of becoming part of its accessible name, and the prefix and suffix are
no longer read as separate text. On web, the input references them with
`aria-describedby` (the prefix and suffix while they are shown), and IDs you
pass in `aria-describedby` are kept. On Android and iOS, they are only exposed
through `accessibilityHint`, alongside any hint you pass, and the visible text
is hidden from assistive technology, so tests that find these texts with
`getByText` need `{ includeHiddenElements: true }`. Users who turn hints off,
for example with the VoiceOver Speak Hints setting, do not hear them. The
placeholder of an empty field with a label stays blank until the label floats,
so it describes the field as well: on web until the input shows it, and on
Android and iOS in the hint. The input no longer sets `aria-valuenow` and
`aria-valuemax` when the counter reaches `maxLength`.

When no label or explicit accessible name is supplied, the placeholder names the
field, including after text is entered. A disabled field always exposes its
disabled state, even when `aria-disabled={false}` is supplied. It is also always
read-only, even with `readOnly={false}`, which in 5.x left a disabled field
editable.

On web, error supporting text uses `role="alert"`. On Android and iOS, a new or
changed error message is announced through `AccessibilityInfo` once it has
stayed the same for a second, so a message that changes on every keystroke is
announced once it stops changing. An error that is already shown when the field
mounts is not announced there. On web, explicit `aria-invalid` values are kept;
when omitted, validity is derived from `error` and the character counter. Custom
input renderers should forward the accessibility props they receive.

The filled indicator uses `onSurfaceVariant` and the outlined border uses
`outline` at rest. On web, both change to `onSurface` on hover, and an invalid
field changes from `error` to `onErrorContainer`. Focus takes precedence over
hover and uses `primary`, or `error` for an invalid field. A disabled field uses
the disabled colors even when `error` is set. On web it keeps `aria-invalid`; on
Android and iOS the error text stays in its hint.

With `error` and no `endAccessory`, the field draws an `alert-circle` icon in
the error color at its end, which takes room from the input. 5.x drew no icon
there. Any `endAccessory` replaces it, even one that renders nothing.

If your app was written for a 6.0 alpha build: the input text, prefix and suffix
of a disabled field were dimmed twice there. They are now dimmed once, to 38%
opacity as in 5.x, so they are more visible than in the alpha builds.

#### Removed props

No direct `TextInput` equivalents for:

- **`dense`**, **`contentStyle`**, **`underlineStyle`**, **`outlineStyle`**
- **`underlineColor`**, **`activeUnderlineColor`**, **`outlineColor`**, **`activeOutlineColor`**, **`textColor`**

Use **`style`** on the inner input and the **`theme`** for colors.

```tsx
// Before (v5)
<TextInput
  dense
  contentStyle={{
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
  }}
  outlineStyle={{
    borderRadius: 12,
    borderWidth: 2,
  }}
  outlineColor="#79747E"
  activeOutlineColor="#6750A4"
  textColor="#1C1B1F"
  style={{ fontSize: 16 }}
/>
```

```tsx
import { LightTheme, TextInput } from 'react-native-paper';

const theme = {
  ...LightTheme,
  colors: {
    ...LightTheme.colors,
    outline: '#79747E',
    primary: '#6750A4',
  },
};

// After (v6)
<TextInput theme={theme} style={{ fontSize: 16, color: '#1C1B1F' }} />;
```

#### Layout styles

In 5.x, `TextInput` applied `height` and the text styles to the input, and the rest of `style`, such as `width`, `margin*`, `alignSelf` and `flex`, to the field around it. In 6.x the whole `style` goes to the input inside the field, and there is no prop for the field's style. So `width` sizes the input instead of the field, and `marginBottom` adds space inside the field instead of below it. `height` sets the height of the input: the field grows to fit a taller input, but it is never shorter than 56dp. Move the layout styles to a `View` around the `TextInput`:

```tsx
// Before (v5)
<TextInput label="Email" style={{ width: 250, marginBottom: 16 }} />

// After (v6)
<View style={{ width: 250, marginBottom: 16 }}>
  <TextInput label="Email" />
</View>
```

Keep `height` off that `View`: it doesn't resize the field, so a field taller than the `View` spills over the content below it, supporting text included. On the input, a 5.x `height` makes the field taller than in 5.x, because the field adds padding around the input: 8dp above, and 8dp below an `outlined` input or 11dp below a `filled` one. So `height: 60` makes a 76dp outlined field or a 79dp filled one. Drop the `height` to get the default 56dp field, or set the input's `height` to the field height less that padding, e.g. `height: 44` for a 60dp outlined field:

```diff
-<TextInput mode="outlined" label="Email" style={{ height: 60 }} />
+<TextInput variant="outlined" label="Email" style={{ height: 44 }} />
```

The 8dp padding and the 56dp minimum grow with the system font size, and a `height` you set on the input doesn't, so at a larger font size the field can end up taller than the height you aimed for.

`minHeight` and `maxHeight` go on the input in `style` too, and the field adds the same padding to them. On Android and iOS a `multiline` field grows with its text up to `maxHeight` and then scrolls, as in 5.x. On the web it keeps its height and scrolls.

### Button

`Button` is modernized to Material Design 3 Expressive. The button modes were
renamed, the default mode changed, and a size and shape scale were added.

#### Mode

- **`mode="contained"`** → **`mode="filled"`**
- **`mode="contained-tonal"`** → **`mode="tonal"`**

```tsx
// Before (v5)
<Button mode="contained">Save</Button>
<Button mode="contained-tonal">Save</Button>

// After (v6)
<Button mode="filled">Save</Button>
<Button mode="tonal">Save</Button>
```

#### Default mode

The default is now **`filled`**, not `text`, matching the MD3 emphasis
hierarchy. Pass `mode="text"` to keep the old look.

```tsx
// Before (v5) - rendered as a text button
<Button>Cancel</Button>

// After (v6) - same appearance
<Button mode="text">Cancel</Button>
```

#### Size and shape

New `size` and `shape` props. `size` defaults to `small`, which keeps the
**40dp** height of the only size 5.x had. Its horizontal padding is different,
see the appearance changes below.

```tsx
<Button size="extra-small">XS</Button>
<Button size="large" shape="square">Large, square</Button>
```

The container now also morphs its corner while pressed. Pass
`animateShape={false}` to opt out.

`style` goes to the container, so a `height` there doesn't resize the button.
With `style={{ height: 56 }}`, the container is 56dp tall, but the label, the
ripple and the pressable area keep the 40dp of the `small` size at its top, the
bottom of the container doesn't respond to presses, and the corner stays 20dp
instead of a full pill. Pick a `size` instead: `extra-small` is **32dp** tall,
`small` **40dp**, `medium` **56dp**, `large` **96dp** and `extra-large`
**136dp**. A larger size also has more padding and a larger label and icon.

```diff
-<Button style={{ height: 56 }}>Save</Button>
+<Button size="medium">Save</Button>
```

#### Toggle

`selected` turns a button into a toggle. Leave it **undefined** to make it
a plain button. It is ignored on `mode="text"`, which MD3 gives no toggle.

```tsx
<Button mode="filled" selected={isOn} onPress={toggle}>
  Bold
</Button>
```

#### Removed props

- **`color`**, deprecated in 5.x → `buttonColor` for the container of a `filled`, `tonal` or `elevated` button, and `textColor` for the label of a `text` or `outlined` one.
- **`uppercase`** → `labelStyle={{ textTransform: 'uppercase' }}`.
- **`compact`** → `size="extra-small"`. This also changes the height:
  `extra-small` is **32dp** tall, while `compact` only reduced the horizontal
  margins and the min width, and kept the height: **40dp**, or **38dp** for
  `text` buttons.
- **`contentStyle={{ flexDirection: 'row-reverse' }}`** → `iconPosition="trailing"`.
- **`rippleColor`** is removed, with no replacement. The ripple uses the label
  color at the pressed-state opacity.
- **`background`** is removed, with no replacement. It configured the Android
  ripple, which now uses the label color at the pressed-state opacity, as on
  iOS and the web.

```tsx
// Before (v5)
<Button uppercase compact contentStyle={{ flexDirection: 'row-reverse' }} icon="chevron-right">
  Next
</Button>

// After (v6)
<Button
  size="extra-small"
  iconPosition="trailing"
  icon="chevron-right"
  labelStyle={{ textTransform: 'uppercase' }}
>
  Next
</Button>
```

#### Deprecated props

The `dark` prop of `Button` is deprecated and will be removed in 7.0. It sets
the label to black or white, not to a Material Design 3 color role. Pass the
label color as `textColor` instead.

```diff
-<Button buttonColor="#1B1B1F" dark>
+<Button buttonColor="#1B1B1F" textColor="white">
  Save
</Button>
```

#### Style

`Button` renders on `Surface`, so its `style` follows the same rules:

- **Border radius** is no longer set through `style`. Use `shape`, or override
  the corner token that the size maps to. `round` is the full pill; `square`
  reads `corner.medium` at `extra-small` and `small`; `corner.large` at
  `medium`; and `corner.extraLarge` at `large` and `extra-large`.
- **Background color** is no longer set through `style`. Use `buttonColor`.
- **Border color and width** are no longer set through `style`. An inner view
  draws the outline, so `borderColor` in `style` does not recolor it, and
  `borderWidth` adds a second border around it. To recolor the outline,
  override `theme.colors.outlineVariant`. Its width follows `size`: **1dp**
  up to `medium`, **2dp** at `large` and **3dp** at `extra-large`. No prop or
  theme value changes it, so drop `borderWidth`.
- **Animated styles** must come from Reanimated. A React Native
  `Animated.Value` in `style` is not applied.

```tsx
// Before (v5)
<Button style={{ borderRadius: 8, backgroundColor: 'red' }}>
  Press me
</Button>

// After (v6)
<Button
  shape="square"
  theme={{ shapes: { corner: { medium: 8 } } }}
  buttonColor="red"
>
  Press me
</Button>
```

#### Content style

The content takes `minHeight`, `paddingStart` and `paddingEnd` from `size`.
To change them in `contentStyle`, set these same properties. On Android and
iOS, `padding`, `paddingHorizontal`, `paddingLeft` and `paddingRight` do not
override them, and on the web `paddingHorizontal` doesn't either. A `height`
below `minHeight` has no effect.

```tsx
// Before (v5)
<Button contentStyle={{ height: 36, paddingHorizontal: 8 }}>Press me</Button>

// After (v6)
<Button contentStyle={{ minHeight: 36, paddingStart: 8, paddingEnd: 8 }}>
  Press me
</Button>
```

#### Label style

- `labelStyle={{ fontSize }}` no longer changes the icon size. The icon follows
  `size`; use the `iconSize` prop to change the size of the icon and the
  loading indicator.
- `labelStyle={{ color }}` no longer changes the color of the icon and the
  loading indicator. Use the `textColor` prop instead.

#### Appearance changes

These need no code change, but the rendering differs:

- The `outlined` label and icon use **`onSurfaceVariant`** instead of
  `primary`.
- The `outlined` outline uses **`outlineVariant`** instead of `outline`, and
  keeps it when disabled instead of switching to `surfaceDisabled`. A theme
  that set `colors.outline` to restyle outlined buttons sets `outlineVariant`
  now.
- `Banner` actions are `text` buttons instead of `compact` ones, so they are
  wider: **16dp** of horizontal padding at the default `small` size instead of
  **8dp**, and a **64dp** minimum width.
- The default icon size is **20dp**, up from **18dp**.
- The resting corner is the full pill radius instead of a fixed **20dp**.
- At the default `small` size, the horizontal padding is **16dp** for every
  mode. In 5.x, the label margins were **24dp** for `filled`, `tonal`,
  `elevated` and `outlined`, and **12dp** for `text` (**16dp** with an icon).
  Existing buttons change width.
- An `elevated` button stays at elevation level **1** while pressed. In 5.x it
  rose to level **2**.

### DataTable

The Paper 6.x `DataTable` adds table semantics. The structure it produces and the accessible names it exposes have both changed. Existing tables should still be working.

#### Touch handling

Rows, cells and titles with no touch handler render a plain `View` instead of a disabled touchable

```tsx
// Before (v5): announced as a disabled control
<DataTable.Row>
  <DataTable.Cell>{item.name}</DataTable.Cell>
</DataTable.Row>

// After (v6): pass a handler if the row is meant to be pressable
<DataTable.Row onPress={() => select(item)}>
  <DataTable.Cell>{item.name}</DataTable.Cell>
</DataTable.Row>
```

On the web, a pressable row is clickable but is no longer a Tab stop, because a table row cannot also be a button. **A row whose only action is `onPress`, with no control in any of its cells, can't be reached by keyboard on the web anymore.** Check every `DataTable.Row` with `onPress`, such as a row that opens a details screen. Put a control in a cell so keyboard and screen reader users can reach the action:

```tsx
<DataTable.Row onPress={() => toggle(item)}>
  <DataTable.Cell column="selected">
    <Checkbox
      status={selected ? 'checked' : 'unchecked'}
      onPress={() => toggle(item)}
      aria-label={`Select ${item.name}`}
    />
  </DataTable.Cell>
  <DataTable.Cell column="name">{item.name}</DataTable.Cell>
</DataTable.Row>
```

For a row that opens a details screen, a button in a cell can do the same as the row:

```tsx
<DataTable.Row onPress={() => open(item)}>
  <DataTable.Cell column="name">
    <Button mode="text" size="small" onPress={() => open(item)}>
      {item.name}
    </Button>
  </DataTable.Cell>
</DataTable.Row>
```

Don't make the row itself a Tab stop with `tabIndex={0}`: Enter presses it but Space doesn't, and screen readers announce it as a row, not as something to press. In development, a pressable row with nothing to Tab to logs a warning on the web, once per app.

#### Screen reader announcements

- new `rowCount` on the table and `index` on each row give the row positions. On a page of a larger set, `index` counts from the start of the whole set
- new `hasHeader` defaults to `true`. Pass `hasHeader={false}` for a table without a `DataTable.Header`, or every row position on the web is one too high
- on iOS and Android, a cell is announced with the title of its column, matched by `column`
- on iOS and Android, a row with `onPress` whose cells hold only text is one element with the `button` role, so screen readers announce it as one button. Its name is each cell's column title and text, then its position, such as `Dessert, Frozen yogurt, Calories, 159, row 3 of 6`. In 5.x it had no role. Tests that find elements with `getByRole('button')` now match these rows too
- `nativeFocusMode="cell"` gives one stop per cell instead of one per row
- a row with content outside any `DataTable.Cell`, including next to a cell in a fragment, gives one stop per cell, so that content stays reachable. A cell rendered by a component of your own still counts as a cell, so such a component should render nothing but cells
- a cell or title holding elements, including an array from `map`, renders them as written and is never folded into a row's label
- `accessible={false}` on a row opts that row out
- on iOS and Android, a row read as one item hides its cells from assistive technology, so React Native Testing Library queries such as `getByText` no longer find the text in them. Query the row by its role and name, or pass `{ includeHiddenElements: true }`
- the composed name of a row or cell is set as `aria-label`, which takes precedence over `accessibilityLabel`. Pass `aria-label` to replace it
- the table's `aria-label` names it on the web only, since iOS and Android have no table role
- `formatRowPosition` replaces the wording, or removes it with `null`
- the table does not count its children, so rows in a `View`, a fragment or a component of your own get the same position as inline rows

```tsx
// Before (v5)
<DataTable>
  {items.slice(from, to).map((item) => (
    <DataTable.Row key={item.key}>{/* ... */}</DataTable.Row>
  ))}
</DataTable>

// After (v6)
<DataTable aria-label="Nutrition" rowCount={items.length}>
  {items.slice(from, to).map((item, i) => (
    <DataTable.Row key={item.key} index={from + i}>
      {/* ... */}
    </DataTable.Row>
  ))}
</DataTable>
```

#### Sorting

- `sortDirection` on `DataTable.Title` is announced as part of the column's name, e.g. `Calories, sorted ascending`, and a change is announced on iOS and Android. On the web, the title exposes it as `aria-sort`
- `labels` is new, and localizes the wording, like `labels` on `DataTable.Pagination`

```tsx
<DataTable.Title
  sortDirection="ascending"
  labels={{
    ascending: 'sortowanie rosnące',
    descending: 'sortowanie malejące',
  }}
  onPress={toggleSort}
>
  Calories
</DataTable.Title>
```

#### Pagination labels

- `labels` is new, and localizes every control
- the page buttons are named with readable text instead of their icon names: `page-first` → `First page`, `chevron-left` → `Previous page`, `chevron-right` → `Next page`, `page-last` → `Last page`
- `aria-label="pagination-container"` and `aria-label="Options Select"` were removed: reach the controls by role or text, e.g. `getByRole('button', { name: 'Rows per page, 2' })`
- the placeholder names `label` and `selectPageDropdownLabel` were removed. Without `aria-label` and `selectPageDropdownAccessibilityLabel`, the `label` and `selectPageDropdownLabel` texts are read as written, so a test that found them by those placeholders should query the text instead
- without a `label`, screen readers read the page position, such as "Page 1 of 3", from `labels.pageStatus`. It isn't shown on screen
- on the web, a `DataTable.Pagination` passed directly to `DataTable` is rendered next to the table element instead of inside it. The `DataTable`'s `style`, `aria-hidden` and other view props then go to a wrapper around both, and the table element keeps `aria-label` and the other `aria-*` props. A pagination wrapped in your own component or a fragment stays inside the table, so render it after `</DataTable>` instead

```tsx
// After (v6)
<DataTable.Pagination
  labels={{
    container: 'Paginacja',
    previousPage: 'Poprzednia strona',
    nextPage: 'Następna strona',
    pageStatus: ({ page, numberOfPages }) =>
      `Strona ${page} z ${numberOfPages}`,
  }}
  /* ... */
/>
```

#### Alignment

- `numeric` is unchanged, and now also applies tabular figures
- `align` is new, accepts `'start'`, `'center'`, `'end'`

```tsx
// Before (v5): right-aligned
<DataTable.Cell numeric>{item.calories}</DataTable.Cell>

// After (v6): right-aligned, plus lined-up digits
<DataTable.Cell numeric>{item.calories}</DataTable.Cell>

// Centred, still with lined-up digits
<DataTable.Cell numeric align="center">{item.calories}</DataTable.Cell>

// Right-aligned text that is not numeric
<DataTable.Cell align="end">{item.status}</DataTable.Cell>
```

`align` defaults to `'end'` for numeric columns and `'start'` otherwise.

#### Text wrapping

- **single line, always** → single line at the default font scale, unclamped above it
- `numberOfLines` is honoured exactly at every font scale; pass `0` to never clamp

#### Column definitions

- `columns` on `DataTable` is new and optional
- `column` on a title or cell selects a column by key, and is required when the table has `columns`
- `width`, `minWidth`, `maxWidth`, `flex`, `align` and `numeric` can also be passed to a single title or cell, and override the column definition

```tsx
// Before (v5)
const styles = StyleSheet.create({ first: { flex: 2 } });

<DataTable.Title style={styles.first}>Dessert</DataTable.Title>
<DataTable.Cell style={styles.first}>{item.name}</DataTable.Cell>

// After (v6)
const columns = [
  { key: 'name', flex: 2 },
  { key: 'calories', numeric: true },
];

<DataTable columns={columns}>
  <DataTable.Header>
    <DataTable.Title column="name">Dessert</DataTable.Title>
    <DataTable.Title column="calories">Calories</DataTable.Title>
  </DataTable.Header>
  <DataTable.Row>
    <DataTable.Cell column="name">{item.name}</DataTable.Cell>
    <DataTable.Cell column="calories">{item.calories}</DataTable.Cell>
  </DataTable.Row>
</DataTable>
```

#### Fixed layout

`layout` on `DataTable` is new:

- `'fluid'` (default) shares the table's width between the columns through flex
- `'fixed'` keeps the declared column widths and lets the rows overflow, for use inside a horizontal `ScrollView`. Give every column a `width` or `minWidth`, or a warning is logged. The table does not set `width: '100%'` in this layout, so pass `style={{ width: '100%' }}` if you rely on it

```tsx
<ScrollView horizontal>
  <DataTable
    layout="fixed"
    columns={[
      { key: 'name', width: 200 },
      { key: 'calories', width: 100, numeric: true },
    ]}
  >
    {/* ... */}
  </DataTable>
</ScrollView>
```

#### Appearance

- `DataTable.Title` text has a letter spacing of 0.5, and its sort icon rotates with the `standard` easing curve instead of ease-in-out.
- `DataTable.Pagination` labels use the `bodySmall` type style: a line height of 16 and a letter spacing of 0.4.
- `DataTable.Cell` text uses the `bodyMedium` type style: a line height of 20 and a letter spacing of 0.25.
- `DataTable.Header` and `DataTable.Row` draw their bottom border with `theme.colors.outlineVariant` instead of `theme.colors.surfaceVariant`.
- `DataTable.Pagination` uses `paddingStart` and `marginEnd` instead of `paddingLeft` and `marginRight`, so it mirrors in right-to-left layouts. Override its padding through `style` with `paddingStart`, as [Logical spacing](#logical-spacing) explains.

`Avatar.Text`, `DataTable.Title`, `DataTable.Cell` and `DataTable.Pagination` now read `theme.fonts.titleMedium`, `theme.fonts.labelMedium`, `theme.fonts.bodyMedium` and `theme.fonts.bodySmall`, respectively, instead of `theme.fonts.default`. These variants use the plain font family by default. Customizing only `theme.fonts.default` no longer affects these texts; customize the corresponding variants instead. A font family applied to all variants with `configureFonts({ config: { fontFamily: 'YourFont' } })` still applies to these components.

### List

#### Size and typography

`List.Item` and `List.Accordion` now use the Material Design 3 list sizes and the typography of the theme:

- Rows are 56dp tall with one line, 72dp with two lines and, on Android and iOS, 88dp with three lines.
- On Android and iOS, a three-line row has 12dp of vertical padding instead of 8dp. On web, it keeps 8dp, because React Native Web doesn't report how many lines the description wraps to.
- The space after the trailing element is 16dp instead of 24dp.
- The title uses the `bodyLarge` font of the theme instead of `fontSize` 16. The description uses `bodyMedium` instead of `fontSize` 14.

To keep the 24dp trailing space of 5.x, set it in `style`:

```diff
-<List.Item title="Inbox" />
+<List.Item title="Inbox" style={{ paddingEnd: 24 }} />
```

#### `List.Item`

`List.Item` has new `leading` and `trailing` props. They take an element, not a render function, and `List.Icon` in them gets the icon color of the row. The `left` and `right` props of `List.Item` are deprecated and will be removed in 7.0. `List.Accordion` keeps `left` and `right`.

```diff
<List.Item
  title="Inbox"
- left={props => <List.Icon {...props} icon="inbox" />}
+ leading={<List.Icon icon="inbox" />}
/>
```

A `List.Item` with `onPress` now has the `button` role, so screen readers announce it as a button. If your tests find elements with `getByRole('button')`, these rows now match too.

`List.Item` and `List.Accordion` have a new `selected` prop. A selected row uses `secondaryContainer` for its background and `onSecondaryContainer` for its title, description and icons. Screen readers announce it as selected. On web, `aria-selected` is not valid on the `button` role, so a row with that role uses `aria-pressed` instead. If you highlighted a row with your own `style` and `titleStyle`, you can use `selected` instead:

```diff
<List.Item
  title="Inbox"
- style={{ backgroundColor: theme.colors.secondaryContainer }}
- titleStyle={{ color: theme.colors.onSecondaryContainer }}
+ selected
/>
```

A disabled `List.Item` now looks disabled. In 5.x, `disabled` only stopped presses. The title, description and the icons in `leading` and `trailing` are `onSurface`, and the row content is at 38% opacity. A selected, disabled row has an `onSurface` background at 38% opacity instead of `secondaryContainer`. `List.Accordion` has a new `disabled` prop that works the same way and also stops the accordion from expanding or collapsing.

#### `List.Accordion`

The header keeps its colors when the accordion expands. In 5.x, the title and the `left` icon turned `primary`. The header background is `surface` instead of `background`, and the chevron is `onSurface` instead of `onSurfaceVariant`. The chevron rotates instead of switching to `chevron-up`.

To keep the `primary` title of an expanded accordion, set it in `titleStyle`:

```diff
<List.Accordion
  title="Inbox"
  expanded={expanded}
  onPress={() => setExpanded(!expanded)}
+ titleStyle={expanded ? { color: theme.colors.primary } : undefined}
>
```

The content now animates its height when the accordion expands or collapses. It stays mounted until the collapse animation ends, so it unmounts later than in 5.x.

An accordion with a `left` element now indents only its `List.Item` children. Anything else you put inside keeps its own padding, so indent it yourself to line it up with the items.

```tsx
// Before (v5)
<List.Accordion title="Group" left={props => <List.Icon {...props} icon="folder" />}>
  <View>
    <Text>Custom row</Text>
  </View>
</List.Accordion>

// After (v6)
<List.Accordion title="Group" left={props => <List.Icon {...props} icon="folder" />}>
  <View style={{ paddingStart: 40 }}>
    <Text>Custom row</Text>
  </View>
</List.Accordion>
```

`theme` set on `List.Accordion` no longer reaches its children either. Pass it to the child that needs the override.

#### `List.Image`

`List.Image` with `variant="video"` now has a vertical margin, so a row with a video thumbnail is 88dp tall for one, two or three lines.

### IconButton

`IconButton` now follows the Material 3 Expressive spec. The color modes, size API, and toggle `selected` behavior have changed. `size` is now a named token, so the old numeric `size` (for example `size={24}`) isn't a size anymore. TypeScript reports it. In JavaScript, `IconButton` renders at the default `size`, `small`, and so do `Appbar.Action` and `TextInput.Icon`, which are built on it, and a development warning points to `iconSize`. The same goes for a `mode` that 6.x removed on `IconButton`: it renders as `standard`, and the warning names the mode to use instead.

#### Mode names

- **`contained`** → **`filled`**
- **`contained-tonal`** → **`tonal`**
- Unspecified mode is now **`standard`** (no container fill), which matches the previous default.

```tsx
// Before (v5)
<IconButton icon="camera" mode="contained" onPress={onPress} />
<IconButton icon="camera" mode="contained-tonal" onPress={onPress} />

// After (v6)
<IconButton icon="camera" mode="filled" onPress={onPress} />
<IconButton icon="camera" mode="tonal" onPress={onPress} />
```

The colors at rest changed too. In 5.x, a `contained` or `contained-tonal` button that wasn't `selected` drew a `surfaceVariant` container, with a `primary` icon for `contained` and an `onSurfaceVariant` icon for `contained-tonal`. Only a selected one drew `primary` with an `onPrimary` icon, or `secondaryContainer` with an `onSecondaryContainer` icon. In 6.x, `filled` and `tonal` draw those colors at rest. To keep the 5.x look, pass the 5.x colors as `containerColor` and `iconColor`:

```tsx
<IconButton
  icon="camera"
  mode="filled"
  containerColor={colors.surfaceVariant}
  iconColor={colors.primary}
  onPress={onPress}
/>
<IconButton
  icon="camera"
  mode="tonal"
  containerColor={colors.surfaceVariant}
  iconColor={colors.onSurfaceVariant}
  onPress={onPress}
/>
```

`outlined` keeps its name, but its outline uses `outlineVariant` instead of `outline`, and keeps it when disabled instead of switching to `surfaceDisabled`. A theme that set `colors.outline` to restyle outlined icon buttons sets `outlineVariant` now.

#### Size

`size` is a named scale: `'extra-small' | 'small' | 'medium' | 'large' | 'extra-large'`, the same names as `Button`. It defaults to `'small'`, which still uses a 24dp icon. Each size sets the height of the container and the default icon size, and the container is square at the default `width`:

| `size`          | Container | Icon |
| --------------- | --------- | ---- |
| `'extra-small'` | 32dp      | 20dp |
| `'small'`       | 40dp      | 24dp |
| `'medium'`      | 56dp      | 24dp |
| `'large'`       | 96dp      | 32dp |
| `'extra-large'` | 136dp     | 40dp |

To set the glyph size in dp without changing the container scale, use `iconSize`. The container keeps the size of its `size` (a square 40dp for the default), so a glyph larger than it is clipped. Pick a larger `size` instead.

```tsx
// Before (v5)
<IconButton icon="camera" size={24} onPress={onPress} />
<IconButton icon="camera" size={32} onPress={onPress} />

// After (v6)
<IconButton icon="camera" onPress={onPress} />
<IconButton icon="camera" iconSize={32} onPress={onPress} />
```

The container no longer follows the icon. In v5 it was the icon plus 8dp on each side, so `size={20}` drew a 36dp button and `size={32}` a 48dp one. Moving the number to `iconSize` keeps the glyph but puts it in the container of the named `size`, 40dp for the default, so a button you migrate this way can grow or shrink. Check rows and headers that depend on its width. For a smaller button, use `size="extra-small"` (32dp with a 20dp icon). To take the same space as before, lower the 6dp margin around the button.

```tsx
// Before (v5): a 36dp button, 48dp with its margin
<IconButton icon="star" size={20} onPress={onPress} />

// After (v6): a 32dp button, 44dp with its margin
<IconButton icon="star" size="extra-small" onPress={onPress} />

// After (v6): a 40dp button, 48dp with a 4dp margin
<IconButton icon="star" iconSize={20} style={{ margin: 4 }} onPress={onPress} />
```

To map any other 5.x number, pass it as `iconSize` and pick the `size` whose container comes closest to the 5.x button without clipping the icon. `size={80}` drew a 96dp button, so it becomes `size="large"` with `iconSize={80}`, 96dp as in 5.x:

```tsx
// Before (v5): a 96dp button
<IconButton icon="camera" size={80} onPress={onPress} />

// After (v6): a 96dp button
<IconButton icon="camera" size="large" iconSize={80} onPress={onPress} />
```

```tsx
// After (v6): named container sizes
<IconButton icon="plus" size="extra-small" onPress={onPress} />
<IconButton icon="plus" size="small" onPress={onPress} />
<IconButton icon="plus" size="medium" onPress={onPress} />
<IconButton icon="plus" size="large" onPress={onPress} />
<IconButton icon="plus" size="extra-large" onPress={onPress} />
```

#### Shape

`style.borderRadius` no longer overrides the container corner or shapes the press, hover and disabled feedback. Use `shape`: `'round'` (default) or `'square'`. Toggle-ON inverts the resting shape; press uses a shared corner for both. Arbitrary radii from `style` are not supported.

```tsx
// Before (v5)
<IconButton icon="camera" style={{ borderRadius: 0 }} onPress={onPress} />

// After (v6)
<IconButton icon="camera" shape="square" onPress={onPress} />
```

#### Touch target

An `IconButton` with a touch handler reaches the 48dp minimum target through hit slop, without changing what is drawn. This applies to `extra-small` and `small`, whose containers are smaller than 48dp. Pass `hitSlop` to override it, or `hitSlop={0}` to opt out. A disabled button, or one with no touch handler, gets no extra target.

The hit slop is worked out from the container of the named `size`, not from the size the button is laid out at. A button made smaller through `style`, such as `style={{ width: 30, height: 30 }}` on the default `small`, still gets 4dp on each side, a 38dp target, so pass its own `hitSlop`: `hitSlop={9}` for a 30dp button. An `outlined` button that isn't selected needs 1dp more, because its touchable sits inside the outline: `hitSlop={10}` for a 30dp outlined button.

#### `Appbar.Action` and `Appbar.BackAction`

`size` is no longer a numeric prop on `Appbar.Action` or `Appbar.BackAction`. They inherit `IconButton`'s named `size` (default `'small'`). Drop `size={24}`. For a custom glyph size, pass `iconSize`.

```tsx
// Before (v5)
<Appbar.Action icon="magnify" size={24} onPress={onPress} />
<Appbar.BackAction size={24} onPress={onPress} />

// After (v6)
<Appbar.Action icon="magnify" onPress={onPress} />
<Appbar.BackAction onPress={onPress} />
```

#### `containerColor` while disabled

A disabled `filled` or `tonal` button, or a disabled selected `outlined` one, takes the disabled container color, `onSurface` at 0.10 opacity, and ignores `containerColor`. As in 5.x, a disabled button doesn't keep the color passed for its container, just as `iconColor` doesn't apply either.

#### `selected={false}` uses toggle-off colors

`selected` is tri-state. Omit it for the default (non-toggle) colors. Pass `true` / `false` only for a toggle.

For `filled`, the default and toggle-on containers use `primary`. Toggle-off (`selected={false}`) uses `surfaceContainer` instead of `primary`.

```tsx
// Before (v5): selected={false} still used the default (non-toggle) colors
<IconButton icon="star-outline" mode="contained" selected={false} onPress={onPress} />

// After (v6): omit selected unless the button is a toggle
<IconButton icon="star-outline" mode="filled" onPress={onPress} />

// After (v6): explicit toggle off / on
<IconButton
  icon={isStarred ? 'star' : 'star-outline'}
  mode="filled"
  selected={isStarred}
  onPress={toggleStarred}
/>
```

Neither keeps the 5.x look, a `surfaceVariant` container with a `primary` icon: `filled` draws `primary` at rest and `surfaceContainer` when toggled off, so pass `containerColor` and `iconColor` as in [Mode names](#mode-names), on a toggle only while it is off.

For `tonal`, toggle-on draws `secondary` with an `onSecondary` icon, and toggle-off draws the default `secondaryContainer` with an `onSecondaryContainer` icon, the colors a selected 5.x `contained-tonal` button drew. So a 5.x tonal toggle that is off now looks like one that was on. To keep the 5.x colors, pass them for both states:

```tsx
<IconButton
  icon="bell"
  mode="tonal"
  selected={isOn}
  containerColor={isOn ? colors.secondaryContainer : colors.surfaceVariant}
  iconColor={isOn ? colors.onSecondaryContainer : colors.onSurfaceVariant}
  onPress={toggle}
/>
```

#### `Card.Title` `right` props

`Card.Title` still calls `right({ size: 24 })`. Do not spread those props onto `IconButton`: `size` is no longer a number. Ignore the callback argument, or pass it as `iconSize`.

```tsx
// Before (v5)
<Card.Title
  title="Card title"
  right={(props) => (
    <IconButton {...props} icon="dots-vertical" onPress={onPress} />
  )}
/>

// After (v6)
<Card.Title
  title="Card title"
  right={() => <IconButton icon="dots-vertical" onPress={onPress} />}
/>
```

```tsx
// After (v6): keep the 24dp glyph from Card.Title
<Card.Title
  title="Card title"
  right={(props) => (
    <IconButton icon="dots-vertical" iconSize={props.size} onPress={onPress} />
  )}
/>
```

### Typography components

The Material Design 2 typography components were removed. Use `Text` with the matching `variant` instead:

- **`Title`** → **`<Text variant="titleLarge">`**
- **`Headline`** → **`<Text variant="headlineSmall">`**
- **`Subheading`** → **`<Text variant="titleMedium">`**
- **`Paragraph`** → **`<Text variant="bodyMedium">`**
- **`Caption`** → **`<Text variant="bodySmall">`**

In JavaScript, the old components import as `undefined`, so the app builds but fails to render with "Element type is invalid".

```diff
-import { Caption, Title } from 'react-native-paper';
+import { Text } from 'react-native-paper';

-<Title>Inbox</Title>
-<Caption>3 new messages</Caption>
+<Text variant="titleLarge">Inbox</Text>
+<Text variant="bodySmall">3 new messages</Text>
```

### Text

A `Text` nested in another `Text` now inherits the parent's font and color, as React Native's own `Text` does. In 5.x it reset them to the theme's default font and `onSurface`, so a `Text` with a variant inside a contained `Button` lost the button's label color, and a plain `Text` inside a `Chip` lost the chip's font. A nested `Text` with a `variant` still takes that variant's font, and its own `style` still wins over the parent's. To give a nested `Text` its own color, set `color` in its `style`, or pass it a `theme`, which makes it render like a top-level `Text`.

On iOS and Android, nesting follows React Native: a `Text` inside React Native's own `Text` inherits from it as well, and a `Text` inside a `View` isn't nested, so it renders like a top-level `Text`.

On the web, a `Text` under `direction="rtl"` (on `PaperProvider` or `LocaleProvider`) now aligns right by default. In 5.x it stayed left. A `textAlign` in `style` still wins.

### ToggleButton

`ToggleButton`, `ToggleButton.Group` and `ToggleButton.Row` were removed. For an
icon-only toggle, use `IconButton` with the `selected` prop. For a set of
mutually exclusive options, use `SegmentedButtons`.

```tsx
// Before (v5)
<ToggleButton.Group value={value} onValueChange={setValue}>
  <ToggleButton icon="format-bold" value="bold" />
  <ToggleButton icon="format-italic" value="italic" />
</ToggleButton.Group>

// After (v6)
<>
  <IconButton
    icon="format-bold"
    selected={value === 'bold'}
    onPress={() => setValue('bold')}
  />
  <IconButton
    icon="format-italic"
    selected={value === 'italic'}
    onPress={() => setValue('italic')}
  />
</>
```

### FAB

`FAB` was rewritten for Material Design 3. `FAB.Group` and `AnimatedFAB` were removed: use `FAB.Menu` and `FAB.Extended` instead.

#### `variant`

The variants changed meaning. In 5.x, `primary`, `secondary` and `tertiary` painted the container role, e.g. `primaryContainer`. In 6.x they paint the role itself, e.g. `primary`, and the new `primaryContainer`, `secondaryContainer` and `tertiaryContainer` variants paint the container role. So a FAB with an explicit `variant` looks different. To keep the 5.x colors:

- **`primary`** (the 5.x default) → **`primaryContainer`** (the 6.x default)
- **`secondary`** → **`secondaryContainer`**
- **`tertiary`** → **`tertiaryContainer`**
- **`surface`** has no variant. Set `containerColor` and `contentColor` instead, e.g. to `theme.colors.surfaceContainerHigh` and `theme.colors.primary`.

A FAB without a `variant` keeps its 5.x colors.

```diff
-<FAB icon="plus" variant="secondary" onPress={onPress} />
+<FAB icon="plus" variant="secondaryContainer" onPress={onPress} />
```

If your app was written for a 6.0 alpha build, rename the `tonalPrimary`, `tonalSecondary` and `tonalTertiary` variants to `primaryContainer`, `secondaryContainer` and `tertiaryContainer`. The colors are the same. The old names have no aliases. In JavaScript a `FAB`, a `FAB.Extended` or the `FAB.Menu` trigger with one of them, or with the removed `surface`, renders with the default `primaryContainer` colors, and a development warning says what to use instead. A `FAB.Menu` gives its close button and items the colors of that default too.

```diff
-<FAB icon="plus" variant="tonalSecondary" onPress={onPress} />
+<FAB icon="plus" variant="secondaryContainer" onPress={onPress} />
```

#### `size`

- **`size="small"`** and **`small`** (40dp) were removed. The smallest FAB is now `size="default"` (56dp). In JavaScript, a `FAB`, a `FAB.Extended` or a `FAB.Menu` trigger with `size="small"` renders at the default size, and a development warning names the size to use.
- **`size="medium"`** (56dp, the 5.x default) → **`size="default"`** (the 6.x default)
- **`size="large"`** (96dp) is unchanged.

`size="medium"` still type-checks, but in 6.x it is 80dp, so a FAB with an explicit `size="medium"` grows by 24dp. `customSize` was removed.

#### Removed props

- **`label`** and **`uppercase`**: use `FAB.Extended` for a FAB with a label.
- **`color`** → **`contentColor`**. Set the background with `containerColor`, as `style` is only for positioning.
- **`mode`**: no replacement. A FAB always has its resting elevation.
- **`disabled`**: no replacement. To take the action away, hide the FAB with `visible={false}`.
- **`loading`** and **`animated`**: no replacement.
- **`rippleColor`**: see [Ripple color](#ripple-color).

TypeScript reports an error for each of them, and in JavaScript they're ignored.

```diff
-<FAB icon="pencil" label="Compose" color="white" onPress={onPress} />
+<FAB.Extended
+  icon="pencil"
+  label="Compose"
+  expanded
+  contentColor="white"
+  onPress={onPress}
+/>
```

#### `visible`

A FAB with `visible={false}` is now hidden from assistive technology (`aria-hidden`), can't be focused and takes no press. In 5.x it only stopped taking touches, so screen readers and the keyboard could still reach it. This applies to `FAB.Extended` and the `FAB.Menu` trigger too. On web, hiding a FAB that has keyboard focus moves focus back to the element that had it before, if that element is still on the page.

Tests that find a hidden FAB by its role, label or test ID stop finding it, because React Native Testing Library skips hidden elements. Pass `includeHiddenElements` to find it:

```tsx
screen.getByTestId('compose', { includeHiddenElements: true });
```

#### `FAB.Extended`

`FAB.Extended` replaces `AnimatedFAB`. `extended` is now `expanded`, and changing it animates the width and the label. `iconMode` and `animateFrom` were removed, and so were the props listed above for `FAB`. In JavaScript, `AnimatedFAB` imports as `undefined`, so the app builds but fails to render with "Element type is invalid".

```diff
-<AnimatedFAB
+<FAB.Extended
   icon="plus"
   label="Compose"
-  extended={isExtended}
+  expanded={isExtended}
   onPress={onPress}
 />
```

#### `FAB.Menu`

`FAB.Menu` replaces `FAB.Group`. It takes `expanded` and `onDismiss` instead of `open` and `onStateChange`, the main button's props move into `trigger`, and `actions` are now `items`, 2 to 6 of them. Items take `icon`, `label`, `onPress`, `aria-label` and `testID`: the color, style and size props of an action were removed, and so were `backdropColor`, `fabStyle` and the long-press props.

`FAB.Menu` has no backdrop and doesn't close on a tap outside it. It calls `onDismiss` when the user presses its close button or an item, presses Escape (web), uses the hardware back button (Android) or the screen reader escape gesture (iOS), or when the trigger is hidden while the menu is open.

```diff
-<FAB.Group
-  open={open}
-  visible
-  icon={open ? 'close' : 'plus'}
-  actions={[
-    { icon: 'email', label: 'Send', onPress: send },
-    { icon: 'bell', label: 'Remind', onPress: remind },
-  ]}
-  onStateChange={({ open }) => setOpen(open)}
-/>
+<FAB.Menu
+  expanded={open}
+  onDismiss={() => setOpen(false)}
+  trigger={{ icon: 'plus', onPress: () => setOpen(true) }}
+  items={[
+    { icon: 'email', label: 'Send', onPress: send },
+    { icon: 'bell', label: 'Remind', onPress: remind },
+  ]}
+/>
```

### Checkbox

`Checkbox` renders one Material 3 checkbox on every platform. The platform-specific components and their prop types are gone, and on iOS a checkbox now draws the box, where 5.x drew only a checkmark, and nothing at all when unchecked.

| v5                                         | v6                                                        |
| ------------------------------------------ | --------------------------------------------------------- |
| `Checkbox.Android`, `Checkbox.IOS`         | `Checkbox`                                                |
| `CheckboxAndroidProps`, `CheckboxIOSProps` | `CheckboxProps`                                           |
| `Checkbox.Item` `mode="android" \| "ios"`  | `mode` removed; `Checkbox.Item` always renders `Checkbox` |
| n/a                                        | new `error` (uses `theme.colors.error`)                   |

```diff
- <Checkbox.Android status="checked" onPress={toggle} />
+ <Checkbox status="checked" onPress={toggle} />
```

#### Interaction states

Hover, focus and press now paint a Material Design 3 state layer, a 40dp circle around the box, on every platform. Hover and focus use `primary` when the checkbox is selected and `onSurface` when it is not, a press ripples in the opposite color, and an error checkbox uses `error` throughout. `color` and `uncheckedColor` also set the matching state layer color. Keyboard focus draws a 50dp ring with a 2dp gap around the state layer.

`Checkbox` always paints its own press and ignores `rippleColor`, `background` and `underlayColor`. Setting `rippleEffectEnabled: false` on the `settings` prop of `PaperProvider` turns off the press ripple.

On web, Space now toggles a focused checkbox or `Checkbox.Item` row, as Enter already did. If your app toggles a checkbox on Space itself, remove that handling, or the checkbox toggles twice.

#### Touch target size

`Checkbox` now takes up 48dp instead of 36dp to meet the minimum touch target, so rows with a standalone checkbox can grow up to 12dp taller. In `Checkbox.Item` the whole row is the touch target, so its checkbox takes up 40dp and a one-line row is 56dp tall, 4dp taller than in 5.x.

#### Style

`Checkbox` now accepts `style` and applies it to its outer container, so layout styles such as `margin`, `position` and `transform` move the whole checkbox, focus ring included. `width` and `height` do not resize the 48dp touch target.

To keep the 36dp footprint of 5.x, use a negative margin. The touch target stays 48dp and reaches 6dp into the space around the checkbox:

```tsx
// Before (v5)
<Checkbox status="checked" onPress={onPress} aria-label="Notify me" />

// After (v6)
<Checkbox
  status="checked"
  onPress={onPress}
  aria-label="Notify me"
  style={{ margin: -6 }}
/>
```

#### Accessible name

A standalone `Checkbox` has no visible label, so it now warns in development when it has no accessible name. Pass `aria-label` or `accessibilityLabel`, or use `Checkbox.Item`, which names the whole row. On Android and web, `aria-labelledby` names it too. A checkbox hidden from assistive technology, for example with `aria-hidden`, does not warn. Hide only a checkbox without `onPress` and let another element name and toggle it: with `onPress`, a hidden checkbox can still take focus.

```diff
-<Checkbox status="checked" onPress={onPress} />
+<Checkbox status="checked" onPress={onPress} aria-label="Notify me" />
```

### Switch

`Switch` is now drawn by Paper instead of wrapping React Native's `Switch`, so iOS shows the Material Design 3 switch instead of the iOS one.

#### Removed props

`Switch` no longer takes React Native's `Switch` props, such as `trackColor`, `thumbColor`, `ios_backgroundColor` and `onChange`, or a `ref`. The `color` prop was removed too: set colors with the `theme` prop instead. The selected track uses `primary` and the selected handle uses `onPrimary`.

```diff
-<Switch value={value} onValueChange={setValue} color="tomato" />
+<Switch
+  value={value}
+  onValueChange={setValue}
+  theme={{ colors: { primary: 'tomato' } }}
+/>
```

#### Size

`Switch` draws a 52×32 track inside a 48dp tall touch target, so rows containing a switch may change height.

#### Switches without `onValueChange`

A `Switch` with no `onValueChange` used to render as an enabled, focusable control that did nothing when activated, and screen readers announced it as operable. It now renders as read-only and logs a warning. Pass `onValueChange` to make it interactive, or set `readOnly` or `disabled` to render it as a state indicator:

```tsx
// Before (v5)
<Switch value={isDarkTheme} />

// After (v6)
<Switch value={isDarkTheme} onValueChange={setIsDarkTheme} />
<Switch value={isDarkTheme} readOnly />
<Switch value={isDarkTheme} disabled />
```

A read-only switch keeps its enabled appearance and exposes its on/off state to screen readers, but it cannot be focused with a keyboard or pressed. On web it exposes `aria-readonly`. On iOS and Android it exposes a disabled accessibility state, because React Native has no read-only state for switches. Use `disabled` when you also want the disabled appearance.

This most often shows up where the switch sits inside a row that owns the press. Give the row the switch role and state, and set `aria-hidden` on the inner switch, so screen readers announce the row as one switch with its on/off state. A hidden read-only switch renders with no role and cannot take focus, so the row does not nest a second interactive control:

```diff
-<TouchableRipple onPress={toggleTheme}>
+<TouchableRipple
+  onPress={toggleTheme}
+  role="switch"
+  aria-checked={isDarkTheme}
+>
   <View style={styles.row}>
     <Text>Dark Theme</Text>
     <View pointerEvents="none">
-      <Switch value={isDarkTheme} />
+      <Switch value={isDarkTheme} readOnly aria-hidden />
     </View>
   </View>
 </TouchableRipple>
```

On web, such a row toggles with Enter but not with Space, because React Native Web only handles Space for elements with the `button` role.

#### Icon color

When selected, an icon set with `checkedIcon` uses `onPrimaryContainer`. If you set `checkedIcon` and pass a `theme` with a partial `theme.colors` override, include `onPrimaryContainer`, because omitted roles fall back to the app theme:

```tsx
import { Switch, useTheme } from 'react-native-paper';

const TertiarySwitch = ({
  value,
  onValueChange,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
}) => {
  const theme = useTheme();
  const switchTheme = {
    colors: {
      primary: theme.colors.tertiary,
      onPrimary: theme.colors.onTertiary,
      primaryContainer: theme.colors.tertiaryContainer,
      onPrimaryContainer: theme.colors.onTertiaryContainer,
    },
  };

  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      checkedIcon="check"
      theme={switchTheme}
    />
  );
};
```

### Icon

`Icon`'s `source` prop is typed as `IconSource` instead of `any`, so a value that isn't an icon name, an image source or a render function, such as a boolean or `undefined`, is now a type error. `Icon` still renders nothing for those values.

If you pass a field that can be `undefined`, such as an optional `focusedIcon` on a route in `NavigationBar`'s `renderIcon`, check it first:

```diff
-renderIcon={({ route, color }) => (
-  <Icon source={route.focusedIcon} color={color} size={24} />
-)}
+renderIcon={({ route, color }) =>
+  route.focusedIcon ? (
+    <Icon source={route.focusedIcon} color={color} size={24} />
+  ) : null
+}
```

A render function's props are now typed as what `Icon` passes: `size`, `color`, `direction` and `testID`. For an icon that isn't directional, `direction` is now `'ltr'`, where 5.x passed `null`, and the `icon` function in `PaperProvider`'s `settings` gets `'ltr'` too. Paper's own icons look the same, since they only flip for `'rtl'`.

`testID` is optional (`testID?: string`) in those props, so if you typed your render function's props with a required `testID: string`, you now get a type error. Make it optional:

```diff
-const renderIcon = ({ size, testID }: { size: number; testID: string }) => (
+const renderIcon = ({ size, testID }: { size: number; testID?: string }) => (
```
