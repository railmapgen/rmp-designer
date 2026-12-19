import { describe, expect, it } from 'vitest';
import { createLiteralAttrBinding } from './attr-binding';
import {
    applyPatternPresetToElem,
    createPatternElemFromPreset,
    getPatternSlotBindings,
    PATTERN_PRESETS,
    updatePatternSlotBinding,
} from './pattern-presets';

describe('RMP interchange pattern presets', () => {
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

    it('builds valid children for every registered RMP pattern preset', () => {
        for (const preset of PATTERN_PRESETS) {
            const elem = createPatternElemFromPreset(preset.id, 0, 0, []);
            expect(elem.children?.length).toBeGreaterThan(0);
            expect(getPatternSlotBindings(elem, []).length).toBe(preset.colorSlots.length);
        }
    });
});
