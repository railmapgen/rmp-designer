import { Flex } from '@chakra-ui/react';
import React from 'react';
import type { DesignerPage } from '../constants/constants';
import { useRootSelector } from '../redux';
import { useWindowSize } from '../util/hook';
import { EditWorkspace } from './workspace/edit-workspace';
import { InteractWorkspace } from './workspace/interact-workspace';
import { PublishWorkspace } from './workspace/publish-workspace';

const DesignerRoot = (props: { page?: DesignerPage }) => {
    const storeActivePage = useRootSelector(state => state.runtime.activePage);
    const activePage = props.page ?? storeActivePage;
    const size = useWindowSize();
    const availableHeight = Math.max(360, (size.height ?? 720) - 44);

    return (
        <Flex direction="column" height={availableHeight} width="100%" overflow="hidden">
            {activePage === 'edit' && <EditWorkspace />}
            {activePage === 'interact' && <InteractWorkspace />}
            {activePage === 'publish' && <PublishWorkspace />}
        </Flex>
    );
};

export default DesignerRoot;
