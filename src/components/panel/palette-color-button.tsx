import { Box, Flex, Tooltip, useColorModeValue } from '@chakra-ui/react';
import type { ColourHex } from '@railmapgen/rmg-palette-resources';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdPalette } from 'react-icons/md';
import { usePalettePicker } from '../../util/use-palette-picker';
import { getContrastMonoColour, hexToPaletteTheme, normalizeHexColor } from './colour-util';

export interface PaletteColorButtonProps {
    color?: string;
    isNone?: boolean;
    isMixed?: boolean;
    w?: string | number;
    h?: string | number;
    tooltip?: string;
    ariaLabel?: string;
    isDisabled?: boolean;
    onSelectColor: (hex: ColourHex) => void;
    'data-testid'?: string;
}

export const PaletteColorButton = (props: PaletteColorButtonProps) => {
    const {
        color,
        isNone = false,
        isMixed = false,
        w = '36px',
        h = '26px',
        tooltip,
        ariaLabel,
        isDisabled = false,
        onSelectColor,
        'data-testid': dataTestId,
    } = props;
    const { t } = useTranslation();

    const neutralBg = useColorModeValue('white', 'gray.800');
    const borderColor = useColorModeValue('gray.300', 'gray.600');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    const normalizedHex = normalizeHexColor(color);
    const showNone = isNone || (!isMixed && !normalizedHex && (!color || color === 'none' || color === 'transparent'));
    const displayBg = isMixed || showNone ? neutralBg : normalizedHex ?? color ?? neutralBg;
    const iconColor =
        isMixed || showNone ? mutedColor : normalizedHex ? getContrastMonoColour(normalizedHex) : '#FFFFFF';

    const { openPalette } = usePalettePicker(theme => {
        const nextHex = (normalizeHexColor(theme[2]) ?? theme[2].toUpperCase()) as ColourHex;
        onSelectColor(nextHex);
    });

    const resolvedLabel = ariaLabel ?? tooltip ?? t('inspector.pickFromPalette');

    const handleClick = () => {
        if (isDisabled) return;
        openPalette(hexToPaletteTheme(isMixed || showNone ? undefined : color));
    };

    return (
        <Tooltip label={tooltip ?? t('inspector.pickFromPalette')} openDelay={300}>
            <Box
                as="button"
                type="button"
                position="relative"
                display="inline-flex"
                alignItems="center"
                justifyContent="center"
                w={w}
                h={h}
                flexShrink={0}
                borderRadius="md"
                borderWidth="1px"
                borderColor={borderColor}
                bg={displayBg}
                overflow="hidden"
                cursor={isDisabled ? 'not-allowed' : 'pointer'}
                opacity={isDisabled ? 0.5 : 1}
                transition="transform 0.1s, border-color 0.12s, box-shadow 0.12s"
                _hover={isDisabled ? undefined : { borderColor: 'blue.400', boxShadow: 'sm' }}
                _focusVisible={{ outline: 'none', boxShadow: 'outline' }}
                aria-label={resolvedLabel}
                disabled={isDisabled}
                onClick={handleClick}
                data-testid={dataTestId}
            >
                {isMixed ? (
                    <Flex
                        w="100%"
                        h="100%"
                        align="center"
                        justify="center"
                        fontSize="xs"
                        fontWeight="bold"
                        color={mutedColor}
                    >
                        ...
                    </Flex>
                ) : showNone ? (
                    <>
                        <svg
                            viewBox="0 0 32 28"
                            width="100%"
                            height="100%"
                            preserveAspectRatio="none"
                            style={{ pointerEvents: 'none' }}
                        >
                            <line x1="3" y1="25" x2="29" y2="3" stroke="#E53E3E" strokeWidth="2" />
                        </svg>
                    </>
                ) : (
                    <MdPalette size={13} color={iconColor} style={{ opacity: 0.9, pointerEvents: 'none' }} />
                )}
            </Box>
        </Tooltip>
    );
};
