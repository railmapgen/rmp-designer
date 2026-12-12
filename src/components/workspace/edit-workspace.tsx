import {
    Badge,
    Box,
    Button,
    Drawer,
    DrawerBody,
    DrawerCloseButton,
    DrawerContent,
    DrawerHeader,
    DrawerOverlay,
    Flex,
    HStack,
    Text,
    Tooltip,
    useColorModeValue,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdAutoFixHigh, MdGridOn, MdTune, MdUploadFile } from 'react-icons/md';
import { SvgsType } from '../../constants/svgs';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setMode, setSnapEnabled } from '../../redux/runtime/runtime-slice';
import { useWindowSize } from '../../util/hook';
import { locateSvgElemById } from '../canvas-manipulator/shape-manipulator-controller';
import { getFriendlyElemTypeName, LayerTray } from '../editor/layer-tray';
import { InspectorPanel } from '../editor/inspector-panel';
import { ImportFromSvg } from '../header/import-svg-modal';
import RmpGalleryAppClip from '../header/rmp-gallery-app-clip';
import { ToolsPanel } from '../panel/tools';
import SvgWrapper from '../svg-wrapper';

export const EditWorkspace = () => {
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const param = useRootSelector(store => store.param);
    const snapEnabled = useRootSelector(state => state.runtime.snapEnabled);
    const mode = useRootSelector(state => state.runtime.mode);
    const selected = useRootSelector(state => state.runtime.selected);
    const size = useWindowSize();
    const isMobile = (size.width ?? 1024) < 768;

    const [isImportSvgOpen, setIsImportSvgOpen] = React.useState(false);
    const [isGalleryOpen, setIsGalleryOpen] = React.useState(false);
    const [hoveredAttrKey, setHoveredAttrKey] = React.useState<string>();
    const [isMobileInspectorOpen, setIsMobileInspectorOpen] = React.useState(false);

    const pillBg = useColorModeValue('rgba(255,255,255,0.92)', 'rgba(26,32,44,0.92)');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const mutedColor = useColorModeValue('gray.600', 'gray.300');
    const drawerBg = useColorModeValue('white', 'gray.800');

    const selectedIds = React.useMemo(() => Array.from(selected), [selected]);
    const locatedSingle = React.useMemo(
        () => (selectedIds.length === 1 ? locateSvgElemById(param.svgs, selectedIds[0], param.components) : undefined),
        [param.components, param.svgs, selectedIds]
    );

    const mobileInspectorLabel = locatedSingle
        ? `${locatedSingle.elem.label || getFriendlyElemTypeName(locatedSingle.elem, t)}`
        : selectedIds.length > 1
          ? t('inspector.multi.title', { count: selectedIds.length, defaultValue: `已选 ${selectedIds.length} 项` })
          : t('editWorkspace.openInspector', { defaultValue: '属性与预设' });

    return (
        <Flex direction="row" flex="1" minH={0} height="100%" overflow="hidden" data-testid="edit-workspace">
            {/* Left vertical tool rail */}
            <ToolsPanel />

            {/* Center responsive canvas + floating Layer Tray & Smart Snap pill */}
            <Box position="relative" flex="1" minW={0} height="100%" overflow="hidden">
                <SvgWrapper highlightAttr={hoveredAttrKey} />

                {/* Floating Layer Tray at top-right */}
                <LayerTray />

                {/* Empty canvas friendly quick-start banner */}
                {param.svgs.length === 0 && mode === 'free' && (
                    <Box
                        position="absolute"
                        bottom={isMobile ? 16 : 14}
                        left="50%"
                        transform="translateX(-50%)"
                        maxW="calc(100% - 16px)"
                        zIndex={8}
                        bg={pillBg}
                        backdropFilter="blur(8px)"
                        borderWidth="1px"
                        borderColor={borderColor}
                        borderRadius="xl"
                        boxShadow="md"
                        px={isMobile ? 2.5 : 4}
                        py={isMobile ? 2 : 2.5}
                    >
                        <HStack spacing={1.5} flexWrap="wrap" justify="center">
                            <Text fontSize="xs" color={mutedColor}>
                                {t('editWorkspace.emptyHint', { defaultValue: '快速开始：' })}
                            </Text>
                            <Button
                                size="xs"
                                colorScheme="blue"
                                variant="outline"
                                onClick={() => dispatch(setMode(`svgs-${SvgsType.Circle}`))}
                            >
                                {t('editWorkspace.drawCircle', { defaultValue: '画一个车站圆' })}
                            </Button>
                            <Button
                                size="xs"
                                colorScheme="purple"
                                variant="outline"
                                leftIcon={<MdAutoFixHigh />}
                                onClick={() => dispatch(setMode(`svgs-${SvgsType.Pattern}`))}
                            >
                                {t('editWorkspace.addPattern', { defaultValue: '放一个换乘图案' })}
                            </Button>
                            <Button
                                size="xs"
                                variant="outline"
                                leftIcon={<MdUploadFile />}
                                onClick={() => setIsImportSvgOpen(true)}
                            >
                                {t('editWorkspace.uploadSvg', { defaultValue: '上传 SVG' })}
                            </Button>
                        </HStack>
                    </Box>
                )}

                {/* Mobile floating Inspector Drawer trigger at bottom-left */}
                {isMobile && (
                    <Button
                        position="absolute"
                        bottom={3}
                        left={3}
                        zIndex={10}
                        size="sm"
                        leftIcon={<MdTune />}
                        colorScheme={selectedIds.length > 0 ? 'blue' : 'gray'}
                        variant={selectedIds.length > 0 ? 'solid' : 'outline'}
                        bg={selectedIds.length > 0 ? undefined : pillBg}
                        boxShadow="md"
                        borderRadius="full"
                        maxW="calc(100% - 120px)"
                        onClick={() => setIsMobileInspectorOpen(true)}
                        data-testid="mobile-inspector-trigger"
                    >
                        <Text as="span" noOfLines={1} fontSize="xs">
                            {mobileInspectorLabel}
                        </Text>
                        {selectedIds.length > 0 && (
                            <Badge ml={1.5} fontSize="2xs" borderRadius="full" colorScheme="whiteAlpha">
                                {t('editWorkspace.editBadge', { defaultValue: '编辑' })}
                            </Badge>
                        )}
                    </Button>
                )}

                {/* Bottom-right floating Smart Snap toggle */}
                <Tooltip
                    label={t('editWorkspace.snapTooltip', {
                        defaultValue: '拖动时自动对齐边缘、中心与等距位置（按住 Alt/Option 可临时关闭）',
                    })}
                    placement="top"
                >
                    <Button
                        position="absolute"
                        bottom={3}
                        right={3}
                        zIndex={10}
                        size={isMobile ? 'sm' : 'xs'}
                        leftIcon={<MdGridOn />}
                        colorScheme={snapEnabled ? 'blue' : 'gray'}
                        variant={snapEnabled ? 'solid' : 'outline'}
                        bg={snapEnabled ? undefined : pillBg}
                        boxShadow="sm"
                        borderRadius="full"
                        px={isMobile ? 2.5 : 3}
                        onClick={() => dispatch(setSnapEnabled(!snapEnabled))}
                        data-testid="snap-toggle-btn"
                    >
                        {isMobile
                            ? snapEnabled
                                ? t('editWorkspace.snapShortOn', { defaultValue: '吸附' })
                                : t('editWorkspace.snapShortOff', { defaultValue: '未吸附' })
                            : snapEnabled
                              ? t('editWorkspace.snapOn', { defaultValue: '智能吸附：开' })
                              : t('editWorkspace.snapOff', { defaultValue: '智能吸附：关' })}
                    </Button>
                </Tooltip>
            </Box>

            {/* Right contextual inspector (Desktop sidebar vs Mobile bottom sheet drawer) */}
            {!isMobile ? (
                <InspectorPanel
                    hoveredAttrKey={hoveredAttrKey}
                    onHoverAttr={setHoveredAttrKey}
                    onOpenSvgImport={() => setIsImportSvgOpen(true)}
                    onOpenGallery={() => setIsGalleryOpen(true)}
                />
            ) : (
                <Drawer
                    isOpen={isMobileInspectorOpen}
                    placement="bottom"
                    onClose={() => setIsMobileInspectorOpen(false)}
                >
                    <DrawerOverlay />
                    <DrawerContent maxH="78vh" borderTopRadius="xl" bg={drawerBg} data-testid="mobile-inspector-drawer">
                        <Flex justify="center" pt={2} pb={0.5}>
                            <Box w="36px" h="4px" borderRadius="full" bg={borderColor} />
                        </Flex>
                        <DrawerHeader
                            py={2}
                            px={4}
                            fontSize="sm"
                            borderBottomWidth="1px"
                            borderBottomColor={borderColor}
                        >
                            {mobileInspectorLabel}
                        </DrawerHeader>
                        <DrawerCloseButton top={2.5} right={2.5} size="sm" />
                        <DrawerBody p={0} overflowY="auto">
                            <InspectorPanel
                                isMobileDrawer
                                hoveredAttrKey={hoveredAttrKey}
                                onHoverAttr={setHoveredAttrKey}
                                onOpenSvgImport={() => {
                                    setIsMobileInspectorOpen(false);
                                    setIsImportSvgOpen(true);
                                }}
                                onOpenGallery={() => {
                                    setIsMobileInspectorOpen(false);
                                    setIsGalleryOpen(true);
                                }}
                            />
                        </DrawerBody>
                    </DrawerContent>
                </Drawer>
            )}

            <ImportFromSvg isOpen={isImportSvgOpen} onClose={() => setIsImportSvgOpen(false)} />
            <RmpGalleryAppClip isOpen={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} />
        </Flex>
    );
};
