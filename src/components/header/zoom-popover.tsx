import React from 'react';
import { useTranslation } from 'react-i18next';
import { HStack, IconButton, Popover, PopoverBody, PopoverContent, PopoverTrigger, Text } from '@chakra-ui/react';
import { MdZoomOut, MdZoomIn } from 'react-icons/md';
import { RmgFields, RmgFieldsField } from '@railmapgen/rmg-components';
import { useRootSelector, useRootDispatch } from '../../redux';
import { setSvgViewBoxZoom } from '../../redux/runtime/runtime-slice';

/**
 * A zoom control displayed in popover component.
 * This will greatly decrease the width of the header in mobile device.
 */
export const ZoomPopover = () => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = React.useState(false);

    const svgViewBoxZoom = useRootSelector(state => state.runtime.svgViewBoxZoom);
    const dispatch = useRootDispatch();

    const zoomPercent = Math.round((100 / Math.max(5, svgViewBoxZoom)) * 100);

    const fields: RmgFieldsField[] = [
        {
            type: 'slider',
            label: '',
            value: 400 - svgViewBoxZoom,
            min: 5,
            max: 395,
            step: 1,
            onChange: value => dispatch(setSvgViewBoxZoom(Math.max(5, 400 - value))),
            leftIcon: <MdZoomOut />,
            rightIcon: <MdZoomIn />,
            minW: 160,
        },
    ];

    return (
        <Popover isOpen={isOpen} onOpen={() => setIsOpen(true)} onClose={() => setIsOpen(false)}>
            <PopoverTrigger>
                <IconButton
                    aria-label={t('zoom')}
                    variant="ghost"
                    size="sm"
                    icon={<MdZoomIn />}
                    onClick={() => setIsOpen(!isOpen)}
                />
            </PopoverTrigger>
            <PopoverContent w="auto">
                <PopoverBody>
                    <HStack spacing={2}>
                        <RmgFields fields={fields} noLabel />
                        <Text fontSize="xs" fontWeight="semibold" minW="42px" textAlign="right">
                            {zoomPercent}%
                        </Text>
                    </HStack>
                </PopoverBody>
            </PopoverContent>
        </Popover>
    );
};
