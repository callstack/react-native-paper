---
title: Ripple effect
---

The ripple effect is a visual feedback that occurs when a user interacts with a pressable UI element, such as a button. This response takes the form of a circular ripple expanding from the point of contact, much like a drop falling into water and creating ripples.

The ripple effect is an essential aspect of Material Design, and Paper's pressable components have it enabled by default. Nonetheless, it can be tailored to suit specific needs.

:::note
The ripple effect on the iOS platform is replaced by a highlight effect.
:::

## Customize ripple effect color in component

The `rippleColor` prop of `TouchableRipple` sets the color of the ripple effect, `theme.colors.onSurface` by default. Pass an opaque color, such as the color of the content the ripple is on: `TouchableRipple` draws it at the Material Design 3 pressed opacity (0.10), and the hover layer on web at the hover opacity (0.08). For example, for a red ripple:

```typescript
<TouchableRipple
  rippleColor="#FF0000"
  onPress={() => console.log('Pressed')}>
  <Text>Press me</Text>
</TouchableRipple>
```

The opacity multiplies the color's own alpha, so a translucent color draws fainter still.

Android 12 and 13 apply the ripple's alpha twice, so `TouchableRipple` passes its square root there, and the ripple draws at the same opacity as on Android 14 and newer. A `PlatformColor` is taken as opaque, so a translucent one draws fainter on those versions.

On web, the opacity can't be put into a CSS variable such as `var(--ripple)`. A `rippleColor` that is one falls back to `theme.colors.onSurface`, and if that's a CSS variable too, to the `onSurface` color of `LightTheme` or `DarkTheme`, so the pressed and hover layers stay translucent.

On Android with React Native 0.85 or older, the native ripple can't take a `PlatformColor` or an `alpha`. There, the opacity goes into the color, and a `rippleColor` that can't take it, such as any color of `DynamicLightTheme` and `DynamicDarkTheme`, is replaced by the `onSurface` color of `LightTheme` or `DarkTheme`, without a warning. So on those versions, apps on the dynamic themes don't get a ripple in their system colors.

`rippleColor` can't raise the pressed opacity, since the opacity multiplies its alpha. For a stronger pressed layer, pass an `underlayColor` for iOS, which is drawn as it is, and a `background` with its own `alpha` for Android: the opacity only fills in an `alpha` that the `background` doesn't set. On React Native 0.85 or older, that `alpha` goes into the color instead. The `background` replaces the ripple that `TouchableRipple` builds from its props, so set `borderless` and `foreground` in it if you need them. On web, which uses only `rippleColor`, there is no way to raise the opacity. For example, for a pressed layer at 0.3:

```typescript
<TouchableRipple
  rippleColor="rgb(203, 218, 241)"
  underlayColor="rgba(203, 218, 241, 0.3)"
  background={{ color: 'rgb(203, 218, 241)', alpha: 0.3 }}
  onPress={() => console.log('Pressed')}>
  <Text>Press me</Text>
</TouchableRipple>
```

## Disable ripple effect in all components

To disable the ripple effect in **all** of Paper's components set `rippleEffectEnabled: false` on the `settings` prop of `PaperProvider`.

```typescript
import { Provider as PaperProvider } from 'react-native-paper';
// ...

<PaperProvider
  settings={{
    rippleEffectEnabled: false
  }}
>
  // ...
</PaperProvider>
```
