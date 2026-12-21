import { Box, Tooltip } from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';

export const DynamicLockedTooltip = (props: {
    isDynamic: boolean;
    children: React.ReactNode;
    display?: 'block' | 'inline-flex';
    w?: string;
    flex?: string | number;
}) => {
    const { isDynamic, children, display = 'block', w, flex } = props;
    const { t } = useTranslation();

    if (!isDynamic) return <>{children}</>;

    return (
        <Tooltip label={t('inspector.editInInteractTooltip')} hasArrow placement="top">
            <Box
                as="span"
                display={display}
                w={w}
                flex={flex}
                cursor="not-allowed"
                data-testid="dynamic-locked-tooltip-trigger"
            >
                {children}
            </Box>
        </Tooltip>
    );
};
