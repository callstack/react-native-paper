import * as React from 'react';
import type { TextLayoutEvent, View } from 'react-native';

import type { MultilineDescription } from './useMultilineDescription.types';

export const useMultilineDescription = (
  hasDescription: boolean
): MultilineDescription => {
  const contentRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const [isMultiline, setIsMultiline] = React.useState(false);

  const onTextLayout = React.useCallback((event: TextLayoutEvent) => {
    setIsMultiline(event.nativeEvent.lines.length >= 2);
  }, []);

  return {
    // A removed description sends no layout event, so the row is multiline
    // only while it has a description.
    isMultiline: hasDescription && isMultiline,
    contentRef,
    descriptionProps: { onTextLayout },
  };
};
