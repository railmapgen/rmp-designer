import {
    Accordion,
    AccordionButton,
    AccordionIcon,
    AccordionItem,
    AccordionPanel,
    Badge,
    Box,
    Button,
    ButtonGroup,
    Divider,
    Flex,
    HStack,
    IconButton,
    Input,
    Select,
    SimpleGrid,
    Slider,
    SliderFilledTrack,
    SliderThumb,
    SliderTrack,
    Text,
    Tooltip,
    useColorModeValue,
    VStack,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    MdFormatAlignCenter,
    MdFormatAlignLeft,
    MdFormatAlignRight,
    MdLock,
    MdLockOpen,
    MdBlock,
} from 'react-icons/md';
import { createLiteralAttrBinding, type AttrBinding } from '../../constants/attr-binding';
import type { Components } from '../../constants/components';
import type { SvgsElem } from '../../constants/constants';
import { FONT_CLASS_OPTIONS } from '../../constants/svg-attr-presets';
import { getPatternSlotBindings, updatePatternSlotBinding } from '../../constants/pattern-presets';
import { evaluateAttrBinding } from '../../util/attr-binding';
import { getBindingForAttr } from '../../util/svg-panel';
import {
    parseTransformParts,
    roundStep,
    upsertRotateInTransform,
    upsertScaleInTransform,
} from '../canvas-manipulator/shape-manipulator-controller';
import { SmoothPathPanel } from '../panel/details-svgs/smooth-path-panel';
import { VisualAttrPanel } from '../panel/details-svgs/visual-attr-panel';
import { PaletteColorButton } from '../panel/palette-color-button';
import { applySmoothPathModelToSvgElem, SMOOTH_PATH_DATA_ATTR } from '../../util/smooth-path';
import { DynamicLockedTooltip } from './dynamic-locked-tooltip';

const DASH_STYLES: Array<{ id: string; value: string; labelKey: string; dash: string }> = [
    { id: 'solid', value: '', labelKey: 'inspector.lineStyles.solid', dash: '' },
    { id: 'short', value: '1.5', labelKey: 'inspector.lineStyles.shortDash', dash: '3 2' },
    { id: 'medium', value: '3 2', labelKey: 'inspector.lineStyles.longDash', dash: '6 3' },
    { id: 'dot', value: '0.8 1.5', labelKey: 'inspector.lineStyles.dot', dash: '1.5 2.5' },
];

const DraftNumberInput = (props: {
    value: string;
    step?: number;
    min?: number;
    max?: number;
    w?: string;
    isDisabled?: boolean;
    testId?: string;
    onCommit: (next: number) => void;
}) => {
    const { value, step = 0.5, min, max, w, isDisabled = false, testId, onCommit } = props;
    const [draft, setDraft] = React.useState(value);
    const [isFocused, setIsFocused] = React.useState(false);

    React.useEffect(() => {
        if (!isFocused) {
            setDraft(value);
        }
    }, [isFocused, value]);

    return (
        <Input
            size="xs"
            type="number"
            borderRadius="md"
            w={w}
            step={step}
            min={min}
            max={max}
            value={draft}
            isDisabled={isDisabled}
            data-testid={testId}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
                setIsFocused(false);
                const trimmed = draft.trim();
                if (trimmed === '' || Number.isNaN(Number(trimmed))) {
                    setDraft(value);
                    return;
                }
                const parsed = Number(trimmed);
                const clamped =
                    min !== undefined && parsed < min ? min : max !== undefined && parsed > max ? max : parsed;
                setDraft(String(clamped));
                if (String(clamped) !== value) {
                    onCommit(clamped);
                }
            }}
            onChange={e => {
                const raw = e.target.value;
                setDraft(raw);
                if (raw.trim() === '' || raw === '-' || raw === '.') return;
                const parsed = Number(raw);
                if (!Number.isNaN(parsed)) {
                    const clamped =
                        min !== undefined && parsed < min ? min : max !== undefined && parsed > max ? max : parsed;
                    onCommit(clamped);
                }
            }}
        />
    );
};

const CompactNumberField = (props: {
    label: string;
    attrKey: string;
    binding: AttrBinding;
    components: Components[];
    step?: number;
    min?: number;
    max?: number;
    onChange: (binding: AttrBinding) => void;
}) => {
    const { label, attrKey, binding, components, step = 0.5, min, max, onChange } = props;
    const evaluated = React.useMemo(() => evaluateAttrBinding(binding, { components }), [binding, components]);
    const isDynamic = binding.kind !== 'literal';
    const numVal = evaluated.error ? '' : String(evaluated.value ?? '');

    return (
        <Box>
            <HStack justify="space-between" mb={0.5} minH="18px">
                <Text fontSize="2xs" color="gray.500" fontWeight="medium">
                    {label}
                </Text>
                {isDynamic && <MdLock size={11} color="#805AD5" />}
            </HStack>
            {isDynamic ? (
                <DynamicLockedTooltip isDynamic>
                    <Badge
                        colorScheme={evaluated.error ? 'red' : 'purple'}
                        w="100%"
                        py={1}
                        px={2}
                        borderRadius="md"
                        fontSize="xs"
                        noOfLines={1}
                        data-testid={`locked-field-${attrKey}`}
                    >
                        {evaluated.error ? '!' : `= ${numVal}`}
                    </Badge>
                </DynamicLockedTooltip>
            ) : (
                <DraftNumberInput
                    value={numVal}
                    step={step}
                    min={min}
                    max={max}
                    testId={`attr-input-${attrKey}`}
                    onCommit={val => onChange(createLiteralAttrBinding(val))}
                />
            )}
        </Box>
    );
};

const ColorFieldControl = (props: {
    label: string;
    attrKey: string;
    binding: AttrBinding;
    components: Components[];
    allowNone?: boolean;
    testId?: string;
    onChange: (binding: AttrBinding) => void;
}) => {
    const { label, attrKey, binding, components, allowNone = true, testId, onChange } = props;
    const { t } = useTranslation();
    const evaluated = React.useMemo(() => evaluateAttrBinding(binding, { components }), [binding, components]);
    const isDynamic = binding.kind !== 'literal';
    const colorVal = !evaluated.error && typeof evaluated.value === 'string' ? evaluated.value.trim() : '';
    const isNone = !colorVal || colorVal === 'none' || colorVal === 'transparent';
    const swatchBorder = useColorModeValue('gray.300', 'gray.500');
    const lockedColor = useColorModeValue('purple.600', 'purple.300');

    return (
        <Box>
            <HStack justify="space-between" mb={1}>
                <Text fontSize="xs" fontWeight="medium">
                    {label}
                </Text>
                <HStack spacing={1}>
                    {allowNone && !isDynamic && (
                        <Button
                            size="xs"
                            h="22px"
                            fontSize="2xs"
                            leftIcon={<MdBlock size={11} />}
                            variant={isNone ? 'solid' : 'outline'}
                            colorScheme={isNone ? 'gray' : undefined}
                            onClick={() => onChange(createLiteralAttrBinding(isNone ? '#000000' : 'none'))}
                        >
                            {t('inspector.noColor')}
                        </Button>
                    )}
                    {isDynamic && <MdLock size={12} color="#805AD5" />}
                </HStack>
            </HStack>

            {isDynamic ? (
                <DynamicLockedTooltip isDynamic>
                    <HStack
                        px={2}
                        py={1}
                        borderWidth="1px"
                        borderColor={evaluated.error ? 'red.300' : 'purple.300'}
                        borderRadius="md"
                        spacing={2}
                        data-testid={`locked-field-${testId ?? attrKey}`}
                    >
                        <Box
                            w="16px"
                            h="16px"
                            borderRadius="sm"
                            borderWidth="1px"
                            borderColor={swatchBorder}
                            bg={evaluated.error || isNone ? 'transparent' : colorVal}
                            flexShrink={0}
                        />
                        <Text
                            fontSize="xs"
                            color={evaluated.error ? 'red.500' : lockedColor}
                            fontWeight="medium"
                            noOfLines={1}
                        >
                            {evaluated.error ? evaluated.error : colorVal || t('inspector.noColor')}
                        </Text>
                    </HStack>
                </DynamicLockedTooltip>
            ) : (
                <HStack spacing={1.5}>
                    <PaletteColorButton
                        w="36px"
                        h="26px"
                        color={colorVal}
                        isNone={isNone}
                        onSelectColor={hex => onChange(createLiteralAttrBinding(hex))}
                        data-testid={testId ?? `color-picker-${attrKey}`}
                    />
                    <Input
                        size="xs"
                        h="26px"
                        borderRadius="md"
                        value={isNone ? '' : colorVal}
                        placeholder={t('inspector.transparentPlaceholder')}
                        onChange={e => onChange(createLiteralAttrBinding(e.target.value || 'none'))}
                        data-testid={`attr-input-${testId ?? attrKey}`}
                    />
                </HStack>
            )}
        </Box>
    );
};

export const ModernAttrInspector = (props: {
    elem: SvgsElem;
    components: Components[];
    focusedAttrKey?: string;
    hoveredAttrKey?: string;
    onChangeAttr: (key: string, binding: AttrBinding) => void;
    onRemoveAttr: (key: string) => void;
    onAddAttr: (key: string) => void;
    onReplaceElem: (nextElem: SvgsElem) => void;
}) => {
    const { elem, components, focusedAttrKey, hoveredAttrKey, onChangeAttr, onRemoveAttr, onAddAttr, onReplaceElem } =
        props;
    const { t } = useTranslation();
    const [linkRadius, setLinkRadius] = React.useState(true);

    const geometryRef = React.useRef<HTMLDivElement | null>(null);
    const patternColorsRef = React.useRef<HTMLDivElement | null>(null);
    const typographyRef = React.useRef<HTMLDivElement | null>(null);
    const appearanceRef = React.useRef<HTMLDivElement | null>(null);

    React.useEffect(() => {
        if (!focusedAttrKey) return;
        const targetRef = focusedAttrKey.startsWith('pattern-slot-')
            ? patternColorsRef
            : focusedAttrKey === '_rmp_children_text' || focusedAttrKey === 'font-size'
              ? typographyRef
              : ['fill', 'stroke', 'stroke-width', 'opacity'].includes(focusedAttrKey)
                ? appearanceRef
                : geometryRef;
        targetRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    }, [focusedAttrKey]);

    const activeKey = hoveredAttrKey ?? focusedAttrKey;
    const isGeometryHot = Boolean(activeKey && ['x', 'y', 'width', 'height', 'r', 'rx', 'ry'].includes(activeKey));
    const isPatternHot = Boolean(activeKey && activeKey.startsWith('pattern-slot-'));
    const isTypographyHot = Boolean(activeKey && ['_rmp_children_text', 'font-size'].includes(activeKey));
    const isAppearanceHot = Boolean(activeKey && ['fill', 'stroke', 'stroke-width', 'opacity'].includes(activeKey));
    const hotBorder = useColorModeValue('orange.400', 'orange.300');
    const hotShadow = '0 0 0 2px rgba(221, 107, 32, 0.22)';

    const mutedColor = useColorModeValue('gray.500', 'gray.400');
    const sectionBg = useColorModeValue('gray.50', 'gray.800');
    const borderColor = useColorModeValue('gray.200', 'gray.700');

    const bindingOf = (key: string) => getBindingForAttr(key, elem, components);
    const evalNum = (key: string, fallback: number): number => {
        const res = evaluateAttrBinding(bindingOf(key), { components });
        const n = Number(res.value);
        return !res.error && Number.isFinite(n) ? n : fallback;
    };
    const evalStr = (key: string, fallback = ''): string => {
        const res = evaluateAttrBinding(bindingOf(key), { components });
        return !res.error && res.value !== undefined && res.value !== null ? String(res.value) : fallback;
    };

    const transformBinding = bindingOf('transform');
    const transformStr = evalStr('transform', '');
    const { rotate, scale } = parseTransformParts(transformStr);
    const isTransformDynamic = transformBinding.kind !== 'literal';
    const isRxDynamic = bindingOf('rx').kind !== 'literal';
    const isRyDynamic = bindingOf('ry').kind !== 'literal';
    const isCornerRadiusDynamic = isRxDynamic || isRyDynamic;
    const textContentBinding = bindingOf('_rmp_children_text');
    const textContentEval = React.useMemo(
        () => evaluateAttrBinding(textContentBinding, { components }),
        [components, textContentBinding]
    );
    const isTextContentDynamic = textContentBinding.kind !== 'literal';
    const isTextAnchorDynamic = bindingOf('text-anchor').kind !== 'literal';
    const isFontStyleDynamic = bindingOf('className').kind !== 'literal';
    const isStrokeWidthDynamic = bindingOf('stroke-width').kind !== 'literal';
    const isDashDynamic = bindingOf('stroke-dasharray').kind !== 'literal';
    const isOpacityDynamic = bindingOf('opacity').kind !== 'literal';
    const isSmoothPathDynamic = bindingOf(SMOOTH_PATH_DATA_ATTR).kind !== 'literal';

    const opacityVal = Math.min(1, Math.max(0, evalNum('opacity', 1)));
    const strokeWidthVal = Math.max(0, evalNum('stroke-width', 0));
    const dashVal = evalStr('stroke-dasharray', '');
    const isSmoothPath =
        elem.type === 'path' &&
        (SMOOTH_PATH_DATA_ATTR in elem.attrs || SMOOTH_PATH_DATA_ATTR in (elem.attrBindings ?? {}));

    const handleRotateChange = (nextDeg: number) => {
        if (isTransformDynamic) return;
        const cx = elem.type === 'rect' ? evalNum('width', 0) / 2 : 0;
        const cy = elem.type === 'rect' ? evalNum('height', 0) / 2 : 0;
        const nextTransform = upsertRotateInTransform(transformStr, nextDeg, cx, cy);
        onChangeAttr('transform', createLiteralAttrBinding(nextTransform));
    };

    const handleScaleChange = (nextScale: number) => {
        if (isTransformDynamic) return;
        const nextTransform = upsertScaleInTransform(transformStr, nextScale);
        onChangeAttr('transform', createLiteralAttrBinding(nextTransform));
    };

    const patternSlots = React.useMemo(
        () => (elem.isPattern && elem.patternPresetId ? getPatternSlotBindings(elem, components) : []),
        [components, elem]
    );

    return (
        <VStack align="stretch" spacing={3}>
            {/* 1. Geometry: Position, Size, Corner Radius, Rotation & Scale */}
            <Box
                ref={geometryRef}
                p={2.5}
                borderWidth={isGeometryHot ? '1.5px' : '1px'}
                borderColor={isGeometryHot ? hotBorder : borderColor}
                boxShadow={isGeometryHot ? hotShadow : undefined}
                borderRadius="md"
                bg={sectionBg}
                transition="border-color 0.15s, box-shadow 0.15s"
            >
                <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                    {t('inspector.sections.geometry')}
                </Text>

                <SimpleGrid columns={2} spacing={2} mb={2}>
                    <CompactNumberField
                        label={t('inspector.fields.x')}
                        attrKey="x"
                        binding={bindingOf('x')}
                        components={components}
                        onChange={b => onChangeAttr('x', b)}
                    />
                    <CompactNumberField
                        label={t('inspector.fields.y')}
                        attrKey="y"
                        binding={bindingOf('y')}
                        components={components}
                        onChange={b => onChangeAttr('y', b)}
                    />
                </SimpleGrid>

                {!elem.isPattern && elem.type === 'rect' && (
                    <>
                        <SimpleGrid columns={2} spacing={2} mb={2}>
                            <CompactNumberField
                                label={t('inspector.fields.width')}
                                attrKey="width"
                                binding={bindingOf('width')}
                                components={components}
                                min={0.5}
                                onChange={b => onChangeAttr('width', b)}
                            />
                            <CompactNumberField
                                label={t('inspector.fields.height')}
                                attrKey="height"
                                binding={bindingOf('height')}
                                components={components}
                                min={0.5}
                                onChange={b => onChangeAttr('height', b)}
                            />
                        </SimpleGrid>

                        {/* Friendly unified corner radius control */}
                        <Box mb={2}>
                            <HStack justify="space-between" mb={1}>
                                <HStack spacing={1}>
                                    <Text fontSize="2xs" color={mutedColor} fontWeight="medium">
                                        {t('inspector.fields.cornerRadius')}
                                    </Text>
                                    {linkRadius && isCornerRadiusDynamic && <MdLock size={11} color="#805AD5" />}
                                </HStack>
                                <Tooltip label={linkRadius ? t('inspector.unlockRadius') : t('inspector.lockRadius')}>
                                    <IconButton
                                        aria-label="toggle-radius-lock"
                                        icon={linkRadius ? <MdLock size={12} /> : <MdLockOpen size={12} />}
                                        size="xs"
                                        variant="ghost"
                                        h="20px"
                                        minW="20px"
                                        onClick={() => setLinkRadius(prev => !prev)}
                                    />
                                </Tooltip>
                            </HStack>
                            {linkRadius ? (
                                <DynamicLockedTooltip isDynamic={isCornerRadiusDynamic}>
                                    <HStack spacing={2}>
                                        <Slider
                                            flex="1"
                                            size="sm"
                                            min={0}
                                            max={Math.max(1, Math.min(evalNum('width', 20), evalNum('height', 10)) / 2)}
                                            step={0.5}
                                            value={Math.max(0, evalNum('rx', 0))}
                                            isDisabled={isCornerRadiusDynamic}
                                            onChange={val => {
                                                if (isCornerRadiusDynamic) return;
                                                const r = roundStep(val, 0.5);
                                                const next = {
                                                    ...elem,
                                                    attrBindings: {
                                                        ...(elem.attrBindings ?? {}),
                                                        rx: createLiteralAttrBinding(r),
                                                        ry: createLiteralAttrBinding(r),
                                                    },
                                                };
                                                onReplaceElem({
                                                    ...next,
                                                    attrs: {
                                                        ...elem.attrs,
                                                        rx: `1"${r}"`,
                                                        ry: `1"${r}"`,
                                                    },
                                                });
                                            }}
                                        >
                                            <SliderTrack>
                                                <SliderFilledTrack />
                                            </SliderTrack>
                                            <SliderThumb />
                                        </Slider>
                                        <DraftNumberInput
                                            w="56px"
                                            min={0}
                                            step={0.5}
                                            value={String(evalNum('rx', 0))}
                                            isDisabled={isCornerRadiusDynamic}
                                            testId="attr-input-corner-radius"
                                            onCommit={r => {
                                                if (isCornerRadiusDynamic || r < 0) return;
                                                onReplaceElem({
                                                    ...elem,
                                                    attrBindings: {
                                                        ...(elem.attrBindings ?? {}),
                                                        rx: createLiteralAttrBinding(r),
                                                        ry: createLiteralAttrBinding(r),
                                                    },
                                                    attrs: {
                                                        ...elem.attrs,
                                                        rx: `1"${r}"`,
                                                        ry: `1"${r}"`,
                                                    },
                                                });
                                            }}
                                        />
                                    </HStack>
                                </DynamicLockedTooltip>
                            ) : (
                                <SimpleGrid columns={2} spacing={2}>
                                    <CompactNumberField
                                        label={t('inspector.fields.rx')}
                                        attrKey="rx"
                                        binding={bindingOf('rx')}
                                        components={components}
                                        min={0}
                                        onChange={b => onChangeAttr('rx', b)}
                                    />
                                    <CompactNumberField
                                        label={t('inspector.fields.ry')}
                                        attrKey="ry"
                                        binding={bindingOf('ry')}
                                        components={components}
                                        min={0}
                                        onChange={b => onChangeAttr('ry', b)}
                                    />
                                </SimpleGrid>
                            )}
                        </Box>
                    </>
                )}

                {!elem.isPattern && elem.type === 'circle' && (
                    <Box mb={2}>
                        <CompactNumberField
                            label={t('inspector.fields.radius')}
                            attrKey="r"
                            binding={bindingOf('r')}
                            components={components}
                            min={0.5}
                            onChange={b => onChangeAttr('r', b)}
                        />
                    </Box>
                )}

                {!elem.isPattern && elem.type === 'ellipse' && (
                    <SimpleGrid columns={2} spacing={2} mb={2}>
                        <CompactNumberField
                            label={t('inspector.fields.rx')}
                            attrKey="rx"
                            binding={bindingOf('rx')}
                            components={components}
                            min={0.5}
                            onChange={b => onChangeAttr('rx', b)}
                        />
                        <CompactNumberField
                            label={t('inspector.fields.ry')}
                            attrKey="ry"
                            binding={bindingOf('ry')}
                            components={components}
                            min={0.5}
                            onChange={b => onChangeAttr('ry', b)}
                        />
                    </SimpleGrid>
                )}

                {/* Rotation & Scale (friendly controls instead of raw transform strings) */}
                <DynamicLockedTooltip isDynamic={isTransformDynamic}>
                    <VStack align="stretch" spacing={2} pt={1}>
                        <Box>
                            <HStack justify="space-between" mb={0.5}>
                                <HStack spacing={1}>
                                    <Text fontSize="2xs" color={mutedColor} fontWeight="medium">
                                        {t('inspector.fields.rotate')}
                                    </Text>
                                    {isTransformDynamic && <MdLock size={11} color="#805AD5" />}
                                </HStack>
                                <HStack spacing={1}>
                                    {[0, 45, 90, -45].map(deg => (
                                        <Button
                                            key={deg}
                                            size="xs"
                                            h="18px"
                                            px={1.5}
                                            fontSize="2xs"
                                            isDisabled={isTransformDynamic}
                                            variant={Math.round(rotate) === deg ? 'solid' : 'outline'}
                                            colorScheme={Math.round(rotate) === deg ? 'blue' : undefined}
                                            onClick={() => handleRotateChange(deg)}
                                        >
                                            {deg}°
                                        </Button>
                                    ))}
                                </HStack>
                            </HStack>
                            <HStack spacing={2}>
                                <Slider
                                    flex="1"
                                    size="sm"
                                    min={-180}
                                    max={180}
                                    step={1}
                                    value={rotate}
                                    isDisabled={isTransformDynamic}
                                    onChange={handleRotateChange}
                                >
                                    <SliderTrack>
                                        <SliderFilledTrack />
                                    </SliderTrack>
                                    <SliderThumb />
                                </Slider>
                                <DraftNumberInput
                                    w="56px"
                                    step={1}
                                    value={String(Math.round(rotate))}
                                    isDisabled={isTransformDynamic}
                                    testId="attr-input-rotate"
                                    onCommit={handleRotateChange}
                                />
                            </HStack>
                        </Box>

                        {(elem.isPattern || elem.type === 'g') && (
                            <Box>
                                <HStack justify="space-between" mb={0.5}>
                                    <Text fontSize="2xs" color={mutedColor} fontWeight="medium">
                                        {t('inspector.fields.scale')}
                                    </Text>
                                    <Text fontSize="2xs" color={mutedColor}>
                                        {Math.round(scale * 100)}%
                                    </Text>
                                </HStack>
                                <Slider
                                    size="sm"
                                    min={0.2}
                                    max={3}
                                    step={0.05}
                                    value={scale}
                                    isDisabled={isTransformDynamic}
                                    onChange={handleScaleChange}
                                >
                                    <SliderTrack>
                                        <SliderFilledTrack />
                                    </SliderTrack>
                                    <SliderThumb />
                                </Slider>
                            </Box>
                        )}
                    </VStack>
                </DynamicLockedTooltip>
            </Box>

            {/* 2. Pattern Color Slots (for built-in RMP interchange patterns) */}
            {elem.isPattern && patternSlots.length > 0 && (
                <Box
                    ref={patternColorsRef}
                    p={2.5}
                    borderWidth={isPatternHot ? '1.5px' : '1px'}
                    borderColor={isPatternHot ? hotBorder : borderColor}
                    boxShadow={isPatternHot ? hotShadow : undefined}
                    borderRadius="md"
                    bg={sectionBg}
                    transition="border-color 0.15s, box-shadow 0.15s"
                >
                    <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                        {t('inspector.sections.patternColors')}
                    </Text>
                    <VStack align="stretch" spacing={2.5}>
                        {patternSlots.map(({ slot, binding }) => (
                            <ColorFieldControl
                                key={slot.id}
                                label={t(slot.labelKey)}
                                attrKey="fill"
                                testId={`color-picker-pattern-slot-${slot.id}`}
                                binding={binding}
                                components={components}
                                allowNone={false}
                                onChange={nextBinding =>
                                    onReplaceElem(updatePatternSlotBinding(elem, slot.id, nextBinding, components))
                                }
                            />
                        ))}
                    </VStack>
                </Box>
            )}

            {/* 3. Text Typography Section */}
            {!elem.isPattern && (elem.type === 'text' || '_rmp_children_text' in elem.attrs) && (
                <Box
                    ref={typographyRef}
                    p={2.5}
                    borderWidth={isTypographyHot ? '1.5px' : '1px'}
                    borderColor={isTypographyHot ? hotBorder : borderColor}
                    boxShadow={isTypographyHot ? hotShadow : undefined}
                    borderRadius="md"
                    bg={sectionBg}
                    transition="border-color 0.15s, box-shadow 0.15s"
                >
                    <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                        {t('inspector.sections.typography')}
                    </Text>
                    <VStack align="stretch" spacing={2}>
                        <Box>
                            <HStack justify="space-between" mb={0.5}>
                                <Text fontSize="2xs" color={mutedColor}>
                                    {t('inspector.fields.textContent')}
                                </Text>
                                {isTextContentDynamic && <MdLock size={11} color="#805AD5" />}
                            </HStack>
                            <DynamicLockedTooltip isDynamic={isTextContentDynamic}>
                                <Input
                                    size="xs"
                                    value={
                                        textContentEval.error
                                            ? textContentEval.error
                                            : evalStr('_rmp_children_text', '')
                                    }
                                    isReadOnly={isTextContentDynamic}
                                    borderColor={
                                        isTextContentDynamic
                                            ? textContentEval.error
                                                ? 'red.300'
                                                : 'purple.300'
                                            : undefined
                                    }
                                    data-testid="attr-input-_rmp_children_text"
                                    onChange={e =>
                                        onChangeAttr('_rmp_children_text', createLiteralAttrBinding(e.target.value))
                                    }
                                />
                            </DynamicLockedTooltip>
                        </Box>

                        <SimpleGrid columns={2} spacing={2}>
                            <CompactNumberField
                                label={t('inspector.fields.fontSize')}
                                attrKey="font-size"
                                binding={bindingOf('font-size')}
                                components={components}
                                min={4}
                                onChange={b => onChangeAttr('font-size', b)}
                            />
                            <Box>
                                <HStack justify="space-between" mb={1}>
                                    <Text fontSize="2xs" color={mutedColor}>
                                        {t('inspector.fields.align')}
                                    </Text>
                                    {isTextAnchorDynamic && <MdLock size={11} color="#805AD5" />}
                                </HStack>
                                <DynamicLockedTooltip isDynamic={isTextAnchorDynamic}>
                                    <ButtonGroup size="xs" isAttached w="100%">
                                        {(
                                            [
                                                ['start', <MdFormatAlignLeft key="l" />, t('inspector.align.left')],
                                                [
                                                    'middle',
                                                    <MdFormatAlignCenter key="c" />,
                                                    t('inspector.align.center'),
                                                ],
                                                ['end', <MdFormatAlignRight key="r" />, t('inspector.align.right')],
                                            ] as const
                                        ).map(([val, icon, title]) => (
                                            <IconButton
                                                key={val}
                                                flex="1"
                                                aria-label={title}
                                                title={title}
                                                icon={icon}
                                                isDisabled={isTextAnchorDynamic}
                                                variant={evalStr('text-anchor', 'start') === val ? 'solid' : 'outline'}
                                                colorScheme={
                                                    evalStr('text-anchor', 'start') === val ? 'blue' : undefined
                                                }
                                                onClick={() =>
                                                    onChangeAttr('text-anchor', createLiteralAttrBinding(val))
                                                }
                                            />
                                        ))}
                                    </ButtonGroup>
                                </DynamicLockedTooltip>
                            </Box>
                        </SimpleGrid>

                        <Box>
                            <HStack justify="space-between" mb={0.5}>
                                <Text fontSize="2xs" color={mutedColor}>
                                    {t('inspector.fields.fontStyle')}
                                </Text>
                                {isFontStyleDynamic && <MdLock size={11} color="#805AD5" />}
                            </HStack>
                            <DynamicLockedTooltip isDynamic={isFontStyleDynamic}>
                                <Select
                                    size="xs"
                                    value={evalStr('className', 'rmp-name__zh')}
                                    isDisabled={isFontStyleDynamic}
                                    onChange={e => onChangeAttr('className', createLiteralAttrBinding(e.target.value))}
                                >
                                    {FONT_CLASS_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value}>
                                            {t(opt.labelKey)}
                                        </option>
                                    ))}
                                </Select>
                            </DynamicLockedTooltip>
                        </Box>
                    </VStack>
                </Box>
            )}

            {/* 4. Smooth Path specialized panel */}
            {isSmoothPath && (
                <DynamicLockedTooltip isDynamic={isSmoothPathDynamic}>
                    <SmoothPathPanel
                        elem={elem}
                        components={components}
                        isReadOnly={isSmoothPathDynamic}
                        onChangeModel={model => onReplaceElem(applySmoothPathModelToSvgElem(elem, model))}
                    />
                </DynamicLockedTooltip>
            )}

            {/* 5. Appearance: Fill, Stroke, Line style, Opacity */}
            <Box
                ref={appearanceRef}
                p={2.5}
                borderWidth={isAppearanceHot ? '1.5px' : '1px'}
                borderColor={isAppearanceHot ? hotBorder : borderColor}
                boxShadow={isAppearanceHot ? hotShadow : undefined}
                borderRadius="md"
                bg={sectionBg}
                transition="border-color 0.15s, box-shadow 0.15s"
            >
                <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                    {t('inspector.sections.appearance')}
                </Text>

                <VStack align="stretch" spacing={3}>
                    {!elem.isPattern && (
                        <>
                            <ColorFieldControl
                                label={t('inspector.fields.fill')}
                                attrKey="fill"
                                binding={bindingOf('fill')}
                                components={components}
                                onChange={b => onChangeAttr('fill', b)}
                            />

                            <Divider />

                            <ColorFieldControl
                                label={t('inspector.fields.stroke')}
                                attrKey="stroke"
                                binding={bindingOf('stroke')}
                                components={components}
                                onChange={b => onChangeAttr('stroke', b)}
                            />

                            <Box>
                                <HStack justify="space-between" mb={0.5}>
                                    <Text fontSize="xs" fontWeight="medium">
                                        {t('inspector.fields.strokeWidth')}
                                    </Text>
                                    {isStrokeWidthDynamic && <MdLock size={12} color="#805AD5" />}
                                </HStack>
                                <DynamicLockedTooltip isDynamic={isStrokeWidthDynamic}>
                                    <HStack spacing={2}>
                                        <Slider
                                            flex="1"
                                            size="sm"
                                            min={0}
                                            max={10}
                                            step={0.5}
                                            value={Math.min(10, strokeWidthVal)}
                                            isDisabled={isStrokeWidthDynamic}
                                            onChange={val =>
                                                onChangeAttr('stroke-width', createLiteralAttrBinding(val))
                                            }
                                        >
                                            <SliderTrack>
                                                <SliderFilledTrack />
                                            </SliderTrack>
                                            <SliderThumb />
                                        </Slider>
                                        <DraftNumberInput
                                            w="56px"
                                            min={0}
                                            step={0.5}
                                            value={String(strokeWidthVal)}
                                            isDisabled={isStrokeWidthDynamic}
                                            testId="attr-input-stroke-width"
                                            onCommit={n => {
                                                if (!isStrokeWidthDynamic && n >= 0) {
                                                    onChangeAttr('stroke-width', createLiteralAttrBinding(n));
                                                }
                                            }}
                                        />
                                    </HStack>
                                </DynamicLockedTooltip>
                            </Box>

                            {/* Visual Line Style Picker (no raw stroke-dasharray jargon!) */}
                            <Box>
                                <HStack justify="space-between" mb={1}>
                                    <Text fontSize="xs" fontWeight="medium">
                                        {t('inspector.fields.lineStyle')}
                                    </Text>
                                    {isDashDynamic && <MdLock size={12} color="#805AD5" />}
                                </HStack>
                                <DynamicLockedTooltip isDynamic={isDashDynamic}>
                                    <SimpleGrid columns={4} spacing={1}>
                                        {DASH_STYLES.map(style => {
                                            const isActive = dashVal.trim() === style.value;
                                            return (
                                                <Tooltip
                                                    key={style.id}
                                                    label={t(style.labelKey)}
                                                    isDisabled={isDashDynamic}
                                                >
                                                    <Button
                                                        size="xs"
                                                        variant={isActive ? 'solid' : 'outline'}
                                                        colorScheme={isActive ? 'blue' : undefined}
                                                        px={1}
                                                        isDisabled={isDashDynamic}
                                                        onClick={() =>
                                                            onChangeAttr(
                                                                'stroke-dasharray',
                                                                createLiteralAttrBinding(style.value)
                                                            )
                                                        }
                                                    >
                                                        <svg width="28" height="12" viewBox="0 0 28 12">
                                                            <line
                                                                x1="2"
                                                                y1="6"
                                                                x2="26"
                                                                y2="6"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                                strokeDasharray={style.dash || undefined}
                                                            />
                                                        </svg>
                                                    </Button>
                                                </Tooltip>
                                            );
                                        })}
                                    </SimpleGrid>
                                </DynamicLockedTooltip>
                            </Box>

                            <Divider />
                        </>
                    )}

                    {/* Opacity slider */}
                    <Box>
                        <HStack justify="space-between" mb={0.5}>
                            <HStack spacing={1}>
                                <Text fontSize="xs" fontWeight="medium">
                                    {t('inspector.fields.opacity')}
                                </Text>
                                {isOpacityDynamic && <MdLock size={12} color="#805AD5" />}
                            </HStack>
                            <Text fontSize="xs" color={mutedColor}>
                                {Math.round(opacityVal * 100)}%
                            </Text>
                        </HStack>
                        <DynamicLockedTooltip isDynamic={isOpacityDynamic}>
                            <Slider
                                size="sm"
                                min={0}
                                max={1}
                                step={0.05}
                                value={opacityVal}
                                isDisabled={isOpacityDynamic}
                                onChange={val =>
                                    onChangeAttr('opacity', createLiteralAttrBinding(Number(val.toFixed(2))))
                                }
                            >
                                <SliderTrack>
                                    <SliderFilledTrack />
                                </SliderTrack>
                                <SliderThumb />
                            </Slider>
                        </DynamicLockedTooltip>
                    </Box>
                </VStack>
            </Box>

            {/* 6. Advanced / Pro SVG Attributes (collapsed by default so ordinary users aren't overwhelmed) */}
            {!elem.isPattern && (
                <Accordion allowToggle>
                    <AccordionItem borderWidth="1px" borderColor={borderColor} borderRadius="md">
                        <AccordionButton py={2} px={2.5}>
                            <Flex flex="1" textAlign="left" align="center" gap={2}>
                                <Text fontSize="xs" fontWeight="semibold" color={mutedColor}>
                                    {t('inspector.sections.advanced')}
                                </Text>
                            </Flex>
                            <AccordionIcon />
                        </AccordionButton>
                        <AccordionPanel px={2} pb={2}>
                            <VisualAttrPanel
                                elem={elem}
                                components={components}
                                literalOnly
                                onChange={onChangeAttr}
                                onRemove={onRemoveAttr}
                                onAdd={onAddAttr}
                            />
                        </AccordionPanel>
                    </AccordionItem>
                </Accordion>
            )}
        </VStack>
    );
};
