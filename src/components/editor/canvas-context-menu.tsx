import {
    Box,
    Button,
    Divider,
    HStack,
    Kbd,
    Portal,
    SystemStyleObject,
    Text,
    useColorModeValue,
    VStack,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdContentCopy, MdContentPaste, MdDeleteOutline, MdGroupWork, MdLayersClear } from 'react-icons/md';
import { isMacClient } from '../../util/helper';

const macKeyStyle: SystemStyleObject = {
    fontFamily: '-apple-system',
};

export interface CanvasContextMenuProps {
    position?: { x: number; y: number };
    canGroup: boolean;
    canUngroup: boolean;
    canCopy: boolean;
    canDelete: boolean;
    isMac?: boolean;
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
        isMac = isMacClient,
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
    const shortcutColor = useColorModeValue('gray.500', 'gray.400');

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

    const menuWidth = 240;
    const menuHeight = 220;
    const maxLeft = typeof window !== 'undefined' ? Math.max(8, window.innerWidth - menuWidth - 8) : position.x;
    const maxTop = typeof window !== 'undefined' ? Math.max(8, window.innerHeight - menuHeight - 8) : position.y;
    const left = Math.min(Math.max(8, position.x), maxLeft);
    const top = Math.min(Math.max(8, position.y), maxTop);

    const run = (fn: () => void) => {
        fn();
        onClose();
    };

    const renderPrimaryModKey = () =>
        isMac ? (
            <Kbd fontSize="2xs" sx={macKeyStyle}>
                &#8984;
            </Kbd>
        ) : (
            <Kbd fontSize="2xs">ctrl</Kbd>
        );

    const renderShortcut = (content: React.ReactNode) => (
        <HStack spacing={0.5} ml={2} flexShrink={0} whiteSpace="nowrap" fontSize="2xs" color={shortcutColor}>
            {content}
        </HStack>
    );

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
                            <Text flex="1" textAlign="left" noOfLines={1}>
                                {t('contextMenu.group')}
                            </Text>
                            {renderShortcut(
                                <>
                                    {renderPrimaryModKey()}
                                    <span>+</span>
                                    <Kbd fontSize="2xs">g</Kbd>
                                </>
                            )}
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
                            <Text flex="1" textAlign="left" noOfLines={1}>
                                {t('contextMenu.ungroup')}
                            </Text>
                            {renderShortcut(
                                isMac ? (
                                    <>
                                        <Kbd fontSize="2xs" sx={macKeyStyle}>
                                            &#8679;
                                        </Kbd>
                                        <span>+</span>
                                        <Kbd fontSize="2xs" sx={macKeyStyle}>
                                            &#8984;
                                        </Kbd>
                                        <span>+</span>
                                        <Kbd fontSize="2xs">g</Kbd>
                                    </>
                                ) : (
                                    <>
                                        <Kbd fontSize="2xs">ctrl</Kbd>
                                        <span>+</span>
                                        <Kbd fontSize="2xs">shift</Kbd>
                                        <span>+</span>
                                        <Kbd fontSize="2xs">g</Kbd>
                                    </>
                                )
                            )}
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
                        <Text flex="1" textAlign="left" noOfLines={1}>
                            {t('clipboard.copy')}
                        </Text>
                        {renderShortcut(
                            <>
                                {renderPrimaryModKey()}
                                <span>+</span>
                                <Kbd fontSize="2xs">c</Kbd>
                            </>
                        )}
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
                        <Text flex="1" textAlign="left" noOfLines={1}>
                            {t('clipboard.paste')}
                        </Text>
                        {renderShortcut(
                            <>
                                {renderPrimaryModKey()}
                                <span>+</span>
                                <Kbd fontSize="2xs">v</Kbd>
                            </>
                        )}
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
                        <Text flex="1" textAlign="left" noOfLines={1}>
                            {t('layerTray.delete')}
                        </Text>
                        {renderShortcut(
                            isMac ? (
                                <Kbd fontSize="2xs" sx={macKeyStyle}>
                                    &#9003;
                                </Kbd>
                            ) : (
                                <Kbd fontSize="2xs">delete</Kbd>
                            )
                        )}
                    </Button>
                </VStack>
            </Box>
        </Portal>
    );
};
