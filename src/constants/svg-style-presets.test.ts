import { describe, expect, it } from 'vitest';
import type { SvgsElem } from './constants';
import {
    applyStylePresetToElem,
    getStylePresetsForType,
    matchStylePreset,
    SVG_STYLE_PRESETS,
} from './svg-style-presets';
import { evaluateSvgAttrs } from '../util/attr-binding';

describe('RMP-inspired SVG style presets', () => {
    it('provides micro station R=3 stroke=0.5 preset for circles and 3x3 rounded preset for rects', () => {
        const circlePresets = getStylePresetsForType('circle');
        const rectPresets = getStylePresetsForType('rect');

        expect(circlePresets.some(p => p.id === 'circle-micro-3')).toBe(true);
        expect(rectPresets.some(p => p.id === 'rect-square-3-round')).toBe(true);
    });

    it('includes world-metro-inspired presets across circle, rect, polygon, path, and text with unique ids', () => {
        const allPresets = Object.values(SVG_STYLE_PRESETS).flat();
        const uniqueIds = new Set(allPresets.map(p => p.id));
        expect(uniqueIds.size).toBe(allPresets.length);
        expect(allPresets.length).toBe(50);

        expect(getStylePresetsForType('circle').some(p => p.id === 'circle-paris-halo')).toBe(true);
        expect(getStylePresetsForType('circle').some(p => p.id === 'circle-ny-express')).toBe(true);
        expect(getStylePresetsForType('rect').some(p => p.id === 'rect-aztec-squircle')).toBe(true);
        expect(getStylePresetsForType('rect').some(p => p.id === 'rect-dashed-planned')).toBe(true);
        expect(getStylePresetsForType('polygon').some(p => p.id === 'polygon-harbour-octagon')).toBe(true);
        expect(getStylePresetsForType('path').some(p => p.id === 'path-tram-fine')).toBe(true);
        expect(getStylePresetsForType('text').some(p => p.id === 'text-code-dark')).toBe(true);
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

    it('applies, evaluates without errors, and matches every registered style preset cleanly', () => {
        for (const [type, presets] of Object.entries(SVG_STYLE_PRESETS)) {
            const baseElem: SvgsElem = {
                id: `id_${type}_base`,
                type,
                label: type,
                attrs: { x: '1"10"', y: '1"-5"' },
                attrBindings: {
                    x: { kind: 'literal', value: 10 },
                    y: { kind: 'literal', value: -5 },
                },
            };

            for (const preset of presets) {
                const applied = applyStylePresetToElem(baseElem, preset, []);
                expect(applied.attrBindings?.x).toEqual({ kind: 'literal', value: 10 });
                expect(applied.attrBindings?.y).toEqual({ kind: 'literal', value: -5 });
                const evaluated = evaluateSvgAttrs(applied.attrs, applied.attrBindings, []);
                expect(evaluated.error).toBeUndefined();
                expect(matchStylePreset(applied, presets, [])).toBe(preset.id);
            }
        }
    });

    it('clears stroke-dasharray when switching from dashed rect preset back to a solid rect preset', () => {
        const rectPresets = getStylePresetsForType('rect');
        const dashed = rectPresets.find(p => p.id === 'rect-dashed-planned')!;
        const swiss = rectPresets.find(p => p.id === 'rect-swiss-pill')!;

        const baseRect: SvgsElem = {
            id: 'id_r1',
            type: 'rect',
            label: 'station',
            attrs: {},
            attrBindings: {},
        };

        const dashedElem = applyStylePresetToElem(baseRect, dashed, []);
        expect(dashedElem.attrBindings?.['stroke-dasharray']).toEqual({ kind: 'literal', value: '2 1.2' });

        const solidElem = applyStylePresetToElem(dashedElem, swiss, []);
        expect(solidElem.attrBindings?.['stroke-dasharray']).toEqual({ kind: 'literal', value: '' });
        expect(matchStylePreset(solidElem, rectPresets, [])).toBe('rect-swiss-pill');
    });
});
