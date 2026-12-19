import { describe, expect, it } from 'vitest';
import type { Components } from '../components';
import { defaultParam, type Param } from '../constants';
import { SvgsType } from '../svgs';
import { conditionalBindingToFormulaText, evaluateAttrBinding, evaluateSvgAttrs } from '../../util/attr-binding';
import { isUserGroup } from '../../util/group-ops';
import { normalizeParamForDesigner, stringifyParam } from '../../util/save';
import { countSvgNodes } from '../../util/svg-node-count';
import {
    applyStationNameDragDelta,
    applyStationNameState,
    DEFAULT_EN_FONT_CLASS,
    DEFAULT_EN_FONT_SIZE,
    DEFAULT_STATION_NAME_OFFSET_X,
    DEFAULT_STATION_NAME_OFFSET_Y,
    DEFAULT_ZH_FONT_CLASS,
    DEFAULT_ZH_FONT_SIZE,
    getCompositePresetById,
    getCompositePresetByToolType,
    getStationNameDragCapability,
    getStationNameMultilineLayout,
    isCompositePresetElem,
    isLockedContainerElem,
    NAME_OFFSET_X_OPTIONS,
    NAME_OFFSET_Y_OPTIONS,
    readStationNameState,
    STATION_NAME_COMPOSITE_ID,
    STATION_NAME_LINE_GAP,
    STATION_NAME_LINE_HEIGHT_RATIO,
    stationNameCompositePreset,
} from './index';

const withLiveOffsets = (
    components: Components[],
    offsetXVal: 'left' | 'middle' | 'right',
    offsetYVal: 'top' | 'middle' | 'bottom'
): Components[] =>
    components.map(c =>
        c.label === 'nameOffsetX'
            ? { ...c, value: offsetXVal }
            : c.label === 'nameOffsetY'
              ? { ...c, value: offsetYVal }
              : c
    );

describe('composite presets registry and station-name preset', () => {
    it('registers station-name in the composite registry and treats it as a locked atomic container', () => {
        expect(getCompositePresetById(STATION_NAME_COMPOSITE_ID)).toBe(stationNameCompositePreset);
        expect(getCompositePresetByToolType(SvgsType.StationName)).toBe(stationNameCompositePreset);

        const created = stationNameCompositePreset.create(0, 0, []);
        expect(isCompositePresetElem(created.elem)).toBe(true);
        expect(isLockedContainerElem(created.elem)).toBe(true);
        expect(isUserGroup(created.elem)).toBe(false);
        expect(countSvgNodes([created.elem])).toBe(1);
    });

    it('auto-creates and auto-binds nameOffsetX, nameOffsetY, TextCh, and TextEn starting at top-right', () => {
        const created = stationNameCompositePreset.create(0, 0, []);
        expect(created.addedComponents.map(c => c.label)).toEqual(['nameOffsetX', 'nameOffsetY', 'TextCh', 'TextEn']);

        const varX = created.nextComponents.find(c => c.label === 'nameOffsetX');
        const varY = created.nextComponents.find(c => c.label === 'nameOffsetY');
        const varCh = created.nextComponents.find(c => c.label === 'TextCh');
        const varEn = created.nextComponents.find(c => c.label === 'TextEn');

        expect(varX).toMatchObject({
            type: 'option',
            defaultValue: 'right',
            constraints: { options: ['left', 'middle', 'right'] },
        });
        expect(varY).toMatchObject({
            type: 'option',
            defaultValue: 'top',
            constraints: { options: ['top', 'middle', 'bottom'] },
        });
        expect(varCh).toMatchObject({ type: 'textarea', defaultValue: '车站' });
        expect(varEn).toMatchObject({ type: 'textarea', defaultValue: 'Station' });

        const [textCh, textEn] = created.elem.children ?? [];
        expect(textCh.label).toBe('TextCh');
        expect(textEn.label).toBe('TextEn');
        expect(textCh.attrBindings?._rmp_children_text).toEqual({ kind: 'variable', componentId: varCh?.id });
        expect(textEn.attrBindings?._rmp_children_text).toEqual({ kind: 'variable', componentId: varEn?.id });

        // Default live evaluation should be top-right
        const chAttrs = evaluateSvgAttrs(textCh.attrs, textCh.attrBindings, created.nextComponents).attrs;
        const enAttrs = evaluateSvgAttrs(textEn.attrs, textEn.attrBindings, created.nextComponents).attrs;
        expect(chAttrs.x).toBe(DEFAULT_STATION_NAME_OFFSET_X);
        expect(enAttrs.x).toBe(DEFAULT_STATION_NAME_OFFSET_X);
        expect(chAttrs['text-anchor']).toBe('start');
        expect(enAttrs['text-anchor']).toBe('start');
        expect(Number(chAttrs.y)).toBeLessThan(0);
        expect(Number(enAttrs.y)).toBeLessThan(0);
        expect(chAttrs._rmp_children_text).toBe('车站');
        expect(enAttrs._rmp_children_text).toBe('Station');
    });

    it('reuses existing matching textarea variables without creating duplicates and does not reuse single-line text vars', () => {
        const first = stationNameCompositePreset.create(0, 0, []);
        const second = stationNameCompositePreset.create(0, 0, first.nextComponents);

        expect(second.addedComponents).toHaveLength(0);
        expect(second.nextComponents).toHaveLength(first.nextComponents.length);

        const withSingleLineText: Components[] = [
            { id: 'legacy_ch', label: 'TextCh', name: 'TextCh', type: 'text', defaultValue: '旧站名' },
        ];
        const created = stationNameCompositePreset.create(0, 0, withSingleLineText);
        const createdCh = created.addedComponents.find(c => c.label.startsWith('TextCh'));
        expect(createdCh?.type).toBe('textarea');
        expect(createdCh?.id).not.toBe('legacy_ch');
    });

    it('computes symmetric multiline vertical layout (groupDy + up/down grow) for top, middle, and bottom alignments', () => {
        const created = stationNameCompositePreset.create(0, 0, []);
        const multilineComps = created.nextComponents.map(c =>
            c.label === 'TextCh'
                ? { ...c, value: '上海\n虹桥' }
                : c.label === 'TextEn'
                  ? { ...c, value: 'Shanghai\nHongqiao' }
                  : c
        );

        const zhLineHeight = Number((DEFAULT_ZH_FONT_SIZE * STATION_NAME_LINE_HEIGHT_RATIO).toFixed(2));
        const enLineHeight = Number((DEFAULT_EN_FONT_SIZE * STATION_NAME_LINE_HEIGHT_RATIO).toFixed(2));

        expect(getStationNameMultilineLayout(created.elem, created.nextComponents)).toEqual({
            groupDy: 0,
            zhLineHeight,
            enLineHeight,
            chGrow: 'up',
            enGrow: 'down',
        });
        expect(getStationNameMultilineLayout(created.elem, withLiveOffsets(multilineComps, 'right', 'top'))).toEqual({
            groupDy: Number((-enLineHeight).toFixed(2)),
            zhLineHeight,
            enLineHeight,
            chGrow: 'up',
            enGrow: 'down',
        });
        expect(getStationNameMultilineLayout(created.elem, withLiveOffsets(multilineComps, 'right', 'bottom'))).toEqual(
            {
                groupDy: zhLineHeight,
                zhLineHeight,
                enLineHeight,
                chGrow: 'up',
                enGrow: 'down',
            }
        );
        expect(getStationNameMultilineLayout(created.elem, withLiveOffsets(multilineComps, 'right', 'middle'))).toEqual(
            {
                groupDy: Number(((zhLineHeight - enLineHeight) / 2).toFixed(2)),
                zhLineHeight,
                enLineHeight,
                chGrow: 'up',
                enGrow: 'down',
            }
        );
    });

    it('evaluates all 9 positions with strict horizontal and vertical origin symmetry', () => {
        const created = stationNameCompositePreset.create(0, 0, []);
        const [textCh, textEn] = created.elem.children ?? [];

        const results: Record<string, { chX: number; chY: number; enX: number; enY: number; anchor: string }> = {};

        for (const ox of NAME_OFFSET_X_OPTIONS) {
            for (const oy of NAME_OFFSET_Y_OPTIONS) {
                const comps = withLiveOffsets(created.nextComponents, ox, oy);
                const ch = evaluateSvgAttrs(textCh.attrs, textCh.attrBindings, comps);
                const en = evaluateSvgAttrs(textEn.attrs, textEn.attrBindings, comps);
                expect(ch.error).toBeUndefined();
                expect(en.error).toBeUndefined();
                results[`${ox}-${oy}`] = {
                    chX: Number(ch.attrs.x),
                    chY: Number(ch.attrs.y),
                    enX: Number(en.attrs.x),
                    enY: Number(en.attrs.y),
                    anchor: String(ch.attrs['text-anchor']),
                };
            }
        }

        // Horizontal symmetry about x = 0 & expected text-anchor
        for (const oy of NAME_OFFSET_Y_OPTIONS) {
            expect(results[`left-${oy}`].chX).toBe(-DEFAULT_STATION_NAME_OFFSET_X);
            expect(results[`middle-${oy}`].chX).toBe(0);
            expect(results[`right-${oy}`].chX).toBe(DEFAULT_STATION_NAME_OFFSET_X);
            expect(results[`left-${oy}`].anchor).toBe('end');
            expect(results[`middle-${oy}`].anchor).toBe('middle');
            expect(results[`right-${oy}`].anchor).toBe('start');
        }

        // Vertical symmetry about y = 0 (both nearest-edge clearance and block center)
        const zhHalf = DEFAULT_ZH_FONT_SIZE / 2;
        const enHalf = DEFAULT_EN_FONT_SIZE / 2;
        for (const ox of NAME_OFFSET_X_OPTIONS) {
            const top = results[`${ox}-top`];
            const mid = results[`${ox}-middle`];
            const bot = results[`${ox}-bottom`];

            // Nearest edges clear origin by +/- offsetY
            expect(top.enY + enHalf).toBeCloseTo(-DEFAULT_STATION_NAME_OFFSET_Y, 5);
            expect(bot.chY - zhHalf).toBeCloseTo(DEFAULT_STATION_NAME_OFFSET_Y, 5);

            // Outer edges are mirror-symmetric about y = 0
            const topOuter = top.chY - zhHalf;
            const botOuter = bot.enY + enHalf;
            expect(topOuter).toBeCloseTo(-botOuter, 5);

            // Middle block is centered directly on y = 0 (supports 9th center position)
            const midTopEdge = mid.chY - zhHalf;
            const midBotEdge = mid.enY + enHalf;
            expect(midTopEdge + midBotEdge).toBeCloseTo(0, 5);
        }
    });

    it('drags symmetrically about origin in all quadrants, clamps at origin, and locks middle axes', () => {
        const created = stationNameCompositePreset.create(0, 0, []);

        // 1. In default (right, top): dragging right (+4) and up (-6) increases offsetX to 14 and offsetY to 14
        const draggedTR = applyStationNameDragDelta(created.elem, 4, -6, created.nextComponents);
        const stateTR = readStationNameState(draggedTR, created.nextComponents);
        expect(stateTR.offsetX).toBe(14);
        expect(stateTR.offsetY).toBe(14);

        // Verify mirrored (left, bottom) automatically moved symmetrically
        const lbComps = withLiveOffsets(created.nextComponents, 'left', 'bottom');
        const chLB = evaluateSvgAttrs(draggedTR.children![0].attrs, draggedTR.children![0].attrBindings, lbComps).attrs;
        expect(chLB.x).toBe(-14);
        expect(Number(chLB.y) - DEFAULT_ZH_FONT_SIZE / 2).toBeCloseTo(14, 5);

        // 2. Clamping prevents dragging past origin (offsetX >= 0, offsetY >= 0)
        const capTR = getStationNameDragCapability(draggedTR, created.nextComponents);
        expect(capTR.canMoveX).toBe(true);
        expect(capTR.canMoveY).toBe(true);
        expect(capTR.clampDelta?.(-30, 30)).toEqual({ dx: -14, dy: 14 });
        const clamped = applyStationNameDragDelta(draggedTR, -30, 30, created.nextComponents);
        expect(readStationNameState(clamped, created.nextComponents)).toMatchObject({ offsetX: 0, offsetY: 0 });

        // 3. In (left, bottom): dragging left (-3) and down (+5) increases offsets symmetrically
        const draggedLB = applyStationNameDragDelta(draggedTR, -3, 5, lbComps);
        expect(readStationNameState(draggedLB, lbComps)).toMatchObject({ offsetX: 17, offsetY: 19 });

        // 4. In (middle, middle): both axes are locked to origin symmetry axes
        const mmComps = withLiveOffsets(created.nextComponents, 'middle', 'middle');
        const capMM = getStationNameDragCapability(draggedTR, mmComps);
        expect(capMM.canMoveX).toBe(false);
        expect(capMM.canMoveY).toBe(false);
        expect(capMM.clampDelta?.(10, -10)).toEqual({ dx: 0, dy: 0 });
        expect(applyStationNameDragDelta(draggedTR, 10, -10, mmComps)).toBe(draggedTR);
    });

    it('updates Chinese/English font size and font class while preserving symmetry and non-overlapping spacing', () => {
        const created = stationNameCompositePreset.create(0, 0, []);
        const updated = applyStationNameState(
            created.elem,
            {
                zhFontSize: 16,
                enFontSize: 8,
                zhFontClass: 'rmp-name__mtr__zh',
                enFontClass: 'rmp-name__mtr__en',
            },
            created.nextComponents
        );

        const state = readStationNameState(updated, created.nextComponents);
        expect(state).toMatchObject({
            offsetX: DEFAULT_STATION_NAME_OFFSET_X,
            offsetY: DEFAULT_STATION_NAME_OFFSET_Y,
            zhFontSize: 16,
            enFontSize: 8,
            zhFontClass: 'rmp-name__mtr__zh',
            enFontClass: 'rmp-name__mtr__en',
        });

        const [ch, en] = updated.children!;
        const topCh = evaluateSvgAttrs(ch.attrs, ch.attrBindings, created.nextComponents).attrs;
        const topEn = evaluateSvgAttrs(en.attrs, en.attrBindings, created.nextComponents).attrs;
        // Center-to-center distance equals zhHalf + lineGap + enHalf
        expect(Number(topEn.y) - Number(topCh.y)).toBeCloseTo(16 / 2 + STATION_NAME_LINE_GAP + 8 / 2, 5);
        expect(topCh.className).toBe('rmp-name__mtr__zh');
        expect(topEn.className).toBe('rmp-name__mtr__en');
    });

    it('preserves v4 save compatibility and round-trips through stringifyParam and normalizeParamForDesigner', () => {
        const created = stationNameCompositePreset.create(0, 0, []);
        const param: Param = {
            ...defaultParam,
            components: created.nextComponents,
            svgs: [created.elem],
        };

        const exported = JSON.parse(stringifyParam(param));
        expect(exported.version).toBe(4);
        expect(exported.svgs[0].attrs).toBeUndefined();
        expect(exported.svgs[0].compositePresetId).toBe(STATION_NAME_COMPOSITE_ID);
        expect(exported.svgs[0].children).toHaveLength(2);

        const reloaded = normalizeParamForDesigner(exported);
        const reloadedElem = reloaded.svgs[0];
        expect(isCompositePresetElem(reloadedElem)).toBe(true);
        expect(readStationNameState(reloadedElem, reloaded.components)).toMatchObject({
            offsetX: DEFAULT_STATION_NAME_OFFSET_X,
            offsetY: DEFAULT_STATION_NAME_OFFSET_Y,
            zhFontSize: DEFAULT_ZH_FONT_SIZE,
            enFontSize: DEFAULT_EN_FONT_SIZE,
            zhFontClass: DEFAULT_ZH_FONT_CLASS,
            enFontClass: DEFAULT_EN_FONT_CLASS,
        });
    });

    it('formats conditional bindings into expr-eval compatible formula strings', () => {
        const created = stationNameCompositePreset.create(0, 0, []);
        const xBinding = created.elem.children![0].attrBindings!.x;
        const formulaText = conditionalBindingToFormulaText(xBinding, created.nextComponents);
        expect(formulaText).toContain('{nameOffsetX}');
        expect(formulaText).toContain('==');
        expect(formulaText).not.toContain('===');

        const evalResult = evaluateAttrBinding(
            { kind: 'formula', expression: formulaText },
            { components: withLiveOffsets(created.nextComponents, 'left', 'top') }
        );
        expect(evalResult.error).toBeUndefined();
        expect(evalResult.value).toBe(-DEFAULT_STATION_NAME_OFFSET_X);
    });
});
