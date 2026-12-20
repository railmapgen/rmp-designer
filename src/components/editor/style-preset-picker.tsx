import { Box, Button, Flex, HStack, SimpleGrid, Text, Tooltip, useColorModeValue } from '@chakra-ui/react';
import { logger } from '@railmapgen/rmg-runtime';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdCheckCircle } from 'react-icons/md';
import type { Components } from '../../constants/components';
import type { SvgsElem } from '../../constants/constants';
import { getStylePresetsForType, matchStylePreset, type SvgStylePreset } from '../../constants/svg-style-presets';
import { PATTERN_PRESETS, type PatternPreset, type PatternPresetCategory } from '../../constants/pattern-presets';
import { evaluateAttrBinding, evaluateSvgAttrs } from '../../util/attr-binding';
import { getLangFromClassName, getLangStyle, getLangStyleFromClassName, loadFont } from '../../util/fonts';

const evalPresetAttrs = (preset: SvgStylePreset): Record<string, any> => {
    const out: Record<string, any> = {};
    Object.entries(preset.attrBindings).forEach(([k, binding]) => {
        const res = evaluateAttrBinding(binding, { components: [] });
        if (!res.error) out[k] = res.value;
    });
    return out;
};

const toReactSvgAttrs = (attrs: Record<string, any>): Record<string, any> => {
    const out: Record<string, any> = {};
    Object.entries(attrs).forEach(([k, v]) => {
        if (k === '_rmp_children_text') return;
        const camel = k.includes('-') ? k.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase()) : k;
        out[camel] = v;
    });
    return out;
};

const renderPreviewSvgNode = (elem: SvgsElem, components: Components[], key: string | number): React.ReactNode => {
    const { attrs } = evaluateSvgAttrs(elem.attrs, elem.attrBindings, components);
    const { _rmp_children_text } = attrs;
    const domAttrs = toReactSvgAttrs(attrs);
    const langStyle = getLangStyleFromClassName(domAttrs.className);
    const { style: langInlineStyle, ...langPresentationAttrs } = langStyle;
    const mergedStyle =
        langInlineStyle || (domAttrs.style && typeof domAttrs.style === 'object')
            ? { ...langInlineStyle, ...(typeof domAttrs.style === 'object' ? domAttrs.style : undefined) }
            : domAttrs.style;
    const children = elem.children?.map((c, idx) => renderPreviewSvgNode(c, components, `${key}-${idx}`));
    return React.createElement(
        elem.type,
        {
            ...langPresentationAttrs,
            ...domAttrs,
            ...(mergedStyle ? { style: mergedStyle } : {}),
            key,
        },
        children && children.length > 0 ? children : _rmp_children_text ? String(_rmp_children_text) : undefined
    );
};

const ShapePresetVisual = (props: { type: string; preset: SvgStylePreset }) => {
    const { type, preset } = props;
    const attrs = React.useMemo(() => evalPresetAttrs(preset), [preset]);
    const textLang = React.useMemo(
        () => (type === 'text' ? getLangFromClassName(attrs.className) : undefined),
        [attrs.className, type]
    );
    const textLangStyle = React.useMemo(() => (textLang ? getLangStyle(textLang) : undefined), [textLang]);
    const trackColor = useColorModeValue('#E2E8F0', '#4A5568');

    React.useEffect(() => {
        if (textLang) {
            void loadFont(textLang).catch(err => logger.warn('Failed to load font', textLang, err));
        }
    }, [textLang]);

    return (
        <svg viewBox="-14 -10 28 20" width="100%" height="44" style={{ display: 'block' }}>
            {preset.showTrackRef && (
                <line x1={-14} y1={0} x2={14} y2={0} stroke={trackColor} strokeWidth={4.5} strokeLinecap="round" />
            )}
            {type === 'circle' && (
                <circle
                    cx={0}
                    cy={0}
                    r={Number(attrs.r ?? 4)}
                    fill={String(attrs.fill ?? '#FFFFFF')}
                    stroke={String(attrs.stroke ?? 'none')}
                    strokeWidth={Number(attrs['stroke-width'] ?? 0)}
                    strokeDasharray={attrs['stroke-dasharray'] ? String(attrs['stroke-dasharray']) : undefined}
                />
            )}
            {type === 'rect' &&
                (() => {
                    const w = Number(attrs.width ?? 10);
                    const h = Number(attrs.height ?? 10);
                    return (
                        <rect
                            x={-w / 2}
                            y={-h / 2}
                            width={w}
                            height={h}
                            rx={Number(attrs.rx ?? 0)}
                            ry={Number(attrs.ry ?? 0)}
                            fill={String(attrs.fill ?? '#FFFFFF')}
                            stroke={String(attrs.stroke ?? 'none')}
                            strokeWidth={Number(attrs['stroke-width'] ?? 0)}
                            strokeDasharray={attrs['stroke-dasharray'] ? String(attrs['stroke-dasharray']) : undefined}
                        />
                    );
                })()}
            {type === 'polygon' && (
                <polygon
                    points={String(attrs.points ?? '0,-5 5,0 0,5 -5,0')}
                    fill={String(attrs.fill ?? '#FFFFFF')}
                    stroke={String(attrs.stroke ?? 'none')}
                    strokeWidth={Number(attrs['stroke-width'] ?? 0)}
                    strokeDasharray={attrs['stroke-dasharray'] ? String(attrs['stroke-dasharray']) : undefined}
                    strokeLinejoin="round"
                />
            )}
            {type === 'path' && (
                <path
                    d="M -10 0 L 10 0"
                    fill="none"
                    stroke={String(attrs.stroke ?? '#000000')}
                    strokeWidth={Number(attrs['stroke-width'] ?? 2)}
                    strokeLinecap={(attrs['stroke-linecap'] as 'round' | 'butt' | 'square') ?? 'round'}
                    strokeDasharray={attrs['stroke-dasharray'] ? String(attrs['stroke-dasharray']) : undefined}
                />
            )}
            {type === 'text' && (
                <text
                    x={0}
                    y={3.5}
                    textAnchor="middle"
                    className={attrs.className ? String(attrs.className) : undefined}
                    {...textLangStyle}
                    fontSize={Math.min(11, Math.max(6, Number(attrs['font-size'] ?? 10)))}
                    fontWeight={attrs['font-weight'] ? String(attrs['font-weight']) : undefined}
                    fill={String(attrs.fill ?? '#000000')}
                >
                    {preset.previewText ?? '站名'}
                </text>
            )}
        </svg>
    );
};

const PatternPresetVisual = (props: { preset: PatternPreset }) => {
    const { preset } = props;
    const previewNodes = React.useMemo(() => {
        const defaultColors = Object.fromEntries(
            preset.colorSlots.map(s => [s.id, { kind: 'literal' as const, value: s.defaultColor }])
        );
        return preset.buildChildren(defaultColors, []);
    }, [preset]);
    const trackColor = useColorModeValue('#E2E8F0', '#4A5568');

    return (
        <svg viewBox="-10 -8 20 16" width="100%" height="44" style={{ display: 'block' }}>
            <line x1={-10} y1={0} x2={10} y2={0} stroke={trackColor} strokeWidth={3.5} strokeLinecap="round" />
            <g>{previewNodes.map((node, idx) => renderPreviewSvgNode(node, [], idx))}</g>
        </svg>
    );
};

export type PatternCategoryFilter = 'all' | PatternPresetCategory;

const PATTERN_CATEGORY_FILTERS: Array<{
    value: PatternCategoryFilter;
    labelKey: string;
}> = [
    { value: 'all', labelKey: 'presets.patternCategories.all' },
    { value: 'station', labelKey: 'presets.patternCategories.station' },
    { value: 'interchange', labelKey: 'presets.patternCategories.interchange' },
    { value: 'marker', labelKey: 'presets.patternCategories.marker' },
];

export const StylePresetPicker = (props: {
    elem: SvgsElem;
    components: Components[];
    onApplyStylePreset: (preset: SvgStylePreset) => void;
    onApplyPatternPreset: (presetId: string) => void;
}) => {
    const { elem, components, onApplyStylePreset, onApplyPatternPreset } = props;
    const { t } = useTranslation();
    const [patternCategory, setPatternCategory] = React.useState<PatternCategoryFilter>('all');

    const cardBg = useColorModeValue('white', 'gray.800');
    const stageBg = '#F7FAFC';
    const borderColor = useColorModeValue('gray.200', 'gray.600');
    const activeBorder = useColorModeValue('blue.500', 'blue.300');
    const activeBg = useColorModeValue('blue.50', 'blue.900');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    if (elem.isPattern) {
        const filteredPatterns =
            patternCategory === 'all'
                ? PATTERN_PRESETS
                : PATTERN_PRESETS.filter(preset => preset.category === patternCategory);

        return (
            <Box mb={4}>
                <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2} letterSpacing="0.02em">
                    {t('presets.patternSectionTitle')}
                </Text>
                <HStack spacing={1} mb={2.5} flexWrap="wrap" role="tablist">
                    {PATTERN_CATEGORY_FILTERS.map(cat => {
                        const isSelected = patternCategory === cat.value;
                        return (
                            <Button
                                key={cat.value}
                                size="xs"
                                h="22px"
                                px={2}
                                fontSize="2xs"
                                borderRadius="full"
                                variant={isSelected ? 'solid' : 'outline'}
                                colorScheme={isSelected ? 'purple' : 'gray'}
                                onClick={() => setPatternCategory(cat.value)}
                                data-testid={`pattern-category-${cat.value}`}
                                aria-pressed={isSelected}
                            >
                                {t(cat.labelKey)}
                            </Button>
                        );
                    })}
                </HStack>
                <SimpleGrid columns={2} spacing={2}>
                    {filteredPatterns.map(preset => {
                        const isActive = elem.patternPresetId === preset.id;
                        const label = t(preset.labelKey);
                        const specLabel = t(preset.specLabelKey);
                        return (
                            <Tooltip key={preset.id} label={`${label} · ${specLabel}`} openDelay={400}>
                                <Box
                                    as="button"
                                    type="button"
                                    position="relative"
                                    borderWidth={isActive ? '2px' : '1px'}
                                    borderColor={isActive ? 'purple.500' : borderColor}
                                    borderRadius="md"
                                    bg={isActive ? activeBg : cardBg}
                                    overflow="hidden"
                                    textAlign="left"
                                    transition="all 0.12s"
                                    _hover={{ borderColor: 'purple.400', transform: 'translateY(-1px)' }}
                                    onClick={() => onApplyPatternPreset(preset.id)}
                                    data-testid={`pattern-preset-${preset.id}`}
                                >
                                    <Flex bg={stageBg} align="center" justify="center" px={1} py={0.5}>
                                        <PatternPresetVisual preset={preset} />
                                    </Flex>
                                    <Box px={2} py={1}>
                                        <Text fontSize="xs" fontWeight="semibold" noOfLines={1}>
                                            {label}
                                        </Text>
                                        <Text fontSize="2xs" color={mutedColor} noOfLines={1}>
                                            {specLabel}
                                        </Text>
                                    </Box>
                                    {isActive && (
                                        <Box position="absolute" top={1} right={1} color="purple.500">
                                            <MdCheckCircle size={14} />
                                        </Box>
                                    )}
                                </Box>
                            </Tooltip>
                        );
                    })}
                </SimpleGrid>
            </Box>
        );
    }

    const presets = getStylePresetsForType(elem.type);
    if (presets.length === 0) return null;

    const matchedId = matchStylePreset(elem, presets, components);

    return (
        <Box mb={4}>
            <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2} letterSpacing="0.02em">
                {t('presets.styleSectionTitle')}
            </Text>
            <SimpleGrid columns={2} spacing={2}>
                {presets.map(preset => {
                    const isActive = matchedId === preset.id;
                    const label = t(preset.labelKey);
                    const specLabel = t(preset.specLabelKey);
                    return (
                        <Tooltip key={preset.id} label={`${label} (${specLabel})`} openDelay={400}>
                            <Box
                                as="button"
                                type="button"
                                position="relative"
                                borderWidth={isActive ? '2px' : '1px'}
                                borderColor={isActive ? activeBorder : borderColor}
                                borderRadius="md"
                                bg={isActive ? activeBg : cardBg}
                                overflow="hidden"
                                textAlign="left"
                                transition="all 0.12s"
                                _hover={{ borderColor: activeBorder, transform: 'translateY(-1px)' }}
                                onClick={() => onApplyStylePreset(preset)}
                                data-testid={`style-preset-${preset.id}`}
                            >
                                <Flex
                                    bg={preset.darkStage ? 'gray.700' : stageBg}
                                    align="center"
                                    justify="center"
                                    px={1}
                                    py={0.5}
                                >
                                    <ShapePresetVisual type={elem.type} preset={preset} />
                                </Flex>
                                <Box px={2} py={1}>
                                    <Text fontSize="xs" fontWeight="semibold" noOfLines={1}>
                                        {label}
                                    </Text>
                                    <Text fontSize="2xs" color={mutedColor} noOfLines={1}>
                                        {specLabel}
                                    </Text>
                                </Box>
                                {isActive && (
                                    <Box position="absolute" top={1} right={1} color="blue.500">
                                        <MdCheckCircle size={14} />
                                    </Box>
                                )}
                            </Box>
                        </Tooltip>
                    );
                })}
            </SimpleGrid>
        </Box>
    );
};
