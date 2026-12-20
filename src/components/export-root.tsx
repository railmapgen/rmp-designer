import { Flex } from '@chakra-ui/react';
import React from 'react';
import { useWindowSize } from '../util/hook';
import { PublishWorkspace } from './workspace/publish-workspace';

const ExportRoot = () => {
    const size = useWindowSize();
    const availableHeight = Math.max(360, size.height ?? 720);

    return (
        <Flex direction="column" height={availableHeight} width="100%" overflow="hidden" data-testid="export-root">
            <PublishWorkspace mode="rmp-import" />
        </Flex>
    );
};

export default ExportRoot;
