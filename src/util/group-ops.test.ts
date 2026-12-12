import { createLiteralAttrBinding } from '../constants/attr-binding';
import type { SvgsElem } from '../constants/constants';
import {
    applySharedAttrToMembers,
    canGroupSelected,
    canUngroupSelected,
    expandSelectedToMembers,
    getEffectiveCanvasSelectionId,
    getSharedAttrSummary,
    groupSelectedSvgs,
    isUserGroup,
    ungroupSelectedSvgs,
} from './group-ops';

const makeRect = (id: `id_${string}`, fill: string, width: number, x = 0): SvgsElem => ({
    id,
    type: 'rect',
    label: `Rect ${id}`,
    attrs: { x: `1"${x}"`, y: '1"0"', width: `1"${width}"`, height: '1"10"', fill: `1"${fill}"` },
    attrBindings: {
        x: createLiteralAttrBinding(x),
        y: createLiteralAttrBinding(0),
        width: createLiteralAttrBinding(width),
        height: createLiteralAttrBinding(10),
        fill: createLiteralAttrBinding(fill),
    },
});

const makeCircle = (id: `id_${string}`, fill: string, r: number): SvgsElem => ({
    id,
    type: 'circle',
    label: `Circle ${id}`,
    attrs: { x: '1"0"', y: '1"0"', r: `1"${r}"`, fill: `1"${fill}"` },
    attrBindings: {
        x: createLiteralAttrBinding(0),
        y: createLiteralAttrBinding(0),
        r: createLiteralAttrBinding(r),
        fill: createLiteralAttrBinding(fill),
    },
});

describe('relation-only group operations', () => {
    it('groups selected elements without storing SVG attrs on <g> and flattens nested groups', () => {
        const r1 = makeRect('id_r1', '#FF0000', 20);
        const r2 = makeRect('id_r2', '#00FF00', 30);
        const c1 = makeCircle('id_c1', '#FF0000', 5);

        expect(canGroupSelected([r1, r2], new Set([r1.id, r2.id]))).toBe(true);
        const grouped = groupSelectedSvgs([r1, r2, c1], new Set([r1.id, r2.id]), '组A')!;
        expect(grouped.svgs).toHaveLength(2);
        const groupA = grouped.svgs[0];
        expect(isUserGroup(groupA)).toBe(true);
        expect(groupA.attrs).toEqual({});
        expect(groupA.attrBindings).toEqual({});
        expect(groupA.children?.map(c => c.id)).toEqual([r1.id, r2.id]);

        // Grouping an existing group with another shape flattens instead of nesting groups
        const regrouped = groupSelectedSvgs(grouped.svgs, new Set([groupA.id, c1.id]), '组B')!;
        expect(regrouped.svgs).toHaveLength(1);
        const groupB = regrouped.svgs[0];
        expect(groupB.attrs).toEqual({});
        expect(groupB.children?.every(c => !isUserGroup(c))).toBe(true);
        expect(groupB.children?.map(c => c.id)).toEqual([r1.id, r2.id, c1.id]);

        // Ungroup restores individual children
        expect(canUngroupSelected(regrouped.svgs, new Set([groupB.id]))).toBe(true);
        const ungrouped = ungroupSelectedSvgs(regrouped.svgs, new Set([groupB.id]))!;
        expect(ungrouped.svgs.map(s => s.id)).toEqual([r1.id, r2.id, c1.id]);
        expect(ungrouped.ungroupedIds).toEqual([r1.id, r2.id, c1.id]);
    });

    it('enters the parent group first when clicking a member on canvas unless that child is already individually selected', () => {
        const r1 = makeRect('id_r1', '#FF0000', 20);
        const r2 = makeRect('id_r2', '#00FF00', 30);
        const grouped = groupSelectedSvgs([r1, r2], new Set([r1.id, r2.id]))!;
        const groupId = grouped.groupId;

        expect(getEffectiveCanvasSelectionId(grouped.svgs, r1.id, new Set())).toBe(groupId);
        expect(getEffectiveCanvasSelectionId(grouped.svgs, r1.id, new Set([groupId]))).toBe(groupId);
        // Once child is explicitly entered from the group panel, clicking it keeps single-child selection
        expect(getEffectiveCanvasSelectionId(grouped.svgs, r1.id, new Set([r1.id]))).toBe(r1.id);
    });

    it('reports mixed values as "..." and loops shared edits directly onto children without modifying <g>', () => {
        const r1 = makeRect('id_r1', '#FF0000', 20, 10);
        const r2 = makeRect('id_r2', '#00FF00', 20, 50);
        const c1 = makeCircle('id_c1', '#FF0000', 5);
        const grouped = groupSelectedSvgs([r1, r2, c1], new Set([r1.id, r2.id, c1.id]))!;
        const members = expandSelectedToMembers(grouped.svgs, new Set([grouped.groupId]));

        expect(getSharedAttrSummary(members, 'fill', [])).toMatchObject({
            applicableCount: 3,
            state: 'mixed',
            value: '...',
        });
        expect(getSharedAttrSummary(members, 'width', [])).toMatchObject({
            applicableCount: 2,
            state: 'same',
            value: '20',
        });
        expect(getSharedAttrSummary(members, 'x', [])).toMatchObject({
            applicableCount: 0,
            state: 'empty',
        });

        const memberIds = new Set(members.map(m => m.id));
        const nextSvgs = applySharedAttrToMembers(
            grouped.svgs,
            memberIds,
            'fill',
            createLiteralAttrBinding('#123456'),
            []
        );
        const updatedGroup = nextSvgs[0];
        expect(updatedGroup.attrs).toEqual({});
        expect(updatedGroup.attrBindings).toEqual({});
        expect(
            updatedGroup.children?.every(
                c => c.attrBindings?.fill?.kind === 'literal' && c.attrBindings.fill.value === '#123456'
            )
        ).toBe(true);

        // Width update applies only to rects, leaving circle untouched
        const nextWidthSvgs = applySharedAttrToMembers(nextSvgs, memberIds, 'width', createLiteralAttrBinding(40), []);
        const updatedChildren = nextWidthSvgs[0].children!;
        expect(updatedChildren[0].attrBindings?.width).toEqual(createLiteralAttrBinding(40));
        expect(updatedChildren[1].attrBindings?.width).toEqual(createLiteralAttrBinding(40));
        expect(updatedChildren[2].attrBindings?.width).toBeUndefined();
    });
});
