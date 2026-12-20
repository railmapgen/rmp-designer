import { describe, expect, it } from 'vitest';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { createLiteralAttrBinding } from './attr-binding';
import type { Components } from './components';
import { CityCode, type SvgsElem } from './constants';
import {
    applyPatternPresetToElem,
    createPatternElemFromPreset,
    getPatternSlotBindings,
    PATTERN_PRESETS,
    updatePatternSlotBinding,
} from './pattern-presets';
import { evaluateSvgAttrs } from '../util/attr-binding';

const assertNoEvalErrors = (elem: SvgsElem, components: Components[]) => {
    const res = evaluateSvgAttrs(elem.attrs, elem.attrBindings, components);
    expect(res.error).toBeUndefined();
    for (const child of elem.children ?? []) {
        assertNoEvalErrors(child, components);
    }
};

describe('RMP interchange and world-metro pattern presets', () => {
    it('creates a locked pattern element with isPattern=true and valid children', () => {
        const elem = createPatternElemFromPreset('rmp-bjsubway-int', 12, -8, []);
        expect(elem.isPattern).toBe(true);
        expect(elem.type).toBe('g');
        expect(elem.patternPresetId).toBe('rmp-bjsubway-int');
        expect(elem.attrBindings?.x).toEqual({ kind: 'literal', value: 12 });
        expect(elem.attrBindings?.y).toEqual({ kind: 'literal', value: -8 });
        expect(elem.children?.length).toBeGreaterThan(0);
    });

    it('switches presets and updates multi-line color slots cleanly', () => {
        const elem = createPatternElemFromPreset('rmp-bjsubway-int', 0, 0, []);
        const switched = applyPatternPresetToElem(elem, 'rmp-kunming-2', []);
        expect(switched.patternPresetId).toBe('rmp-kunming-2');

        const slotsBefore = getPatternSlotBindings(switched, []);
        expect(slotsBefore).toHaveLength(2);

        const recolored = updatePatternSlotBinding(switched, 'primary', createLiteralAttrBinding('#123456'), []);
        const slotsAfter = getPatternSlotBindings(recolored, []);
        expect(slotsAfter[0].evaluatedColor).toBe('#123456');
    });

    it('registers unique ids and builds valid children + updatable color slots for every preset', () => {
        const ids = new Set(PATTERN_PRESETS.map(p => p.id));
        expect(ids.size).toBe(PATTERN_PRESETS.length);
        expect(PATTERN_PRESETS.length).toBe(22);

        const categories = new Set(PATTERN_PRESETS.map(p => p.category));
        expect(categories).toEqual(new Set(['station', 'interchange', 'marker']));

        const themeVar: Components = {
            id: 'component_lineColor',
            label: 'lineColor',
            name: 'Line Colour',
            type: 'color',
            defaultValue: [CityCode.Other, 'other', '#336699', MonoColour.white],
        };

        for (const preset of PATTERN_PRESETS) {
            const elem = createPatternElemFromPreset(preset.id, 0, 0, []);
            expect(elem.children?.length).toBeGreaterThan(0);
            assertNoEvalErrors(elem, []);

            const slots = getPatternSlotBindings(elem, []);
            expect(slots.length).toBe(preset.colorSlots.length);

            // Verify every color slot updates its target(s) both with literal color and color variable binding
            let updated = elem;
            for (let i = 0; i < preset.colorSlots.length; i++) {
                const slot = preset.colorSlots[i];
                const testHex = `#11223${i}`;
                updated = updatePatternSlotBinding(updated, slot.id, createLiteralAttrBinding(testHex), []);
                expect(getPatternSlotBindings(updated, [])[i].evaluatedColor).toBe(testHex);

                updated = updatePatternSlotBinding(
                    updated,
                    slot.id,
                    { kind: 'variable', componentId: themeVar.id, path: 'hex' },
                    [themeVar]
                );
                expect(getPatternSlotBindings(updated, [themeVar])[i].evaluatedColor).toBe('#336699');
            }
            assertNoEvalErrors(updated, [themeVar]);
        }
    });
});
