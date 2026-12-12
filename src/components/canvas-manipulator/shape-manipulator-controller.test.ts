import { describe, expect, it } from 'vitest';
import { defaultParam, type Param, type SvgsElem } from '../../constants/constants';
import {
    buildManipulatorTarget,
    computeManipulatorDragUpdate,
    upsertRotateInTransform,
    upsertScaleInTransform,
} from './shape-manipulator-controller';

const makeRect = (overrides?: Partial<SvgsElem>): SvgsElem => ({
    id: 'id_rect1',
    type: 'rect',
    label: 'Box',
    attrs: { x: '1"10"', y: '1"20"', width: '1"20"', height: '1"10"', rx: '1"2"', ry: '1"2"' },
    attrBindings: {
        x: { kind: 'literal', value: 10 },
        y: { kind: 'literal', value: 20 },
        width: { kind: 'literal', value: 20 },
        height: { kind: 'literal', value: 10 },
        rx: { kind: 'literal', value: 2 },
        ry: { kind: 'literal', value: 2 },
    },
    ...overrides,
});

describe('shape manipulator controller', () => {
    it('resizes rectangle from west edge while updating x and width together', () => {
        const rect = makeRect();
        const param: Param = { ...defaultParam, svgs: [rect] };
        const target = buildManipulatorTarget(param, new Set([rect.id]), [])!;
        const result = computeManipulatorDragUpdate({
            param,
            target,
            handle: 'resize-w',
            pointer: { x: 4, y: 25 },
            startPointer: { x: 10, y: 25 },
            startTarget: target,
            targets: [],
            components: [],
            svgViewBoxZoom: 100,
            snapEnabled: false,
            shiftKey: false,
            altKey: false,
        })!;

        expect(result.svgs[0].attrBindings?.x).toEqual({ kind: 'literal', value: 4 });
        expect(result.svgs[0].attrBindings?.width).toEqual({ kind: 'literal', value: 26 });
    });

    it('clamps rectangle corner radius to half of the shorter side', () => {
        const rect = makeRect();
        const param: Param = { ...defaultParam, svgs: [rect] };
        const target = buildManipulatorTarget(param, new Set([rect.id]), [])!;
        const result = computeManipulatorDragUpdate({
            param,
            target,
            handle: 'rect-radius',
            pointer: { x: 25, y: 25 }, // 15px from left, but height=10 -> maxR=5
            startPointer: { x: 12, y: 22 },
            startTarget: target,
            targets: [],
            components: [],
            svgViewBoxZoom: 100,
            snapEnabled: false,
            shiftKey: false,
            altKey: false,
        })!;

        expect(result.svgs[0].attrBindings?.rx).toEqual({ kind: 'literal', value: 5 });
        expect(result.svgs[0].attrBindings?.ry).toEqual({ kind: 'literal', value: 5 });
    });

    it('blocks direct canvas resize when dimension is bound to a variable', () => {
        const rect = makeRect({
            attrBindings: {
                x: { kind: 'literal', value: 10 },
                y: { kind: 'literal', value: 20 },
                width: { kind: 'variable', componentId: 'v1' },
                height: { kind: 'literal', value: 10 },
            },
        });
        const param: Param = { ...defaultParam, svgs: [rect] };
        const target = buildManipulatorTarget(param, new Set([rect.id]), [])!;
        expect(target.locks.width).toBe(true);

        const result = computeManipulatorDragUpdate({
            param,
            target,
            handle: 'resize-e',
            pointer: { x: 40, y: 25 },
            startPointer: { x: 30, y: 25 },
            startTarget: target,
            targets: [],
            components: [],
            svgViewBoxZoom: 100,
            snapEnabled: false,
            shiftKey: false,
            altKey: false,
        });
        expect(result).toBeUndefined();
    });

    it('upserts rotate and scale cleanly inside transform strings', () => {
        expect(upsertRotateInTransform('', 45, 10, 5)).toBe('rotate(45, 10, 5)');
        expect(upsertRotateInTransform('scale(1.5) rotate(30, 10, 5)', 90, 10, 5)).toBe('scale(1.5) rotate(90, 10, 5)');
        expect(upsertScaleInTransform('rotate(45)', 1.5)).toBe('rotate(45) scale(1.5)');
        expect(upsertScaleInTransform('scale(2) rotate(45)', 1)).toBe('rotate(45)');
    });
});
