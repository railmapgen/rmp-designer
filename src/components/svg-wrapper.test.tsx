import { ChakraProvider, ColorModeProvider } from '@chakra-ui/react';
import { fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { render, createTestStore } from '../test-utils';
import { defaultParam, type SvgsElem } from '../constants/constants';
import { setCanvas } from '../redux/app/app-slice';
import { setParam } from '../redux/param/param-slice';
import { setSelected, setSvgViewBoxMin, setSvgViewBoxZoom } from '../redux/runtime/runtime-slice';
import SvgWrapper from './svg-wrapper';

const firstElem: SvgsElem = {
    id: 'id_first',
    type: 'rect',
    label: 'First rect',
    attrs: {
        x: '1"10"',
        y: '1"20"',
        width: '1"30"',
        height: '1"40"',
    },
    attrBindings: {
        x: { kind: 'literal', value: 10 },
        y: { kind: 'literal', value: 20 },
        width: { kind: 'literal', value: 30 },
        height: { kind: 'literal', value: 40 },
    },
};

const secondElem: SvgsElem = {
    id: 'id_second',
    type: 'circle',
    label: 'Second circle',
    attrs: {
        x: '1"50"',
        y: '1"60"',
        r: '1"12"',
    },
    attrBindings: {
        x: { kind: 'literal', value: 50 },
        y: { kind: 'literal', value: 60 },
        r: { kind: 'literal', value: 12 },
    },
};

const installClipboardMock = () => {
    let clipboardText = '';
    const clipboard = {
        get text() {
            return clipboardText;
        },
        writeText: vi.fn(async (text: string) => {
            clipboardText = text;
        }),
        readText: vi.fn(async () => clipboardText),
    };

    Object.defineProperty(navigator, 'clipboard', {
        value: clipboard,
        configurable: true,
    });

    return clipboard;
};

describe('SvgWrapper clipboard shortcuts', () => {
    it('copies the selected SVG elements and pastes them with fresh ids', async () => {
        const clipboard = installClipboardMock();
        const store = createTestStore();
        store.dispatch(setSvgViewBoxZoom(100));
        store.dispatch(setSvgViewBoxMin({ x: -500, y: -250 }));
        store.dispatch(setParam({ ...defaultParam, svgs: [firstElem, secondElem] }));
        store.dispatch(setSelected(new Set([firstElem.id, secondElem.id])));

        const { container } = render(<SvgWrapper height={300} />, { store });
        const svg = container.querySelector('svg')!;
        vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
            x: 0,
            y: 0,
            left: 0,
            top: 0,
            right: 984,
            bottom: 300,
            width: 984,
            height: 300,
            toJSON: () => ({}),
        });

        fireEvent.keyDown(svg, { key: 'c', code: 'KeyC', ctrlKey: true });

        await waitFor(() => expect(clipboard.writeText).toHaveBeenCalledTimes(1));
        expect(JSON.parse(clipboard.text)).toMatchObject({
            version: 1,
            type: 'rmp-designer/svg-elements',
            elements: [
                {
                    id: firstElem.id,
                    type: firstElem.type,
                    label: firstElem.label,
                },
                {
                    id: secondElem.id,
                    type: secondElem.type,
                    label: secondElem.label,
                },
            ],
        });

        fireEvent(svg, new MouseEvent('pointermove', { clientX: 100, clientY: 120, bubbles: true }));
        fireEvent.keyDown(svg, { key: 'v', code: 'KeyV', ctrlKey: true });

        await waitFor(() => expect(store.getState().param.svgs).toHaveLength(4));
        const pasted = store.getState().param.svgs.slice(2);
        expect(pasted[0]).toMatchObject({
            type: firstElem.type,
            label: firstElem.label,
            attrs: {
                ...firstElem.attrs,
                x: '1"-400"',
                y: '1"-130"',
            },
            attrBindings: {
                ...firstElem.attrBindings,
                x: { kind: 'literal', value: -400 },
                y: { kind: 'literal', value: -130 },
            },
        });
        expect(pasted[1]).toMatchObject({
            type: secondElem.type,
            label: secondElem.label,
            attrs: {
                ...secondElem.attrs,
                x: '1"-360"',
                y: '1"-90"',
            },
            attrBindings: {
                ...secondElem.attrBindings,
                x: { kind: 'literal', value: -360 },
                y: { kind: 'literal', value: -90 },
            },
        });
        expect(pasted.map(elem => elem.id)).not.toContain(firstElem.id);
        expect(pasted.map(elem => elem.id)).not.toContain(secondElem.id);
        expect(store.getState().runtime.selected).toEqual(new Set(pasted.map(elem => elem.id)));
    });

    it('drags a selected element smoothly without jitter even as its own bounding rect moves', () => {
        const store = createTestStore();
        store.dispatch(setSvgViewBoxZoom(100));
        store.dispatch(setSvgViewBoxMin({ x: -500, y: -250 }));
        store.dispatch(setParam({ ...defaultParam, svgs: [firstElem] }));
        store.dispatch(setSelected(new Set([firstElem.id])));

        const { container } = render(<SvgWrapper height={300} />, { store });
        const rectEl = container.querySelector(`#${firstElem.id}`) as SVGRectElement;

        // Simulate the element's bounding rect moving on every render (the exact trigger of the old jitter bug)
        vi.spyOn(rectEl, 'getBoundingClientRect').mockImplementation(() => {
            const xBinding = store.getState().param.svgs[0].attrBindings?.x;
            const yBinding = store.getState().param.svgs[0].attrBindings?.y;
            const currentX = Number(xBinding?.kind === 'literal' ? xBinding.value : 10);
            const currentY = Number(yBinding?.kind === 'literal' ? yBinding.value : 20);
            return {
                x: currentX,
                y: currentY,
                left: currentX,
                top: currentY,
                right: currentX + 30,
                bottom: currentY + 40,
                width: 30,
                height: 40,
                toJSON: () => ({}),
            };
        });

        fireEvent(rectEl, new MouseEvent('pointerdown', { clientX: 100, clientY: 100, bubbles: true }));
        fireEvent(rectEl, new MouseEvent('pointermove', { clientX: 120, clientY: 115, bubbles: true }));
        expect(store.getState().param.svgs[0].attrBindings?.x).toEqual({ kind: 'literal', value: 30 });
        expect(store.getState().param.svgs[0].attrBindings?.y).toEqual({ kind: 'literal', value: 35 });

        fireEvent(rectEl, new MouseEvent('pointermove', { clientX: 140, clientY: 130, bubbles: true }));
        expect(store.getState().param.svgs[0].attrBindings?.x).toEqual({ kind: 'literal', value: 50 });
        expect(store.getState().param.svgs[0].attrBindings?.y).toEqual({ kind: 'literal', value: 50 });

        fireEvent(rectEl, new MouseEvent('pointerup', { clientX: 140, clientY: 130, bubbles: true }));
    });

    it('handles Windows/non-Mac group, ungroup, delete, undo and redo keyboard shortcuts', () => {
        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [firstElem, secondElem] }));
        store.dispatch(setSelected(new Set([firstElem.id, secondElem.id])));

        const { container } = render(<SvgWrapper height={300} />, { store });
        const svg = container.querySelector('svg')!;

        // Ctrl+G groups selected shapes
        fireEvent.keyDown(svg, { key: 'g', code: 'KeyG', ctrlKey: true });
        expect(store.getState().param.svgs).toHaveLength(1);
        expect(store.getState().param.svgs[0].type).toBe('g');

        // Ctrl+Shift+G ungroups selected group
        fireEvent.keyDown(svg, { key: 'G', code: 'KeyG', ctrlKey: true, shiftKey: true });
        expect(store.getState().param.svgs).toHaveLength(2);

        // Delete removes selected elements
        fireEvent.keyDown(svg, { key: 'Delete', code: 'Delete' });
        expect(store.getState().param.svgs).toHaveLength(0);

        // Ctrl+Shift+Z should not mistakenly trigger undo on Windows
        fireEvent.keyDown(svg, { key: 'Z', code: 'KeyZ', ctrlKey: true, shiftKey: true });
        expect(store.getState().param.svgs).toHaveLength(0);

        // Ctrl+Z undoes deletion
        fireEvent.keyDown(svg, { key: 'z', code: 'KeyZ', ctrlKey: true });
        expect(store.getState().param.svgs).toHaveLength(2);

        // Ctrl+Y redoes deletion
        fireEvent.keyDown(svg, { key: 'y', code: 'KeyY', ctrlKey: true });
        expect(store.getState().param.svgs).toHaveLength(0);
    });

    it('matches RMP dark mode canvas styling in auto mode while preserving explicit white/dark overrides', () => {
        const store = createTestStore();

        const { container, rerender } = render(
            <ChakraProvider>
                <ColorModeProvider value="dark">
                    <SvgWrapper height={300} />
                </ColorModeProvider>
            </ChakraProvider>,
            { store }
        );
        const svg = container.querySelector('svg')!;
        expect(svg.style.backgroundColor).toBe('rgb(255, 255, 255)');
        expect(svg.style.filter).toBe('brightness(0.78) contrast(0.95)');

        // Light color mode with auto canvas uses pure white without filter
        rerender(
            <ChakraProvider>
                <ColorModeProvider value="light">
                    <SvgWrapper height={300} />
                </ColorModeProvider>
            </ChakraProvider>
        );
        expect(svg.style.backgroundColor).toBe('rgb(255, 255, 255)');
        expect(svg.style.filter).toBe('none');

        // Explicit white canvas disables dark-mode dimming filter
        store.dispatch(setCanvas('white'));
        rerender(
            <ChakraProvider>
                <ColorModeProvider value="dark">
                    <SvgWrapper height={300} />
                </ColorModeProvider>
            </ChakraProvider>
        );
        expect(svg.style.backgroundColor).toBe('rgb(255, 255, 255)');
        expect(svg.style.filter).toBe('none');

        // Explicit dark canvas matches RMP dark mode dimming filter in both light and dark color modes
        store.dispatch(setCanvas('dark'));
        rerender(
            <ChakraProvider>
                <ColorModeProvider value="light">
                    <SvgWrapper height={300} />
                </ColorModeProvider>
            </ChakraProvider>
        );
        expect(svg.style.backgroundColor).toBe('rgb(255, 255, 255)');
        expect(svg.style.filter).toBe('brightness(0.78) contrast(0.95)');

        rerender(
            <ChakraProvider>
                <ColorModeProvider value="dark">
                    <SvgWrapper height={300} />
                </ColorModeProvider>
            </ChakraProvider>
        );
        expect(svg.style.backgroundColor).toBe('rgb(255, 255, 255)');
        expect(svg.style.filter).toBe('brightness(0.78) contrast(0.95)');
    });
});
