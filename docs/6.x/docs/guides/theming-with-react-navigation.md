---
title: Theming with React Navigation
---

# Theming with React Navigation

In this guide, we will look into how to apply theming for an application using React Native Paper and React Navigation at the same time.

Offering different theme options, especially dark/light ones, has become increasingly a standard requirement of the modern mobile application. Fortunately, both React Navigation and React Native Paper support configurable theming out-of-the-box.
But how to make them work together?

## Themes adaptation

### Material Design 3

React Native Paper follows the Material Design 3 <i>(Material You)</i> color system, which differs from React Navigation’s default theme shape.

However, to simplify adapting React Navigation theme colors, to use the ones from React Native Paper, it's worth using a utility called `adaptNavigationTheme` – it accepts navigation-compliant themes in both modes and returns their equivalents adjusted to Material Design 3.

```ts
import {
  DarkTheme as ReactNavigationDarkTheme,
  DefaultTheme as ReactNavigationDefaultTheme,
} from '@react-navigation/native';
import { adaptNavigationTheme } from 'react-native-paper';

const { LightTheme: NavigationLightTheme, DarkTheme: NavigationDarkTheme } =
  adaptNavigationTheme({
    reactNavigationLight: ReactNavigationDefaultTheme,
    reactNavigationDark: ReactNavigationDarkTheme,
  });
```

`adaptNavigationTheme` maps React Navigation's `card` color to `surfaceContainer`. In 5.x it used `elevation.level2`: with `LightTheme` and `DarkTheme` the color is the same, but a custom theme that set `elevation.level2` to change the navigation cards sets `surfaceContainer` now.

Library exports also Material Design 3 themes in both modes:

```js
import { LightTheme, DarkTheme } from 'react-native-paper';
```

## Combining theme objects

Both libraries require a wrapper to be used at the entry point of the application.
React Navigation exposes `NavigationContainer`, which ensures that navigation works correctly and accepts `theme` as an optional property. Read more about setting up navigation [here](https://reactnavigation.org/docs/getting-started/).
For React Native Paper theme to work, we need to use `PaperProvider` also at the application's entry point.

```js
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TouchableOpacity } from 'react-native';
import { Card, Text, List, PaperProvider } from 'react-native-paper';

const Stack = createNativeStackNavigator();

const title = 'Card title';
const content = 'Card content';

const HomeScreen = ({ navigation }) => (
  <TouchableOpacity
    onPress={() =>
      navigation?.push('Details', {
        title,
        content,
      })
    }
  >
    <Card>
      <Card.Content>
        <Text variant="titleLarge">{title}</Text>
        <Text variant="bodyMedium">{content}</Text>
      </Card.Content>
    </Card>
  </TouchableOpacity>
);

const DetailsScreen = (props) => {
  const { title, content } = props?.route?.params;
  return (
    <List.Section>
      <List.Subheader>{title}</List.Subheader>
      <List.Item title={content} />
    </List.Section>
  );
};

export default function App() {
  return (
    <PaperProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Home">
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Details" component={DetailsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}
```

Our goal here is to combine those two themes, so that we could control the theme for the entire application from a single place.

### Material Design 3

We can merge them with object spread. React Navigation 7 themes also have `fonts`, with keys that Paper doesn't use (`regular`, `medium`, `bold` and `heavy`), so merge `fonts` the same way as `colors`. Otherwise React Navigation's `fonts` replace Paper's.

```js
import {
  DarkTheme as ReactNavigationDarkTheme,
  DefaultTheme as ReactNavigationDefaultTheme,
} from '@react-navigation/native';
import {
  DarkTheme as PaperDarkTheme,
  LightTheme as PaperLightTheme,
  adaptNavigationTheme,
} from 'react-native-paper';

const { LightTheme: NavigationLightTheme, DarkTheme: NavigationDarkTheme } =
  adaptNavigationTheme({
    reactNavigationLight: ReactNavigationDefaultTheme,
    reactNavigationDark: ReactNavigationDarkTheme,
  });

const CombinedDefaultTheme = {
  ...PaperLightTheme,
  ...NavigationLightTheme,
  colors: {
    ...PaperLightTheme.colors,
    ...NavigationLightTheme.colors,
  },
  fonts: {
    ...PaperLightTheme.fonts,
    ...NavigationLightTheme.fonts,
  },
};
const CombinedDarkTheme = {
  ...PaperDarkTheme,
  ...NavigationDarkTheme,
  colors: {
    ...PaperDarkTheme.colors,
    ...NavigationDarkTheme.colors,
  },
  fonts: {
    ...PaperDarkTheme.fonts,
    ...NavigationDarkTheme.fonts,
  },
};
```

## Passing theme with Providers

After combining the themes, we will be able to control theming in both libraries from a single source, which will come in handy later.

Keep the `Stack` created with `createNativeStackNavigator()` above. Replace `App` to pass `CombinedDarkTheme` to both providers.

```js
export default function App() {
  return (
    <PaperProvider theme={CombinedDarkTheme}>
      <NavigationContainer theme={CombinedDarkTheme}>
        <Stack.Navigator initialRouteName="Home">
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Details" component={DetailsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}
```

## Customizing theme

We don't need to limit ourselves to the themes offered by the libraries' default. Both packages allow for custom themes to be applied.
You can learn all about it in their documentation:

- [Theming in React Navigation](https://reactnavigation.org/docs/themes/)
- [Theming in React Native Paper](https://callstack.github.io/react-native-paper/docs/guides/theming)

## React Context for theme customization

Now, we wouldn't want to stay on dark theme forever, which is why we need to gain the ability to control theme dynamically. A bit of state management is needed for this purpose.

React Context proves itself very useful in handling cross-cutting concerns like global theme handling, so we will use just that.

## Creating Context

Define the context in `PreferencesContext.js`.

```js
import React from 'react';

export const PreferencesContext = React.createContext({
  toggleTheme: () => {},
  isThemeDark: false,
});
```

## Using Context

In the same file as `App`, add a switch that reads the current theme preference from context.

```js
import React from 'react';
import { Switch } from 'react-native-paper';
import { PreferencesContext } from './PreferencesContext';

function ThemeSwitch() {
  const { toggleTheme, isThemeDark } = React.useContext(PreferencesContext);

  return (
    <Switch
      aria-label="Dark theme"
      value={isThemeDark}
      onValueChange={toggleTheme}
    />
  );
}
```

Replace `App` with the following version. Set `headerRight` in the navigator's `screenOptions` to show the switch on both screens while keeping the native title and back button.

```js
export default function App() {
  const [isThemeDark, setIsThemeDark] = React.useState(false);

  const theme = isThemeDark ? CombinedDarkTheme : CombinedDefaultTheme;

  const toggleTheme = React.useCallback(() => {
    return setIsThemeDark(!isThemeDark);
  }, [isThemeDark]);

  const preferences = React.useMemo(
    () => ({
      toggleTheme,
      isThemeDark,
    }),
    [toggleTheme, isThemeDark]
  );

  return (
    <PreferencesContext.Provider value={preferences}>
      <PaperProvider theme={theme}>
        <NavigationContainer theme={theme}>
          <Stack.Navigator
            initialRouteName="Home"
            screenOptions={{ headerRight: () => <ThemeSwitch /> }}
          >
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Details" component={DetailsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </PaperProvider>
    </PreferencesContext.Provider>
  );
}
```

Toggle the switch on Home, then open Details. Both screens and their headers use the same theme. Toggle it again and go back to Home to see the updated theme there too.

![paperGuide1](../../../public/screenshots/themingWithReactNavigationDarkLightSwitch.gif)

If light/dark themes are not enough for your use case, you can learn more about creating Material Design themes [here](https://material.io/design/material-theming/implementing-your-theme.html#color).
On `main` branch of the example app, you will find implemented [Menu](https://callstack.github.io/react-native-paper/docs/components/Menu) component, which allows you to choose a few custom themes. Inspecting code in `utils` and `Header` may give you some idea of how to use your own themes with `Paper`, in addition to dedicated [docs](https://callstack.github.io/react-native-paper/docs/components/Menu).

Read more about integrating `Paper` with `React Navigation` in a brilliant [article](https://reactnavigation.org/blog/2020/01/29/using-react-navigation-5-with-react-native-paper/) by [@trensik](https://twitter.com/trensik)
