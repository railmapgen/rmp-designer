import {
    Button,
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalFooter,
    ModalHeader,
    ModalOverlay,
    Text,
    Textarea,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Param } from '../../constants/constants';
import { flushPersistedLocalState } from '../../redux';
import { stringifyParam } from '../../util/save';

const RMP_MASTER_CHANNEL_NAME = 'RMP_MASTER_CHANNEL';
const RMP_MASTER_CHANNEL_POST = 'MASTER_POST';

export const getMasterRequestIdFromLocation = (
    href = typeof window !== 'undefined' ? window.location.href : ''
): string | null => {
    if (!href) return null;
    try {
        const url = new URL(href, 'http://localhost');
        const fromSearch = url.searchParams.get('requestId');
        if (fromSearch) return fromSearch;
        const hashQueryIdx = url.hash.indexOf('?');
        if (hashQueryIdx !== -1) {
            return new URLSearchParams(url.hash.slice(hashQueryIdx + 1)).get('requestId');
        }
    } catch {
        return null;
    }
    return null;
};

export const postMasterParamToRmp = (param: Param, requestId?: string | null) => {
    flushPersistedLocalState();
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(RMP_MASTER_CHANNEL_NAME);
    try {
        channel.postMessage({
            event: RMP_MASTER_CHANNEL_POST,
            data: stringifyParam(param),
            ...(requestId ? { requestId } : {}),
        });
    } finally {
        channel.close();
    }
};

export const Export = (props: { isOpen: boolean; onClose: () => void; param: Param; exportMode?: boolean }) => {
    const { isOpen, onClose, param, exportMode } = props;
    const { t } = useTranslation();

    const [code, setCode] = React.useState('');
    React.useEffect(() => {
        setCode(stringifyParam(param));
    }, [isOpen, param]);

    const postMessage = () => {
        postMasterParamToRmp(param, getMasterRequestIdFromLocation());
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="sm" scrollBehavior="inside">
            <ModalOverlay />
            <ModalContent>
                <ModalHeader>
                    <Text as="b" fontSize="xl">
                        {t('header.export.export')}
                    </Text>
                    <ModalCloseButton />
                </ModalHeader>

                <ModalBody>
                    <Textarea
                        value={code}
                        hidden={exportMode}
                        readOnly
                        fontFamily="monospace"
                        fontSize="xx-small"
                        minH="200"
                    />
                </ModalBody>

                <ModalFooter>
                    <Button colorScheme="blue" variant="outline" mr="1" onClick={onClose}>
                        {t('close')}
                    </Button>
                    <Button colorScheme="blue" variant="solid" mr="1" onClick={postMessage} hidden={!exportMode}>
                        {t('header.export.export')}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};
