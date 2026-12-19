import { Box, Button, Divider, Portal, Text, useColorModeValue, VStack } from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdContentCopy, MdContentPaste, MdDeleteOutline, MdGroupWork, MdLayersClear } from 'react-icons/md';

export interface CanvasContextMenuProps {
    position?: { x: number; y: number };
    canGroup: boolean;
    canUngroup: boolean;
    canCopy: boolean;
    canDelete: boolean;
    onClose: () => void;
    onGroup: () => void;
    onUngroup: () => void;
    onCopy: () => void;
    onPaste: () => void;
    onDelete: () => void;
}

export const CanvasContextMenu = (props: CanvasContextMenuProps) => {
    const {
        position,
        canGroup,
        canUngroup,
        canCopy,
        canDelete,
        onClose,
        onGroup,
        onUngroup,
        onCopy,
        onPaste,
        onDelete,
    } = props;
    const { t } = useTranslation();
    const menuRef = React.useRef<HTMLDivElement | null>(null);

    const bg = useColorModeValue('white', 'gray.800');
    const borderColor = useColorModeValue('gray.200', 'gray.600');
    const shortcutColor = useColorModeValue('gray.400', 'gray.500');

    React.useEffect(() => {
        if (!position) return;
        const handleDown = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('mousedown', handleDown, true);
        window.addEventListener('keydown', handleKey, true);
        return () => {
            window.removeEventListener('mousedown', handleDown, true);
            window.removeEventListener('keydown', handleKey, true);
        };
    }, [onClose, position]);

    if (!position) return null;

    const menuWidth = 188;
    const menuHeight = 220;
    const maxLeft = typeof window !== 'undefined' ? Math.max(8, window.innerWidth - menuWidth - 8) : position.x;
    const maxTop = typeof window !== 'undefined' ? Math.max(8, window.innerHeight - menuHeight - 8) : position.y;
    const left = Math.min(Math.max(8, position.x), maxLeft);
    const top = Math.min(Math.max(8, position.y), maxTop);

    const run = (fn: () => void) => {
        fn();
        onClose();
    };

    return (
        <Portal>
            <Box
                ref={menuRef}
                position="fixed"
                left={`${left}px`}
                top={`${top}px`}
                zIndex={1500}
                w={`${menuWidth}px`}
                bg={bg}
                borderWidth="1px"
                borderColor={borderColor}
                borderRadius="lg"
                boxShadow="lg"
                py={1.5}
                px={1}
                onContextMenu={e => e.preventDefault()}
                data-testid="canvas-context-menu"
            >
                <VStack align="stretch" spacing={0.5}>
                    {canGroup && (
                        <Button
                            size="xs"
                            h="30px"
                            variant="ghost"
                            justifyContent="space-between"
                            leftIcon={<MdGroupWork size={15} />}
                            onClick={() => run(onGroup)}
                            data-testid="ctx-menu-group"
                        >
                            <Text flex="1" textAlign="left">
                                {t('contextMenu.group', { defaultValue: '组合' })}
                            </Text>
                            <Text fontSize="2xs" color={shortcutColor}>
                                ⌘G
                            </Text>
                        </Button>
                    )}

                    {canUngroup && (
                        <Button
                            size="xs"
                            h="30px"
                            variant="ghost"
                            justifyContent="space-between"
                            leftIcon={<MdLayersClear size={15} />}
                            onClick={() => run(onUngroup)}
                            data-testid="ctx-menu-ungroup"
                        >
                            <Text flex="1" textAlign="left">
                                {t('contextMenu.ungroup', { defaultValue: '取消组合' })}
                            </Text>
                            <Text fontSize="2xs" color={shortcutColor}>
                                ⇧⌘G
                            </Text>
                        </Button>
                    )}

                    {(canGroup || canUngroup) && <Divider my={1} />}

                    <Button
                        size="xs"
                        h="30px"
                        variant="ghost"
                        justifyContent="space-between"
                        leftIcon={<MdContentCopy size={14} />}
                        isDisabled={!canCopy}
                        onClick={() => run(onCopy)}
                        data-testid="ctx-menu-copy"
                    >
                        <Text flex="1" textAlign="left">
                            {t('clipboard.copy')}
                        </Text>
                        <Text fontSize="2xs" color={shortcutColor}>
                            ⌘C
                        </Text>
                    </Button>

                    <Button
                        size="xs"
                        h="30px"
                        variant="ghost"
                        justifyContent="space-between"
                        leftIcon={<MdContentPaste size={14} />}
                        onClick={() => run(onPaste)}
                        data-testid="ctx-menu-paste"
                    >
                        <Text flex="1" textAlign="left">
                            {t('clipboard.paste')}
                        </Text>
                        <Text fontSize="2xs" color={shortcutColor}>
                            ⌘V
                        </Text>
                    </Button>

                    <Divider my={1} />

                    <Button
                        size="xs"
                        h="30px"
                        variant="ghost"
                        colorScheme="red"
                        justifyContent="space-between"
                        leftIcon={<MdDeleteOutline size={15} />}
                        isDisabled={!canDelete}
                        onClick={() => run(onDelete)}
                        data-testid="ctx-menu-delete"
                    >
                        <Text flex="1" textAlign="left">
                            {t('layerTray.delete', { defaultValue: '删除' })}
                        </Text>
                        <Text fontSize="2xs" color={shortcutColor}>
                            Del
                        </Text>
                    </Button>
                </VStack>
            </Box>
        </Portal>
    );
};
