import { Button, Divider, Flex, SystemStyleObject, Text, Tooltip, useColorModeValue } from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdChevronLeft, MdChevronRight, MdGesture, MdNearMe } from 'react-icons/md';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setMode } from '../../redux/runtime/runtime-slice';
import { COMPOSITE_PRESETS } from '../../constants/composite-presets';
import { SvgsType } from '../../constants/svgs';
import svgs from '../svgs/module/svgs';

const buttonStyle: SystemStyleObject = {
    borderRadius: 0,
    justifyContent: 'flex-start',
    p: 0,
    w: '100%',
    h: 10,
    minW: 10,
    fontWeight: 'medium',
    fontSize: 'sm',
    _focus: { boxShadow: 'none' },
};

const EXPAND_ANIMATION_DURATION = 0.22;

const TOOL_ORDER: SvgsType[] = [
    SvgsType.Rect,
    SvgsType.Circle,
    SvgsType.Polygon,
    SvgsType.Path,
    SvgsType.Text,
    ...COMPOSITE_PRESETS.map(preset => preset.toolType),
    SvgsType.Pattern,
];

const marqueeSelectIcon = (
    <svg viewBox="0 0 24 24" height={40} width={40} focusable={false}>
        <rect x="6" y="6" width="12" height="12" rx="2" stroke="currentColor" strokeDasharray="2" fill="none" />
    </svg>
);

const TOOL_SHORTCUTS: Partial<Record<SvgsType, string>> = {
    [SvgsType.Rect]: 'R',
    [SvgsType.Circle]: 'C',
    [SvgsType.Path]: 'P',
    [SvgsType.Text]: 'T',
};

const TOOL_LABELS: Record<SvgsType, { key: string; fallback: string }> = {
    [SvgsType.Rect]: { key: 'panel.tools.rect', fallback: '矩形' },
    [SvgsType.Circle]: { key: 'panel.tools.circle', fallback: '圆形' },
    [SvgsType.Polygon]: { key: 'panel.tools.polygon', fallback: '多边形' },
    [SvgsType.Path]: { key: 'panel.tools.path', fallback: '线条' },
    [SvgsType.Text]: { key: 'panel.tools.text', fallback: '文字' },
    ...(Object.fromEntries(
        COMPOSITE_PRESETS.map(preset => [preset.toolType, { key: preset.labelKey, fallback: preset.defaultLabel }])
    ) as Record<SvgsType.StationName, { key: string; fallback: string }>),
    [SvgsType.Pattern]: { key: 'panel.tools.pattern', fallback: '图案' },
    [SvgsType.G]: { key: 'panel.tools.group', fallback: '组合' },
    [SvgsType.Any]: { key: 'panel.tools.any', fallback: '自定义' },
};

const IconCell = (props: { children: React.ReactNode; isExpanded: boolean }) => (
    <Flex w={props.isExpanded ? '40px' : '100%'} h="40px" align="center" justify="center" flexShrink={0}>
        {props.children}
    </Flex>
);

export const ToolsPanel = () => {
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const mode = useRootSelector(state => state.runtime.mode);
    const bgColor = useColorModeValue('white', 'gray.800');
    const borderColor = useColorModeValue('gray.200', 'gray.700');

    const [isExpanded, setIsExpanded] = React.useState(false);

    const handleSelectShape = (type: SvgsType) => dispatch(setMode(mode === `svgs-${type}` ? 'free' : `svgs-${type}`));
    const handleSmoothPathClick = () => dispatch(setMode(mode === 'draw-smooth-path' ? 'free' : 'draw-smooth-path'));

    const selectLabel = t('panel.tools.select', { defaultValue: '选择 (V)' });
    const marqueeSelectLabel = t('panel.tools.multiSelect', { defaultValue: '框选多选' });
    const smoothPathLabel = t('panel.tools.smoothPath', { defaultValue: '平滑路径' });

    return (
        <Flex
            flexShrink="0"
            direction="column"
            width={isExpanded ? '164px' : 10}
            maxWidth="100%"
            height="100%"
            bg={bgColor}
            borderRightWidth="1px"
            borderRightColor={borderColor}
            p={0}
            zIndex="5"
            transition={`width ${EXPAND_ANIMATION_DURATION}s ease-in-out`}
            overflowY="auto"
            overflowX="hidden"
            className="tools"
        >
            <Tooltip
                label={
                    isExpanded ? t('panel.tools.showLess') : t('panel.tools.expand', { defaultValue: '展开工具名称' })
                }
                placement="right"
                isDisabled={isExpanded}
            >
                <Button
                    aria-label={t('Menu')}
                    variant="ghost"
                    onClick={() => setIsExpanded(prev => !prev)}
                    sx={buttonStyle}
                >
                    <IconCell isExpanded={isExpanded}>
                        {isExpanded ? <MdChevronLeft size={22} /> : <MdChevronRight size={22} />}
                    </IconCell>
                    {isExpanded && (
                        <Text pr={3} noOfLines={1}>
                            {t('panel.tools.showLess')}
                        </Text>
                    )}
                </Button>
            </Tooltip>

            <Divider />

            {/* Select tool */}
            <Tooltip label={selectLabel} placement="right" isDisabled={isExpanded}>
                <Button
                    aria-label={selectLabel}
                    onClick={() => dispatch(setMode('free'))}
                    colorScheme={mode === 'free' ? 'blue' : undefined}
                    variant={mode === 'free' ? 'solid' : 'ghost'}
                    sx={buttonStyle}
                >
                    <IconCell isExpanded={isExpanded}>
                        <MdNearMe size={20} style={{ transform: 'scaleX(-1)' }} />
                    </IconCell>
                    {isExpanded && (
                        <Text pr={3} noOfLines={1}>
                            {t('panel.tools.selectShort', { defaultValue: '选择' })}
                        </Text>
                    )}
                </Button>
            </Tooltip>

            {/* RMP-style marquee multi-select tool */}
            <Tooltip label={marqueeSelectLabel} placement="right" isDisabled={isExpanded}>
                <Button
                    aria-label={marqueeSelectLabel}
                    onClick={() => dispatch(setMode(mode === 'select' ? 'free' : 'select'))}
                    colorScheme={mode === 'select' ? 'blue' : undefined}
                    variant={mode === 'select' ? 'solid' : 'ghost'}
                    sx={buttonStyle}
                    data-testid="tool-marquee-select"
                >
                    <IconCell isExpanded={isExpanded}>{marqueeSelectIcon}</IconCell>
                    {isExpanded && (
                        <Text pr={3} noOfLines={1}>
                            {marqueeSelectLabel}
                        </Text>
                    )}
                </Button>
            </Tooltip>

            <Divider />

            {/* Core shape & pattern tools */}
            <Flex direction="column" overflowY="auto" overflowX="hidden" className="tools">
                {TOOL_ORDER.map(type => {
                    const labelInfo = TOOL_LABELS[type];
                    const name = t(labelInfo.key, { defaultValue: labelInfo.fallback });
                    const shortcut = TOOL_SHORTCUTS[type];
                    const tooltipText = shortcut ? `${name} (${shortcut})` : name;
                    const active = mode === `svgs-${type}`;

                    return (
                        <Tooltip key={type} label={tooltipText} placement="right" isDisabled={isExpanded}>
                            <Button
                                aria-label={name}
                                onClick={() => handleSelectShape(type)}
                                colorScheme={active ? 'blue' : undefined}
                                variant={active ? 'solid' : 'ghost'}
                                sx={buttonStyle}
                            >
                                <IconCell isExpanded={isExpanded}>{svgs[type].icon}</IconCell>
                                {isExpanded && (
                                    <Text pr={3} noOfLines={1}>
                                        {name}
                                    </Text>
                                )}
                            </Button>
                        </Tooltip>
                    );
                })}

                <Tooltip label={smoothPathLabel} placement="right" isDisabled={isExpanded}>
                    <Button
                        aria-label={smoothPathLabel}
                        onClick={handleSmoothPathClick}
                        colorScheme={mode === 'draw-smooth-path' ? 'blue' : undefined}
                        variant={mode === 'draw-smooth-path' ? 'solid' : 'ghost'}
                        sx={buttonStyle}
                    >
                        <IconCell isExpanded={isExpanded}>
                            <MdGesture size={22} />
                        </IconCell>
                        {isExpanded && (
                            <Text pr={3} noOfLines={1}>
                                {smoothPathLabel}
                            </Text>
                        )}
                    </Button>
                </Tooltip>
            </Flex>
        </Flex>
    );
};
