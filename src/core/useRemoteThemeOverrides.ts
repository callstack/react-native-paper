import * as React from 'react';

import { parseThemeOverrides } from '../utils/themeOverrides';

/**
 * Fetches theme overrides from `url` (an app's remote config endpoint) and returns them, `{}`
 * until they arrive or when the request fails.
 */
export function useRemoteThemeOverrides(url: string): Record<string, unknown> {
  const [overrides, setOverrides] = React.useState<Record<string, unknown>>({});

  React.useEffect(() => {
    let live = true;
    fetch(url)
      .then((response) => response.text())
      .then((text) => {
        if (live) setOverrides(parseThemeOverrides(text));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [url]);

  return overrides;
}
