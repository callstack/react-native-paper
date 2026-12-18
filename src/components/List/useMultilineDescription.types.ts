import type { TextProps } from 'react-native';

export type MultilineDescription = {
  isMultiline: boolean;
  /**
   * Spread on the description `Text`: `onTextLayout` on native, `nativeID`
   * on web, where the description is measured from the DOM.
   */
  descriptionProps: Pick<TextProps, 'onTextLayout' | 'nativeID'>;
};
