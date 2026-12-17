import * as React from 'react';
import type { View } from 'react-native';

import { mergeRefs } from './mergeRefs';

export const AnchorFocusTargetContext = React.createContext<React.RefCallback<
  React.ComponentRef<typeof View>
> | null>(null);

export const useAnchorFocusTarget = (
  ref: React.Ref<React.ComponentRef<typeof View>> | undefined
) => {
  const register = React.useContext(AnchorFocusTargetContext);

  const targetRef = React.useMemo(
    () => (register ? mergeRefs(ref, register) : ref),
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
