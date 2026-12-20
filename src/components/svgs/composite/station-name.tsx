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
import {
    applyStationNameState,
    computeStationNameYCoords,
    DEFAULT_EN_FONT_CLASS,
    DEFAULT_EN_FONT_SIZE,
    DEFAULT_STATION_NAME_OFFSET_X,
    DEFAULT_STATION_NAME_OFFSET_Y,
    DEFAULT_ZH_FONT_CLASS,
    DEFAULT_ZH_FONT_SIZE,
    readStationNameState,
    STATION_NAME_COMPOSITE_ID,
    STATION_NAME_MAX_FONT_SIZE,
    STATION_NAME_MIN_FONT_SIZE,
    type StationNameState,
} from '../../../constants/composite-presets';
import { FONT_CLASS_OPTIONS } from '../../../constants/svg-attr-presets';
import { SvgsType } from '../../../constants/svgs';
import { getComponentDisplayName, getComponentRuntimeValue } from '../../../util/attr-binding';
import type { CompositeInspectorProps, CompositePresetUi } from './types';

const round2 = (value: number): number => Number(value.toFixed(2));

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

    const sliderValue = Math.min(STATION_NAME_MAX_FONT_SIZE, Math.max(STATION_NAME_MIN_FONT_SIZE, value));

    return (
        <HStack spacing={2}>
            <Slider
                flex="1"
                size="sm"
                min={STATION_NAME_MIN_FONT_SIZE}
                max={STATION_NAME_MAX_FONT_SIZE}
                step={0.5}
                value={sliderValue}
                aria-label={ariaLabel}
                data-testid={`${testId}-slider`}
                onChange={next => {
                    const clamped = Math.min(
                        STATION_NAME_MAX_FONT_SIZE,
                        Math.max(STATION_NAME_MIN_FONT_SIZE, round2(next))
                    );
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
                min={STATION_NAME_MIN_FONT_SIZE}
                max={STATION_NAME_MAX_FONT_SIZE}
                value={draft}
                data-testid={testId}
                onChange={e => {
                    const raw = e.target.value;
                    setDraft(raw);
                    if (raw.trim() === '') return;
                    const parsed = Number(raw);
                    if (
                        Number.isFinite(parsed) &&
                        parsed >= STATION_NAME_MIN_FONT_SIZE &&
                        parsed <= STATION_NAME_MAX_FONT_SIZE
                    ) {
                        onCommit(parsed);
                    }
                }}
                onBlur={() => {
                    const parsed = Number(draft);
                    if (!Number.isFinite(parsed) || draft.trim() === '') {
                        setDraft(String(value));
                        return;
                    }
                    const clamped = Math.min(
                        STATION_NAME_MAX_FONT_SIZE,
                        Math.max(STATION_NAME_MIN_FONT_SIZE, round2(parsed))
                    );
                    setDraft(String(clamped));
                    if (clamped !== value) onCommit(clamped);
                }}
            />
        </HStack>
    );
};

export const StationNameInspector: React.FC<CompositeInspectorProps> = ({ elem, components, onReplaceElem }) => {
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

export const StationNameInteractSummary: React.FC<CompositeInspectorProps> = ({ elem, components }) => {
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

export const stationNameIcon = (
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

export const renderStationNamePlacementPreview = (_geom: { start: { x: number; y: number } }, zoomScale: number) => {
    const ys = computeStationNameYCoords(DEFAULT_STATION_NAME_OFFSET_Y, DEFAULT_ZH_FONT_SIZE, DEFAULT_EN_FONT_SIZE);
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
};

export const stationNameCompositeUi: CompositePresetUi = {
    id: STATION_NAME_COMPOSITE_ID,
    toolType: SvgsType.StationName,
    icon: stationNameIcon,
    InspectorComponent: StationNameInspector,
    InteractComponent: StationNameInteractSummary,
    renderPlacementPreview: renderStationNamePlacementPreview,
};
