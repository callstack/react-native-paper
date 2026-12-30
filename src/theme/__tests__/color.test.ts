import { describe, expect, it } from '@jest/globals';

import { palette } from '../tokens/ref/palette';
import { buildScheme, getRoleColor } from '../tokens/sys/color';

describe('getRoleColor', () => {
  it.each(['light', 'dark'] as const)(
    'gives the color buildScheme maps each role to in the %s scheme',
    (mode) => {
      const { elevation: _elevation, ...roles } = buildScheme(palette, {
        mode,
      });
      const isRole = (role: string): role is keyof typeof roles =>
        role in roles;

      expect(
        Object.fromEntries(
          Object.keys(roles)
            .filter(isRole)
            .map((role) => [role, getRoleColor(palette, { mode, role })])
        )
      ).toEqual(roles);
    }
  );
});
