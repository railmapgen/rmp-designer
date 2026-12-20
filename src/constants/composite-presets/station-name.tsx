import {
    Alert,
    AlertDescription,
    AlertIcon,
    Badge,
    Box,
    HStack,
    Input,
    Select,
    Slider,
    SliderFilledTrack,
    SliderThumb,
    SliderTrack,
    Text,
    useColorModeValue,
    VStack,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { createLiteralAttrBinding, type AttrBinding } from '../attr-binding';
import { getComponentOptionValues, type Components } from '../components';
import type { Id, SvgsElem } from '../constants';
import { FONT_CLASS_OPTIONS } from '../svg-attr-presets';
import { SvgsType } from '../svgs';
import {
    compileAttrRecord,
    evaluateAttrBinding,
    getComponentDisplayName,
    getComponentRuntimeValue,
    resolveVariableBinding,
} from '../../util/attr-binding';
import { nanoid } from '../../util/helper';
import type { CompositeDragCapability, CompositeInspectorProps, CompositePresetDefinition } from './types';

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

const MIN_FONT_SIZE = 2;
const MAX_FONT_SIZE = 72;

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

const computeSymmetricYCoords = (offsetY: number, zhFontSize: number, enFontSize: number) => {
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
    const ys = computeSymmetricYCoords(state.offsetY, state.zhFontSize, state.enFontSize);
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

    const zhFontSize = Math.max(MIN_FONT_SIZE, evalNum(textCh, 'font-size', DEFAULT_ZH_FONT_SIZE));
    const enFontSize = Math.max(MIN_FONT_SIZE, evalNum(textEn, 'font-size', DEFAULT_EN_FONT_SIZE));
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
        zhFontSize: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, round2(patch.zhFontSize ?? current.zhFontSize))),
        enFontSize: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, round2(patch.enFontSize ?? current.enFontSize))),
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

const FontSizeInput = (props: {
    value: number;
    testId: string;
    ariaLabel: string;
    onCommit: (next: number) => void;
}) => {
    const { value, testId, ariaLabel, onCommit } = props;
    const [draft, setDraft] = React.useState(String(value));
    const bg = useColorModeValue('white', 'gray.800');

    React.useEffect(() => {
        setDraft(String(value));
    }, [value]);

    const sliderValue = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, value));

    return (
        <HStack spacing={2}>
            <Slider
                flex="1"
                size="sm"
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                step={0.5}
                value={sliderValue}
                aria-label={ariaLabel}
                data-testid={`${testId}-slider`}
                onChange={next => {
                    const clamped = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, round2(next)));
                    setDraft(String(clamped));
                    if (clamped !== value) onCommit(clamped);
                }}
            >
                <SliderTrack>
                    <SliderFilledTrack />
                </SliderTrack>
                <SliderThumb />
            </Slider>
            <Input
                size="xs"
                w="60px"
                flexShrink={0}
                bg={bg}
                type="number"
                step={0.5}
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                value={draft}
                data-testid={testId}
                onChange={e => {
                    const raw = e.target.value;
                    setDraft(raw);
                    if (raw.trim() === '') return;
                    const parsed = Number(raw);
                    if (Number.isFinite(parsed) && parsed >= MIN_FONT_SIZE && parsed <= MAX_FONT_SIZE) {
                        onCommit(parsed);
                    }
                }}
                onBlur={() => {
                    const parsed = Number(draft);
                    if (!Number.isFinite(parsed) || draft.trim() === '') {
                        setDraft(String(value));
                        return;
                    }
                    const clamped = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, round2(parsed)));
                    setDraft(String(clamped));
                    if (clamped !== value) onCommit(clamped);
                }}
            />
        </HStack>
    );
};

const StationNameInspector: React.FC<CompositeInspectorProps> = ({ elem, components, onReplaceElem }) => {
    const { t } = useTranslation();
    const state = React.useMemo(() => readStationNameState(elem, components), [components, elem]);
    const sectionBg = useColorModeValue('gray.50', 'gray.900');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');
    const selectBg = useColorModeValue('white', 'gray.800');

    const update = (
        patch: Partial<Pick<StationNameState, 'zhFontSize' | 'enFontSize' | 'zhFontClass' | 'enFontClass'>>
    ) => {
        onReplaceElem(applyStationNameState(elem, patch, components));
    };

    return (
        <VStack align="stretch" spacing={3} data-testid="station-name-inspector">
            {/* Chinese line typography */}
            <Box p={2.5} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={sectionBg}>
                <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                    {t('compositePresets.stationName.zhSection', { defaultValue: '中文站名 (TextCh)' })}
                </Text>
                <VStack align="stretch" spacing={2}>
                    <Box>
                        <Text fontSize="2xs" color={mutedColor} mb={0.5}>
                            {t('compositePresets.stationName.zhFontSize', { defaultValue: '中文字号' })}
                        </Text>
                        <FontSizeInput
                            value={state.zhFontSize}
                            testId="station-name-zh-font-size"
                            ariaLabel={t('compositePresets.stationName.zhFontSize', { defaultValue: '中文字号' })}
                            onCommit={zhFontSize => update({ zhFontSize })}
                        />
                    </Box>
                    <Box>
                        <Text fontSize="2xs" color={mutedColor} mb={0.5}>
                            {t('compositePresets.stationName.zhFontFamily', { defaultValue: '中文字体' })}
                        </Text>
                        <Select
                            size="xs"
                            bg={selectBg}
                            value={state.zhFontClass}
                            data-testid="station-name-zh-font-class"
                            onChange={e => update({ zhFontClass: e.target.value })}
                        >
                            {FONT_CLASS_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </Select>
                    </Box>
                </VStack>
            </Box>

            {/* English line typography */}
            <Box p={2.5} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={sectionBg}>
                <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                    {t('compositePresets.stationName.enSection', { defaultValue: '英文站名 (TextEn)' })}
                </Text>
                <VStack align="stretch" spacing={2}>
                    <Box>
                        <Text fontSize="2xs" color={mutedColor} mb={0.5}>
                            {t('compositePresets.stationName.enFontSize', { defaultValue: '英文字号' })}
                        </Text>
                        <FontSizeInput
                            value={state.enFontSize}
                            testId="station-name-en-font-size"
                            ariaLabel={t('compositePresets.stationName.enFontSize', { defaultValue: '英文字号' })}
                            onCommit={enFontSize => update({ enFontSize })}
                        />
                    </Box>
                    <Box>
                        <Text fontSize="2xs" color={mutedColor} mb={0.5}>
                            {t('compositePresets.stationName.enFontFamily', { defaultValue: '英文字体' })}
                        </Text>
                        <Select
                            size="xs"
                            bg={selectBg}
                            value={state.enFontClass}
                            data-testid="station-name-en-font-class"
                            onChange={e => update({ enFontClass: e.target.value })}
                        >
                            {FONT_CLASS_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </Select>
                    </Box>
                </VStack>
            </Box>

            <Alert status="info" variant="subtle" borderRadius="md" py={2} px={3}>
                <AlertIcon />
                <AlertDescription fontSize="xs">
                    {t('compositePresets.stationName.dragHint', {
                        defaultValue:
                            '在画布上拖拽站名可调整位置，左右与上下位置均关于原点 (0, 0) 对称；可在「交互」页切换 9 个位置与中英站名文字。',
                    })}
                </AlertDescription>
            </Alert>
        </VStack>
    );
};

const StationNameInteractSummary: React.FC<CompositeInspectorProps> = ({ elem, components }) => {
    const { t } = useTranslation();
    const state = React.useMemo(() => readStationNameState(elem, components), [components, elem]);
    const cardBg = useColorModeValue('white', 'gray.800');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    const boundEntries = [
        {
            role: t('compositePresets.stationName.varOffsetX', { defaultValue: '水平位置' }),
            comp: components.find(c => c.id === state.offsetXCompId || c.label === state.offsetXCompId),
            fallbackLabel: 'nameOffsetX',
        },
        {
            role: t('compositePresets.stationName.varOffsetY', { defaultValue: '垂直位置' }),
            comp: components.find(c => c.id === state.offsetYCompId || c.label === state.offsetYCompId),
            fallbackLabel: 'nameOffsetY',
        },
        {
            role: t('compositePresets.stationName.varTextCh', { defaultValue: '中文站名' }),
            comp: state.textChCompId
                ? components.find(c => c.id === state.textChCompId || c.label === state.textChCompId)
                : undefined,
            fallbackLabel: 'TextCh',
        },
        {
            role: t('compositePresets.stationName.varTextEn', { defaultValue: '英文站名' }),
            comp: state.textEnCompId
                ? components.find(c => c.id === state.textEnCompId || c.label === state.textEnCompId)
                : undefined,
            fallbackLabel: 'TextEn',
        },
    ];

    return (
        <VStack align="stretch" spacing={2.5} data-testid="station-name-interact-summary">
            <Alert status="info" variant="subtle" borderRadius="md" py={2} px={3}>
                <AlertIcon />
                <AlertDescription fontSize="xs">
                    {t('compositePresets.stationName.interactHint', {
                        defaultValue:
                            '站名组合已自动绑定以下 4 个变量，请在左侧变量列表修改实时值以测试全部 9 个位置与中英站名。',
                    })}
                </AlertDescription>
            </Alert>
            {boundEntries.map(entry => {
                const liveVal = entry.comp ? String(getComponentRuntimeValue(entry.comp) ?? '') : '—';
                const varLabel = entry.comp ? getComponentDisplayName(entry.comp) : entry.fallbackLabel;
                return (
                    <Box
                        key={entry.fallbackLabel}
                        p={2}
                        borderWidth="1px"
                        borderColor={borderColor}
                        borderRadius="md"
                        bg={cardBg}
                    >
                        <HStack justify="space-between" spacing={2}>
                            <VStack align="start" spacing={0}>
                                <Text fontSize="xs" fontWeight="semibold">
                                    {entry.role}
                                </Text>
                                <Text fontSize="2xs" color={mutedColor}>
                                    {varLabel}
                                </Text>
                            </VStack>
                            <Badge
                                colorScheme="purple"
                                fontSize="2xs"
                                borderRadius="md"
                                px={2}
                                whiteSpace="pre-line"
                                textAlign="right"
                                maxW="60%"
                            >
                                {liveVal}
                            </Badge>
                        </HStack>
                    </Box>
                );
            })}
        </VStack>
    );
};

const stationNameIcon = (
    <svg viewBox="0 0 24 24" height={40} width={40} focusable={false}>
        <circle cx="6.5" cy="15.5" r="2.3" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <text x="15" y="10.5" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="currentColor">
            站
        </text>
        <text x="15" y="16.5" textAnchor="middle" fontSize="4.8" fill="currentColor" opacity="0.85">
            En
        </text>
    </svg>
);

export const stationNameCompositePreset: CompositePresetDefinition = {
    id: STATION_NAME_COMPOSITE_ID,
    toolType: SvgsType.StationName,
    labelKey: 'panel.tools.stationName',
    defaultLabel: '站名组合',
    icon: stationNameIcon,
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
            label: options?.label ?? '站名组合',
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
    InspectorComponent: StationNameInspector,
    InteractComponent: StationNameInteractSummary,
    renderPlacementPreview: (_geom, zoomScale) => {
        const ys = computeSymmetricYCoords(DEFAULT_STATION_NAME_OFFSET_Y, DEFAULT_ZH_FONT_SIZE, DEFAULT_EN_FONT_SIZE);
        return (
            <g opacity={0.7}>
                <circle cx={0} cy={0} r={3 * zoomScale} fill="none" stroke="#319795" strokeWidth={1.2 * zoomScale} />
                <text
                    x={DEFAULT_STATION_NAME_OFFSET_X}
                    y={ys.chTop}
                    textAnchor="start"
                    dominantBaseline="central"
                    fontSize={DEFAULT_ZH_FONT_SIZE}
                    className={DEFAULT_ZH_FONT_CLASS}
                    fill="#319795"
                >
                    车站
                </text>
                <text
                    x={DEFAULT_STATION_NAME_OFFSET_X}
                    y={ys.enTop}
                    textAnchor="start"
                    dominantBaseline="central"
                    fontSize={DEFAULT_EN_FONT_SIZE}
                    className={DEFAULT_EN_FONT_CLASS}
                    fill="#319795"
                >
                    Station
                </text>
            </g>
        );
    },
};
