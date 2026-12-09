import { CloseButton, SystemStyleObject } from '@chakra-ui/react';
import { RmgAppClip } from '@railmapgen/rmg-components';
import React from 'react';

const styles: SystemStyleObject = {
    h: '80%',
    w: '80%',

    '& iframe': {
        h: '100%',
        w: '100%',
    },

    '& div': {
        h: '100%',
        w: '100%',
    },
};

interface RmpGalleryAppClipProps {
    isOpen: boolean;
    onClose: () => void;
    requestId?: string | null;
}

export const buildGalleryReplaceUrl = (requestId?: string | null) =>
    `/rmp-gallery/?tabId=user&master=replace${requestId ? `&requestId=${encodeURIComponent(requestId)}` : ''}`;

export default function RmpGalleryAppClip(props: RmpGalleryAppClipProps) {
    const { isOpen, onClose } = props;

    return (
        <RmgAppClip isOpen={isOpen} onClose={onClose} size="full" sx={styles}>
            {isOpen && <iframe src="/rmp-gallery/?tabId=designer" />}
            <CloseButton onClick={onClose} position="fixed" top="5px" right="15px" />
        </RmgAppClip>
    );
}

export function RmpGalleryReplacingAppClip(props: RmpGalleryAppClipProps) {
    const { isOpen, onClose, requestId } = props;

    return (
        <RmgAppClip isOpen={isOpen} onClose={onClose} size="full" sx={styles}>
            {isOpen && <iframe key={requestId ?? 'replace'} src={buildGalleryReplaceUrl(requestId)} />}
            <CloseButton onClick={onClose} position="fixed" top="5px" right="15px" />
        </RmgAppClip>
    );
}
