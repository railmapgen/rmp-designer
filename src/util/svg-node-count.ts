import type { SvgsElem } from '../constants/constants';
import { isLockedContainerElem } from '../constants/composite-presets';

export const MAX_EDITABLE_SVG_NODE_COUNT = 100;

/**
 * Counts editable SVG nodes in the tree.
 * Locked container nodes (`isPattern === true` or lockChildren composite presets) count as 1 atomic node.
 */
export const countSvgNodes = (svgs: SvgsElem[]): number =>
    svgs.reduce((count, elem) => count + 1 + (isLockedContainerElem(elem) ? 0 : countSvgNodes(elem.children ?? [])), 0);

/**
 * Counts every raw node recursively (used before importing an SVG as editable components).
 */
export const countRawSvgNodes = (svgs: SvgsElem[]): number =>
    svgs.reduce((count, elem) => count + 1 + countRawSvgNodes(elem.children ?? []), 0);

export const isSvgTreeEditable = (svgs: SvgsElem[]): boolean => countSvgNodes(svgs) <= MAX_EDITABLE_SVG_NODE_COUNT;
