import { ColourHex, MonoColour } from '@railmapgen/rmg-palette-resources';
import { CityCode, defaultColorTheme, type Theme } from '../../constants/constants';

export const normalizeHexColor = (value: string | undefined): ColourHex | undefined => {
    if (!value) return undefined;
    const trimmed = value.trim().toLowerCase();
    if (!trimmed || trimmed === 'none' || trimmed === 'transparent') return undefined;
    if (trimmed === 'white') return '#FFFFFF';
    if (trimmed === 'black') return '#000000';
    if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
        return trimmed.toUpperCase() as ColourHex;
    }
    const shortMatch = trimmed.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
    if (shortMatch) {
        const [, r, g, b] = shortMatch;
        return `#${r}${r}${g}${g}${b}${b}`.toUpperCase() as ColourHex;
    }
    return undefined;
};

const parseHexToRgb = (hex: ColourHex): [number, number, number] => {
    const normalized = normalizeHexColor(hex) ?? '#000000';
    return [
        parseInt(normalized.slice(1, 3), 16),
        parseInt(normalized.slice(3, 5), 16),
        parseInt(normalized.slice(5, 7), 16),
    ];
};

export const getContrastMonoColour = (hex: ColourHex): MonoColour => {
    const [r, g, b] = parseHexToRgb(hex);
    return 0.299 * r + 0.587 * g + 0.114 * b > 186 ? MonoColour.black : MonoColour.white;
};

export const hexToPaletteTheme = (value: string | undefined, fallback: Theme = defaultColorTheme): Theme => {
    const hex = normalizeHexColor(value);
    if (!hex) return fallback;
    return [CityCode.Other, 'other', hex, getContrastMonoColour(hex)];
};

export default class ColourUtil {
    private static hexToRgb(hex: ColourHex): [number, number, number] {
        return parseHexToRgb(hex);
    }

    public static fade(hex: ColourHex, alpha: number): `rgba(${string})` {
        return `rgba(${[...this.hexToRgb(hex), alpha].join(',')})`;
    }

    public static euclideanDistance(hex1: ColourHex, hex2: ColourHex): number {
        return this.hexToRgb(hex1).reduce((acc, cur, idx) => {
            return acc + Math.pow(cur - this.hexToRgb(hex2)[idx], 2);
        }, 0);
    }
}
