import { ChakraProvider, ColorModeProvider } from '@chakra-ui/react';
import { act, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { render, createTestStore } from '../test-utils';
import { applyStationNameState, stationNameCompositePreset } from '../constants/composite-presets';
import { defaultParam, type SvgsElem } from '../constants/constants';
import { setCanvas } from '../redux/app/app-slice';
import { setParam, setSvgs } from '../redux/param/param-slice';
import { setSelected, setSnapEnabled, setSvgViewBoxMin, setSvgViewBoxZoom } from '../redux/runtime/runtime-slice';
import { computeNextWheelZoom, formatViewportTransform } from '../util/use-viewport-controller';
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

        const dispatchSpy = vi.spyOn(store, 'dispatch');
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

        dispatchSpy.mockClear();
        fireEvent(svg, new MouseEvent('pointermove', { clientX: 100, clientY: 120, bubbles: true }));
        // Hovering must not dispatch setSvgCursorPosition to Redux
        expect(dispatchSpy).not.toHaveBeenCalled();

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

    it('drags a selected element imperatively without Redux churn and commits once on pointerup', () => {
        vi.useFakeTimers();
        try {
            const store = createTestStore();
            store.dispatch(setSvgViewBoxZoom(100));
            store.dispatch(setSvgViewBoxMin({ x: -500, y: -250 }));
            store.dispatch(setSnapEnabled(false));
            store.dispatch(setParam({ ...defaultParam, svgs: [firstElem] }));
            store.dispatch(setSelected(new Set([firstElem.id])));

            const dispatchSpy = vi.spyOn(store, 'dispatch');
            const { container, getByTestId } = render(<SvgWrapper height={300} />, { store });
            const rectEl = container.querySelector(`#${firstElem.id}`) as SVGRectElement;
            const groupEl = container.querySelector(`#g_${firstElem.id}`) as SVGGElement;
            const overlayGroup = getByTestId('drag-overlay-group') as unknown as SVGGElement;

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
            dispatchSpy.mockClear();

            fireEvent(rectEl, new MouseEvent('pointermove', { clientX: 120, clientY: 115, bubbles: true }));
            act(() => {
                vi.advanceTimersByTime(20);
            });
            // DOM moved imperatively; Redux param untouched during drag
            expect(groupEl.getAttribute('transform')).toBe('translate(30, 35)');
            expect(overlayGroup.getAttribute('transform')).toBe('translate(20, 15)');
            expect(store.getState().param.svgs[0].attrBindings?.x).toEqual({ kind: 'literal', value: 10 });
            expect(dispatchSpy).not.toHaveBeenCalled();

            fireEvent(rectEl, new MouseEvent('pointermove', { clientX: 140, clientY: 130, bubbles: true }));
            act(() => {
                vi.advanceTimersByTime(20);
            });
            expect(groupEl.getAttribute('transform')).toBe('translate(50, 50)');
            expect(overlayGroup.getAttribute('transform')).toBe('translate(40, 30)');
            expect(dispatchSpy).not.toHaveBeenCalled();

            // Commit once on pointerup
            fireEvent(rectEl, new MouseEvent('pointerup', { clientX: 140, clientY: 130, bubbles: true }));
            expect(store.getState().param.svgs[0].attrBindings?.x).toEqual({ kind: 'literal', value: 50 });
            expect(store.getState().param.svgs[0].attrBindings?.y).toEqual({ kind: 'literal', value: 50 });
            expect(groupEl.getAttribute('transform')).toBe('translate(50, 50)');
            expect(overlayGroup.hasAttribute('transform')).toBe(false);
            expect(store.getState().runtime.history).toHaveLength(1);
        } finally {
            vi.useRealTimers();
        }
    });

    it('restores wrapper transform on pointerup for transform-only elements without double-offset', () => {
        vi.useFakeTimers();
        try {
            const transformOnlyElem: SvgsElem = {
                id: 'id_path_only',
                type: 'path',
                label: 'Transform path',
                attrs: {
                    d: '1"M0 0 L10 10"',
                    transform: '1"translate(5, 8)"',
                },
                attrBindings: {
                    d: { kind: 'literal', value: 'M0 0 L10 10' },
                    transform: { kind: 'literal', value: 'translate(5, 8)' },
                },
            };
            const store = createTestStore();
            store.dispatch(setSvgViewBoxZoom(100));
            store.dispatch(setSvgViewBoxMin({ x: 0, y: 0 }));
            store.dispatch(setSnapEnabled(false));
            store.dispatch(setParam({ ...defaultParam, svgs: [transformOnlyElem] }));
            store.dispatch(setSelected(new Set([transformOnlyElem.id])));

            const { container } = render(<SvgWrapper height={300} />, { store });
            const pathEl = container.querySelector(`#${transformOnlyElem.id}`) as SVGPathElement;
            const groupEl = container.querySelector(`#g_${transformOnlyElem.id}`) as SVGGElement;

            fireEvent(pathEl, new MouseEvent('pointerdown', { clientX: 50, clientY: 50, bubbles: true }));
            fireEvent(pathEl, new MouseEvent('pointermove', { clientX: 70, clientY: 80, bubbles: true }));
            act(() => {
                vi.advanceTimersByTime(20);
            });
            expect(groupEl.getAttribute('transform')).toBe('translate(20, 30)');

            fireEvent(pathEl, new MouseEvent('pointerup', { clientX: 70, clientY: 80, bubbles: true }));
            // Outer wrapper <g> restored to translate(0, 0); inner path carries the committed translate
            expect(groupEl.getAttribute('transform')).toBe('translate(0, 0)');
            expect(pathEl.getAttribute('transform')).toContain('translate(25, 38)');
        } finally {
            vi.useRealTimers();
        }
    });

    it('cancels an active drag on Escape without mutating Redux or history', () => {
        vi.useFakeTimers();
        try {
            const store = createTestStore();
            store.dispatch(setSvgViewBoxZoom(100));
            store.dispatch(setSvgViewBoxMin({ x: 0, y: 0 }));
            store.dispatch(setSnapEnabled(false));
            store.dispatch(setParam({ ...defaultParam, svgs: [firstElem] }));
            store.dispatch(setSelected(new Set([firstElem.id])));

            const { container, getByTestId } = render(<SvgWrapper height={300} />, { store });
            const svg = container.querySelector('svg')!;
            const rectEl = container.querySelector(`#${firstElem.id}`) as SVGRectElement;
            const groupEl = container.querySelector(`#g_${firstElem.id}`) as SVGGElement;
            const overlayGroup = getByTestId('drag-overlay-group') as unknown as SVGGElement;

            fireEvent(rectEl, new MouseEvent('pointerdown', { clientX: 100, clientY: 100, bubbles: true }));
            fireEvent(rectEl, new MouseEvent('pointermove', { clientX: 140, clientY: 130, bubbles: true }));
            act(() => {
                vi.advanceTimersByTime(20);
            });
            expect(groupEl.getAttribute('transform')).toBe('translate(50, 50)');

            fireEvent.keyDown(svg, { key: 'Escape' });
            expect(groupEl.getAttribute('transform')).toBe('translate(10, 20)');
            expect(overlayGroup.hasAttribute('transform')).toBe(false);
            expect(store.getState().param.svgs[0].attrBindings?.x).toEqual({ kind: 'literal', value: 10 });
            expect(store.getState().runtime.history).toHaveLength(0);
        } finally {
            vi.useRealTimers();
        }
    });

    it('pans and wheel-zooms the canvas imperatively and commits to Redux on settle', () => {
        vi.useFakeTimers();
        try {
            const store = createTestStore();
            store.dispatch(setSvgViewBoxZoom(100));
            store.dispatch(setSvgViewBoxMin({ x: -100, y: -50 }));

            const dispatchSpy = vi.spyOn(store, 'dispatch');
            const { container, getByTestId } = render(<SvgWrapper height={300} />, { store });
            const svg = container.querySelector('svg')!;
            const viewportGroup = getByTestId('svg-viewport-group');
            vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
                x: 0,
                y: 0,
                left: 0,
                top: 0,
                right: 600,
                bottom: 300,
                width: 600,
                height: 300,
                toJSON: () => ({}),
            });

            // Background pan
            fireEvent(svg, new MouseEvent('pointerdown', { clientX: 100, clientY: 100, bubbles: true }));
            dispatchSpy.mockClear();
            fireEvent(svg, new MouseEvent('pointermove', { clientX: 140, clientY: 120, bubbles: true }));
            act(() => {
                vi.advanceTimersByTime(20);
            });
            expect(viewportGroup.getAttribute('transform')).toBe(
                formatViewportTransform({ x: -140, y: -70, zoom: 100 })
            );
            expect(dispatchSpy).not.toHaveBeenCalled();

            fireEvent(svg, new MouseEvent('pointerup', { clientX: 140, clientY: 120, bubbles: true }));
            expect(store.getState().runtime.svgViewBoxMin).toEqual({ x: -140, y: -70 });

            // Wheel zoom
            dispatchSpy.mockClear();
            const expectedZoom = computeNextWheelZoom(100, -100, 0, false);
            const expectedX = -140 + (200 * 100) / 100 - (200 * expectedZoom) / 100;
            const expectedY = -70 + (100 * 100) / 100 - (100 * expectedZoom) / 100;
            fireEvent.wheel(svg, { clientX: 200, clientY: 100, deltaY: -100 });
            act(() => {
                vi.advanceTimersByTime(20);
            });
            expect(dispatchSpy).not.toHaveBeenCalled();
            expect(viewportGroup.getAttribute('transform')).toBe(
                formatViewportTransform({ x: expectedX, y: expectedY, zoom: expectedZoom })
            );

            act(() => {
                vi.advanceTimersByTime(160);
            });
            expect(store.getState().runtime.svgViewBoxZoom).toBe(expectedZoom);
            expect(store.getState().runtime.svgViewBoxMin).toEqual({ x: expectedX, y: expectedY });
        } finally {
            vi.useRealTimers();
        }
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

    it('updates the station-name dashed bounding box immediately after font-size DOM commit', () => {
        const proto = SVGElement.prototype as unknown as {
            getBBox?: (this: SVGElement) => { x: number; y: number; width: number; height: number };
        };
        const originalGetBBox = proto.getBBox;
        proto.getBBox = function () {
            if (this.tagName.toLowerCase() === 'text') {
                const fontSize = Number(this.getAttribute('font-size') ?? '12');
                const content = this.textContent ?? '';
                const width = Math.max(fontSize, content.length * fontSize);
                const height = fontSize * 1.2;
                return { x: 0, y: -height / 2, width, height };
            }
            return { x: 0, y: 0, width: 0, height: 0 };
        };

        try {
            const store = createTestStore();
            const created = stationNameCompositePreset.create(0, 0, []);
            store.dispatch(
                setParam({
                    ...defaultParam,
                    components: created.nextComponents,
                    svgs: [created.elem],
                })
            );
            store.dispatch(setSelected(new Set([created.elem.id])));

            const { getByTestId } = render(<SvgWrapper height={300} />, { store });

            const bboxRect = getByTestId('selection-bounding-box');
            // Initial render measures post-commit DOM getBBox: "Station" (7 * 6.5 = 45.5) vs "车站" (2 * 12 = 24)
            expect(Number(bboxRect.getAttribute('width'))).toBeCloseTo(45.5, 2);

            // Increase Chinese font size from 12 -> 36; dashed box must follow committed DOM font-size immediately
            const largerElem = applyStationNameState(created.elem, { zhFontSize: 36 }, created.nextComponents);
            act(() => {
                store.dispatch(setSvgs([largerElem]));
            });

            const afterLargeRect = getByTestId('selection-bounding-box');
            // "车站" at font-size 36 => width = 72, height covers both lines
            expect(Number(afterLargeRect.getAttribute('width'))).toBeCloseTo(72, 2);
            expect(Number(afterLargeRect.getAttribute('height'))).toBeGreaterThan(45);

            // Shrink Chinese font size from 36 -> 6; dashed box must shrink immediately rather than stay at 36
            const smallerElem = applyStationNameState(largerElem, { zhFontSize: 6 }, created.nextComponents);
            act(() => {
                store.dispatch(setSvgs([smallerElem]));
            });

            const afterSmallRect = getByTestId('selection-bounding-box');
            // "Station" at 6.5 (45.5) is wider than "车站" at 6 (12)
            expect(Number(afterSmallRect.getAttribute('width'))).toBeCloseTo(45.5, 2);
            expect(Number(afterSmallRect.getAttribute('height'))).toBeLessThan(20);
        } finally {
            if (originalGetBBox) {
                proto.getBBox = originalGetBBox;
            } else {
                delete proto.getBBox;
            }
        }
    });

    it('renders multiline TextCh (grow up) and TextEn (grow down) using RMP-aligned sibling text elements', () => {
        const store = createTestStore();
        const created = stationNameCompositePreset.create(0, 0, []);
        const multilineComponents = created.nextComponents.map(c =>
            c.label === 'TextCh'
                ? { ...c, value: '上海\n虹桥' }
                : c.label === 'TextEn'
                  ? { ...c, value: 'Shanghai\nHongqiao' }
                  : c
        );
        store.dispatch(
            setParam({
                ...defaultParam,
                components: multilineComponents,
                svgs: [created.elem],
            })
        );
        store.dispatch(setSelected(new Set([created.elem.id])));

        const { container } = render(<SvgWrapper height={300} />, { store });
        const [textChElem, textEnElem] = created.elem.children!;
        const chTexts = Array.from(container.querySelectorAll(`#${textChElem.id} text`));
        const enTexts = Array.from(container.querySelectorAll(`#${textEnElem.id} text`));

        // TextCh grows upward (reversed line order with negative dy, matching RMP MultilineText grow="up")
        expect(chTexts.map(el => el.textContent)).toEqual(['虹桥', '上海']);
        expect(Number(chTexts[0].getAttribute('dy'))).toBe(0);
        expect(Number(chTexts[1].getAttribute('dy'))).toBeLessThan(0);

        // TextEn grows downward (normal line order with positive dy, matching RMP MultilineText grow="down")
        expect(enTexts.map(el => el.textContent)).toEqual(['Shanghai', 'Hongqiao']);
        expect(Number(enTexts[0].getAttribute('dy'))).toBe(0);
        expect(Number(enTexts[1].getAttribute('dy'))).toBeGreaterThan(0);
    });
});
