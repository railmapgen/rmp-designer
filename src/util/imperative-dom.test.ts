import {
    applyDragDomOffset,
    areSnapGuidesEqual,
    parseTranslateTransform,
    restoreDragDomTransforms,
    type DragDomTarget,
} from './imperative-dom';
import type { SnapGuide } from './smart-snap';

describe('imperative-dom', () => {
    it('parses translate transforms with comma, space, or missing y', () => {
        expect(parseTranslateTransform('translate(12.5, -4)')).toEqual({ x: 12.5, y: -4 });
        expect(parseTranslateTransform('translate(10 20)')).toEqual({ x: 10, y: 20 });
        expect(parseTranslateTransform('translate(15)')).toEqual({ x: 15, y: 0 });
        expect(parseTranslateTransform('rotate(45)')).toEqual({ x: 0, y: 0 });
        expect(parseTranslateTransform(null)).toEqual({ x: 0, y: 0 });
    });

    it('applies and restores drag DOM offsets respecting movable axes', () => {
        const g1 = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g1.setAttribute('transform', 'translate(10, 20)');
        const g2 = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        const targets: DragDomTarget[] = [
            {
                el: g1,
                baseTransform: 'translate(10, 20)',
                baseX: 10,
                baseY: 20,
                canMoveX: true,
                canMoveY: false,
            },
            {
                el: g2,
                baseTransform: null,
                baseX: 0,
                baseY: 0,
                canMoveX: true,
                canMoveY: true,
            },
        ];

        applyDragDomOffset(targets, overlay, 15, -5, { x: true, y: true });
        expect(g1.getAttribute('transform')).toBe('translate(25, 20)');
        expect(g2.getAttribute('transform')).toBe('translate(15, -5)');
        expect(overlay.getAttribute('transform')).toBe('translate(15, -5)');

        restoreDragDomTransforms(targets, overlay);
        expect(g1.getAttribute('transform')).toBe('translate(10, 20)');
        expect(g2.hasAttribute('transform')).toBe(false);
        expect(overlay.hasAttribute('transform')).toBe(false);
    });

    it('compares snap guide arrays structurally', () => {
        const alignA: SnapGuide = {
            kind: 'align',
            axis: 'x',
            position: 0,
            from: -20,
            to: 20,
            markers: [{ x: 0, y: 10 }],
            isOrigin: true,
        };
        const alignB: SnapGuide = {
            kind: 'align',
            axis: 'x',
            position: 0,
            from: -20,
            to: 20,
            markers: [{ x: 0, y: 10 }],
            isOrigin: true,
        };
        const alignDiff: SnapGuide = { ...alignB, position: 5 };

        expect(areSnapGuidesEqual([], [])).toBe(true);
        expect(areSnapGuidesEqual([alignA], [alignB])).toBe(true);
        expect(areSnapGuidesEqual([alignA], [alignDiff])).toBe(false);
        expect(areSnapGuidesEqual([alignA], [])).toBe(false);
    });
});
