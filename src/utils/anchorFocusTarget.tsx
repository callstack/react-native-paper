import * as React from 'react';
import type { HostInstance } from 'react-native';

import { mergeRefs } from './mergeRefs';

type RegisterAnchorFocusTarget = (
  node: HostInstance | null
) => void | (() => void);

export const AnchorFocusTargetContext: React.Context<RegisterAnchorFocusTarget | null> =
  React.createContext<RegisterAnchorFocusTarget | null>(null);

export const useAnchorFocusTarget = (
  ref: React.Ref<HostInstance> | undefined
): {
  ref: React.Ref<HostInstance> | undefined;
  scope: (element: React.ReactElement) => React.ReactElement;
} => {
  const register = React.useContext(AnchorFocusTargetContext);

  const targetRef = React.useMemo(
    () => (register ? mergeRefs<HostInstance>(ref, register) : ref),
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
