import type * as React from 'react';
import type { TextProps, View } from 'react-native';

export type MultilineDescription = {
  isMultiline: boolean;
  contentRef: React.RefObject<React.ComponentRef<typeof View> | null>;
  descriptionProps: Pick<TextProps, 'onTextLayout'>;
};
