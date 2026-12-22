---
title: RTL Support
---

# RTL Support

React Native Paper supports right-to-left (RTL) layouts for languages such as Arabic and Hebrew.

## How it works

By default, React Native Paper reads the writing direction from `I18nManager.getConstants().isRTL` on native platforms. So it will use your existing RTL setup on initial render.

See [I18nManager](http://reactnative.dev/docs/i18nmanager) docs and [Enabling RTL support in Expo](https://docs.expo.dev/guides/localization/#enabling-rtl-support) to configure your app properly.

On the Web, the RTL value is not set globally, unlike native platforms. `I18nManager.getConstants().isRTL` is a no-op on [React Native Web](https://necolas.github.io/react-native-web/). To enable RTL globally on the Web:

1. Specify the `dir` attribute on the `html` element:

```html
<html dir="rtl">
  <!-- App content -->
</html>
```

2. Pass the matching `direction` prop to `PaperProvider`, and wrap the app inside it in `LocaleProvider` with the same `direction`:

```js
import * as React from 'react';
import { LocaleProvider, PaperProvider } from 'react-native-paper';
import App from './App';

export default function Main() {
  return (
    <PaperProvider direction="rtl">
      <LocaleProvider direction="rtl">
        <App />
      </LocaleProvider>
    </PaperProvider>
  );
}
```

Paper's components use logical spacing (`marginStart`, `paddingStart`, `paddingEnd`) so they mirror in RTL. React Native Web resolves those from its own locale context, which comes from a `dir` prop (which `LocaleProvider` sets) rather than from `<html dir>`. Wrapping the app in `LocaleProvider` mirrors that spacing across the app, including menus, dialogs and other content opened in a `Portal`.

:::note
The `direction` prop of `PaperProvider` informs React Native Paper about the text direction in the app i.e. it doesn't change the text direction by itself. If you intend to support RTL languages, it's important to set this prop to the correct value that's configured in the app. If it doesn't match the actual text direction, the layout might be incorrect.
:::

On the web, `Text` aligns to the start of the writing direction, so it aligns right when `direction` is `rtl`. On Android and iOS, React Native already aligns `left` text to the right in a right-to-left layout. A `textAlign` in `style` still wins.

:::note
On Android and iOS, `paddingStart`/`marginStart` take precedence over `paddingLeft`/`marginLeft` in Yoga. To override the spacing of a Paper component, use the logical props (for example `contentStyle={{ paddingStart: 80 }}`) instead of the physical ones.
:::

## Setting direction for the whole app

Pass the `direction` prop to `PaperProvider`. Defaults to `'rtl'` when `I18nManager.getConstants().isRTL` returns `true`, otherwise `'ltr'`.

Supported values:

- `'ltr'`: Left-to-right text direction for languages like English, French etc.
- `'rtl'`: Right-to-left text direction for languages like Arabic, Hebrew etc.

```js
import * as React from 'react';
import { PaperProvider } from 'react-native-paper';
import App from './App';

export default function Main() {
  return (
    <PaperProvider direction="rtl">
      <App />
    </PaperProvider>
  );
}
```

On the Web, wrap `<App />` in `<LocaleProvider direction="rtl">` inside `PaperProvider` as shown above so logical spacing mirrors too.

A `PaperProvider` inside another one doesn't take the direction of the one above it. Without its own `direction`, it falls back to `I18nManager`, which is always left-to-right on the Web, so Paper's components inside it use the left-to-right direction. Pass `direction` to the nested `PaperProvider` too, or use [`ThemeProvider`](./theming#applying-a-theme-to-part-of-the-app) when that part of the app only needs a different theme.

## Overriding direction for a subtree

Use `LocaleProvider` to override the direction for a specific part of the tree without affecting the rest of the app:

```js
import * as React from 'react';
import { LocaleProvider } from 'react-native-paper';

export default function ArabicSection({ children }) {
  return (
    <LocaleProvider direction="rtl">
      {/* Paper's components here use the RTL direction */}
      {children}
    </LocaleProvider>
  );
}
```

On the Web, `LocaleProvider` also lays out its part of the tree in that direction, including menus, dialogs and other content it opens in a `Portal`. It renders a wrapper with the `dir` attribute that doesn't take part in the layout, so you don't need to set `dir` yourself.

On Android and iOS, `I18nManager` sets the layout direction for the whole app, and `LocaleProvider` doesn't change it. It only changes the direction that Paper's components read, so rows and `start`/`end` styles in the subtree keep the app's direction. To lay out the subtree in the same direction, also wrap it in a `View` with the [`direction`](https://reactnative.dev/docs/layout-props#direction) style. Here is the same section with the wrapper added:

```js
import * as React from 'react';
import { View } from 'react-native';
import { LocaleProvider } from 'react-native-paper';

export default function ArabicSection({ children }) {
  return (
    <LocaleProvider direction="rtl">
      <View style={{ direction: 'rtl' }}>
        {/* Paper's components here use the RTL direction and layout */}
        {children}
      </View>
    </LocaleProvider>
  );
}
```

This works in both directions, so `direction: 'ltr'` lays out a left-to-right subtree in a right-to-left app.

The `View` doesn't reach content that Paper opens in a `Portal`, because that content renders at the `PaperProvider`'s portal host outside the wrapper. A `Dialog` opened from the subtree still reads the subtree's direction, but keeps the app's layout direction. Pass the same `direction` style to the `Dialog` to lay out its title, content and actions in that direction:

```js
import * as React from 'react';
import { Button, Dialog, Text } from 'react-native-paper';

export default function ArabicDialog({ visible, onDismiss }) {
  return (
    <Dialog
      visible={visible}
      onDismiss={onDismiss}
      title="Alert"
      content={<Text>This is a right-to-left dialog</Text>}
      actions={[
        <Button key="ok" onPress={onDismiss}>
          OK
        </Button>,
      ]}
      style={{ direction: 'rtl' }}
    />
  );
}
```

## Reading the current direction

The direction is available in your own components via the `useLocale` hook:

```js
import * as React from 'react';
import { useLocale } from 'react-native-paper';

function MyComponent() {
  const { direction } = useLocale();

  // Use the direction
}
```
