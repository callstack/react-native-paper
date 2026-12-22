import * as React from 'react';
import type { TextLayoutEvent } from 'react-native';

import type { MultilineDescription } from './useMultilineDescription.types';

export const useMultilineDescription = (
  hasDescriptionText: boolean
): MultilineDescription => {
  const [isMultiline, setIsMultiline] = React.useState(false);

  const onTextLayout = (event: TextLayoutEvent) => {
    setIsMultiline(event.nativeEvent.lines.length >= 2);
  };

  return {
    // A removed description sends no layout event, so the row is multiline
    // only while it renders a description.
    isMultiline: hasDescriptionText && isMultiline,
    descriptionProps: { onTextLayout },
  };
};
