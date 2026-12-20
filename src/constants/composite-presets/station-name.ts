import { createLiteralAttrBinding, type AttrBinding } from '../attr-binding';
import { getComponentOptionValues, type Components } from '../components';
import type { Id, SvgsElem } from '../constants';
import { SvgsType } from '../svgs';
import i18n from '../../i18n/config';
import { compileAttrRecord, evaluateAttrBinding, resolveVariableBinding } from '../../util/attr-binding';
import { nanoid } from '../../util/helper';
import type { CompositeDragCapability, CompositePresetDefinition } from './types';

export const STATION_NAME_COMPOSITE_ID = 'station-name';

export const NAME_OFFSET_X_OPTIONS = ['left', 'middle', 'right'] as const;
export const NAME_OFFSET_Y_OPTIONS = ['top', 'middle', 'bottom'] as const;

export const DEFAULT_STATION_NAME_OFFSET_X = 10;
export const DEFAULT_STATION_NAME_OFFSET_Y = 8;
export const DEFAULT_ZH_FONT_SIZE = 12;
export const DEFAULT_EN_FONT_SIZE = 6.5;
export const DEFAULT_ZH_FONT_CLASS = 'rmp-name__zh';
export const DEFAULT_EN_FONT_CLASS = 'rmp-name__en';
export const STATION_NAME_LINE_GAP = 1.5;
export const STATION_NAME_LINE_HEIGHT_RATIO = 1.15;
export const STATION_NAME_MIN_FONT_SIZE = 2;
export const STATION_NAME_MAX_FONT_SIZE = 72;

const round2 = (value: number): number => Number(value.toFixed(2));
const roundHalf = (value: number): number => round2(Math.round(value * 2) / 2);

const lit = (value: string | number): AttrBinding => createLiteralAttrBinding(value);

const formatFormulaLiteral = (value: string | number): string =>
    typeof value === 'number' ? String(value) : JSON.stringify(value);

const buildAxisFormula = (
    varToken: string,
    firstVal: string,
    firstResult: string | number,
    secondVal: string,
    secondResult: string | number,
    fallbackResult: string | number
): AttrBinding => ({
    kind: 'formula',
    expression: `({${varToken}} == ${JSON.stringify(firstVal)} ? ${formatFormulaLiteral(firstResult)} : ({${varToken}} == ${JSON.stringify(secondVal)} ? ${formatFormulaLiteral(secondResult)} : ${formatFormulaLiteral(fallbackResult)}))`,
});

const extractFormulaVariableId = (binding: AttrBinding | undefined, components: Components[]): string | undefined => {
    if (!binding || binding.kind !== 'formula') return undefined;
    const tokenMatch = binding.expression.match(/\{([^{}]+)\}/);
    if (!tokenMatch) return undefined;
    const token = tokenMatch[1].trim();
    return components.find(c => c.id === token || c.label === token || c.name === token)?.id ?? token;
};

const getVarToken = (compId: string, components: Components[], fallbackLabel: string): string =>
    components.find(c => c.id === compId || c.label === compId)?.label ?? fallbackLabel;

const extractLiteralString = (binding: AttrBinding | undefined): string | undefined => {
    if (!binding || binding.kind !== 'literal') return undefined;
    return typeof binding.value === 'string' ? binding.value : String(binding.value ?? '');
};

const findUniqueLabel = (baseLabel: string, components: Components[]): string => {
    const existing = new Set(components.map(c => c.label));
    if (!existing.has(baseLabel)) return baseLabel;
    let idx = 2;
    while (existing.has(`${baseLabel}_${idx}`)) idx += 1;
    return `${baseLabel}_${idx}`;
};

const findUniqueId = (baseId: string, components: Components[]): string => {
    const existing = new Set(components.map(c => c.id));
    if (!existing.has(baseId)) return baseId;
    return `${baseId}_${nanoid(6)}`;
};

export interface EnsuredStationNameVariables {
    offsetXComp: Components;
    offsetYComp: Components;
    textChComp: Components;
    textEnComp: Components;
    nextComponents: Components[];
    addedComponents: Components[];
}

const hasRequiredOptions = (component: Components, required: readonly string[]): boolean => {
    if (component.type !== 'option') return false;
    const options = getComponentOptionValues(component);
    return required.every(opt => options.includes(opt));
};

/**
 * Ensures the 4 standard station-name variables exist in `components`:
 * - `nameOffsetX` (option: left | middle | right, default 'right')
 * - `nameOffsetY` (option: top | middle | bottom, default 'top')
 * - `TextCh` (textarea, default '车站')
 * - `TextEn` (textarea, default 'Station')
 * Reuses matching existing variables so repeated placements don't duplicate parameters.
 */
export const ensureStationNameVariables = (components: Components[]): EnsuredStationNameVariables => {
    const nextComponents = [...components];
    const addedComponents: Components[] = [];

    const ensureOptionVar = (baseLabel: string, defaultValue: string, options: readonly string[]): Components => {
        const reusable = nextComponents.find(c => c.label === baseLabel && hasRequiredOptions(c, options));
        if (reusable) return reusable;
        const label = findUniqueLabel(baseLabel, nextComponents);
        const created: Components = {
            id: findUniqueId(`component_${label}`, nextComponents),
            label,
            name: label,
            type: 'option',
            defaultValue,
            constraints: { options: [...options] },
        };
        nextComponents.push(created);
        addedComponents.push(created);
        return created;
    };

    const ensureTextVar = (baseLabel: string, defaultValue: string): Components => {
        const reusable = nextComponents.find(c => c.label === baseLabel && c.type === 'textarea');
        if (reusable) return reusable;
        const label = findUniqueLabel(baseLabel, nextComponents);
        const created: Components = {
            id: findUniqueId(`component_${label}`, nextComponents),
            label,
            name: label,
            type: 'textarea',
            defaultValue,
        };
        nextComponents.push(created);
        addedComponents.push(created);
        return created;
    };

    const offsetXComp = ensureOptionVar('nameOffsetX', 'right', NAME_OFFSET_X_OPTIONS);
    const offsetYComp = ensureOptionVar('nameOffsetY', 'top', NAME_OFFSET_Y_OPTIONS);
    const textChComp = ensureTextVar('TextCh', '车站');
    const textEnComp = ensureTextVar('TextEn', 'Station');

    return {
        offsetXComp,
        offsetYComp,
        textChComp,
        textEnComp,
        nextComponents,
        addedComponents,
    };
};

export interface StationNameState {
    offsetX: number;
    offsetY: number;
    zhFontSize: number;
    enFontSize: number;
    zhFontClass: string;
    enFontClass: string;
    offsetXCompId: string;
    offsetYCompId: string;
    textChCompId?: string;
    textEnCompId?: string;
}

export const computeStationNameYCoords = (offsetY: number, zhFontSize: number, enFontSize: number) => {
    const safeOffsetY = Math.max(0, roundHalf(offsetY));
    const zhHalf = zhFontSize / 2;
    const enHalf = enFontSize / 2;
    return {
        chTop: round2(-(safeOffsetY + enFontSize + STATION_NAME_LINE_GAP + zhHalf)),
        chMiddle: round2(-(enFontSize + STATION_NAME_LINE_GAP) / 2),
        chBottom: round2(safeOffsetY + zhHalf),
        enTop: round2(-(safeOffsetY + enHalf)),
        enMiddle: round2((zhFontSize + STATION_NAME_LINE_GAP) / 2),
        enBottom: round2(safeOffsetY + zhFontSize + STATION_NAME_LINE_GAP + enHalf),
    };
};

const buildTextLineBindings = (
    line: 'ch' | 'en',
    state: StationNameState,
    components: Components[],
    existingBindings?: Record<string, AttrBinding>
): Record<string, AttrBinding> => {
    const safeOffsetX = Math.max(0, roundHalf(state.offsetX));
    const ys = computeStationNameYCoords(state.offsetY, state.zhFontSize, state.enFontSize);
    const isCh = line === 'ch';
    const offsetXToken = getVarToken(state.offsetXCompId, components, 'nameOffsetX');
    const offsetYToken = getVarToken(state.offsetYCompId, components, 'nameOffsetY');

    const textBinding: AttrBinding =
        existingBindings?._rmp_children_text ??
        (isCh
            ? state.textChCompId
                ? { kind: 'variable', componentId: state.textChCompId }
                : lit('车站')
            : state.textEnCompId
              ? { kind: 'variable', componentId: state.textEnCompId }
              : lit('Station'));

    return {
        ...(existingBindings ?? {}),
        _rmp_children_text: textBinding,
        x: buildAxisFormula(offsetXToken, 'left', -safeOffsetX, 'right', safeOffsetX, 0),
        y: isCh
            ? buildAxisFormula(offsetYToken, 'top', ys.chTop, 'bottom', ys.chBottom, ys.chMiddle)
            : buildAxisFormula(offsetYToken, 'top', ys.enTop, 'bottom', ys.enBottom, ys.enMiddle),
        'text-anchor': buildAxisFormula(offsetXToken, 'left', 'end', 'right', 'start', 'middle'),
        'dominant-baseline': lit('central'),
        className: lit(isCh ? state.zhFontClass : state.enFontClass),
        'font-size': lit(isCh ? state.zhFontSize : state.enFontSize),
        fill: existingBindings?.fill ?? lit('#000000'),
        opacity: existingBindings?.opacity ?? lit(1),
    };
};

export const readStationNameState = (elem: SvgsElem, components: Components[]): StationNameState => {
    const textCh = elem.children?.[0];
    const textEn = elem.children?.[1];

    const evalNum = (child: SvgsElem | undefined, key: string, fallback: number): number => {
        const binding = child?.attrBindings?.[key];
        if (!binding) return fallback;
        const evaluated = evaluateAttrBinding(binding, { components });
        const n = Number(evaluated.value);
        return !evaluated.error && Number.isFinite(n) ? n : fallback;
    };

    const zhFontSize = Math.max(STATION_NAME_MIN_FONT_SIZE, evalNum(textCh, 'font-size', DEFAULT_ZH_FONT_SIZE));
    const enFontSize = Math.max(STATION_NAME_MIN_FONT_SIZE, evalNum(textEn, 'font-size', DEFAULT_EN_FONT_SIZE));
    const zhFontClass = extractLiteralString(textCh?.attrBindings?.className) || DEFAULT_ZH_FONT_CLASS;
    const enFontClass = extractLiteralString(textEn?.attrBindings?.className) || DEFAULT_EN_FONT_CLASS;

    const xBinding = textCh?.attrBindings?.x;
    const yBindingCh = textCh?.attrBindings?.y;

    const offsetXCompId =
        extractFormulaVariableId(xBinding, components) ??
        components.find(c => c.label === 'nameOffsetX')?.id ??
        'component_nameOffsetX';
    const offsetYCompId =
        extractFormulaVariableId(yBindingCh, components) ??
        components.find(c => c.label === 'nameOffsetY')?.id ??
        'component_nameOffsetY';

    const evalWithAxisOverride = (
        binding: AttrBinding | undefined,
        compId: string,
        overrideVal: string
    ): number | undefined => {
        if (!binding) return undefined;
        const overridden = components.map(c =>
            c.id === compId || c.label === compId ? { ...c, value: overrideVal } : c
        );
        const evaluated = evaluateAttrBinding(binding, { components: overridden });
        const n = Number(evaluated.value);
        return !evaluated.error && Number.isFinite(n) ? n : undefined;
    };

    const rightVal = evalWithAxisOverride(xBinding, offsetXCompId, 'right');
    const offsetX = rightVal !== undefined ? Math.max(0, roundHalf(Math.abs(rightVal))) : DEFAULT_STATION_NAME_OFFSET_X;

    const chBottom = evalWithAxisOverride(yBindingCh, offsetYCompId, 'bottom');
    const offsetY =
        chBottom !== undefined ? Math.max(0, roundHalf(chBottom - zhFontSize / 2)) : DEFAULT_STATION_NAME_OFFSET_Y;

    const textChBinding = textCh?.attrBindings?._rmp_children_text;
    const textEnBinding = textEn?.attrBindings?._rmp_children_text;

    return {
        offsetX,
        offsetY,
        zhFontSize,
        enFontSize,
        zhFontClass,
        enFontClass,
        offsetXCompId,
        offsetYCompId,
        textChCompId: textChBinding?.kind === 'variable' ? textChBinding.componentId : undefined,
        textEnCompId: textEnBinding?.kind === 'variable' ? textEnBinding.componentId : undefined,
    };
};

export const applyStationNameState = (
    elem: SvgsElem,
    patch: Partial<
        Pick<StationNameState, 'offsetX' | 'offsetY' | 'zhFontSize' | 'enFontSize' | 'zhFontClass' | 'enFontClass'>
    >,
    components: Components[]
): SvgsElem => {
    const current = readStationNameState(elem, components);
    const next: StationNameState = {
        ...current,
        ...patch,
        offsetX: Math.max(0, roundHalf(patch.offsetX ?? current.offsetX)),
        offsetY: Math.max(0, roundHalf(patch.offsetY ?? current.offsetY)),
        zhFontSize: Math.min(
            STATION_NAME_MAX_FONT_SIZE,
            Math.max(STATION_NAME_MIN_FONT_SIZE, round2(patch.zhFontSize ?? current.zhFontSize))
        ),
        enFontSize: Math.min(
            STATION_NAME_MAX_FONT_SIZE,
            Math.max(STATION_NAME_MIN_FONT_SIZE, round2(patch.enFontSize ?? current.enFontSize))
        ),
    };

    const prevCh = elem.children?.[0];
    const prevEn = elem.children?.[1];
    const chBindings = buildTextLineBindings('ch', next, components, prevCh?.attrBindings);
    const enBindings = buildTextLineBindings('en', next, components, prevEn?.attrBindings);

    const nextCh: SvgsElem = {
        id: prevCh?.id ?? (`id_${nanoid(10)}` as Id),
        type: 'text',
        label: prevCh?.label || 'TextCh',
        attrs: compileAttrRecord(prevCh?.attrs ?? {}, chBindings, components),
        attrBindings: chBindings,
    };
    const nextEn: SvgsElem = {
        id: prevEn?.id ?? (`id_${nanoid(10)}` as Id),
        type: 'text',
        label: prevEn?.label || 'TextEn',
        attrs: compileAttrRecord(prevEn?.attrs ?? {}, enBindings, components),
        attrBindings: enBindings,
    };

    return {
        ...elem,
        children: [nextCh, nextEn],
    };
};

const getRuntimeOffsetValues = (
    state: StationNameState,
    components: Components[]
): { curX: 'left' | 'middle' | 'right'; curY: 'top' | 'middle' | 'bottom' } => {
    const rx = resolveVariableBinding({ componentId: state.offsetXCompId }, components);
    const ry = resolveVariableBinding({ componentId: state.offsetYCompId }, components);
    const curX = rx.value === 'left' || rx.value === 'middle' || rx.value === 'right' ? rx.value : 'right';
    const curY = ry.value === 'top' || ry.value === 'middle' || ry.value === 'bottom' ? ry.value : 'top';
    return { curX, curY };
};

export interface StationNameMultilineLayout {
    groupDy: number;
    zhLineHeight: number;
    enLineHeight: number;
    chGrow: 'up';
    enGrow: 'down';
}

export const getStationNameMultilineLayout = (elem: SvgsElem, components: Components[]): StationNameMultilineLayout => {
    const textCh = elem.children?.[0];
    const textEn = elem.children?.[1];
    const state = readStationNameState(elem, components);
    const zhLineHeight = round2(state.zhFontSize * STATION_NAME_LINE_HEIGHT_RATIO);
    const enLineHeight = round2(state.enFontSize * STATION_NAME_LINE_HEIGHT_RATIO);
    if (!textCh || !textEn) {
        return { groupDy: 0, zhLineHeight, enLineHeight, chGrow: 'up', enGrow: 'down' };
    }

    const readText = (child: SvgsElem, fallback: string): string => {
        const binding = child.attrBindings?._rmp_children_text;
        if (!binding) return fallback;
        const evaluated = evaluateAttrBinding(binding, { components });
        return !evaluated.error && evaluated.value !== undefined && evaluated.value !== null
            ? String(evaluated.value)
            : fallback;
    };

    const chLines = Math.max(1, readText(textCh, '车站').split(/\r?\n/).length);
    const enLines = Math.max(1, readText(textEn, 'Station').split(/\r?\n/).length);
    if (chLines === 1 && enLines === 1) {
        return { groupDy: 0, zhLineHeight, enLineHeight, chGrow: 'up', enGrow: 'down' };
    }

    const { curY } = getRuntimeOffsetValues(state, components);
    const extraCh = (chLines - 1) * zhLineHeight;
    const extraEn = (enLines - 1) * enLineHeight;

    const groupDy =
        curY === 'top' ? round2(-extraEn) : curY === 'bottom' ? round2(extraCh) : round2((extraCh - extraEn) / 2);

    return { groupDy, zhLineHeight, enLineHeight, chGrow: 'up', enGrow: 'down' };
};

export const getStationNameDragCapability = (elem: SvgsElem, components: Components[]): CompositeDragCapability => {
    const state = readStationNameState(elem, components);
    const { curX, curY } = getRuntimeOffsetValues(state, components);

    const canMoveX = curX !== 'middle';
    const canMoveY = curY !== 'middle';

    return {
        canMoveX,
        canMoveY,
        clampDelta: (dx: number, dy: number) => {
            let clampedDx = 0;
            if (curX === 'right') clampedDx = Math.max(-state.offsetX, dx);
            else if (curX === 'left') clampedDx = Math.min(state.offsetX, dx);

            let clampedDy = 0;
            if (curY === 'top') clampedDy = Math.min(state.offsetY, dy);
            else if (curY === 'bottom') clampedDy = Math.max(-state.offsetY, dy);

            return { dx: clampedDx, dy: clampedDy };
        },
    };
};

export const applyStationNameDragDelta = (
    elem: SvgsElem,
    dx: number,
    dy: number,
    components: Components[]
): SvgsElem => {
    const state = readStationNameState(elem, components);
    const { curX, curY } = getRuntimeOffsetValues(state, components);

    let nextOffsetX = state.offsetX;
    if (curX === 'right') nextOffsetX = Math.max(0, roundHalf(state.offsetX + dx));
    else if (curX === 'left') nextOffsetX = Math.max(0, roundHalf(state.offsetX - dx));

    let nextOffsetY = state.offsetY;
    if (curY === 'top') nextOffsetY = Math.max(0, roundHalf(state.offsetY - dy));
    else if (curY === 'bottom') nextOffsetY = Math.max(0, roundHalf(state.offsetY + dy));

    if (nextOffsetX === state.offsetX && nextOffsetY === state.offsetY) return elem;
    return applyStationNameState(elem, { offsetX: nextOffsetX, offsetY: nextOffsetY }, components);
};

export const stationNameCompositePreset: CompositePresetDefinition = {
    id: STATION_NAME_COMPOSITE_ID,
    toolType: SvgsType.StationName,
    labelKey: 'panel.tools.stationName',
    badgeColorScheme: 'teal',
    lockChildren: true,
    allowTransformHandles: false,
    create: (_anchorX, _anchorY, components, options) => {
        const ensured = ensureStationNameVariables(components);
        const state: StationNameState = {
            offsetX: DEFAULT_STATION_NAME_OFFSET_X,
            offsetY: DEFAULT_STATION_NAME_OFFSET_Y,
            zhFontSize: DEFAULT_ZH_FONT_SIZE,
            enFontSize: DEFAULT_EN_FONT_SIZE,
            zhFontClass: DEFAULT_ZH_FONT_CLASS,
            enFontClass: DEFAULT_EN_FONT_CLASS,
            offsetXCompId: ensured.offsetXComp.id,
            offsetYCompId: ensured.offsetYComp.id,
            textChCompId: ensured.textChComp.id,
            textEnCompId: ensured.textEnComp.id,
        };

        const chBindings = buildTextLineBindings('ch', state, ensured.nextComponents);
        const enBindings = buildTextLineBindings('en', state, ensured.nextComponents);

        const textChElem: SvgsElem = {
            id: `id_${nanoid(10)}`,
            type: 'text',
            label: 'TextCh',
            attrs: compileAttrRecord({}, chBindings, ensured.nextComponents),
            attrBindings: chBindings,
        };
        const textEnElem: SvgsElem = {
            id: `id_${nanoid(10)}`,
            type: 'text',
            label: 'TextEn',
            attrs: compileAttrRecord({}, enBindings, ensured.nextComponents),
            attrBindings: enBindings,
        };

        const elem: SvgsElem = {
            id: options?.id ?? (`id_${nanoid(10)}` as Id),
            type: 'g',
            label: options?.label ?? i18n.t('panel.tools.stationName'),
            compositePresetId: STATION_NAME_COMPOSITE_ID,
            attrs: {},
            attrBindings: {},
            children: [textChElem, textEnElem],
        };

        return {
            elem,
            nextComponents: ensured.nextComponents,
            addedComponents: ensured.addedComponents,
        };
    },
    getDragCapability: getStationNameDragCapability,
    applyDragDelta: applyStationNameDragDelta,
};
