import type { ColorValue } from 'react-native';

export type NavigationTheme = {
  dark: boolean;
  colors: {
    primary: ColorValue;
    background: ColorValue;
    card: ColorValue;
    text: ColorValue;
    border: ColorValue;
    notification: ColorValue;
  };
};
