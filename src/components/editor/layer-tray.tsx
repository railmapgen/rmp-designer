import {
    Badge,
    Box,
    Button,
    Flex,
    HStack,
    IconButton,
    Text,
    Tooltip,
    useColorModeValue,
    VStack,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    MdArrowDownward,
    MdArrowUpward,
    MdChevronRight,
    MdClose,
    MdCropSquare,
    MdDeleteOutline,
    MdDriveFileMoveOutline,
    MdError,
    MdExpandLess,
    MdExpandMore,
    MdFolderOpen,
    MdGesture,
    MdHexagon,
    MdLayers,
    MdLink,
    MdLock,
    MdRadioButtonUnchecked,
    MdTextFields,
    MdTimeline,
} from 'react-icons/md';
import type { Components } from '../../constants/components';
import { getCompositePresetById, isLockedContainerElem } from '../../constants/composite-presets';
import type { Id, SvgsElem } from '../../constants/constants';
import { getPatternSlotBindings } from '../../constants/pattern-presets';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setSvgs } from '../../redux/param/param-slice';
import {
    addSelected,
    backupParam,
    clearGlobalAlerts,
    removeSelected,
    setHoveredId,
    setSelected,
} from '../../redux/runtime/runtime-slice';
import { countSvgNodes, MAX_EDITABLE_SVG_NODE_COUNT } from '../../util/svg-node-count';
import { SMOOTH_PATH_DATA_ATTR } from '../../util/smooth-path';
import { MoveChildrenModal } from '../panel/details-svgs-move-children';
import { ComplexSvgNotice } from '../panel/details-svgs/complex-svg-notice';
import { createLiteralAttrBinding } from '../../constants/attr-binding';
import { compileAttrRecord } from '../../util/attr-binding';
import { nanoid } from '../../util/helper';
import { useWindowSize } from '../../util/hook';

export const getFriendlyElemTypeName = (elem: SvgsElem, t: (key: string, opts?: any) => string): string => {
    if (elem.isPattern) return t('elemTypes.pattern', { defaultValue: '图案' });
    const compositePreset = getCompositePresetById(elem.compositePresetId);
    if (compositePreset) {
        return t(compositePreset.labelKey, { defaultValue: compositePreset.defaultLabel });
    }
    if (
        elem.type === 'path' &&
        (SMOOTH_PATH_DATA_ATTR in elem.attrs || SMOOTH_PATH_DATA_ATTR in (elem.attrBindings ?? {}))
    ) {
        return t('elemTypes.smoothPath', { defaultValue: '平滑路径' });
    }
    const map: Record<string, { key: string; fallback: string }> = {
        rect: { key: 'elemTypes.rect', fallback: '矩形' },
        circle: { key: 'elemTypes.circle', fallback: '圆形' },
        ellipse: { key: 'elemTypes.ellipse', fallback: '椭圆' },
        polygon: { key: 'elemTypes.polygon', fallback: '多边形' },
        polyline: { key: 'elemTypes.polyline', fallback: '折线' },
        path: { key: 'elemTypes.path', fallback: '线条' },
        line: { key: 'elemTypes.line', fallback: '直线' },
        text: { key: 'elemTypes.text', fallback: '文字' },
        tspan: { key: 'elemTypes.text', fallback: '文字' },
        g: { key: 'elemTypes.group', fallback: '组合' },
    };
    const matched = map[elem.type];
    return matched
        ? t(matched.key, { defaultValue: matched.fallback })
        : t('elemTypes.other', { defaultValue: '图形' });
};

export const ElemTypeIcon = (props: { elem: SvgsElem }) => {
    const { elem } = props;
    if (elem.isPattern) return <MdLock size={14} />;
    const compositePreset = getCompositePresetById(elem.compositePresetId);
    if (compositePreset) {
        return (
            <Box
                w="16px"
                h="16px"
                display="inline-flex"
                alignItems="center"
                justifyContent="center"
                sx={{ '& > svg': { width: '16px', height: '16px' } }}
            >
                {compositePreset.icon}
            </Box>
        );
    }
    if (
        elem.type === 'path' &&
        (SMOOTH_PATH_DATA_ATTR in elem.attrs || SMOOTH_PATH_DATA_ATTR in (elem.attrBindings ?? {}))
    ) {
        return <MdGesture size={14} />;
    }
    switch (elem.type) {
        case 'rect':
            return <MdCropSquare size={14} />;
        case 'circle':
        case 'ellipse':
            return <MdRadioButtonUnchecked size={14} />;
        case 'polygon':
            return <MdHexagon size={14} />;
        case 'path':
        case 'line':
        case 'polyline':
            return <MdTimeline size={14} />;
        case 'text':
        case 'tspan':
            return <MdTextFields size={14} />;
        case 'g':
            return <MdFolderOpen size={14} />;
        default:
            return <MdCropSquare size={14} />;
    }
};

export const countBoundAttrsOnElem = (elem: SvgsElem, components: Components[]): number => {
    let count = 0;
    if (elem.attrBindings) {
        for (const binding of Object.values(elem.attrBindings)) {
            if (binding.kind !== 'literal') count += 1;
        }
    }
    if (elem.isPattern && elem.patternPresetId) {
        const slots = getPatternSlotBindings(elem, components);
        for (const s of slots) {
            if (s.binding.kind !== 'literal') count += 1;
        }
    } else if (elem.compositePresetId && elem.children) {
        const walkChildren = (children: SvgsElem[]) => {
            for (const child of children) {
                if (child.attrBindings) {
                    for (const binding of Object.values(child.attrBindings)) {
                        if (binding.kind !== 'literal') count += 1;
                    }
                }
                if (child.children) walkChildren(child.children);
            }
        };
        walkChildren(elem.children);
    }
    return count;
};

export const LayerTray = (props: { mode?: 'edit' | 'interact' } = {}) => {
    const { mode = 'edit' } = props;
    const isInteractMode = mode === 'interact';
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const param = useRootSelector(store => store.param);
    const selected = useRootSelector(state => state.runtime.selected);
    const hoveredId = useRootSelector(state => state.runtime.hoveredId);
    const globalAlerts = useRootSelector(state => state.runtime.globalAlerts);

    const size = useWindowSize();
    const isMobile = (size.width ?? 1024) < 768;

    const [isOpen, setIsOpen] = React.useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 768 : true));
    React.useEffect(() => {
        if (isMobile) setIsOpen(false);
    }, [isMobile]);
    const [expandedGroups, setExpandedGroups] = React.useState<Set<Id>>(() => new Set());
    const [isMoveOpen, setIsMoveOpen] = React.useState(false);
    const [movePath, setMovePath] = React.useState<number[]>([]);
    const [moveElem, setMoveElem] = React.useState<SvgsElem>();

    const svgNodeCount = React.useMemo(() => countSvgNodes(param.svgs), [param.svgs]);
    const isComplexSvg = svgNodeCount > MAX_EDITABLE_SVG_NODE_COUNT;

    const trayBg = useColorModeValue('rgba(255, 255, 255, 0.94)', 'rgba(26, 32, 44, 0.94)');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const rowHoverBg = useColorModeValue('gray.100', 'gray.700');
    const rowSelectedBg = useColorModeValue('blue.50', 'blue.900');
    const rowSelectedColor = useColorModeValue('blue.700', 'blue.200');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    const handleMove = (index: number, delta: number, parentPath: number[]) => {
        const dfsMove = (data: SvgsElem[], path: number[], depth: number): SvgsElem[] => {
            if (depth >= path.length) {
                const dest = index + delta;
                if (dest < 0 || dest >= data.length) return data;
                const copy = [...data];
                const [item] = copy.splice(index, 1);
                copy.splice(dest, 0, item);
                return copy;
            }
            return data.map((item, idx) =>
                idx === path[depth] && item.children
                    ? { ...item, children: dfsMove(item.children, path, depth + 1) }
                    : item
            );
        };
        dispatch(backupParam(param));
        dispatch(setSvgs(dfsMove(param.svgs, parentPath, 0)));
    };

    const handleRemove = (path: number[], elemId: Id) => {
        const dfsRemove = (data: SvgsElem[], depth: number): SvgsElem[] => {
            if (depth + 1 >= path.length) {
                return data.filter((_s, idx) => idx !== path[depth]);
            }
            return data.map((item, idx) => {
                if (idx !== path[depth] || !item.children) return item;
                const nextChildren = dfsRemove(item.children, depth + 1);
                return { ...item, children: nextChildren.length === 0 ? undefined : nextChildren };
            });
        };
        dispatch(backupParam(param));
        dispatch(setSvgs(dfsRemove(param.svgs, 0)));
        if (selected.has(elemId)) dispatch(removeSelected(elemId));
        dispatch(clearGlobalAlerts());
    };

    const handleConvertLegacyToPattern = () => {
        const attrBindings = {
            x: createLiteralAttrBinding(0),
            y: createLiteralAttrBinding(0),
            opacity: createLiteralAttrBinding(1),
        };
        const patternNode: SvgsElem = {
            id: `id_${nanoid(10)}`,
            type: 'g',
            label: param.label || 'Pattern',
            isPattern: true,
            attrs: compileAttrRecord({}, attrBindings, param.components),
            attrBindings,
            children: param.svgs,
        };
        dispatch(backupParam(param));
        dispatch(setSvgs([patternNode]));
        dispatch(setSelected(new Set([patternNode.id])));
    };

    const toggleGroup = (id: Id, e: React.MouseEvent) => {
        e.stopPropagation();
        setExpandedGroups(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleRowClick = (elem: SvgsElem, e: React.MouseEvent) => {
        if (!isInteractMode && (e.shiftKey || e.metaKey || e.ctrlKey)) {
            if (selected.has(elem.id)) dispatch(removeSelected(elem.id));
            else dispatch(addSelected(elem.id));
        } else {
            dispatch(setSelected(new Set([elem.id])));
        }
    };

    const renderList = (list: SvgsElem[], parentPath: number[], depth: number): React.ReactNode => {
        const reversed = [...list].reverse();
        return reversed.map((elem, revIdx) => {
            const origIndex = list.length - revIdx - 1;
            const currentPath = [...parentPath, origIndex];
            const isSelected = selected.has(elem.id);
            const isHovered = hoveredId === elem.id;
            const compositePreset = getCompositePresetById(elem.compositePresetId);
            const hasExpandableChildren =
                !isLockedContainerElem(elem) && Boolean(elem.children && elem.children.length > 0);
            const isExpanded = expandedGroups.has(elem.id);
            const typeName = getFriendlyElemTypeName(elem, t);
            const boundNum = isInteractMode ? countBoundAttrsOnElem(elem, param.components) : 0;
            const badgeScheme = elem.isPattern ? 'purple' : compositePreset?.badgeColorScheme ?? 'gray';

            return (
                <React.Fragment key={elem.id}>
                    <HStack
                        spacing={1.5}
                        px={2}
                        py={1.5}
                        pl={`${8 + depth * 14}px`}
                        borderRadius="md"
                        cursor="pointer"
                        bg={isSelected ? rowSelectedBg : isHovered ? rowHoverBg : 'transparent'}
                        color={isSelected ? rowSelectedColor : undefined}
                        _hover={{ bg: isSelected ? rowSelectedBg : rowHoverBg }}
                        onClick={e => handleRowClick(elem, e)}
                        onMouseEnter={() => dispatch(setHoveredId(elem.id))}
                        onMouseLeave={() => dispatch(setHoveredId(undefined))}
                        role="button"
                        data-testid={`layer-item-${elem.id}`}
                    >
                        {hasExpandableChildren ? (
                            <Box
                                as="span"
                                onClick={e => toggleGroup(elem.id, e)}
                                display="inline-flex"
                                alignItems="center"
                                color={mutedColor}
                            >
                                {isExpanded ? <MdExpandMore size={14} /> : <MdChevronRight size={14} />}
                            </Box>
                        ) : (
                            <Box w="14px" flexShrink={0} />
                        )}

                        <Box
                            color={
                                elem.isPattern
                                    ? 'purple.500'
                                    : compositePreset?.badgeColorScheme
                                      ? `${compositePreset.badgeColorScheme}.500`
                                      : isSelected
                                        ? 'blue.500'
                                        : mutedColor
                            }
                            flexShrink={0}
                        >
                            <ElemTypeIcon elem={elem} />
                        </Box>

                        <Text fontSize="xs" fontWeight={isSelected ? 'semibold' : 'medium'} noOfLines={1} flex="1">
                            {elem.label || typeName}
                        </Text>

                        {isInteractMode && boundNum > 0 && (
                            <Badge
                                fontSize="2xs"
                                colorScheme="purple"
                                borderRadius="full"
                                px={1.5}
                                display="inline-flex"
                                alignItems="center"
                                gap={0.5}
                                flexShrink={0}
                            >
                                <MdLink size={10} />
                                {boundNum}
                            </Badge>
                        )}

                        <Badge fontSize="2xs" colorScheme={badgeScheme} variant="subtle" flexShrink={0}>
                            {typeName}
                        </Badge>

                        {globalAlerts.has(elem.id) && (
                            <Tooltip label={globalAlerts.get(elem.id)}>
                                <Box as="span" color="red.500">
                                    <MdError size={14} />
                                </Box>
                            </Tooltip>
                        )}

                        {!isInteractMode && (isSelected || isHovered) && (
                            <HStack spacing={0.5} onClick={e => e.stopPropagation()} flexShrink={0}>
                                <IconButton
                                    aria-label={t('layerTray.moveUp', { defaultValue: '上移一层' })}
                                    title={t('layerTray.moveUp', { defaultValue: '上移一层' })}
                                    icon={<MdArrowUpward size={12} />}
                                    size="xs"
                                    variant="ghost"
                                    minW="20px"
                                    h="20px"
                                    isDisabled={origIndex === list.length - 1}
                                    onClick={() => handleMove(origIndex, 1, parentPath)}
                                />
                                <IconButton
                                    aria-label={t('layerTray.moveDown', { defaultValue: '下移一层' })}
                                    title={t('layerTray.moveDown', { defaultValue: '下移一层' })}
                                    icon={<MdArrowDownward size={12} />}
                                    size="xs"
                                    variant="ghost"
                                    minW="20px"
                                    h="20px"
                                    isDisabled={origIndex === 0}
                                    onClick={() => handleMove(origIndex, -1, parentPath)}
                                />
                                <IconButton
                                    aria-label={t('Move')}
                                    title={t('Move')}
                                    icon={<MdDriveFileMoveOutline size={12} />}
                                    size="xs"
                                    variant="ghost"
                                    minW="20px"
                                    h="20px"
                                    onClick={() => {
                                        setMovePath(currentPath);
                                        setMoveElem(elem);
                                        setIsMoveOpen(true);
                                        dispatch(backupParam(param));
                                    }}
                                />
                                <IconButton
                                    aria-label={t('layerTray.delete', { defaultValue: '删除' })}
                                    title={t('layerTray.delete', { defaultValue: '删除' })}
                                    icon={<MdDeleteOutline size={12} />}
                                    size="xs"
                                    variant="ghost"
                                    colorScheme="red"
                                    minW="20px"
                                    h="20px"
                                    onClick={() => handleRemove(currentPath, elem.id)}
                                />
                            </HStack>
                        )}
                    </HStack>
                    {hasExpandableChildren &&
                        isExpanded &&
                        elem.children &&
                        renderList(elem.children, currentPath, depth + 1)}
                </React.Fragment>
            );
        });
    };

    return (
        <>
            <Box
                position="absolute"
                top={isMobile ? 2 : 3}
                right={isMobile ? 2 : 3}
                zIndex={10}
                w={isOpen ? (isMobile ? '220px' : '248px') : 'auto'}
                maxH="calc(100% - 24px)"
                bg={trayBg}
                backdropFilter="blur(8px)"
                borderWidth="1px"
                borderColor={borderColor}
                borderRadius="lg"
                boxShadow="md"
                overflow="hidden"
                display="flex"
                flexDirection="column"
                data-testid="layer-tray"
            >
                <Flex
                    align="center"
                    justify="space-between"
                    px={2.5}
                    py={1.5}
                    borderBottomWidth={isOpen ? '1px' : '0px'}
                    borderBottomColor={borderColor}
                    cursor="pointer"
                    onClick={() => setIsOpen(prev => !prev)}
                >
                    <HStack spacing={1.5}>
                        <MdLayers size={16} />
                        <Text fontSize="xs" fontWeight="bold">
                            {t('layerTray.title', { defaultValue: '图层' })}
                        </Text>
                        <Badge fontSize="2xs" borderRadius="full" px={1.5}>
                            {param.svgs.length}
                        </Badge>
                    </HStack>
                    <IconButton
                        aria-label={
                            isOpen
                                ? t('layerTray.collapse', { defaultValue: '收起图层' })
                                : t('layerTray.expand', { defaultValue: '展开图层' })
                        }
                        icon={
                            isOpen ? (
                                <MdExpandLess size={16} />
                            ) : (
                                <MdClose size={14} style={{ transform: 'rotate(45deg)' }} />
                            )
                        }
                        size="xs"
                        variant="ghost"
                        minW="22px"
                        h="22px"
                    />
                </Flex>

                {isOpen && (
                    <Box flex="1" minH={0} overflowY="auto" p={1.5} maxH="340px">
                        {isComplexSvg ? (
                            <VStack spacing={2} align="stretch">
                                <ComplexSvgNotice count={svgNodeCount} limit={MAX_EDITABLE_SVG_NODE_COUNT} />
                                <Button size="xs" colorScheme="purple" onClick={handleConvertLegacyToPattern}>
                                    {t('layerTray.convertToPattern', { defaultValue: '转为整体图案节点以恢复编辑' })}
                                </Button>
                            </VStack>
                        ) : param.svgs.length === 0 ? (
                            <Text fontSize="xs" color={mutedColor} textAlign="center" py={4} px={2}>
                                {t('layerTray.empty', {
                                    defaultValue: '还没有图形，点击左侧工具在画布上拖拽绘制吧',
                                })}
                            </Text>
                        ) : (
                            <VStack spacing={0.5} align="stretch">
                                {renderList(param.svgs, [], 0)}
                            </VStack>
                        )}
                    </Box>
                )}
            </Box>

            <MoveChildrenModal
                isOpen={isMoveOpen}
                onClose={() => setIsMoveOpen(false)}
                param={param}
                path={movePath}
                movedElem={moveElem!}
            />
        </>
    );
};
