import type { ColorValue } from 'react-native';

import { Tokens } from './tokens';
import type { Size, Variant } from './tokens';
import type { InternalTheme, TypescaleKey } from '../../theme/types';
import { contentColorFor } from '../../theme/utils/color';
import { resolveCornerRadius } from '../../theme/utils/shape';
import type { ShapeToken } from '../../theme/utils/shape';
import { describeValue } from '../../utils/describeValue';

export type ResolvedColors = {
  container: ColorValue;
  content: ColorValue;
};

const hasVariant = (variant: unknown): variant is Variant =>
  typeof variant === 'string' &&
  Object.prototype.hasOwnProperty.call(Tokens.variants, variant);

/**
 * A `variant` from JavaScript, or cast past the types, can be one that 6.x
 * removed, which the token lookup can't take. Fall back to the default instead
 * of crashing in render.
 */
export const resolveVariant = (variant: unknown): Variant =>
  hasVariant(variant) ? variant : 'primaryContainer';

const hasSize = (size: unknown): size is Size =>
  typeof size === 'string' &&
  Object.prototype.hasOwnProperty.call(Tokens.sizes, size);

/**
 * Like `resolveVariant`, for a `size` that 6.x removed, such as `small`.
 */
export const resolveSize = (size: unknown): Size =>
  hasSize(size) ? size : 'default';

const REMOVED_VARIANTS: Record<string, string> = {
  tonalPrimary: 'primaryContainer',
  tonalSecondary: 'secondaryContainer',
  tonalTertiary: 'tertiaryContainer',
};

/**
 * Development warning for a `variant` that `resolveVariant` replaced, naming
 * what to pass instead. `undefined` for a valid one.
 */
export const getInvalidVariantWarning = (
  variant: unknown
): string | undefined => {
  if (hasVariant(variant)) {
    return undefined;
  }
  const fallback = 'Falling back to `variant="primaryContainer"`.';
  if (variant === 'surface') {
    return `FAB: \`variant="surface"\` was removed in 6.x, set \`containerColor\` and \`contentColor\` instead. ${fallback}`;
  }
  if (
    typeof variant === 'string' &&
    Object.prototype.hasOwnProperty.call(REMOVED_VARIANTS, variant)
  ) {
    return `FAB: \`variant="${variant}"\` was removed in 6.x, use \`variant="${REMOVED_VARIANTS[variant]}"\` instead. ${fallback}`;
  }
  return `FAB: unknown \`variant\` ${describeValue(variant)}. ${fallback}`;
};

/**
 * Development warning for a `size` that `resolveSize` replaced. `undefined` for
 * a valid one.
 */
export const getInvalidSizeWarning = (size: unknown): string | undefined => {
  if (hasSize(size)) {
    return undefined;
  }
  const fallback = 'Falling back to `size="default"`.';
  if (size === 'small') {
    return `FAB: \`size="small"\` was removed in 6.x, use \`size="default"\` instead, the smallest FAB. ${fallback}`;
  }
  return `FAB: unknown \`size\` ${describeValue(size)}. ${fallback}`;
};

/**
 * Resolve container + content colors. Explicit overrides win; when only
 * `containerColor` is set, the content color is derived via
 * `contentColorFor`.
 */
export const resolveColors = ({
  theme,
  variant = 'primaryContainer',
  containerColor,
  contentColor,
}: {
  theme: InternalTheme;
  variant?: Variant;
  containerColor?: ColorValue;
  contentColor?: ColorValue;
}): ResolvedColors => {
  const roles = Tokens.variants[resolveVariant(variant)];
  const container = containerColor ?? theme.colors[roles.container];
  const content =
    contentColor ??
    (containerColor != null
      ? contentColorFor(theme, container)
      : theme.colors[roles.content]);
  return { container, content };
};

export type Dimensions = {
  height: number;
  width: number;
  borderRadius: number;
  iconSize: number;
  leading: number;
  trailing: number;
  iconLabelGap: number;
  labelTypescale: TypescaleKey;
};

/**
 * Resolve geometry for a FAB at a given size, with optional shape, icon
 * size, and leading/trailing overrides for FAB Menu items and the close
 * button.
 */
export const getDimensions = ({
  theme,
  size = 'default',
  shape,
  iconSize,
  leading,
  trailing,
}: {
  theme: InternalTheme;
  size?: Size;
  shape?: ShapeToken;
  iconSize?: number;
  leading?: number;
  trailing?: number;
}): Dimensions => {
  const spec = Tokens.sizes[resolveSize(size)];
  const shapeToken: ShapeToken = shape ?? spec.shape;
  return {
    height: spec.container,
    width: spec.container,
    borderRadius: resolveCornerRadius(theme, shapeToken),
    iconSize: iconSize ?? spec.icon,
    leading: leading ?? spec.leading,
    trailing: trailing ?? spec.trailing,
    iconLabelGap: spec.iconLabelGap,
    labelTypescale: spec.labelTypescale,
  };
};

/**
 * Where keyboard focus goes inside the open menu. Arrow keys wrap around,
 * Home and End jump to the first and last item.
 *
 * @returns The index to focus, or `null` for a key that doesn't move focus.
 */
export const getNextStopIndex = (
  key: string,
  current: number,
  count: number
): number | null => {
  switch (key) {
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    case 'ArrowDown':
      return (current + 1) % count;
    case 'ArrowUp':
      return (current - 1 + count) % count;
    default:
      return null;
  }
};
