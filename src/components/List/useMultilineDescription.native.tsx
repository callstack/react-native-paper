import * as React from 'react';
import type { TextLayoutEvent, TextProps, View } from 'react-native';

type MultilineDescription = {
  isMultiline: boolean;
  contentRef: React.RefObject<React.ComponentRef<typeof View> | null>;
  descriptionProps: Pick<TextProps, 'onTextLayout'>;
};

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
