import React from 'react';
import { defaultColorTheme, type Theme } from '../constants/constants';
import { useRootDispatch, useRootSelector } from '../redux';
import { clearPaletteAppClipOutput, openPaletteAppClip } from '../redux/runtime/runtime-slice';
import { nanoid } from './helper';

export const usePalettePicker = (onSelect: (theme: Theme) => void) => {
    const dispatch = useRootDispatch();
    const output = useRootSelector(state => state.runtime.paletteAppClip.output);
    const outputRequestId = useRootSelector(state => state.runtime.paletteAppClip.outputRequestId);

    const activeRequestIdRef = React.useRef<string>();
    const onSelectRef = React.useRef(onSelect);
    onSelectRef.current = onSelect;

    React.useEffect(() => {
        const activeRequestId = activeRequestIdRef.current;
        if (!activeRequestId || !output || outputRequestId !== activeRequestId) return;

        activeRequestIdRef.current = undefined;
        dispatch(clearPaletteAppClipOutput());
        onSelectRef.current(output);
    }, [dispatch, output, outputRequestId]);

    const openPalette = React.useCallback(
        (defaultTheme: Theme = defaultColorTheme) => {
            const requestId = nanoid();
            activeRequestIdRef.current = requestId;
            dispatch(openPaletteAppClip({ theme: defaultTheme, requestId }));
        },
        [dispatch]
    );

    return { openPalette };
};
