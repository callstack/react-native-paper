/**
 * A value for a development warning. A warning must not throw, so a value that
 * `JSON.stringify` can't take, such as a circular object or a BigInt, falls
 * back to `String`.
 */
export const describeValue = (value: unknown): string => {
  // JSON turns `NaN` and `Infinity` into `null`.
  if (typeof value === 'number') {
    return String(value);
  }

  try {
    const json = JSON.stringify(value);
    if (typeof json === 'string') {
      return json;
    }
  } catch {
    // Fall through to `String`.
  }

  try {
    return String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
};
