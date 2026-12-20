import { createLiteralAttrBinding, type AttrBinding } from './attr-binding';
import type { Components } from './components';
import type { SvgsElem } from './constants';
import { compileAttrRecord, evaluateAttrBinding } from '../util/attr-binding';
import { getBindingForAttr } from '../util/svg-panel';

export interface SvgStylePreset {
    id: string;
    labelKey: string;
    specLabelKey: string;
    /** Dark stage background for light/white text presets */
    darkStage?: boolean;
    /** Show a faint horizontal RMP rail line behind the preview shape */
    showTrackRef?: boolean;
    attrBindings: Record<string, AttrBinding>;
}

const lit = (value: string | number | boolean): AttrBinding => createLiteralAttrBinding(value);

export const SVG_STYLE_PRESETS: Record<string, SvgStylePreset[]> = {
    circle: [
        {
            id: 'circle-micro-3',
            labelKey: 'presets.circle.micro3',
            specLabelKey: 'presets.styleSpecs.circle.micro3',
            showTrackRef: true,
            attrBindings: {
                r: lit(3),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-color-ring-3',
            labelKey: 'presets.circle.colorRing3',
            specLabelKey: 'presets.styleSpecs.circle.colorRing3',
            showTrackRef: true,
            attrBindings: {
                r: lit(3),
                fill: lit('#FFFFFF'),
                stroke: lit('#E4002B'),
                'stroke-width': lit(1),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-beijing-4',
            labelKey: 'presets.circle.beijing4',
            specLabelKey: 'presets.styleSpecs.circle.beijing4',
            showTrackRef: true,
            attrBindings: {
                r: lit(4),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-shanghai-5',
            labelKey: 'presets.circle.shanghai5',
            specLabelKey: 'presets.styleSpecs.circle.shanghai5',
            showTrackRef: true,
            attrBindings: {
                r: lit(5),
                fill: lit('#FFFFFF'),
                stroke: lit('#393332'),
                'stroke-width': lit(1),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-dashed-4',
            labelKey: 'presets.circle.dashed4',
            specLabelKey: 'presets.styleSpecs.circle.dashed4',
            showTrackRef: true,
            attrBindings: {
                r: lit(4),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit('1.5'),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-transfer-7',
            labelKey: 'presets.circle.transfer7',
            specLabelKey: 'presets.styleSpecs.circle.transfer7',
            showTrackRef: true,
            attrBindings: {
                r: lit(7),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(2),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-solid-dot-3',
            labelKey: 'presets.circle.solidDot3',
            specLabelKey: 'presets.styleSpecs.circle.solidDot3',
            showTrackRef: true,
            attrBindings: {
                r: lit(3),
                fill: lit('#C23A30'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
    ],
    rect: [
        {
            id: 'rect-square-3-round',
            labelKey: 'presets.rect.square3Round',
            specLabelKey: 'presets.styleSpecs.rect.square3Round',
            showTrackRef: true,
            attrBindings: {
                width: lit(3),
                height: lit(3),
                rx: lit(0.5),
                ry: lit(0.5),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-square-3-sharp',
            labelKey: 'presets.rect.square3Sharp',
            specLabelKey: 'presets.styleSpecs.rect.square3Sharp',
            showTrackRef: true,
            attrBindings: {
                width: lit(3),
                height: lit(3),
                rx: lit(0),
                ry: lit(0),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-tick-bar',
            labelKey: 'presets.rect.tickBar',
            specLabelKey: 'presets.styleSpecs.rect.tickBar',
            showTrackRef: true,
            attrBindings: {
                width: lit(4),
                height: lit(8),
                rx: lit(0),
                ry: lit(0),
                fill: lit('#E4002B'),
                stroke: lit('none'),
                'stroke-width': lit(0),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-capsule-int',
            labelKey: 'presets.rect.capsuleInt',
            specLabelKey: 'presets.styleSpecs.rect.capsuleInt',
            showTrackRef: true,
            attrBindings: {
                width: lit(15),
                height: lit(9),
                rx: lit(4.5),
                ry: lit(4.5),
                fill: lit('#FFFFFF'),
                stroke: lit('#393332'),
                'stroke-width': lit(1),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-cq-square',
            labelKey: 'presets.rect.cqSquare',
            specLabelKey: 'presets.styleSpecs.rect.cqSquare',
            showTrackRef: true,
            attrBindings: {
                width: lit(12),
                height: lit(12),
                rx: lit(2),
                ry: lit(2),
                fill: lit('#FFFFFF'),
                stroke: lit('#E4002B'),
                'stroke-width': lit(1.2),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-tokyo-badge',
            labelKey: 'presets.rect.tokyoBadge',
            specLabelKey: 'presets.styleSpecs.rect.tokyoBadge',
            showTrackRef: true,
            attrBindings: {
                width: lit(10),
                height: lit(15),
                rx: lit(2),
                ry: lit(2),
                fill: lit('#FFFFFF'),
                stroke: lit('#0072BC'),
                'stroke-width': lit(1.5),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-mrt-pill',
            labelKey: 'presets.rect.mrtPill',
            specLabelKey: 'presets.styleSpecs.rect.mrtPill',
            showTrackRef: true,
            attrBindings: {
                width: lit(18),
                height: lit(10),
                rx: lit(3),
                ry: lit(6),
                fill: lit('#009645'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(1),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-jr-black',
            labelKey: 'presets.rect.jrBlack',
            specLabelKey: 'presets.styleSpecs.rect.jrBlack',
            showTrackRef: true,
            attrBindings: {
                width: lit(18),
                height: lit(9),
                rx: lit(4.5),
                ry: lit(4.5),
                fill: lit('#000000'),
                stroke: lit('none'),
                'stroke-width': lit(0),
                opacity: lit(1),
            },
        },
    ],
    polygon: [
        {
            id: 'polygon-hex-outline',
            labelKey: 'presets.polygon.hexOutline',
            specLabelKey: 'presets.styleSpecs.polygon.hexOutline',
            showTrackRef: true,
            attrBindings: {
                points: lit('-3,-5 3,-5 6,0 3,5 -3,5 -6,0'),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-diamond',
            labelKey: 'presets.polygon.diamond',
            specLabelKey: 'presets.styleSpecs.polygon.diamond',
            showTrackRef: true,
            attrBindings: {
                points: lit('0,-5 5,0 0,5 -5,0'),
                fill: lit('#FFFFFF'),
                stroke: lit('#E4002B'),
                'stroke-width': lit(1),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-arrow',
            labelKey: 'presets.polygon.arrow',
            specLabelKey: 'presets.styleSpecs.polygon.arrow',
            showTrackRef: true,
            attrBindings: {
                points: lit('-4,-3.5 5,0 -4,3.5'),
                fill: lit('#E4002B'),
                stroke: lit('none'),
                'stroke-width': lit(0),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-hex-solid',
            labelKey: 'presets.polygon.hexSolid',
            specLabelKey: 'presets.styleSpecs.polygon.hexSolid',
            showTrackRef: true,
            attrBindings: {
                points: lit('-3,-5 3,-5 6,0 3,5 -3,5 -6,0'),
                fill: lit('#0072BC'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.5),
                opacity: lit(1),
            },
        },
    ],
    path: [
        {
            id: 'path-thin',
            labelKey: 'presets.path.thin',
            specLabelKey: 'presets.styleSpecs.path.thin',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-linecap': lit('round'),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'path-main-line',
            labelKey: 'presets.path.mainLine',
            specLabelKey: 'presets.styleSpecs.path.mainLine',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#C23A30'),
                'stroke-width': lit(5),
                'stroke-linecap': lit('round'),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'path-dashed',
            labelKey: 'presets.path.dashed',
            specLabelKey: 'presets.styleSpecs.path.dashed',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#000000'),
                'stroke-width': lit(1.5),
                'stroke-linecap': lit('butt'),
                'stroke-dasharray': lit('3 2'),
                opacity: lit(1),
            },
        },
        {
            id: 'path-rail-bold',
            labelKey: 'presets.path.railBold',
            specLabelKey: 'presets.styleSpecs.path.railBold',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#393332'),
                'stroke-width': lit(3),
                'stroke-linecap': lit('square'),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
    ],
    text: [
        {
            id: 'text-zh-main',
            labelKey: 'presets.text.zhMain',
            specLabelKey: 'presets.styleSpecs.text.zhMain',
            attrBindings: {
                className: lit('rmp-name__zh'),
                'font-size': lit(12),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-en-sub',
            labelKey: 'presets.text.enSub',
            specLabelKey: 'presets.styleSpecs.text.enSub',
            attrBindings: {
                className: lit('rmp-name__en'),
                'font-size': lit(6.5),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-badge-white',
            labelKey: 'presets.text.badgeWhite',
            specLabelKey: 'presets.styleSpecs.text.badgeWhite',
            darkStage: true,
            attrBindings: {
                className: lit('rmp-name__tokyo_en'),
                'font-size': lit(7),
                'font-weight': lit('bold'),
                fill: lit('#FFFFFF'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('central'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-mtr-zh',
            labelKey: 'presets.text.mtrZh',
            specLabelKey: 'presets.styleSpecs.text.mtrZh',
            attrBindings: {
                className: lit('rmp-name__mtr__zh'),
                'font-size': lit(10),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-jr-ja',
            labelKey: 'presets.text.jrJa',
            specLabelKey: 'presets.styleSpecs.text.jrJa',
            attrBindings: {
                className: lit('rmp-name__jreast_ja'),
                'font-size': lit(10),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
    ],
};

export const getStylePresetsForType = (type: string): SvgStylePreset[] => SVG_STYLE_PRESETS[type] ?? [];

/**
 * Applies a style preset to an element while preserving its x/y position and unrelated attributes.
 */
export const applyStylePresetToElem = (elem: SvgsElem, preset: SvgStylePreset, components: Components[]): SvgsElem => {
    const nextAttrBindings: Record<string, AttrBinding> = {
        ...(elem.attrBindings ?? {}),
    };

    Object.entries(preset.attrBindings).forEach(([key, binding]) => {
        nextAttrBindings[key] = structuredClone(binding);
    });

    return {
        ...elem,
        attrBindings: nextAttrBindings,
        attrs: compileAttrRecord(elem.attrs, nextAttrBindings, components),
    };
};

const normalizeComparableValue = (value: unknown): string => {
    if (value === undefined || value === null) return '';
    if (typeof value === 'number') return String(Number(value.toFixed(4)));
    const str = String(value).trim();
    if (/^#[0-9a-f]{3,8}$/i.test(str)) return str.toUpperCase();
    if (str === 'white') return '#FFFFFF';
    if (str === 'black') return '#000000';
    return str;
};

/**
 * Returns the id of the style preset that matches the element's current evaluated values, if any.
 */
export const matchStylePreset = (
    elem: SvgsElem,
    presets: SvgStylePreset[],
    components: Components[]
): string | undefined => {
    for (const preset of presets) {
        const matched = Object.entries(preset.attrBindings).every(([key, presetBinding]) => {
            const currentBinding = getBindingForAttr(key, elem, components);
            const currentEval = evaluateAttrBinding(currentBinding, { components });
            const presetEval = evaluateAttrBinding(presetBinding, { components });
            if (currentEval.error || presetEval.error) return false;
            return normalizeComparableValue(currentEval.value) === normalizeComparableValue(presetEval.value);
        });
        if (matched) return preset.id;
    }
    return undefined;
};
