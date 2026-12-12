import { describe, expect, it } from 'vitest';
import {
    getSnapThreshold,
    makeSnapBox,
    snapCoordinate,
    snapMatchingDimensions,
    snapMoveBox,
    snapRotationAngle,
} from './smart-snap';

describe('Office-style smart snapping engine', () => {
    it('scales snap threshold smoothly with zoom', () => {
        expect(getSnapThreshold(100)).toBe(6);
        expect(getSnapThreshold(50)).toBe(3);
        expect(getSnapThreshold(5)).toBe(0.5);
        expect(getSnapThreshold(300)).toBe(12);
    });

    it('prioritizes snapping element center to canvas origin (0, 0)', () => {
        const moving = makeSnapBox(-4, -3.5, 10, 10); // center at (1, 1.5)
        const result = snapMoveBox({
            proposedBox: moving,
            targets: [],
            svgViewBoxZoom: 100,
            enabled: true,
        });

        expect(result.snappedX).toBe(true);
        expect(result.snappedY).toBe(true);
        expect(moving.centerX + result.dx).toBeCloseTo(0, 5);
        expect(moving.centerY + result.dy).toBeCloseTo(0, 5);
        expect(result.guides.every(g => g.kind === 'align' && g.isOrigin)).toBe(true);
    });

    it('snaps center-to-center and edge-to-edge with other shapes', () => {
        const target = makeSnapBox(40, 20, 20, 10, 'id_target'); // center (50, 25), left 40, top 20
        const moving = makeSnapBox(42, 40, 20, 10, 'id_moving'); // center (52, 45) -> within 6px of target centerX=50
        const result = snapMoveBox({
            proposedBox: moving,
            targets: [target],
            svgViewBoxZoom: 100,
            enabled: true,
        });

        expect(result.snappedX).toBe(true);
        expect(moving.centerX + result.dx).toBeCloseTo(50, 5);
        expect(result.guides.some(g => g.kind === 'align' && g.axis === 'x' && g.position === 50)).toBe(true);
    });

    it('snaps to equal midpoint spacing between two aligned elements', () => {
        const leftBox = makeSnapBox(0, 50, 10, 10, 'id_a'); // [0..10]
        const rightBox = makeSnapBox(40, 50, 10, 10, 'id_b'); // [40..50]
        // Available gap between 10 and 40 is 30; moving width=10 -> ideal left=20 (gap=10 each side)
        const moving = makeSnapBox(21.5, 50, 10, 10, 'id_m');
        const result = snapMoveBox({
            proposedBox: moving,
            targets: [leftBox, rightBox],
            svgViewBoxZoom: 100,
            enabled: true,
        });

        expect(result.snappedX).toBe(true);
        expect(moving.left + result.dx).toBeCloseTo(20, 5);
        expect(result.guides.some(g => g.kind === 'spacing' && g.axis === 'x')).toBe(true);
    });

    it('snaps to equal-gap extension after two elements', () => {
        const a = makeSnapBox(10, 50, 10, 10, 'id_a'); // [10..20]
        const b = makeSnapBox(30, 50, 10, 10, 'id_b'); // [30..40], gap = 10
        // Ideal after B is left = 50
        const moving = makeSnapBox(48.5, 50, 10, 10, 'id_m');
        const result = snapMoveBox({
            proposedBox: moving,
            targets: [a, b],
            svgViewBoxZoom: 100,
            enabled: true,
        });

        expect(result.snappedX).toBe(true);
        expect(moving.left + result.dx).toBeCloseTo(50, 5);
        expect(result.guides.some(g => g.kind === 'spacing')).toBe(true);
    });

    it('bypasses all snapping when Alt/Option bypass is true or disabled', () => {
        const moving = makeSnapBox(-4, -3.5, 10, 10);
        const bypassed = snapMoveBox({
            proposedBox: moving,
            targets: [],
            svgViewBoxZoom: 100,
            enabled: true,
            bypass: true,
        });
        expect(bypassed.dx).toBe(0);
        expect(bypassed.dy).toBe(0);
        expect(bypassed.guides).toHaveLength(0);
    });

    it('snaps active edges and matches equal width/height like Office', () => {
        const target = makeSnapBox(20, 20, 16, 8, 'id_t');
        const edgeRes = snapCoordinate({
            value: 34.5,
            axis: 'x',
            crossStart: 0,
            crossEnd: 10,
            targets: [target],
            svgViewBoxZoom: 100,
            enabled: true,
        });
        expect(edgeRes.snapped).toBe(true);
        expect(edgeRes.value).toBe(36); // target.right

        const dimRes = snapMatchingDimensions({
            box: makeSnapBox(0, 50, 15.2, 7.6),
            targets: [target],
            svgViewBoxZoom: 100,
            enabled: true,
        });
        expect(dimRes.snappedWidth).toBe(true);
        expect(dimRes.width).toBe(16);
        expect(dimRes.snappedHeight).toBe(true);
        expect(dimRes.height).toBe(8);
        expect(dimRes.guides.filter(g => g.kind === 'size-match')).toHaveLength(2);
    });

    it('snaps rotation gently to 45° multiples and to 15° with Shift', () => {
        expect(snapRotationAngle(43, { enabled: true })).toEqual({ angle: 45, snapped: true });
        expect(snapRotationAngle(28, { enabled: true })).toEqual({ angle: 28, snapped: false });
        expect(snapRotationAngle(28, { enabled: true, shiftKey: true })).toEqual({ angle: 30, snapped: true });
        expect(snapRotationAngle(43, { enabled: true, bypass: true })).toEqual({ angle: 43, snapped: false });
    });
});
