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
    Popover,
    PopoverArrow,
    PopoverBody,
    PopoverContent,
    PopoverHeader,
    PopoverTrigger,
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
    MdLink,
    MdLock,
    MdLockOpen,
    MdBlock,
} from 'react-icons/md';
import { createLiteralAttrBinding, type AttrBinding } from '../../constants/attr-binding';
import type { Components } from '../../constants/components';
import type { SvgsElem } from '../../constants/constants';
import type { SvgPanelVariableOption } from '../../constants/svg-panel-options';
import { getPatternSlotBindings, updatePatternSlotBinding } from '../../constants/pattern-presets';
import { evaluateAttrBinding } from '../../util/attr-binding';
import { getBindingForAttr } from '../../util/svg-panel';
import {
    parseTransformParts,
    roundStep,
    upsertRotateInTransform,
    upsertScaleInTransform,
} from '../canvas-manipulator/shape-manipulator-controller';
import { ExpressionValueControl } from '../panel/details-svgs/expression-value-control';
import { SmoothPathPanel } from '../panel/details-svgs/smooth-path-panel';
import { VisualAttrPanel } from '../panel/details-svgs/visual-attr-panel';
import { applySmoothPathModelToSvgElem, SMOOTH_PATH_DATA_ATTR } from '../../util/smooth-path';

const QUICK_METRO_COLORS = ['#FFFFFF', '#000000', '#393332', '#E4002B', '#0072BC', '#009645', '#F39800', '#9B59B6'];

const FONT_CLASS_OPTIONS: Array<{ value: string; label: string }> = [
    { value: 'rmp-name__zh', label: '中文黑体 (RMP)' },
    { value: 'rmp-name__en', label: '英文标准 (RMP)' },
    { value: 'rmp-name__mtr__zh', label: '港铁中文' },
    { value: 'rmp-name__mtr__en', label: '港铁英文' },
    { value: 'rmp-name__tokyo_en', label: '东京地铁字母数字' },
    { value: 'rmp-name__jreast_ja', label: 'JR 东日本日文' },
    { value: 'rmp-name__jreast_en', label: 'JR 东日本英文' },
    { value: 'rmp-name__mrt', label: '新加坡 MRT' },
    { value: 'rmp-name__tube', label: '伦敦地铁' },
    { value: 'rmp-name__berlin', label: '柏林轨交' },
];

const DASH_STYLES: Array<{ id: string; value: string; label: string; dash: string }> = [
    { id: 'solid', value: '', label: '实线', dash: '' },
    { id: 'short', value: '1.5', label: '细虚线', dash: '3 2' },
    { id: 'medium', value: '3 2', label: '长虚线', dash: '6 3' },
    { id: 'dot', value: '0.8 1.5', label: '点线', dash: '1.5 2.5' },
];

const VariableBindPopover = (props: {
    elemType: string;
    attrKey: string;
    label: string;
    binding: AttrBinding;
    components: Components[];
    variableOptions: SvgPanelVariableOption[];
    onChange: (binding: AttrBinding) => void;
}) => {
    const { elemType, attrKey, label, binding, components, variableOptions, onChange } = props;
    const { t } = useTranslation();
    const isDynamic = binding.kind !== 'literal';

    return (
        <Popover placement="left" isLazy>
            <PopoverTrigger>
                <IconButton
                    aria-label={t('inspector.bindVariable', { defaultValue: '关联变量' })}
                    title={
                        isDynamic
                            ? t('inspector.boundVariableHint', { defaultValue: '已关联变量或动态计算，点击编辑' })
                            : t('inspector.bindVariable', { defaultValue: '关联变量或动态计算' })
                    }
                    icon={<MdLink size={14} />}
                    size="xs"
                    variant={isDynamic ? 'solid' : 'ghost'}
                    colorScheme={isDynamic ? 'purple' : 'gray'}
                    minW="24px"
                    h="24px"
                />
            </PopoverTrigger>
            <PopoverContent w="300px" zIndex={30}>
                <PopoverArrow />
                <PopoverHeader fontSize="xs" fontWeight="bold">
                    {label} · {t('inspector.bindVariableTitle', { defaultValue: '关联变量 / 动态值' })}
                </PopoverHeader>
                <PopoverBody>
                    <ExpressionValueControl
                        elemType={elemType}
                        attrKey={attrKey}
                        binding={binding}
                        components={components}
                        variableOptions={variableOptions}
                        onChange={onChange}
                    />
                </PopoverBody>
            </PopoverContent>
        </Popover>
    );
};

const CompactNumberField = (props: {
    label: string;
    elemType: string;
    attrKey: string;
    binding: AttrBinding;
    components: Components[];
    variableOptions: SvgPanelVariableOption[];
    step?: number;
    min?: number;
    max?: number;
    onChange: (binding: AttrBinding) => void;
}) => {
    const { label, elemType, attrKey, binding, components, variableOptions, step = 0.5, min, max, onChange } = props;
    const evaluated = React.useMemo(() => evaluateAttrBinding(binding, { components }), [binding, components]);
    const isDynamic = binding.kind !== 'literal';
    const numVal = evaluated.error ? '' : String(evaluated.value ?? '');

    return (
        <Box>
            <HStack justify="space-between" mb={0.5}>
                <Text fontSize="2xs" color="gray.500" fontWeight="medium">
                    {label}
                </Text>
                <VariableBindPopover
                    elemType={elemType}
                    attrKey={attrKey}
                    label={label}
                    binding={binding}
                    components={components}
                    variableOptions={variableOptions}
                    onChange={onChange}
                />
            </HStack>
            {isDynamic ? (
                <Badge colorScheme="purple" w="100%" py={1} px={2} borderRadius="md" fontSize="xs" noOfLines={1}>
                    {evaluated.error ? '!' : `= ${numVal}`}
                </Badge>
            ) : (
                <Input
                    size="xs"
                    type="number"
                    borderRadius="md"
                    step={step}
                    min={min}
                    max={max}
                    value={numVal}
                    onChange={e => {
                        const raw = e.target.value;
                        if (raw === '') return;
                        const parsed = Number(raw);
                        if (!Number.isNaN(parsed)) {
                            const clamped =
                                min !== undefined && parsed < min
                                    ? min
                                    : max !== undefined && parsed > max
                                      ? max
                                      : parsed;
                            onChange(createLiteralAttrBinding(clamped));
                        }
                    }}
                />
            )}
        </Box>
    );
};

const ColorFieldControl = (props: {
    label: string;
    elemType: string;
    attrKey: string;
    binding: AttrBinding;
    components: Components[];
    variableOptions: SvgPanelVariableOption[];
    allowNone?: boolean;
    onChange: (binding: AttrBinding) => void;
}) => {
    const { label, elemType, attrKey, binding, components, variableOptions, allowNone = true, onChange } = props;
    const { t } = useTranslation();
    const evaluated = React.useMemo(() => evaluateAttrBinding(binding, { components }), [binding, components]);
    const isDynamic = binding.kind !== 'literal';
    const colorVal = typeof evaluated.value === 'string' ? evaluated.value.trim() : '';
    const isNone = !colorVal || colorVal === 'none' || colorVal === 'transparent';
    const hexColor = /^#[0-9a-f]{6}$/i.test(colorVal) ? colorVal : '#000000';
    const swatchBorder = useColorModeValue('gray.300', 'gray.500');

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
                            {t('inspector.noColor', { defaultValue: '无' })}
                        </Button>
                    )}
                    <VariableBindPopover
                        elemType={elemType}
                        attrKey={attrKey}
                        label={label}
                        binding={binding}
                        components={components}
                        variableOptions={variableOptions}
                        onChange={onChange}
                    />
                </HStack>
            </HStack>

            {isDynamic ? (
                <HStack px={2} py={1} borderWidth="1px" borderColor="purple.300" borderRadius="md" spacing={2}>
                    <Box
                        w="16px"
                        h="16px"
                        borderRadius="sm"
                        borderWidth="1px"
                        borderColor={swatchBorder}
                        bg={isNone ? 'transparent' : colorVal}
                    />
                    <Text fontSize="xs" color="purple.500" fontWeight="medium" noOfLines={1}>
                        {t('inspector.drivenByVariable', { defaultValue: '由变量控制' })} ({colorVal})
                    </Text>
                </HStack>
            ) : (
                <VStack align="stretch" spacing={1.5}>
                    <HStack spacing={1.5}>
                        <Input
                            type="color"
                            size="xs"
                            w="36px"
                            h="26px"
                            p={0.5}
                            borderRadius="md"
                            value={hexColor}
                            onChange={e => onChange(createLiteralAttrBinding(e.target.value.toUpperCase()))}
                        />
                        <Input
                            size="xs"
                            h="26px"
                            borderRadius="md"
                            value={isNone ? '' : colorVal}
                            placeholder={t('inspector.transparentPlaceholder', { defaultValue: '透明 / 无颜色' })}
                            onChange={e => onChange(createLiteralAttrBinding(e.target.value || 'none'))}
                        />
                    </HStack>
                    <HStack spacing={1} flexWrap="wrap">
                        {QUICK_METRO_COLORS.map(swatch => (
                            <Box
                                key={swatch}
                                as="button"
                                type="button"
                                w="18px"
                                h="18px"
                                borderRadius="sm"
                                bg={swatch}
                                borderWidth={colorVal.toUpperCase() === swatch ? '2px' : '1px'}
                                borderColor={colorVal.toUpperCase() === swatch ? 'blue.500' : swatchBorder}
                                onClick={() => onChange(createLiteralAttrBinding(swatch))}
                                title={swatch}
                            />
                        ))}
                    </HStack>
                </VStack>
            )}
        </Box>
    );
};

export const ModernAttrInspector = (props: {
    elem: SvgsElem;
    components: Components[];
    variableOptions: SvgPanelVariableOption[];
    focusedAttrKey?: string;
    hoveredAttrKey?: string;
    onChangeAttr: (key: string, binding: AttrBinding) => void;
    onRemoveAttr: (key: string) => void;
    onAddAttr: (key: string) => void;
    onReplaceElem: (nextElem: SvgsElem) => void;
}) => {
    const {
        elem,
        components,
        variableOptions,
        focusedAttrKey,
        hoveredAttrKey,
        onChangeAttr,
        onRemoveAttr,
        onAddAttr,
        onReplaceElem,
    } = props;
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

    const opacityVal = Math.min(1, Math.max(0, evalNum('opacity', 1)));
    const strokeWidthVal = Math.max(0, evalNum('stroke-width', 0));
    const dashVal = evalStr('stroke-dasharray', '');
    const isSmoothPath =
        elem.type === 'path' &&
        (SMOOTH_PATH_DATA_ATTR in elem.attrs || SMOOTH_PATH_DATA_ATTR in (elem.attrBindings ?? {}));

    const handleRotateChange = (nextDeg: number) => {
        const cx = elem.type === 'rect' ? evalNum('width', 0) / 2 : 0;
        const cy = elem.type === 'rect' ? evalNum('height', 0) / 2 : 0;
        const nextTransform = upsertRotateInTransform(transformStr, nextDeg, cx, cy);
        onChangeAttr('transform', createLiteralAttrBinding(nextTransform));
    };

    const handleScaleChange = (nextScale: number) => {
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
                    {t('inspector.sections.geometry', { defaultValue: '位置与尺寸' })}
                </Text>

                <SimpleGrid columns={2} spacing={2} mb={2}>
                    <CompactNumberField
                        label={t('inspector.fields.x', { defaultValue: '水平位置 X' })}
                        elemType={elem.type}
                        attrKey="x"
                        binding={bindingOf('x')}
                        components={components}
                        variableOptions={variableOptions}
                        onChange={b => onChangeAttr('x', b)}
                    />
                    <CompactNumberField
                        label={t('inspector.fields.y', { defaultValue: '垂直位置 Y' })}
                        elemType={elem.type}
                        attrKey="y"
                        binding={bindingOf('y')}
                        components={components}
                        variableOptions={variableOptions}
                        onChange={b => onChangeAttr('y', b)}
                    />
                </SimpleGrid>

                {!elem.isPattern && elem.type === 'rect' && (
                    <>
                        <SimpleGrid columns={2} spacing={2} mb={2}>
                            <CompactNumberField
                                label={t('inspector.fields.width', { defaultValue: '宽度' })}
                                elemType={elem.type}
                                attrKey="width"
                                binding={bindingOf('width')}
                                components={components}
                                variableOptions={variableOptions}
                                min={0.5}
                                onChange={b => onChangeAttr('width', b)}
                            />
                            <CompactNumberField
                                label={t('inspector.fields.height', { defaultValue: '高度' })}
                                elemType={elem.type}
                                attrKey="height"
                                binding={bindingOf('height')}
                                components={components}
                                variableOptions={variableOptions}
                                min={0.5}
                                onChange={b => onChangeAttr('height', b)}
                            />
                        </SimpleGrid>

                        {/* Friendly unified corner radius control */}
                        <Box mb={2}>
                            <HStack justify="space-between" mb={1}>
                                <Text fontSize="2xs" color={mutedColor} fontWeight="medium">
                                    {t('inspector.fields.cornerRadius', { defaultValue: '圆角大小' })}
                                </Text>
                                <Tooltip
                                    label={
                                        linkRadius
                                            ? t('inspector.unlockRadius', {
                                                  defaultValue: '点击分别调整左右与上下圆角',
                                              })
                                            : t('inspector.lockRadius', { defaultValue: '点击同步统一圆角' })
                                    }
                                >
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
                                <HStack spacing={2}>
                                    <Slider
                                        flex="1"
                                        size="sm"
                                        min={0}
                                        max={Math.max(1, Math.min(evalNum('width', 20), evalNum('height', 10)) / 2)}
                                        step={0.5}
                                        value={Math.max(0, evalNum('rx', 0))}
                                        onChange={val => {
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
                                    <Input
                                        size="xs"
                                        type="number"
                                        w="56px"
                                        min={0}
                                        step={0.5}
                                        value={String(evalNum('rx', 0))}
                                        onChange={e => {
                                            const r = Number(e.target.value);
                                            if (Number.isNaN(r) || r < 0) return;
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
                            ) : (
                                <SimpleGrid columns={2} spacing={2}>
                                    <CompactNumberField
                                        label={t('inspector.fields.rx', { defaultValue: '水平圆角' })}
                                        elemType={elem.type}
                                        attrKey="rx"
                                        binding={bindingOf('rx')}
                                        components={components}
                                        variableOptions={variableOptions}
                                        min={0}
                                        onChange={b => onChangeAttr('rx', b)}
                                    />
                                    <CompactNumberField
                                        label={t('inspector.fields.ry', { defaultValue: '垂直圆角' })}
                                        elemType={elem.type}
                                        attrKey="ry"
                                        binding={bindingOf('ry')}
                                        components={components}
                                        variableOptions={variableOptions}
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
                            label={t('inspector.fields.radius', { defaultValue: '半径大小' })}
                            elemType={elem.type}
                            attrKey="r"
                            binding={bindingOf('r')}
                            components={components}
                            variableOptions={variableOptions}
                            min={0.5}
                            onChange={b => onChangeAttr('r', b)}
                        />
                    </Box>
                )}

                {!elem.isPattern && elem.type === 'ellipse' && (
                    <SimpleGrid columns={2} spacing={2} mb={2}>
                        <CompactNumberField
                            label={t('inspector.fields.rx', { defaultValue: '横向半径' })}
                            elemType={elem.type}
                            attrKey="rx"
                            binding={bindingOf('rx')}
                            components={components}
                            variableOptions={variableOptions}
                            min={0.5}
                            onChange={b => onChangeAttr('rx', b)}
                        />
                        <CompactNumberField
                            label={t('inspector.fields.ry', { defaultValue: '纵向半径' })}
                            elemType={elem.type}
                            attrKey="ry"
                            binding={bindingOf('ry')}
                            components={components}
                            variableOptions={variableOptions}
                            min={0.5}
                            onChange={b => onChangeAttr('ry', b)}
                        />
                    </SimpleGrid>
                )}

                {/* Rotation & Scale (friendly controls instead of raw transform strings) */}
                {!isTransformDynamic && (
                    <VStack align="stretch" spacing={2} pt={1}>
                        <Box>
                            <HStack justify="space-between" mb={0.5}>
                                <Text fontSize="2xs" color={mutedColor} fontWeight="medium">
                                    {t('inspector.fields.rotate', { defaultValue: '旋转角度' })}
                                </Text>
                                <HStack spacing={1}>
                                    {[0, 45, 90, -45].map(deg => (
                                        <Button
                                            key={deg}
                                            size="xs"
                                            h="18px"
                                            px={1.5}
                                            fontSize="2xs"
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
                                    onChange={handleRotateChange}
                                >
                                    <SliderTrack>
                                        <SliderFilledTrack />
                                    </SliderTrack>
                                    <SliderThumb />
                                </Slider>
                                <Input
                                    size="xs"
                                    type="number"
                                    w="56px"
                                    value={String(Math.round(rotate))}
                                    onChange={e => {
                                        const deg = Number(e.target.value);
                                        if (!Number.isNaN(deg)) handleRotateChange(deg);
                                    }}
                                />
                            </HStack>
                        </Box>

                        {(elem.isPattern || elem.type === 'g') && (
                            <Box>
                                <HStack justify="space-between" mb={0.5}>
                                    <Text fontSize="2xs" color={mutedColor} fontWeight="medium">
                                        {t('inspector.fields.scale', { defaultValue: '整体缩放' })}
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
                )}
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
                        {t('inspector.sections.patternColors', { defaultValue: '图案配色' })}
                    </Text>
                    <VStack align="stretch" spacing={2.5}>
                        {patternSlots.map(({ slot, binding }) => (
                            <ColorFieldControl
                                key={slot.id}
                                label={t(slot.labelKey, { defaultValue: slot.defaultLabel })}
                                elemType="path"
                                attrKey="fill"
                                binding={binding}
                                components={components}
                                variableOptions={variableOptions}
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
                        {t('inspector.sections.typography', { defaultValue: '文字内容与排版' })}
                    </Text>
                    <VStack align="stretch" spacing={2}>
                        <Box>
                            <HStack justify="space-between" mb={0.5}>
                                <Text fontSize="2xs" color={mutedColor}>
                                    {t('inspector.fields.textContent', { defaultValue: '显示文字' })}
                                </Text>
                                <VariableBindPopover
                                    elemType={elem.type}
                                    attrKey="_rmp_children_text"
                                    label={t('inspector.fields.textContent', { defaultValue: '显示文字' })}
                                    binding={bindingOf('_rmp_children_text')}
                                    components={components}
                                    variableOptions={variableOptions}
                                    onChange={b => onChangeAttr('_rmp_children_text', b)}
                                />
                            </HStack>
                            <Input
                                size="xs"
                                value={evalStr('_rmp_children_text', '')}
                                isReadOnly={bindingOf('_rmp_children_text').kind !== 'literal'}
                                onChange={e =>
                                    onChangeAttr('_rmp_children_text', createLiteralAttrBinding(e.target.value))
                                }
                            />
                        </Box>

                        <SimpleGrid columns={2} spacing={2}>
                            <CompactNumberField
                                label={t('inspector.fields.fontSize', { defaultValue: '字号' })}
                                elemType={elem.type}
                                attrKey="font-size"
                                binding={bindingOf('font-size')}
                                components={components}
                                variableOptions={variableOptions}
                                min={4}
                                onChange={b => onChangeAttr('font-size', b)}
                            />
                            <Box>
                                <Text fontSize="2xs" color={mutedColor} mb={1}>
                                    {t('inspector.fields.align', { defaultValue: '水平对齐' })}
                                </Text>
                                <ButtonGroup size="xs" isAttached w="100%">
                                    {(
                                        [
                                            ['start', <MdFormatAlignLeft key="l" />, '左对齐'],
                                            ['middle', <MdFormatAlignCenter key="c" />, '居中'],
                                            ['end', <MdFormatAlignRight key="r" />, '右对齐'],
                                        ] as const
                                    ).map(([val, icon, title]) => (
                                        <IconButton
                                            key={val}
                                            flex="1"
                                            aria-label={title}
                                            title={title}
                                            icon={icon}
                                            variant={evalStr('text-anchor', 'start') === val ? 'solid' : 'outline'}
                                            colorScheme={evalStr('text-anchor', 'start') === val ? 'blue' : undefined}
                                            onClick={() => onChangeAttr('text-anchor', createLiteralAttrBinding(val))}
                                        />
                                    ))}
                                </ButtonGroup>
                            </Box>
                        </SimpleGrid>

                        <Box>
                            <Text fontSize="2xs" color={mutedColor} mb={0.5}>
                                {t('inspector.fields.fontStyle', { defaultValue: '轨交字体风格' })}
                            </Text>
                            <Select
                                size="xs"
                                value={evalStr('className', 'rmp-name__zh')}
                                onChange={e => onChangeAttr('className', createLiteralAttrBinding(e.target.value))}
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
            )}

            {/* 4. Smooth Path specialized panel */}
            {isSmoothPath && (
                <SmoothPathPanel
                    elem={elem}
                    components={components}
                    onChangeModel={model => onReplaceElem(applySmoothPathModelToSvgElem(elem, model))}
                />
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
                    {t('inspector.sections.appearance', { defaultValue: '颜色与外观' })}
                </Text>

                <VStack align="stretch" spacing={3}>
                    {!elem.isPattern && (
                        <>
                            <ColorFieldControl
                                label={t('inspector.fields.fill', { defaultValue: '填充颜色' })}
                                elemType={elem.type}
                                attrKey="fill"
                                binding={bindingOf('fill')}
                                components={components}
                                variableOptions={variableOptions}
                                onChange={b => onChangeAttr('fill', b)}
                            />

                            <Divider />

                            <ColorFieldControl
                                label={t('inspector.fields.stroke', { defaultValue: '边框颜色' })}
                                elemType={elem.type}
                                attrKey="stroke"
                                binding={bindingOf('stroke')}
                                components={components}
                                variableOptions={variableOptions}
                                onChange={b => onChangeAttr('stroke', b)}
                            />

                            <Box>
                                <HStack justify="space-between" mb={0.5}>
                                    <Text fontSize="xs" fontWeight="medium">
                                        {t('inspector.fields.strokeWidth', { defaultValue: '边框粗细' })}
                                    </Text>
                                    <VariableBindPopover
                                        elemType={elem.type}
                                        attrKey="stroke-width"
                                        label={t('inspector.fields.strokeWidth', { defaultValue: '边框粗细' })}
                                        binding={bindingOf('stroke-width')}
                                        components={components}
                                        variableOptions={variableOptions}
                                        onChange={b => onChangeAttr('stroke-width', b)}
                                    />
                                </HStack>
                                <HStack spacing={2}>
                                    <Slider
                                        flex="1"
                                        size="sm"
                                        min={0}
                                        max={10}
                                        step={0.5}
                                        value={Math.min(10, strokeWidthVal)}
                                        onChange={val => onChangeAttr('stroke-width', createLiteralAttrBinding(val))}
                                    >
                                        <SliderTrack>
                                            <SliderFilledTrack />
                                        </SliderTrack>
                                        <SliderThumb />
                                    </Slider>
                                    <Input
                                        size="xs"
                                        type="number"
                                        w="56px"
                                        min={0}
                                        step={0.5}
                                        value={String(strokeWidthVal)}
                                        onChange={e => {
                                            const n = Number(e.target.value);
                                            if (!Number.isNaN(n) && n >= 0) {
                                                onChangeAttr('stroke-width', createLiteralAttrBinding(n));
                                            }
                                        }}
                                    />
                                </HStack>
                            </Box>

                            {/* Visual Line Style Picker (no raw stroke-dasharray jargon!) */}
                            <Box>
                                <Text fontSize="xs" fontWeight="medium" mb={1}>
                                    {t('inspector.fields.lineStyle', { defaultValue: '边框样式' })}
                                </Text>
                                <SimpleGrid columns={4} spacing={1}>
                                    {DASH_STYLES.map(style => {
                                        const isActive = dashVal.trim() === style.value;
                                        return (
                                            <Tooltip key={style.id} label={style.label}>
                                                <Button
                                                    size="xs"
                                                    variant={isActive ? 'solid' : 'outline'}
                                                    colorScheme={isActive ? 'blue' : undefined}
                                                    px={1}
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
                            </Box>

                            <Divider />
                        </>
                    )}

                    {/* Opacity slider */}
                    <Box>
                        <HStack justify="space-between" mb={0.5}>
                            <Text fontSize="xs" fontWeight="medium">
                                {t('inspector.fields.opacity', { defaultValue: '不透明度' })}
                            </Text>
                            <Text fontSize="xs" color={mutedColor}>
                                {Math.round(opacityVal * 100)}%
                            </Text>
                        </HStack>
                        <Slider
                            size="sm"
                            min={0}
                            max={1}
                            step={0.05}
                            value={opacityVal}
                            onChange={val => onChangeAttr('opacity', createLiteralAttrBinding(Number(val.toFixed(2))))}
                        >
                            <SliderTrack>
                                <SliderFilledTrack />
                            </SliderTrack>
                            <SliderThumb />
                        </Slider>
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
                                    {t('inspector.sections.advanced', { defaultValue: '高级属性（专业选项）' })}
                                </Text>
                            </Flex>
                            <AccordionIcon />
                        </AccordionButton>
                        <AccordionPanel px={2} pb={2}>
                            <VisualAttrPanel
                                elem={elem}
                                components={components}
                                variableOptions={variableOptions}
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
