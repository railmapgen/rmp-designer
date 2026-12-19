import { describe, expect, it } from 'vitest';
import type { SvgsElem } from '../constants/constants';
import { countRawSvgNodes, countSvgNodes, isSvgTreeEditable, MAX_EDITABLE_SVG_NODE_COUNT } from './svg-node-count';

const node = (id: string, children?: SvgsElem[], isPattern?: boolean): SvgsElem => ({
    id: `id_${id}`,
    label: id,
    type: 'g',
    attrs: {},
    children,
    isPattern,
});

describe('svg node count helpers', () => {
    it('enforces 100 as the maximum editable component node count', () => {
        expect(MAX_EDITABLE_SVG_NODE_COUNT).toBe(100);
    });

    it('counts nested editable svg nodes', () => {
        expect(countSvgNodes([node('a', [node('b'), node('c', [node('d')])])])).toBe(4);
    });

    it('counts locked pattern nodes as 1 regardless of how many internal children they hold', () => {
        const manyChildren = Array.from({ length: 150 }, (_v, i) => node(`child_${i}`));
        const patternNode = node('pat', manyChildren, true);

        expect(countRawSvgNodes([patternNode])).toBe(151);
        expect(countSvgNodes([patternNode])).toBe(1);
        expect(isSvgTreeEditable([patternNode])).toBe(true);
    });

    it('marks SVG trees above the editable limit as non-editable', () => {
        const svgs = Array.from({ length: MAX_EDITABLE_SVG_NODE_COUNT + 1 }, (_value, index) => node(String(index)));

        expect(isSvgTreeEditable(svgs)).toBe(false);
    });
});
