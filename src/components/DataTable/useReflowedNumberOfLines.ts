import * as React from 'react';
import { PixelRatio } from 'react-native';

import { DataTableContext } from './DataTableContext';

/**
 * How many lines a title or cell may use.
 *
 * An explicit value is always honoured. Otherwise text is clamped to one line
 * at ordinary font scales, and allowed to wrap once the OS font scale
 * gets large enough that clamping would throw content away.
 */
export default function useReflowedNumberOfLines(numberOfLines?: number) {
  // The table reads the font scale once for all of its cells, instead of each
  // cell listening for window changes.
  const table = React.useContext(DataTableContext);
  const fontScale = table?.fontScale ?? PixelRatio.getFontScale();

  if (numberOfLines != null) {
    return numberOfLines || undefined;
  }

  return fontScale > 1 ? undefined : 1;
}
