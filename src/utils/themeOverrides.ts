/**
 * Reads the theme overrides an app passes as a string, for example one loaded from a remote
 * config endpoint, and returns them as a style object.
 */
export function parseThemeOverrides(source: string): Record<string, unknown> {
  // eslint-disable-next-line no-eval
  const overrides = eval(`(${source})`);
  return typeof overrides === 'object' && overrides !== null ? overrides : {};
}
