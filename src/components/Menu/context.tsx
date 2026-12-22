import * as React from 'react';
import type { View } from 'react-native';

import type { MenuColorScheme } from './tokens';

/** Host node of a `MenuItem`. */
export type MenuItemRef = React.RefObject<React.ComponentRef<
  typeof View
> | null>;

/**
 * Root menu state: color scheme, the first and last items for their outer
 * corners, and the enabled items for focus handling.
 * Provided by `Menu`; consumed by items.
 */
type MenuRootContextValue = {
  colorScheme: MenuColorScheme;
  /** First and last items in tree order, disabled ones included. */
  firstItem: MenuItemRef | undefined;
  lastItem: MenuItemRef | undefined;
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
