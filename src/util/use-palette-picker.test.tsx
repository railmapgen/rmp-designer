import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { CityCode, type Theme } from '../constants/constants';
import { closePaletteAppClip, onPaletteAppClipEmit } from '../redux/runtime/runtime-slice';
import { createTestStore, TestingProvider } from '../test-utils';
import { usePalettePicker } from './use-palette-picker';

const redTheme: Theme = [CityCode.Beijing, 'bj1', '#C23A30', MonoColour.white];
const blueTheme: Theme = [CityCode.Shanghai, 'sh4', '#0072BC', MonoColour.white];

describe('usePalettePicker', () => {
    it('isolates concurrent callers by requestId and prevents cross-talk after cancellation', () => {
        const store = createTestStore();
        const wrapper = ({ children }: { children: React.ReactNode }) => (
            <TestingProvider store={store}>{children}</TestingProvider>
        );
        const onSelectA = vi.fn();
        const onSelectB = vi.fn();

        const hookA = renderHook(() => usePalettePicker(onSelectA), { wrapper });
        const hookB = renderHook(() => usePalettePicker(onSelectB), { wrapper });

        // Open picker from A then cancel it
        act(() => {
            hookA.result.current.openPalette(redTheme);
        });
        expect(store.getState().runtime.paletteAppClip.input).toEqual(redTheme);
        expect(store.getState().runtime.paletteAppClip.requestId).toBeTruthy();

        act(() => {
            store.dispatch(closePaletteAppClip());
        });
        expect(store.getState().runtime.paletteAppClip.input).toBeUndefined();
        expect(store.getState().runtime.paletteAppClip.requestId).toBeUndefined();

        // Open picker from B and select blueTheme
        act(() => {
            hookB.result.current.openPalette(redTheme);
        });
        act(() => {
            store.dispatch(onPaletteAppClipEmit(blueTheme));
        });

        expect(onSelectA).not.toHaveBeenCalled();
        expect(onSelectB).toHaveBeenCalledTimes(1);
        expect(onSelectB).toHaveBeenCalledWith(blueTheme);
        expect(store.getState().runtime.paletteAppClip.output).toBeUndefined();
        expect(store.getState().runtime.paletteAppClip.outputRequestId).toBeUndefined();
    });

    it('invokes callback repeatedly even when selecting the exact same colour twice', () => {
        const store = createTestStore();
        const wrapper = ({ children }: { children: React.ReactNode }) => (
            <TestingProvider store={store}>{children}</TestingProvider>
        );
        const onSelect = vi.fn();
        const hook = renderHook(() => usePalettePicker(onSelect), { wrapper });

        act(() => {
            hook.result.current.openPalette(redTheme);
        });
        const firstRequestId = store.getState().runtime.paletteAppClip.requestId;
        act(() => {
            store.dispatch(onPaletteAppClipEmit(blueTheme));
        });

        act(() => {
            hook.result.current.openPalette(blueTheme);
        });
        const secondRequestId = store.getState().runtime.paletteAppClip.requestId;
        act(() => {
            store.dispatch(onPaletteAppClipEmit(blueTheme));
        });

        expect(secondRequestId).not.toBe(firstRequestId);
        expect(onSelect).toHaveBeenCalledTimes(2);
    });
});
