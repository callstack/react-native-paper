---
title: Using on the Web
---

# Using on the Web

React Native Paper supports web via [React Native for Web](https://necolas.github.io/react-native-web/), which lets you run React Native components in a browser using React DOM.

Before continuing, make sure you have React Native Paper installed and configured by following the [Getting Started guide](getting-started).

## Setting up web support with Expo

The recommended way to run React Native Paper on the web is with Expo, which has built-in web support via React Native for Web. Install the required dependencies:

```bash
npx expo install react-dom react-native-web @expo/metro-runtime
```

Then start the web server:

```bash
npx expo start --web
```

No additional bundler configuration is required. See the [Expo Web docs](https://docs.expo.dev/workflow/web/) for details on how Expo configures React Native for Web under the hood.

## Without Expo

If you're not using Expo, follow the [React Native for Web setup guide](https://necolas.github.io/react-native-web/docs/setup/) to configure your bundler. The setup covers aliasing `react-native` to `react-native-web` in webpack, Babel, and Jest.

You will also need to manually load the Material Design icon font used by Paper. Add the following to your HTML shell or inject it at the root of your app:

```css
@font-face {
  font-family: 'MaterialDesignIcons';
  src: url('~@react-native-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf')
    format('truetype');
}
```

Paper's icons come from `@react-native-vector-icons/material-design-icons`, whose ES module files load the font with `require()`. The package marks those files as ES modules, and webpack leaves `require` undefined in an ES module, so every icon renders as a placeholder. Parse them as `javascript/auto` in your `webpack.config.js`:

```js
module.exports = {
  module: {
    rules: [
      {
        test: /\.js$/,
        include: /@react-native-vector-icons/,
        type: 'javascript/auto',
      },
    ],
  },
};
```

webpack may then warn that it can't resolve modules such as `expo-font` and `@react-native-vector-icons/get-image`. The icon package loads them only when they're installed, so these warnings are harmless.

With version 12 of the icon package and React Native 0.87 or later, also alias `@react-native/assets-registry/registry` to `react-native-web/dist/modules/AssetRegistry` in `resolve.alias`. Without it, the build fails with `Can't resolve '@react-native/assets-registry/registry'`, or, when that package is installed, the icons render as placeholders.

## Load the Roboto font (optional)

The default Paper theme uses the Roboto typeface. With Expo, use the [`@expo-google-fonts/roboto`](https://github.com/expo/google-fonts/tree/master/font-packages/roboto) package. For other setups, follow the instructions on the [Roboto specimen page](https://fonts.google.com/specimen/Roboto).
