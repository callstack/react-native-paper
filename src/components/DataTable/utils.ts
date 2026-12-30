import * as React from 'react';
import { Platform } from 'react-native';

import { TABBABLE_SELECTOR } from '../../utils/useOverlayFocus';

/**
 * Props that make a view without an action one screen reader stop.
 *
 * On Android `accessible` also makes a view keyboard focusable, so a hardware
 * keyboard or D-pad would stop on something with nothing to activate.
 * `screenReaderFocusable` keeps it one TalkBack stop while keys skip it.
 * Unlike `accessible`, it doesn't stop Fabric from flattening the view, so
 * `collapsable: false` keeps it in the native tree.
 */
export const getScreenReaderUnitProps = (isUnit: boolean) => {
  if (!isUnit || Platform.OS === 'web') {
    return null;
  }

  return Platform.OS === 'android'
    ? { screenReaderFocusable: true, collapsable: false }
    : { accessible: true };
};

/**
 * Whether a web element holds something Tab reaches, such as a button. It is
 * `undefined` when the node is no DOM element, as outside a browser.
 */
export const hasTabbableDescendant = (node: unknown): boolean | undefined => {
  if (!isQueryable(node)) {
    return undefined;
  }

  return node.querySelector(TABBABLE_SELECTOR) != null;
};

const isQueryable = (
  node: unknown
): node is { querySelector: (selector: string) => unknown } =>
  typeof node === 'object' &&
  node !== null &&
  'querySelector' in node &&
  typeof node.querySelector === 'function';

/**
 * The text of a node, when it has one. Strings and numbers next to each other,
 * such as `{item.calories} kcal`, are joined as React renders them.
 */
export const getNodeText = (node: React.ReactNode): string | undefined => {
  if (typeof node === 'string') {
    return node;
  }

  if (typeof node === 'number') {
    return String(node);
  }

  if (!Array.isArray(node)) {
    return undefined;
  }

  const parts = React.Children.toArray(node);

  if (
    parts.length === 0 ||
    !parts.every((part) => typeof part === 'string' || typeof part === 'number')
  ) {
    return undefined;
  }

  return parts.join('');
};

/**
 * Whether any child, such as one of an array from `map`, is an element. An
 * element can be a control with its own role and state, so it can't be
 * described as text or hidden behind a row label.
 */
export const hasElementChild = (children: React.ReactNode): boolean =>
  React.Children.toArray(children).some(React.isValidElement);

/**
 * Whether every child is an element, so the children render as written
 * instead of inside a `Text`, where a control would be inlined into the text.
 * Mixed text and elements stay in a `Text`: bare text can't render in a view.
 */
export const rendersElementsOnly = (children: React.ReactNode): boolean => {
  const nodes = React.Children.toArray(children);

  return nodes.length > 0 && nodes.every(React.isValidElement);
};

type LabelledProps = {
  'aria-label'?: string;
  accessibilityLabel?: string;
  children?: React.ReactNode;
};

/**
 * A label the consumer set, which is the element's complete accessible name -
 * never a value for a column name to be prefixed onto.
 */
export const getExplicitLabel = (props: LabelledProps): string | undefined =>
  props['aria-label'] ?? props.accessibilityLabel;

/**
 * The accessible name of a title or cell: an explicit label if given, and
 * otherwise its text content.
 */
export const getElementLabel = (props: LabelledProps): string | undefined =>
  getExplicitLabel(props) ?? getNodeText(props.children);

/**
 * Names a cell by the column it belongs to.
 */
export const composeCellLabel = ({
  columnLabel,
  value,
}: {
  columnLabel?: string;
  value?: string;
}): string | undefined => {
  if (value == null) {
    return columnLabel;
  }

  return columnLabel ? `${columnLabel}, ${value}` : value;
};

export type RowPositionInfo = { position: number; rowCount?: number };
export type FormatRowPosition = (info: RowPositionInfo) => string;

/** Default wording for a row's position within the table. */
export const defaultFormatRowPosition: FormatRowPosition = ({
  position,
  rowCount,
}) => (rowCount != null ? `row ${position} of ${rowCount}` : `row ${position}`);

/** Flattens a row into a single announcement. */
export const composeRowLabel = ({
  cellLabels,
  rowIndex,
  rowCount,
  formatRowPosition,
}: {
  cellLabels: ReadonlyArray<string | undefined>;
  rowIndex?: number;
  rowCount?: number;
  formatRowPosition?: FormatRowPosition | null;
}): string | undefined => {
  const parts = cellLabels.filter((label): label is string => label != null);

  const position =
    formatRowPosition && rowIndex != null
      ? formatRowPosition({ position: rowIndex + 1, rowCount })
      : undefined;

  if (position) {
    parts.push(position);
  }

  return parts.length > 0 ? parts.join(', ') : undefined;
};

export type DataTableTitleLabels = {
  /** Sort state of an ascending column. Defaults to `'sorted ascending'`. */
  ascending?: string;
  /** Sort state of a descending column. Defaults to `'sorted descending'`. */
  descending?: string;
};

export const defaultTitleLabels: Required<DataTableTitleLabels> = {
  ascending: 'sorted ascending',
  descending: 'sorted descending',
};
