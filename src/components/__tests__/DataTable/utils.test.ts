import * as React from 'react';

import { describe, expect, it, jest } from '@jest/globals';

import {
  composeCellLabel,
  composeRowLabel,
  defaultFormatRowPosition,
  getElementLabel,
  getNodeText,
  hasTabbableDescendant,
  hasElementChild,
  rendersElementsOnly,
} from '../../DataTable/utils';

describe('hasTabbableDescendant', () => {
  it('looks for something Tab reaches inside a DOM element', () => {
    const element = (found: object | null) => ({
      querySelector: jest.fn(() => found),
    });

    expect(hasTabbableDescendant(element({}))).toBe(true);
    expect(hasTabbableDescendant(element(null))).toBe(false);
  });

  it('cannot tell outside a browser', () => {
    expect(hasTabbableDescendant(null)).toBeUndefined();
    expect(hasTabbableDescendant({})).toBeUndefined();
  });
});

describe('getNodeText', () => {
  it('reads strings and numbers', () => {
    expect(getNodeText('Cupcake')).toBe('Cupcake');
    expect(getNodeText(356)).toBe('356');
    expect(getNodeText(0)).toBe('0');
  });

  it('joins strings and numbers next to each other', () => {
    expect(getNodeText([159, ' kcal'])).toBe('159 kcal');
    expect(getNodeText(['$', 31, '.00', null, false])).toBe('$31.00');
  });

  it('gives up on anything that is not plainly readable', () => {
    expect(getNodeText(null)).toBeUndefined();
    expect(getNodeText(undefined)).toBeUndefined();
    expect(getNodeText([])).toBeUndefined();
    expect(getNodeText([1, React.createElement('b')])).toBeUndefined();
  });
});

describe('getElementLabel', () => {
  it('prefers an explicit label over the content', () => {
    expect(
      getElementLabel({ 'aria-label': 'Calories', children: 'kcal' })
    ).toBe('Calories');
  });

  it('falls back to the content', () => {
    expect(getElementLabel({ children: 159 })).toBe('159');
  });

  it('has no label for content it cannot read', () => {
    expect(
      getElementLabel({ children: [1, React.createElement('b')] })
    ).toBeUndefined();
  });
});

describe('composeCellLabel', () => {
  it('names the column the value belongs to', () => {
    expect(composeCellLabel({ columnLabel: 'Calories', value: '159' })).toBe(
      'Calories, 159'
    );
  });

  it('falls back to the value alone when the column has no name', () => {
    expect(composeCellLabel({ value: '159' })).toBe('159');
  });

  it('falls back to the column name when there is no value', () => {
    expect(composeCellLabel({ columnLabel: 'Calories' })).toBe('Calories');
    expect(composeCellLabel({})).toBeUndefined();
  });
});

describe('defaultFormatRowPosition', () => {
  it('states the position within the set', () => {
    expect(defaultFormatRowPosition({ position: 3, rowCount: 6 })).toBe(
      'row 3 of 6'
    );
  });

  it('leaves the total out when it is unknown', () => {
    expect(defaultFormatRowPosition({ position: 3 })).toBe('row 3');
  });
});

describe('composeRowLabel', () => {
  const cellLabels = ['Dessert, Frozen yogurt', 'Calories, 159'];

  it('flattens the cells and the position into one announcement', () => {
    expect(
      composeRowLabel({
        cellLabels,
        rowIndex: 2,
        rowCount: 6,
        formatRowPosition: defaultFormatRowPosition,
      })
    ).toBe('Dessert, Frozen yogurt, Calories, 159, row 3 of 6');
  });

  it('skips cells that have no label', () => {
    expect(
      composeRowLabel({
        cellLabels: ['Dessert, Frozen yogurt', undefined],
        formatRowPosition: null,
      })
    ).toBe('Dessert, Frozen yogurt');
  });

  it('leaves the position out when it is turned off', () => {
    expect(
      composeRowLabel({ cellLabels, rowIndex: 2, formatRowPosition: null })
    ).toBe('Dessert, Frozen yogurt, Calories, 159');
  });

  it('leaves the position out when the row index is unknown', () => {
    expect(
      composeRowLabel({
        cellLabels,
        rowCount: 6,
        formatRowPosition: defaultFormatRowPosition,
      })
    ).toBe('Dessert, Frozen yogurt, Calories, 159');
  });

  it('has no label for an empty row', () => {
    expect(
      composeRowLabel({ cellLabels: [], formatRowPosition: null })
    ).toBeUndefined();
  });
});

const element = (key: string) => React.createElement(React.Fragment, { key });

describe('hasElementChild', () => {
  it('finds an element in an array, as from map', () => {
    expect(hasElementChild([element('a'), 'text'])).toBe(true);
  });

  it('finds none in plain text', () => {
    expect(hasElementChild(['Frozen ', 'yogurt', 159])).toBe(false);
  });
});

describe('rendersElementsOnly', () => {
  it('renders an array of elements as written', () => {
    expect(rendersElementsOnly([element('a'), element('b')])).toBe(true);
  });

  it('keeps text mixed with elements in a Text', () => {
    expect(rendersElementsOnly(['Total ', element('a')])).toBe(false);
  });

  it('keeps nothing in a Text', () => {
    expect(rendersElementsOnly(null)).toBe(false);
  });
});
