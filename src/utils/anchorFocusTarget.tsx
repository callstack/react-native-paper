import * as React from 'react';
import type { View } from 'react-native';

import { mergeRefs } from './mergeRefs';

type AnchorTarget = React.ComponentRef<typeof View>;

type RegisterAnchorFocusTarget = (
  node: AnchorTarget | null
) => void | (() => void);

export const AnchorFocusTargetContext: React.Context<RegisterAnchorFocusTarget | null> =
  React.createContext<RegisterAnchorFocusTarget | null>(null);

export const useAnchorFocusTarget = (
  ref: React.Ref<AnchorTarget> | undefined
): {
  ref: React.Ref<AnchorTarget> | undefined;
  scope: (element: React.ReactElement) => React.ReactElement;
} => {
  const register = React.useContext(AnchorFocusTargetContext);

  const targetRef = React.useMemo(
    () => (register ? mergeRefs<AnchorTarget>(ref, register) : ref),
    [ref, register]
  );

  const scope = (element: React.ReactElement) =>
    register ? (
      <AnchorFocusTargetContext.Provider value={null}>
        {element}
      </AnchorFocusTargetContext.Provider>
    ) : (
      element
    );

  return { ref: targetRef, scope };
};
