import { describe, expect, it } from 'vitest';
import type { SvgsElem } from './constants';
import { applyStylePresetToElem, getStylePresetsForType, matchStylePreset } from './svg-style-presets';

describe('RMP-inspired SVG style presets', () => {
    it('provides micro station R=3 stroke=0.5 preset for circles and 3x3 rounded preset for rects', () => {
        const circlePresets = getStylePresetsForType('circle');
        const rectPresets = getStylePresetsForType('rect');

        expect(circlePresets.some(p => p.id === 'circle-micro-3')).toBe(true);
        expect(rectPresets.some(p => p.id === 'rect-square-3-round')).toBe(true);
    });

    it('preserves x/y position when applying a preset and matches accurately afterwards', () => {
        const baseCircle: SvgsElem = {
            id: 'id_c1',
            type: 'circle',
            label: 'station',
            attrs: { x: '1"25"', y: '1"-15"', r: '1"10"' },
            attrBindings: {
                x: { kind: 'literal', value: 25 },
                y: { kind: 'literal', value: -15 },
                r: { kind: 'literal', value: 10 },
            },
        };

        const presets = getStylePresetsForType('circle');
        const microPreset = presets.find(p => p.id === 'circle-micro-3')!;
        const updated = applyStylePresetToElem(baseCircle, microPreset, []);

        expect(updated.attrBindings?.x).toEqual({ kind: 'literal', value: 25 });
        expect(updated.attrBindings?.y).toEqual({ kind: 'literal', value: -15 });
        expect(updated.attrBindings?.r).toEqual({ kind: 'literal', value: 3 });
        expect(updated.attrBindings?.['stroke-width']).toEqual({ kind: 'literal', value: 0.5 });
        expect(matchStylePreset(updated, presets, [])).toBe('circle-micro-3');
    });
});
