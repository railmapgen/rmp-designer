import {
    Alert,
    AlertDescription,
    AlertIcon,
    Badge,
    Box,
    Button,
    Divider,
    Flex,
    Heading,
    HStack,
    IconButton,
    Input,
    Select,
    SimpleGrid,
    Text,
    Tooltip,
    useColorModeValue,
    VStack,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    MdAlignHorizontalCenter,
    MdAlignHorizontalLeft,
    MdAlignHorizontalRight,
    MdAlignVerticalBottom,
    MdAlignVerticalCenter,
    MdAlignVerticalTop,
    MdArrowBack,
    MdCenterFocusStrong,
    MdCollections,
    MdContentCopy,
    MdDeleteOutline,
    MdGroupWork,
    MdLayersClear,
    MdLock,
    MdUploadFile,
} from 'react-icons/md';
import { createLiteralAttrBinding, type AttrBinding } from '../../constants/attr-binding';
import { getCompositePresetById } from '../../constants/composite-presets';
import type { Id, SvgsElem } from '../../constants/constants';
import { applyPatternPresetToElem, getPatternSlotBindings } from '../../constants/pattern-presets';
import { applyStylePresetToElem, type SvgStylePreset } from '../../constants/svg-style-presets';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setComponents, setLabel, setSvgs, setType } from '../../redux/param/param-slice';
import {
    backupParam,
    clearGlobalAlerts,
    clearSelected,
    DEFAULT_SVG_VIEWBOX_ZOOM,
    type PreviewLinesState,
    removeGlobalAlert,
    setHoveredId,
    setPreviewLines,
    setSelected,
    setSvgViewBoxMin,
    setSvgViewBoxZoom,
    togglePreviewLine,
} from '../../redux/runtime/runtime-slice';
import { compileAttrRecord, evaluateSvgAttrs } from '../../util/attr-binding';
import {
    applySharedAttrToMembers,
    canGroupSelected,
    expandSelectedToMembers,
    findParentGroup,
    groupSelectedSvgs,
    isUserGroup,
    ungroupSelectedSvgs,
} from '../../util/group-ops';
import { getElemWorldBox, unionSnapBoxes } from '../../util/smart-snap';
import { SMOOTH_PATH_DATA_ATTR } from '../../util/smooth-path';
import { getDefaultAttrBinding } from '../../util/svg-attr-metadata';
import {
    createVariableOptions,
    getBindingForAttr,
    removeAttrBinding,
    updateAttrBinding,
    updateSvgAtPath,
} from '../../util/svg-panel';
import { useSvgClipboardActions } from '../../util/use-svg-clipboard';
import { locateSvgElemById, roundStep } from '../canvas-manipulator/shape-manipulator-controller';
import { ShapeAnatomyDiagram } from '../workspace/shape-anatomy-diagram';
import { ElemTypeIcon, getFriendlyElemTypeName } from './layer-tray';
import { GroupSharedInspector } from './group-shared-inspector';
import { ModernAttrInspector } from './modern-attr-inspector';
import { StylePresetPicker } from './style-preset-picker';

type AlignKind = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom';

export const InspectorPanel = (props: {
    onOpenSvgImport: () => void;
    onOpenGallery: () => void;
    hoveredAttrKey?: string;
    onHoverAttr?: (attrKey: string | undefined) => void;
    isMobileDrawer?: boolean;
}) => {
    const { onOpenSvgImport, onOpenGallery, hoveredAttrKey, onHoverAttr, isMobileDrawer = false } = props;
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const param = useRootSelector(store => store.param);
    const selected = useRootSelector(state => state.runtime.selected);
    const previewLines = useRootSelector(state => state.runtime.previewLines);
    const { copySelectedSvg } = useSvgClipboardActions();
    const [focusedAttrKey, setFocusedAttrKey] = React.useState<string>();

    React.useEffect(() => {
        setFocusedAttrKey(undefined);
    }, [selected]);

    const bg = useColorModeValue('white', 'gray.800');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const cardBg = useColorModeValue('gray.50', 'gray.900');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');
    const previewActiveBg = useColorModeValue('red.50', 'rgba(194, 58, 48, 0.24)');
    const previewActiveColor = useColorModeValue('#C23A30', '#FC8181');
    const previewInactiveStroke = useColorModeValue('#A0AEC0', '#718096');
    const previewGuideStroke = useColorModeValue('#E2E8F0', '#4A5568');

    const components = param.components;
    const variableOptions = React.useMemo(() => createVariableOptions(components, t), [components, t]);

    const selectedIds = React.useMemo(() => Array.from(selected), [selected]);
    const locatedSingle = React.useMemo(
        () => (selectedIds.length === 1 ? locateSvgElemById(param.svgs, selectedIds[0], components) : undefined),
        [components, param.svgs, selectedIds]
    );

    const handleResetView = () => {
        const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
        const estCanvasW =
            typeof window !== 'undefined' ? Math.max(240, window.innerWidth - (isMobile ? 40 : 380)) : 1000;
        const estCanvasH = typeof window !== 'undefined' ? Math.max(240, window.innerHeight - 44) : 760;
        const zoomScale = DEFAULT_SVG_VIEWBOX_ZOOM / 100;
        dispatch(setSvgViewBoxZoom(DEFAULT_SVG_VIEWBOX_ZOOM));
        dispatch(
            setSvgViewBoxMin({
                x: -Math.round((estCanvasW * zoomScale) / 2),
                y: -Math.round((estCanvasH * zoomScale) / 2),
            })
        );
    };

    const handleDeleteSelected = () => {
        if (selected.size === 0) return;
        const dfsRemove = (data: SvgsElem[]): SvgsElem[] =>
            data
                .filter(s => !selected.has(s.id))
                .map(s => {
                    const ch = s.children ? dfsRemove(s.children) : undefined;
                    return { ...s, children: ch && ch.length > 0 ? ch : undefined };
                })
                .filter(s => !(isUserGroup(s) && (!s.children || s.children.length === 0)));
        dispatch(backupParam(param));
        dispatch(setSvgs(dfsRemove(param.svgs)));
        dispatch(clearGlobalAlerts());
        dispatch(clearSelected());
    };

    const handleGroupSelected = () => {
        const result = groupSelectedSvgs(param.svgs, selected, t('elemTypes.group', { defaultValue: '组合' }));
        if (!result) return;
        dispatch(backupParam(param));
        dispatch(setSvgs(result.svgs));
        dispatch(setSelected(new Set([result.groupId])));
    };

    const handleUngroupSelected = () => {
        const result = ungroupSelectedSvgs(param.svgs, selected);
        if (!result) return;
        dispatch(backupParam(param));
        dispatch(setSvgs(result.svgs));
        dispatch(setSelected(new Set(result.ungroupedIds)));
    };

    const handleApplySharedAttr = (memberIds: Set<Id>, attrKey: string, nextBinding: AttrBinding) => {
        dispatch(backupParam(param));
        dispatch(setSvgs(applySharedAttrToMembers(param.svgs, memberIds, attrKey, nextBinding, components)));
    };

    const handleAlignIds = (idsToAlign: Id[], kind: AlignKind) => {
        if (idsToAlign.length < 2) return;
        const boxes = idsToAlign
            .map(id => {
                const loc = locateSvgElemById(param.svgs, id, components);
                return loc ? { id, loc, box: getElemWorldBox(loc.elem, components, loc.parentOffset) } : undefined;
            })
            .filter((item): item is NonNullable<typeof item> => Boolean(item));
        const union = unionSnapBoxes(boxes.map(b => b.box));
        if (!union) return;

        let nextSvgs = param.svgs;
        for (const item of boxes) {
            const { loc, box } = item;
            let dx = 0;
            let dy = 0;
            if (kind === 'left') dx = union.left - box.left;
            else if (kind === 'centerX') dx = union.centerX - box.centerX;
            else if (kind === 'right') dx = union.right - box.right;
            else if (kind === 'top') dy = union.top - box.top;
            else if (kind === 'centerY') dy = union.centerY - box.centerY;
            else if (kind === 'bottom') dy = union.bottom - box.bottom;

            if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) continue;
            const members = isUserGroup(loc.elem) ? loc.elem.children ?? [] : [loc.elem];
            for (const member of members) {
                const memberLoc = locateSvgElemById(nextSvgs, member.id, components);
                if (!memberLoc) continue;
                const { attrs } = evaluateSvgAttrs(memberLoc.elem.attrs, memberLoc.elem.attrBindings, components);
                const curX = Number(attrs.x ?? 0);
                const curY = Number(attrs.y ?? 0);
                nextSvgs = updateSvgAtPath(nextSvgs, memberLoc.path, elem => {
                    const attrBindings = {
                        ...(elem.attrBindings ?? {}),
                        ...(dx !== 0 ? { x: createLiteralAttrBinding(roundStep(curX + dx, 0.5)) } : {}),
                        ...(dy !== 0 ? { y: createLiteralAttrBinding(roundStep(curY + dy, 0.5)) } : {}),
                    };
                    return {
                        ...elem,
                        attrBindings,
                        attrs: compileAttrRecord(elem.attrs, attrBindings, components),
                    };
                });
            }
        }
        dispatch(backupParam(param));
        dispatch(setSvgs(nextSvgs));
    };

    const handleAlignSelected = (kind: AlignKind) => handleAlignIds(selectedIds, kind);

    return (
        <Flex
            direction="column"
            width={isMobileDrawer ? '100%' : '340px'}
            flexShrink={0}
            height={isMobileDrawer ? 'auto' : '100%'}
            bg={bg}
            borderLeftWidth={isMobileDrawer ? '0px' : '1px'}
            borderLeftColor={borderColor}
            overflowY={isMobileDrawer ? 'visible' : 'auto'}
            p={3}
            data-testid="inspector-panel"
        >
            {/* Case 1: Nothing selected -> Project overview & friendly onboarding */}
            {selectedIds.length === 0 && (
                <VStack align="stretch" spacing={4}>
                    <Box>
                        <Heading size="sm" mb={1}>
                            {t('inspector.project.title', { defaultValue: '作品设置' })}
                        </Heading>
                        <Text fontSize="xs" color={mutedColor}>
                            {t('inspector.project.hint', {
                                defaultValue: '在画布或右上角「图层」中点选一个图形，即可套用样式预设和调节参数。',
                            })}
                        </Text>
                    </Box>

                    <VStack
                        align="stretch"
                        spacing={3}
                        p={3}
                        borderWidth="1px"
                        borderColor={borderColor}
                        borderRadius="md"
                        bg={cardBg}
                    >
                        <Box>
                            <Text fontSize="xs" fontWeight="medium" mb={1}>
                                {t('inspector.project.name', { defaultValue: '作品名称' })}
                            </Text>
                            <Input
                                size="sm"
                                bg={bg}
                                value={param.label}
                                onChange={e => dispatch(setLabel(e.target.value))}
                            />
                        </Box>

                        <Box>
                            <Text fontSize="xs" fontWeight="medium" mb={1}>
                                {t('inspector.project.purpose', { defaultValue: '组件用途' })}
                            </Text>
                            <Select
                                size="sm"
                                bg={bg}
                                value={param.type}
                                onChange={e => dispatch(setType(e.target.value as 'MiscNode' | 'Station'))}
                            >
                                <option value="Station">
                                    {t('inspector.project.typeStation', { defaultValue: '车站节点（可自动连接线路）' })}
                                </option>
                                <option value="MiscNode">
                                    {t('inspector.project.typeMisc', { defaultValue: '装饰 / 标识（自由摆放）' })}
                                </option>
                            </Select>
                        </Box>
                    </VStack>

                    {/* Visual 5px Standard Reference Track Line Preview Toggles */}
                    {(() => {
                        const allOn =
                            previewLines.horizontal &&
                            previewLines.vertical &&
                            previewLines.diag45 &&
                            previewLines.diag135;
                        const items: Array<{
                            key: keyof PreviewLinesState;
                            label: string;
                            tooltip: string;
                            x1: number;
                            y1: number;
                            x2: number;
                            y2: number;
                        }> = [
                            {
                                key: 'horizontal',
                                label: t('inspector.previewLines.horizontal', { defaultValue: '横线' }),
                                tooltip: t('inspector.previewLines.horizontalTip', {
                                    defaultValue: '预览水平 5px 标准线路',
                                }),
                                x1: 4,
                                y1: 14,
                                x2: 32,
                                y2: 14,
                            },
                            {
                                key: 'vertical',
                                label: t('inspector.previewLines.vertical', { defaultValue: '竖线' }),
                                tooltip: t('inspector.previewLines.verticalTip', {
                                    defaultValue: '预览垂直 5px 标准线路',
                                }),
                                x1: 18,
                                y1: 3,
                                x2: 18,
                                y2: 25,
                            },
                            {
                                key: 'diag45',
                                label: t('inspector.previewLines.diag45', { defaultValue: '斜 45°' }),
                                tooltip: t('inspector.previewLines.diag45Tip', {
                                    defaultValue: '预览 45°（左下至右上）5px 标准线路',
                                }),
                                x1: 6,
                                y1: 24,
                                x2: 30,
                                y2: 4,
                            },
                            {
                                key: 'diag135',
                                label: t('inspector.previewLines.diag135', { defaultValue: '反 45°' }),
                                tooltip: t('inspector.previewLines.diag135Tip', {
                                    defaultValue: '预览 135°（左上至右下）5px 标准线路',
                                }),
                                x1: 6,
                                y1: 4,
                                x2: 30,
                                y2: 24,
                            },
                        ];

                        return (
                            <Box
                                p={3}
                                borderWidth="1px"
                                borderColor={borderColor}
                                borderRadius="md"
                                bg={cardBg}
                                data-testid="preview-lines-panel"
                            >
                                <HStack justify="space-between" mb={2}>
                                    <HStack spacing={1.5}>
                                        <Text fontSize="xs" fontWeight="bold" color={mutedColor}>
                                            {t('inspector.previewLines.title', { defaultValue: '参考线段预览' })}
                                        </Text>
                                        <Badge colorScheme="red" variant="subtle" fontSize="2xs" borderRadius="full">
                                            5px
                                        </Badge>
                                    </HStack>
                                    <Button
                                        size="xs"
                                        h="20px"
                                        px={1.5}
                                        fontSize="2xs"
                                        variant="ghost"
                                        colorScheme={allOn ? 'gray' : 'red'}
                                        onClick={() =>
                                            dispatch(
                                                setPreviewLines({
                                                    horizontal: !allOn,
                                                    vertical: !allOn,
                                                    diag45: !allOn,
                                                    diag135: !allOn,
                                                })
                                            )
                                        }
                                        data-testid="preview-lines-toggle-all"
                                    >
                                        {allOn
                                            ? t('inspector.previewLines.clearAll', { defaultValue: '全关' })
                                            : t('inspector.previewLines.enableAll', { defaultValue: '全开' })}
                                    </Button>
                                </HStack>

                                <SimpleGrid columns={4} spacing={1.5} role="group">
                                    {items.map(item => {
                                        const active = previewLines[item.key];
                                        return (
                                            <Tooltip key={item.key} label={item.tooltip} placement="top">
                                                <Flex
                                                    as="button"
                                                    type="button"
                                                    position="relative"
                                                    direction="column"
                                                    align="center"
                                                    justify="center"
                                                    py={1.5}
                                                    px={1}
                                                    borderRadius="md"
                                                    borderWidth={active ? '1.5px' : '1px'}
                                                    borderColor={active ? previewActiveColor : borderColor}
                                                    bg={active ? previewActiveBg : bg}
                                                    cursor="pointer"
                                                    transition="all 0.12s"
                                                    _hover={{
                                                        borderColor: previewActiveColor,
                                                    }}
                                                    aria-pressed={active}
                                                    onClick={() => dispatch(togglePreviewLine(item.key))}
                                                    data-testid={`preview-line-toggle-${item.key}`}
                                                >
                                                    {active && (
                                                        <Box
                                                            position="absolute"
                                                            top="4px"
                                                            right="4px"
                                                            w="6px"
                                                            h="6px"
                                                            borderRadius="full"
                                                            bg="#C23A30"
                                                        />
                                                    )}
                                                    <svg
                                                        viewBox="0 0 36 28"
                                                        width="36"
                                                        height="28"
                                                        style={{ display: 'block' }}
                                                    >
                                                        <line
                                                            x1="4"
                                                            y1="14"
                                                            x2="32"
                                                            y2="14"
                                                            stroke={previewGuideStroke}
                                                            strokeWidth="0.8"
                                                            strokeDasharray="2 2"
                                                        />
                                                        <line
                                                            x1="18"
                                                            y1="2"
                                                            x2="18"
                                                            y2="26"
                                                            stroke={previewGuideStroke}
                                                            strokeWidth="0.8"
                                                            strokeDasharray="2 2"
                                                        />
                                                        <line
                                                            x1={item.x1}
                                                            y1={item.y1}
                                                            x2={item.x2}
                                                            y2={item.y2}
                                                            stroke={active ? '#C23A30' : previewInactiveStroke}
                                                            strokeWidth="4"
                                                            strokeLinecap="round"
                                                        />
                                                        <circle
                                                            cx="18"
                                                            cy="14"
                                                            r="3.2"
                                                            fill="#FFFFFF"
                                                            stroke={active ? '#C23A30' : '#4A5568'}
                                                            strokeWidth="1.2"
                                                        />
                                                    </svg>
                                                    <Text
                                                        fontSize="2xs"
                                                        mt={0.5}
                                                        fontWeight={active ? 'bold' : 'medium'}
                                                        color={active ? previewActiveColor : mutedColor}
                                                        noOfLines={1}
                                                    >
                                                        {item.label}
                                                    </Text>
                                                </Flex>
                                            </Tooltip>
                                        );
                                    })}
                                </SimpleGrid>
                            </Box>
                        );
                    })()}

                    <VStack align="stretch" spacing={2}>
                        <Text fontSize="xs" fontWeight="bold" color={mutedColor}>
                            {t('inspector.project.quickActions', { defaultValue: '快捷开始' })}
                        </Text>
                        <Button
                            size="sm"
                            leftIcon={<MdUploadFile />}
                            colorScheme="blue"
                            variant="outline"
                            justifyContent="flex-start"
                            onClick={onOpenSvgImport}
                        >
                            {t('inspector.project.uploadSvg', { defaultValue: '上传本地 SVG（组件或图案）' })}
                        </Button>
                        <Button
                            size="sm"
                            leftIcon={<MdCollections />}
                            variant="outline"
                            justifyContent="flex-start"
                            onClick={onOpenGallery}
                        >
                            {t('header.import.gallery')}
                        </Button>
                        <Button
                            size="sm"
                            leftIcon={<MdCenterFocusStrong />}
                            variant="ghost"
                            justifyContent="flex-start"
                            onClick={handleResetView}
                        >
                            {t('inspector.project.resetView', { defaultValue: '回到画布中心 (0, 0)' })}
                        </Button>
                    </VStack>

                    <Box p={3} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={cardBg}>
                        <Text fontSize="xs" fontWeight="bold" mb={1.5}>
                            {t('inspector.tips.title', { defaultValue: '使用小贴士' })}
                        </Text>
                        <VStack align="stretch" spacing={1} fontSize="xs" color={mutedColor}>
                            <Text>
                                •{' '}
                                {t('inspector.tips.draw', {
                                    defaultValue: '左侧选好图形后，在画布按住拖拽即可画出任意大小。',
                                })}
                            </Text>
                            <Text>
                                •{' '}
                                {t('inspector.tips.select', {
                                    defaultValue: '先点击选中图形，再拖动蓝色/橙色小圆点调整尺寸与圆角。',
                                })}
                            </Text>
                            <Text>
                                •{' '}
                                {t('inspector.tips.snap', {
                                    defaultValue: '拖动时自动触发智能对齐；按住 Alt/Option 可自由微调。',
                                })}
                            </Text>
                        </VStack>
                    </Box>
                </VStack>
            )}

            {/* Case 2: Multiple elements selected -> Group action, batch align & shared property editing */}
            {selectedIds.length > 1 &&
                (() => {
                    const multiMembers = expandSelectedToMembers(param.svgs, selected);
                    const multiMemberIds = new Set<Id>(multiMembers.map(m => m.id));
                    const canGroup = canGroupSelected(param.svgs, selected);
                    return (
                        <VStack align="stretch" spacing={3}>
                            <HStack justify="space-between">
                                <Heading size="sm">
                                    {t('inspector.multi.title', {
                                        count: selectedIds.length,
                                        defaultValue: `已选中 ${selectedIds.length} 个图形`,
                                    })}
                                </Heading>
                                <Badge colorScheme="blue">{selectedIds.length}</Badge>
                            </HStack>

                            {canGroup && (
                                <Button
                                    size="sm"
                                    colorScheme="blue"
                                    leftIcon={<MdGroupWork />}
                                    onClick={handleGroupSelected}
                                    data-testid="inspector-group-btn"
                                >
                                    {t('contextMenu.group', { defaultValue: '组合为一组' })}
                                </Button>
                            )}

                            <Box p={3} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={cardBg}>
                                <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                                    {t('inspector.multi.alignTitle', { defaultValue: '一键对齐' })}
                                </Text>
                                <SimpleGrid columns={3} spacing={1.5}>
                                    {(
                                        [
                                            [
                                                'left',
                                                <MdAlignHorizontalLeft key="l" />,
                                                t('inspector.multi.left', { defaultValue: '左对齐' }),
                                            ],
                                            [
                                                'centerX',
                                                <MdAlignHorizontalCenter key="cx" />,
                                                t('inspector.multi.centerX', { defaultValue: '水平居中' }),
                                            ],
                                            [
                                                'right',
                                                <MdAlignHorizontalRight key="r" />,
                                                t('inspector.multi.right', { defaultValue: '右对齐' }),
                                            ],
                                            [
                                                'top',
                                                <MdAlignVerticalTop key="t" />,
                                                t('inspector.multi.top', { defaultValue: '顶对齐' }),
                                            ],
                                            [
                                                'centerY',
                                                <MdAlignVerticalCenter key="cy" />,
                                                t('inspector.multi.centerY', { defaultValue: '垂直居中' }),
                                            ],
                                            [
                                                'bottom',
                                                <MdAlignVerticalBottom key="b" />,
                                                t('inspector.multi.bottom', { defaultValue: '底对齐' }),
                                            ],
                                        ] as Array<[AlignKind, JSX.Element, string]>
                                    ).map(([kind, icon, title]) => (
                                        <Tooltip key={kind} label={title}>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                bg={bg}
                                                onClick={() => handleAlignSelected(kind)}
                                            >
                                                {icon}
                                            </Button>
                                        </Tooltip>
                                    ))}
                                </SimpleGrid>
                            </Box>

                            <GroupSharedInspector
                                members={multiMembers}
                                components={components}
                                onApplyAttr={(attrKey, binding) =>
                                    handleApplySharedAttr(multiMemberIds, attrKey, binding)
                                }
                            />

                            <HStack spacing={2}>
                                <Button
                                    flex="1"
                                    size="sm"
                                    leftIcon={<MdContentCopy />}
                                    variant="outline"
                                    onClick={() => void copySelectedSvg()}
                                >
                                    {t('clipboard.copy')}
                                </Button>
                                <Button
                                    flex="1"
                                    size="sm"
                                    leftIcon={<MdDeleteOutline />}
                                    colorScheme="red"
                                    variant="outline"
                                    onClick={handleDeleteSelected}
                                >
                                    {t('layerTray.delete', { defaultValue: '删除' })}
                                </Button>
                            </HStack>
                        </VStack>
                    );
                })()}

            {/* Case 3A: Single User Group selected -> Top member list + Shared multi-element editing */}
            {locatedSingle &&
                isUserGroup(locatedSingle.elem) &&
                (() => {
                    const { elem, path } = locatedSingle;
                    const children = elem.children ?? [];
                    const memberIds = new Set<Id>(children.map(c => c.id));
                    const typeName = getFriendlyElemTypeName(elem, t);

                    const commitGroupLabel = (nextLabel: string) => {
                        dispatch(backupParam(param));
                        dispatch(
                            setSvgs(
                                updateSvgAtPath(param.svgs, path, prev => ({
                                    ...prev,
                                    label: nextLabel,
                                    attrs: {},
                                    attrBindings: {},
                                }))
                            )
                        );
                    };

                    return (
                        <VStack align="stretch" spacing={3} data-testid="group-inspector-panel">
                            {/* Group Header */}
                            <HStack spacing={2}>
                                <Flex
                                    w="28px"
                                    h="28px"
                                    borderRadius="md"
                                    bg="blue.500"
                                    color="white"
                                    align="center"
                                    justify="center"
                                    flexShrink={0}
                                >
                                    <ElemTypeIcon elem={elem} />
                                </Flex>
                                <Input
                                    size="sm"
                                    fontWeight="semibold"
                                    value={elem.label}
                                    onChange={e => commitGroupLabel(e.target.value)}
                                    placeholder={typeName}
                                />
                                <Badge colorScheme="blue" flexShrink={0}>
                                    {children.length}
                                </Badge>
                                <Tooltip label={t('contextMenu.ungroup', { defaultValue: '取消组合' })}>
                                    <IconButton
                                        aria-label={t('contextMenu.ungroup', { defaultValue: '取消组合' })}
                                        icon={<MdLayersClear />}
                                        size="sm"
                                        variant="ghost"
                                        onClick={handleUngroupSelected}
                                        data-testid="inspector-ungroup-btn"
                                    />
                                </Tooltip>
                                <Tooltip label={t('layerTray.delete', { defaultValue: '删除' })}>
                                    <IconButton
                                        aria-label={t('layerTray.delete', { defaultValue: '删除' })}
                                        icon={<MdDeleteOutline />}
                                        size="sm"
                                        variant="ghost"
                                        colorScheme="red"
                                        onClick={handleDeleteSelected}
                                    />
                                </Tooltip>
                            </HStack>

                            {/* Very top: Group Member List (click any member to enter single-element edit) */}
                            <Box
                                p={2.5}
                                borderWidth="1px"
                                borderColor={borderColor}
                                borderRadius="md"
                                bg={cardBg}
                                data-testid="group-members-list"
                            >
                                <HStack justify="space-between" mb={1.5}>
                                    <Text fontSize="xs" fontWeight="bold" color={mutedColor}>
                                        {t('inspector.group.membersTitle', {
                                            defaultValue: '组内元素（点击进入单元素编辑）',
                                        })}
                                    </Text>
                                </HStack>
                                <VStack align="stretch" spacing={1}>
                                    {children.map(child => {
                                        const childTypeName = getFriendlyElemTypeName(child, t);
                                        return (
                                            <Button
                                                key={child.id}
                                                size="xs"
                                                h="28px"
                                                variant="outline"
                                                bg={bg}
                                                justifyContent="space-between"
                                                leftIcon={<ElemTypeIcon elem={child} />}
                                                onMouseEnter={() => dispatch(setHoveredId(child.id))}
                                                onMouseLeave={() => dispatch(setHoveredId(undefined))}
                                                onClick={() => dispatch(setSelected(new Set([child.id])))}
                                                data-testid={`group-member-${child.id}`}
                                            >
                                                <Text flex="1" textAlign="left" noOfLines={1} fontWeight="medium">
                                                    {child.label || childTypeName}
                                                </Text>
                                                <Badge fontSize="2xs" colorScheme={child.isPattern ? 'purple' : 'gray'}>
                                                    {childTypeName}
                                                </Badge>
                                            </Button>
                                        );
                                    })}
                                </VStack>
                            </Box>

                            <Text fontSize="2xs" color={mutedColor}>
                                {t('inspector.group.sharedHint', {
                                    defaultValue:
                                        '未点选单个元素时，修改下方属性会同步应用到组内所有对应元素；不一致的值显示为 ...，位置可在画布上整体拖拽。',
                                })}
                            </Text>

                            {/* Shared property controls across group members (never writes attrs onto <g>) */}
                            <GroupSharedInspector
                                members={children}
                                components={components}
                                onApplyAttr={(attrKey, binding) => handleApplySharedAttr(memberIds, attrKey, binding)}
                            />

                            {/* Align members within group */}
                            {children.length >= 2 && (
                                <Box p={2.5} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={cardBg}>
                                    <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                                        {t('inspector.multi.alignTitle', { defaultValue: '组内元素对齐' })}
                                    </Text>
                                    <SimpleGrid columns={3} spacing={1.5}>
                                        {(
                                            [
                                                [
                                                    'left',
                                                    <MdAlignHorizontalLeft key="l" />,
                                                    t('inspector.multi.left', { defaultValue: '左对齐' }),
                                                ],
                                                [
                                                    'centerX',
                                                    <MdAlignHorizontalCenter key="cx" />,
                                                    t('inspector.multi.centerX', { defaultValue: '水平居中' }),
                                                ],
                                                [
                                                    'right',
                                                    <MdAlignHorizontalRight key="r" />,
                                                    t('inspector.multi.right', { defaultValue: '右对齐' }),
                                                ],
                                                [
                                                    'top',
                                                    <MdAlignVerticalTop key="t" />,
                                                    t('inspector.multi.top', { defaultValue: '顶对齐' }),
                                                ],
                                                [
                                                    'centerY',
                                                    <MdAlignVerticalCenter key="cy" />,
                                                    t('inspector.multi.centerY', { defaultValue: '垂直居中' }),
                                                ],
                                                [
                                                    'bottom',
                                                    <MdAlignVerticalBottom key="b" />,
                                                    t('inspector.multi.bottom', { defaultValue: '底对齐' }),
                                                ],
                                            ] as Array<[AlignKind, JSX.Element, string]>
                                        ).map(([kind, icon, title]) => (
                                            <Tooltip key={kind} label={title}>
                                                <Button
                                                    size="xs"
                                                    variant="outline"
                                                    bg={bg}
                                                    onClick={() =>
                                                        handleAlignIds(
                                                            children.map(c => c.id),
                                                            kind
                                                        )
                                                    }
                                                >
                                                    {icon}
                                                </Button>
                                            </Tooltip>
                                        ))}
                                    </SimpleGrid>
                                </Box>
                            )}
                        </VStack>
                    );
                })()}

            {/* Case 3B: Single concrete element selected */}
            {locatedSingle &&
                !isUserGroup(locatedSingle.elem) &&
                (() => {
                    const { elem, path } = locatedSingle;
                    const parentGroup = findParentGroup(param.svgs, elem.id);
                    const compositePreset = getCompositePresetById(elem.compositePresetId);
                    const typeName = getFriendlyElemTypeName(elem, t);
                    const accentScheme = elem.isPattern ? 'purple' : compositePreset?.badgeColorScheme ?? 'blue';
                    const isSmoothPath =
                        elem.type === 'path' &&
                        (SMOOTH_PATH_DATA_ATTR in elem.attrs || SMOOTH_PATH_DATA_ATTR in (elem.attrBindings ?? {}));

                    const commitElem = (updater: (prev: SvgsElem) => SvgsElem) => {
                        dispatch(backupParam(param));
                        dispatch(setSvgs(updateSvgAtPath(param.svgs, path, updater)));
                        dispatch(removeGlobalAlert(elem.id));
                    };

                    const handleUpdateComponents = (nextComponents: typeof param.components) => {
                        dispatch(backupParam(param));
                        dispatch(setComponents(nextComponents));
                    };

                    const handleChangeAttr = (attrKey: string, nextBinding: AttrBinding) => {
                        commitElem(prev => {
                            const next = updateAttrBinding(prev, attrKey, nextBinding, components);
                            return { ...prev, attrs: next.attrs, attrBindings: next.attrBindings };
                        });
                    };

                    const handleRemoveAttr = (attrKey: string) => {
                        commitElem(prev => {
                            const next = removeAttrBinding(prev, attrKey);
                            return { ...prev, attrs: next.attrs, attrBindings: next.attrBindings };
                        });
                    };

                    const handleAddAttr = (attrKey: string) => {
                        commitElem(prev => {
                            const next = updateAttrBinding(
                                prev,
                                attrKey,
                                getDefaultAttrBinding(prev.type, attrKey),
                                components
                            );
                            return { ...prev, attrs: next.attrs, attrBindings: next.attrBindings };
                        });
                    };

                    const handleApplyStylePreset = (preset: SvgStylePreset) => {
                        commitElem(prev => applyStylePresetToElem(prev, preset, components));
                    };

                    const handleApplyPatternPreset = (presetId: string) => {
                        commitElem(prev => applyPatternPresetToElem(prev, presetId, components));
                    };

                    return (
                        <VStack align="stretch" spacing={3}>
                            {parentGroup && (
                                <Button
                                    size="xs"
                                    variant="ghost"
                                    colorScheme="blue"
                                    justifyContent="flex-start"
                                    leftIcon={<MdArrowBack />}
                                    onClick={() => dispatch(setSelected(new Set([parentGroup.id])))}
                                    data-testid="back-to-group-btn"
                                >
                                    {t('inspector.group.backToGroup', {
                                        name: parentGroup.label || t('elemTypes.group', { defaultValue: '组合' }),
                                        defaultValue: `返回组合「${parentGroup.label || '组合'}」`,
                                    })}
                                </Button>
                            )}

                            {/* Element Header */}
                            <HStack spacing={2}>
                                <Flex
                                    w="28px"
                                    h="28px"
                                    borderRadius="md"
                                    bg={`${accentScheme}.500`}
                                    color="white"
                                    align="center"
                                    justify="center"
                                    flexShrink={0}
                                >
                                    <ElemTypeIcon elem={elem} />
                                </Flex>
                                <Input
                                    size="sm"
                                    fontWeight="semibold"
                                    value={elem.label}
                                    onChange={e => commitElem(prev => ({ ...prev, label: e.target.value }))}
                                    placeholder={typeName}
                                />
                                <Badge colorScheme={accentScheme} flexShrink={0}>
                                    {typeName}
                                </Badge>
                                <Tooltip label={t('layerTray.delete', { defaultValue: '删除' })}>
                                    <IconButton
                                        aria-label={t('layerTray.delete', { defaultValue: '删除' })}
                                        icon={<MdDeleteOutline />}
                                        size="sm"
                                        variant="ghost"
                                        colorScheme="red"
                                        onClick={handleDeleteSelected}
                                    />
                                </Tooltip>
                            </HStack>

                            {compositePreset ? (
                                <>
                                    <Divider />
                                    <compositePreset.InspectorComponent
                                        elem={elem}
                                        components={components}
                                        onReplaceElem={nextElem => commitElem(() => nextElem)}
                                        onUpdateComponents={handleUpdateComponents}
                                    />
                                </>
                            ) : (
                                <>
                                    {elem.isPattern && (
                                        <Alert status="info" variant="subtle" borderRadius="md" py={2} px={3}>
                                            <AlertIcon as={MdLock} color="purple.500" />
                                            <AlertDescription fontSize="xs">
                                                {t('inspector.patternNotice', {
                                                    defaultValue:
                                                        '锁定图案节点：内部图形保持完整不可拆解，可直接换图案、改配色、整体缩放或旋转。',
                                                })}
                                            </AlertDescription>
                                        </Alert>
                                    )}

                                    {!elem.isPattern && (elem.type === 'polygon' || isSmoothPath) && (
                                        <Alert status="info" variant="subtle" borderRadius="md" py={2} px={3}>
                                            <AlertIcon />
                                            <AlertDescription fontSize="xs">
                                                {t(
                                                    elem.type === 'polygon'
                                                        ? 'panel.svgs.polygonEditHint'
                                                        : 'panel.svgs.smoothPathEditHint'
                                                )}
                                            </AlertDescription>
                                        </Alert>
                                    )}

                                    <Divider />

                                    {/* Interactive Visual Shape Anatomy Diagram — click any part to jump straight to its controls */}
                                    {(() => {
                                        const boundKeys = new Set<string>();
                                        [
                                            'x',
                                            'y',
                                            'width',
                                            'height',
                                            'r',
                                            'rx',
                                            'ry',
                                            'fill',
                                            'stroke',
                                            'stroke-width',
                                            'opacity',
                                            '_rmp_children_text',
                                            'font-size',
                                        ].forEach(k => {
                                            if (getBindingForAttr(k, elem, components).kind !== 'literal')
                                                boundKeys.add(k);
                                        });
                                        if (elem.isPattern && elem.patternPresetId) {
                                            getPatternSlotBindings(elem, components).forEach(s => {
                                                if (s.binding.kind !== 'literal')
                                                    boundKeys.add(`pattern-slot-${s.slot.id}`);
                                            });
                                        }
                                        return (
                                            <ShapeAnatomyDiagram
                                                elem={elem}
                                                components={components}
                                                boundKeys={boundKeys}
                                                activeAttrKey={focusedAttrKey}
                                                hoveredAttrKey={hoveredAttrKey}
                                                hintText={t('inspector.anatomyHint', {
                                                    defaultValue: '点击图上部位快速定位参数与变量',
                                                })}
                                                onSelectAttr={key => setFocusedAttrKey(key)}
                                                onHoverAttr={key => onHoverAttr?.(key)}
                                            />
                                        );
                                    })()}

                                    {/* Visual Style & Pattern Preset Picker */}
                                    <StylePresetPicker
                                        elem={elem}
                                        components={components}
                                        onApplyStylePreset={handleApplyStylePreset}
                                        onApplyPatternPreset={handleApplyPatternPreset}
                                    />

                                    {elem.isPattern && (
                                        <Button
                                            size="xs"
                                            leftIcon={<MdUploadFile />}
                                            variant="outline"
                                            colorScheme="purple"
                                            onClick={onOpenSvgImport}
                                        >
                                            {t('inspector.uploadCustomPattern', {
                                                defaultValue: '上传自定义 SVG 作为图案',
                                            })}
                                        </Button>
                                    )}

                                    {/* Visual parameter controls */}
                                    <ModernAttrInspector
                                        elem={elem}
                                        components={components}
                                        variableOptions={variableOptions}
                                        focusedAttrKey={focusedAttrKey}
                                        hoveredAttrKey={hoveredAttrKey}
                                        onChangeAttr={handleChangeAttr}
                                        onRemoveAttr={handleRemoveAttr}
                                        onAddAttr={handleAddAttr}
                                        onReplaceElem={nextElem => commitElem(() => nextElem)}
                                    />
                                </>
                            )}
                        </VStack>
                    );
                })()}
        </Flex>
    );
};
