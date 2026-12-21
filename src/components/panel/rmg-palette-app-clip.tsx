import { CloseButton, SystemStyleObject } from '@chakra-ui/react';
import { RmgAppClip } from '@railmapgen/rmg-components';
import rmgRuntime from '@railmapgen/rmg-runtime';
import React from 'react';
import { Theme } from '../../constants/constants';

const CHANNEL_PREFIX = 'rmg-palette-bridge--';

const styles: SystemStyleObject = {
    position: 'relative',
    h: 460,
    maxH: '70%',

    '& > button': {
        position: 'absolute',
        right: 1,
        top: 1,
    },

    '& iframe': {
        h: '100%',
        w: '100%',
    },
};

interface RmgPaletteAppClipProps {
    isOpen: boolean;
    onClose: () => void;
    defaultTheme?: Theme;
    requestId?: string;
    onSelect: (theme: Theme) => void;
}

export default function RmgPaletteAppClip(props: RmgPaletteAppClipProps) {
    const { isOpen, onClose, defaultTheme, requestId, onSelect } = props;

    const [appClipId] = React.useState(() => crypto.randomUUID());
    const [isLoaded, setIsLoaded] = React.useState(false);

    const onCloseRef = React.useRef(onClose);
    const onSelectRef = React.useRef(onSelect);
    onCloseRef.current = onClose;
    onSelectRef.current = onSelect;

    const frameUrl =
        '/rmg-palette/#/picker?' +
        new URLSearchParams({
            parentComponent: rmgRuntime.getAppName(),
            parentId: appClipId,
        });

    const channelRef = React.useRef<BroadcastChannel>();

    React.useEffect(() => {
        if (typeof BroadcastChannel === 'undefined') return;
        const channel = new BroadcastChannel(CHANNEL_PREFIX + appClipId);
        channelRef.current = channel;

        channel.onmessage = ev => {
            const { event, data } = ev.data;
            console.log('[rmp] Received event from Palette app clip:', event);
            if (event === 'CLOSE') {
                onCloseRef.current();
            } else if (event === 'SELECT') {
                onSelectRef.current(data as Theme);
            } else if (event === 'LOADED') {
                // force trigger default theme update again when app clip first opened
                setIsLoaded(true);
            }
        };

        return () => {
            channel.close();
            channelRef.current = undefined;
        };
    }, [appClipId]);

    const defaultThemeKey = defaultTheme?.toString();
    React.useEffect(() => {
        if (isOpen && defaultTheme) {
            channelRef.current?.postMessage({ event: 'OPEN', data: defaultTheme });
        }
    }, [isOpen, isLoaded, requestId, defaultThemeKey]);

    return (
        <RmgAppClip size="md" isOpen={isOpen} onClose={onClose} sx={styles}>
            <CloseButton onClick={onClose} />
            <iframe src={frameUrl} loading="eager" />
        </RmgAppClip>
    );
}
