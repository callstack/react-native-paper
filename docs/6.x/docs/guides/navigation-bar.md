---
title: Using NavigationBar with React Navigation
---

Build a Material Design bottom tab bar by combining two pieces:

- `@react-navigation/bottom-tabs` handles routing, state, and screen options.
- `NavigationBar` renders the Material 3 navigation bar (state layers, badges, and stacked or horizontal item layouts).

:::info
Install [`@react-navigation/native`](https://reactnavigation.org/docs/getting-started) and [`@react-navigation/bottom-tabs`](https://reactnavigation.org/docs/bottom-tab-navigator) first.
:::

## Quick example

This example is for React Navigation apps, and for Expo Router apps on Expo SDK 56 and 57, whose `Tabs` from `expo-router` pass the same `tabBar` props. Apps on Expo Router 58 use the [Expo Router](#expo-router) variant below.

Pass a `NavigationBar` to the navigator's `tabBar` prop. The bar reads navigation state and dispatches `tabPress` events back. This example is written for React Navigation 7. In React Navigation 8, the `tabPress` event needs `data` and `tabBarIcon` can also be an icon object instead of a function, as the [example app's version](https://github.com/callstack/react-native-paper/blob/main/example/src/Examples/NavigationBarReactNavigationExample.tsx) shows:

```tsx
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import { NavigationBar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Tab = createBottomTabNavigator();

function MyTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      tabBar={({ navigation, state, descriptors }) => (
        <NavigationBar
          navigationState={state}
          safeAreaInsets={insets}
          onTabPress={({ route }) => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!event.defaultPrevented) {
              navigation.dispatch({
                ...CommonActions.navigate(route.name, route.params),
                target: state.key,
              });
            }
          }}
          renderIcon={({ route, focused, color }) =>
            descriptors[route.key].options.tabBarIcon?.({
              focused,
              // React Navigation types this as a string; Paper's color can be a PlatformColor.
              color: color as string,
              size: 24,
            }) ?? null
          }
          getLabelText={({ route }) => {
            const { options } = descriptors[route.key];
            return typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : typeof options.title === 'string'
                ? options.title
                : route.name;
          }}
        />
      )}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="home" color={color} size={26} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="cog" color={color} size={26} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
```

## Expo Router

This variant needs Expo Router 58 (Expo SDK 58) or later. In Expo SDK 56 and 57, Expo Router has no `expo-router/js-tabs` entry, and the `tabBar` of `Tabs` from `expo-router` gets React Navigation 7's props (`state`, `descriptors`, `navigation` and `insets`), so pass it the `tabBar` from the [Quick example](#quick-example) unchanged.

In Expo Router 58, pass the bar to the `tabBar` prop of `Tabs` from `expo-router/js-tabs`. Its `tabBar` gets `state`, `descriptors`, `emitter`, `navigateToTab` and `insets`, with no `navigation`, so the bar emits `tabPress` through `emitter` and calls `navigateToTab` unless a listener prevented it:

```tsx
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons';
import { Tabs } from 'expo-router/js-tabs';
import { NavigationBar, PaperProvider } from 'react-native-paper';

export default function TabLayout() {
  return (
    <PaperProvider>
      <Tabs
        tabBar={({ state, descriptors, emitter, navigateToTab, insets }) => (
          <NavigationBar
            navigationState={state}
            safeAreaInsets={insets}
            onTabPress={({ route }) => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!event.defaultPrevented) {
                navigateToTab(route.key);
              }
            }}
            renderIcon={({ route, focused, color }) =>
              descriptors[route.key].options.tabBarIcon?.({
                focused,
                // Expo Router types this as a string; Paper's color can be a PlatformColor.
                color: color as string,
                size: 24,
              }) ?? null
            }
            getLabelText={({ route }) => {
              const { options } = descriptors[route.key];
              return typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : typeof options.title === 'string'
                  ? options.title
                  : route.name;
            }}
          />
        )}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color }) => (
              <MaterialCommunityIcons name="home" color={color} size={26} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color }) => (
              <MaterialCommunityIcons name="cog" color={color} size={26} />
            ),
          }}
        />
      </Tabs>
    </PaperProvider>
  );
}
```
