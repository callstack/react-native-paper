---
title: Testing with Jest
---

React Native Paper 6 ships ES modules and animates with Reanimated, so Jest needs a little setup before a test can render Paper's components. Pick the setup for your app, then render your components under `PaperProvider`.

## Expo

With the `jest-expo` preset, add Reanimated's Jest resolver:

```json
{
  "jest": {
    "preset": "jest-expo",
    "resolver": "react-native-reanimated/jest/resolver"
  }
}
```

Reanimated ships this resolver from 4.7.0, and Expo SDK 58 installs 4.7. SDK 56 installs Reanimated 4.3 and SDK 57 installs 4.5, so there Jest fails with `Module react-native-reanimated/jest/resolver in the resolver option was not found.` On those SDKs, use the resolver of `react-native-worklets` instead:

```json
{
  "jest": {
    "preset": "jest-expo",
    "resolver": "react-native-worklets/jest/resolver"
  }
}
```

## Community CLI

With React Native's Jest preset, add Reanimated's resolver, let Jest transform Paper and the packages it uses, and transform the icon font so `@react-native-vector-icons/material-design-icons` loads:

```js
// jest.config.js
module.exports = {
  preset: '@react-native/jest-preset',
  resolver: 'react-native-reanimated/jest/resolver',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|react-native-paper|react-native-reanimated|react-native-worklets|@react-native-vector-icons)/)',
  ],
  transform: {
    '\\.ttf$': '@react-native/jest-preset/jest/assetFileTransformer.js',
  },
};
```

Without `transformIgnorePatterns`, every suite that imports Paper fails with `SyntaxError: Unexpected token 'export'`. Without the `.ttf` transform, icons log a warning that `@react-native-vector-icons/material-design-icons` isn't installed and render a placeholder. The Worklets Babel plugin must be in your `babel.config.js` too, as [Getting Started](./getting-started#installation) shows.

In this sample and the React Native 0.81 one below, `transformIgnorePatterns` replaces your app's own pattern. If your pattern already lets Jest transform other packages, such as `@react-navigation/native`, those packages then fail with the same `SyntaxError`. Add Paper's packages to your pattern instead:

```diff
 transformIgnorePatterns: [
-  'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation)/)',
+  'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-paper|react-native-reanimated|react-native-worklets|@react-native-vector-icons)/)',
 ],
```

Reanimated ships its Jest resolver from 4.7.0. With an older Reanimated, such as 4.3 on React Native 0.81, use the resolver of `react-native-worklets` instead. On React Native 0.81, the preset is still called `react-native`:

```js
// jest.config.js
module.exports = {
  preset: 'react-native',
  resolver: 'react-native-worklets/jest/resolver',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|react-native-paper|react-native-reanimated|react-native-worklets|@react-native-vector-icons)/)',
  ],
  transform: {
    '\\.ttf$': 'react-native/jest/assetFileTransformer.js',
  },
};
```

## Gesture Handler 3

React Native Gesture Handler 3 reads the Worklets UI runtime when `react-native-worklets` is installed, and Paper 6 needs Worklets. The Jest resolver loads the web code of Worklets, so every test that loads Gesture Handler fails with `[Worklets] getUIRuntimeHolder is not supported on web.` The same goes for other libraries that read the Worklets UI runtime. Mock Worklets in a `setupFiles` file:

```js
// jest.config.js
module.exports = {
  // ...
  setupFiles: ['<rootDir>/jest.setup.js'],
};
```

```js
// jest.setup.js
jest.mock('react-native-worklets', () => ({
  ...require('react-native-worklets/lib/module/mock'),
  isUIRuntime: () => false,
}));
```

With Expo, add `setupFiles` to the `jest` key of your `package.json`. Worklets 0.13.0 and 0.14.1 ship the mock this file loads.

## Writing tests

Render Paper's components inside `PaperProvider`, for example with the `wrapper` option of React Native Testing Library, as [`PaperProvider` is required](./migration#paperprovider-is-required) in the migration guide shows:

```tsx
import { render, screen } from '@testing-library/react-native';
import { Button, PaperProvider } from 'react-native-paper';

test('shows the button', async () => {
  await render(<Button onPress={() => {}}>Save</Button>, {
    wrapper: PaperProvider,
  });

  expect(screen.getByText('Save')).toBeOnTheScreen();
});
```

TypeScript 6 no longer includes every installed `@types` package by default, so test files report `Cannot find name 'test'` until the `tsconfig.json` that covers them has `"types": ["jest"]` in its `compilerOptions`.

### NavigationBar

`NavigationBar` ignores presses until it gets its first layout event, which Jest never sends. Fire one on the bar before you press a tab:

```tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import { NavigationBar, PaperProvider } from 'react-native-paper';

const routes = [
  { key: 'home', title: 'Home', focusedIcon: 'home' },
  { key: 'settings', title: 'Settings', focusedIcon: 'cog' },
];

test('switches tabs', async () => {
  const onTabPress = jest.fn();

  await render(
    <NavigationBar
      testID="navigation-bar"
      navigationState={{ index: 0, routes }}
      onTabPress={onTabPress}
    />,
    { wrapper: PaperProvider }
  );

  await fireEvent(screen.getByTestId('navigation-bar'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 393, height: 64 } },
  });
  await fireEvent.press(screen.getByText('Settings'));

  expect(onTabPress).toHaveBeenCalledTimes(1);
});
```

Both presets render as iOS, where the tabs have the `button` role. On Android and on the web they have the `tab` role.
