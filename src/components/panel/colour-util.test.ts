import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { CityCode, defaultColorTheme } from '../../constants/constants';
import { getContrastMonoColour, hexToPaletteTheme, normalizeHexColor } from './colour-util';

describe('colour-util helpers', () => {
    it('normalizes 6-digit hex, 3-digit shorthand, white, and black', () => {
        expect(normalizeHexColor('#c23a30')).toBe('#C23A30');
        expect(normalizeHexColor('#abc')).toBe('#AABBCC');
        expect(normalizeHexColor(' #0f8 ')).toBe('#00FF88');
        expect(normalizeHexColor('white')).toBe('#FFFFFF');
        expect(normalizeHexColor('BLACK')).toBe('#000000');
    });

    it('returns undefined for none, transparent, empty, or invalid colour values', () => {
        expect(normalizeHexColor(undefined)).toBeUndefined();
        expect(normalizeHexColor('')).toBeUndefined();
        expect(normalizeHexColor('none')).toBeUndefined();
        expect(normalizeHexColor('transparent')).toBeUndefined();
        expect(normalizeHexColor('rgb(1, 2, 3)')).toBeUndefined();
        expect(normalizeHexColor('#12345')).toBeUndefined();
    });

    it('computes high-contrast mono foreground colour', () => {
        expect(getContrastMonoColour('#FFFFFF')).toBe(MonoColour.black);
        expect(getContrastMonoColour('#FDE047')).toBe(MonoColour.black);
        expect(getContrastMonoColour('#000000')).toBe(MonoColour.white);
        expect(getContrastMonoColour('#C23A30')).toBe(MonoColour.white);
    });

    it('converts colour strings into valid rmg-palette Theme tuples with fallback', () => {
        expect(hexToPaletteTheme('#0072bc')).toEqual([CityCode.Other, 'other', '#0072BC', MonoColour.white]);
        expect(hexToPaletteTheme('#fff')).toEqual([CityCode.Other, 'other', '#FFFFFF', MonoColour.black]);
        expect(hexToPaletteTheme('none')).toEqual(defaultColorTheme);
        expect(hexToPaletteTheme('invalid')).toEqual(defaultColorTheme);
    });
});
