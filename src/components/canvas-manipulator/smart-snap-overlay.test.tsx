import React from 'react';
import { render } from '@testing-library/react';
import type { SnapGuide } from '../../util/smart-snap';
import { SmartSnapOverlay } from './smart-snap-overlay';

const sampleGuides: SnapGuide[] = [
    {
        kind: 'align',
        axis: 'x',
        position: 0,
        from: -20,
        to: 20,
        markers: [{ x: 0, y: 0 }],
        isOrigin: true,
        label: 'X=0',
    },
    {
        kind: 'spacing',
        axis: 'x',
        segments: [{ start: 10, end: 30, crossPos: 5, gap: 20 }],
    },
    {
        kind: 'size-match',
        axis: 'x',
        size: 16,
        boxes: [{ start: 0, end: 16, crossPos: 20 }],
    },
];

describe('SmartSnapOverlay', () => {
    it('keeps snap strokes and pill text at constant screen-pixel sizes across zoom levels', () => {
        for (const zoom of [5, 20, 100, 400]) {
            const { container, unmount } = render(
                <svg>
                    <SmartSnapOverlay guides={sampleGuides} svgViewBoxZoom={zoom} />
                </svg>
            );
            const expectedScale = zoom / 100;
            const screenFactor = 100 / zoom;

            // Guide stroke width in screen pixels stays fixed at 1.15px
            const firstLine = container.querySelector('line')!;
            expect(Number(firstLine.getAttribute('stroke-width')) * screenFactor).toBeCloseTo(1.15, 6);

            // All snap label pills render at fixed pixel fontSize="10" inside scale(zoom / 100)
            const texts = Array.from(container.querySelectorAll('text'));
            expect(texts).toHaveLength(3);
            for (const textEl of texts) {
                expect(textEl.getAttribute('font-size')).toBe('10');
                const pillGroup = textEl.parentElement!;
                expect(pillGroup.getAttribute('transform')).toContain(`scale(${expectedScale})`);
            }

            unmount();
        }
    });
});
