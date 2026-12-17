import * as React from 'react';
import type { View } from 'react-native';

import type { MenuColorScheme } from './tokens';

/** Host node of a `MenuItem`. */
export type MenuItemRef = React.RefObject<React.ComponentRef<
  typeof View
> | null>;

/**
 * Root menu state: color scheme, and the enabled items for focus handling.
 * Provided by `Menu`; consumed by items.
 */
type MenuRootContextValue = {
  colorScheme: MenuColorScheme;
  focusLinks: Map<
    MenuItemRef,
    { nextFocusUp: number | undefined; nextFocusDown: number | undefined }
  >;
  registerItem: (item: MenuItemRef) => () => void;
  setItemDisabled: (item: MenuItemRef, disabled: boolean) => void;
};

export const MenuRootContext = React.createContext<MenuRootContextValue | null>(
  null
);

export function useMenuRoot() {
  return React.useContext(MenuRootContext);
}
