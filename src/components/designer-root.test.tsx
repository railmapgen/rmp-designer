import { ChakraProvider } from '@chakra-ui/react';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { createLiteralAttrBinding } from '../constants/attr-binding';
import { stationNameCompositePreset } from '../constants/composite-presets';
import { CityCode, defaultParam, type SvgsElem } from '../constants/constants';
import { setParam } from '../redux/param/param-slice';
import {
    DEFAULT_SVG_VIEWBOX_ZOOM,
    onPaletteAppClipEmit,
    setActivePage,
    setSelected,
} from '../redux/runtime/runtime-slice';
import { createTestStore, render } from '../test-utils';
import DesignerRoot from './designer-root';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgAutoComplete: () => <input />,
    RmgFields: () => <div />,
    RmgAppClip: () => null,
}));

const sampleCircle: SvgsElem = {
    id: 'id_circle_test',
    type: 'circle',
    label: '车站圆',
    attrs: { x: '1"0"', y: '1"0"', r: '1"5"', fill: '1"#FFFFFF"', stroke: '1"#000000"', 'stroke-width': '1"1"' },
    attrBindings: {
        x: createLiteralAttrBinding(0),
        y: createLiteralAttrBinding(0),
        r: createLiteralAttrBinding(5),
        fill: createLiteralAttrBinding('#FFFFFF'),
        stroke: createLiteralAttrBinding('#000000'),
        'stroke-width': createLiteralAttrBinding(1),
    },
};

describe('DesignerRoot three-page workspace switching & responsive adaptation', () => {
    const originalInnerWidth = window.innerWidth;

    afterEach(() => {
        Object.defineProperty(window, 'innerWidth', {
            writable: true,
            configurable: true,
            value: originalInnerWidth,
        });
    });

    it('switches cleanly between Edit, Interact, and Publish workspaces and shows Edit anatomy diagram', async () => {
        Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1280 });
        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [sampleCircle] }));
        store.dispatch(setSelected(new Set([sampleCircle.id])));

        const { rerender } = render(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>,
            { store }
        );

        expect(screen.getByTestId('edit-workspace')).toBeInTheDocument();
        expect(screen.getByTestId('layer-tray')).toBeInTheDocument();
        expect(screen.getByTestId('inspector-panel')).toBeInTheDocument();
        expect(screen.getByTestId('shape-anatomy-diagram')).toBeInTheDocument();

        // Clicking a diagram hotspot works cleanly on the Edit page
        await userEvent.click(screen.getByTestId('anatomy-hotspot-r'));

        store.dispatch(setActivePage('interact'));
        rerender(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>
        );
        expect(screen.getByTestId('interact-workspace')).toBeInTheDocument();

        store.dispatch(setActivePage('publish'));
        rerender(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>
        );
        expect(screen.getByTestId('publish-workspace')).toBeInTheDocument();
    });

    it('adapts Edit and Interact workspaces for mobile viewports (<768px)', async () => {
        Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [sampleCircle] }));
        store.dispatch(setSelected(new Set([sampleCircle.id])));

        const { rerender } = render(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>,
            { store }
        );

        // No second mobile workspace switcher bar in DesignerRoot (header remains single-row)
        expect(screen.queryByTestId('mobile-workspace-switcher')).not.toBeInTheDocument();
        expect(screen.getByTestId('mobile-inspector-trigger')).toBeInTheDocument();

        // Open mobile bottom inspector drawer
        await userEvent.click(screen.getByTestId('mobile-inspector-trigger'));
        expect(screen.getByTestId('mobile-inspector-drawer')).toBeInTheDocument();
        expect(screen.getByTestId('shape-anatomy-diagram')).toBeInTheDocument();

        // Switch to Interact page and verify 2-tab mobile switcher
        store.dispatch(setActivePage('interact'));
        rerender(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>
        );
        expect(screen.getByTestId('interact-workspace')).toBeInTheDocument();
        expect(screen.getByTestId('mobile-interact-tab-vars')).toBeInTheDocument();
        expect(screen.getByTestId('mobile-interact-tab-bindings')).toBeInTheDocument();
    });

    it('groups multi-selected elements, displays top member list & mixed "..." values, and loops edits onto children', async () => {
        Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1280 });
        const circle2: SvgsElem = {
            id: 'id_circle_2',
            type: 'circle',
            label: '车站圆2',
            attrs: {
                x: '1"20"',
                y: '1"0"',
                r: '1"8"',
                fill: '1"#00FF00"',
                stroke: '1"#000000"',
                'stroke-width': '1"1"',
            },
            attrBindings: {
                x: createLiteralAttrBinding(20),
                y: createLiteralAttrBinding(0),
                r: createLiteralAttrBinding(8),
                fill: createLiteralAttrBinding('#00FF00'),
                stroke: createLiteralAttrBinding('#000000'),
                'stroke-width': createLiteralAttrBinding(1),
            },
        };
        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [sampleCircle, circle2] }));
        store.dispatch(setSelected(new Set([sampleCircle.id, circle2.id])));

        render(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>,
            { store }
        );

        // Multi-select inspector offers Group button
        await userEvent.click(screen.getByTestId('inspector-group-btn'));
        expect(screen.getByTestId('group-inspector-panel')).toBeInTheDocument();
        expect(screen.getByTestId('group-members-list')).toBeInTheDocument();

        // Group holds no SVG attributes
        const groupNode = store.getState().param.svgs[0];
        expect(groupNode.type).toBe('g');
        expect(groupNode.attrs).toEqual({});

        // Differing radius (5 vs 8) renders "..." placeholder
        const rInput = screen.getByTestId('shared-input-r') as HTMLInputElement;
        expect(rInput.placeholder).toBe('...');

        // Updating shared radius loops onto both children without adding attrs to <g>
        await userEvent.type(rInput, '6');
        const updatedGroup = store.getState().param.svgs[0];
        expect(updatedGroup.attrs).toEqual({});
        expect(updatedGroup.children?.[0].attrBindings?.r).toEqual(createLiteralAttrBinding(6));
        expect(updatedGroup.children?.[1].attrBindings?.r).toEqual(createLiteralAttrBinding(6));

        // Clicking a member at the top of the group panel enters single-element edit with back-to-group button
        await userEvent.click(screen.getByTestId(`group-member-${sampleCircle.id}`));
        expect(screen.getByTestId('back-to-group-btn')).toBeInTheDocument();
        expect(screen.getByTestId('shape-anatomy-diagram')).toBeInTheDocument();

        // Clicking back-to-group returns to group editing
        await userEvent.click(screen.getByTestId('back-to-group-btn'));
        expect(screen.getByTestId('group-inspector-panel')).toBeInTheDocument();

        // Shared colour picker uses rmg-palette (no native input[type="color"]) and updates all children
        expect(document.querySelector('input[type="color"]')).toBeNull();
        await userEvent.click(screen.getByTestId('shared-color-picker-fill'));
        expect(store.getState().runtime.paletteAppClip.input).toBeDefined();
        expect(store.getState().runtime.paletteAppClip.requestId).toBeTruthy();

        act(() => {
            store.dispatch(onPaletteAppClipEmit([CityCode.Beijing, 'bj1', '#c23a30', MonoColour.white]));
        });
        await waitFor(() => {
            const group = store.getState().param.svgs[0];
            expect(group.children?.[0].attrBindings?.fill).toEqual(createLiteralAttrBinding('#C23A30'));
            expect(group.children?.[1].attrBindings?.fill).toEqual(createLiteralAttrBinding('#C23A30'));
        });
    });

    it('uses rmg-palette for Edit single-element fill/stroke without native color inputs or quick swatches', async () => {
        Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1280 });
        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [sampleCircle] }));
        store.dispatch(setSelected(new Set([sampleCircle.id])));

        render(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>,
            { store }
        );

        expect(document.querySelector('input[type="color"]')).toBeNull();
        expect(screen.queryByTitle('#E4002B')).not.toBeInTheDocument();

        await userEvent.click(screen.getByTestId('color-picker-fill'));
        expect(store.getState().runtime.paletteAppClip.input).toEqual([
            CityCode.Other,
            'other',
            '#FFFFFF',
            MonoColour.black,
        ]);

        act(() => {
            store.dispatch(onPaletteAppClipEmit([CityCode.Shanghai, 'sh2', '#97d700', MonoColour.black]));
        });
        await waitFor(() =>
            expect(store.getState().param.svgs[0].attrBindings?.fill).toEqual(createLiteralAttrBinding('#97D700'))
        );

        await userEvent.click(screen.getByTestId('color-picker-stroke'));
        expect(store.getState().runtime.paletteAppClip.input).toEqual([
            CityCode.Other,
            'other',
            '#000000',
            MonoColour.white,
        ]);

        act(() => {
            store.dispatch(onPaletteAppClipEmit([CityCode.Hongkong, 'twl', '#e2231a', MonoColour.white]));
        });
        await waitFor(() =>
            expect(store.getState().param.svgs[0].attrBindings?.stroke).toEqual(createLiteralAttrBinding('#E2231A'))
        );
    });

    it('uses zoomed-in default scale and toggles 5px standard preview lines from Project Settings', async () => {
        Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1280 });
        const store = createTestStore();
        expect(store.getState().runtime.svgViewBoxZoom).toBe(DEFAULT_SVG_VIEWBOX_ZOOM);
        expect(store.getState().runtime.svgViewBoxZoom).toBeLessThan(100);

        render(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>,
            { store }
        );

        expect(screen.getByTestId('preview-lines-panel')).toBeInTheDocument();
        expect(screen.queryByTestId('canvas-preview-lines')).not.toBeInTheDocument();

        await userEvent.click(screen.getByTestId('preview-line-toggle-horizontal'));
        expect(screen.getByTestId('preview-line-horizontal')).toHaveAttribute('stroke-width', '5');

        await userEvent.click(screen.getByTestId('preview-line-toggle-vertical'));
        expect(screen.getByTestId('preview-line-vertical')).toHaveAttribute('stroke-width', '5');

        await userEvent.click(screen.getByTestId('preview-line-toggle-diag45'));
        expect(screen.getByTestId('preview-line-diag45')).toHaveAttribute('stroke-width', '5');

        await userEvent.click(screen.getByTestId('preview-line-toggle-diag135'));
        expect(screen.getByTestId('preview-line-diag135')).toHaveAttribute('stroke-width', '5');
    });

    it('renders restricted typography-only inspector and interact summary for station-name composite preset', async () => {
        Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1280 });
        const store = createTestStore();
        const created = stationNameCompositePreset.create(0, 0, []);
        store.dispatch(setParam({ ...defaultParam, components: created.nextComponents, svgs: [created.elem] }));
        store.dispatch(setSelected(new Set([created.elem.id])));

        const { rerender } = render(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>,
            { store }
        );

        // Edit workspace shows ONLY the restricted station-name inspector (no generic anatomy diagram or style presets)
        expect(screen.getByTestId('station-name-inspector')).toBeInTheDocument();
        expect(screen.queryByTestId('shape-anatomy-diagram')).not.toBeInTheDocument();
        expect(screen.getByTestId('station-name-zh-font-size-slider')).toBeInTheDocument();
        expect(screen.getByTestId('station-name-zh-font-size')).toBeInTheDocument();
        expect(screen.getByTestId('station-name-zh-font-class')).toBeInTheDocument();
        expect(screen.getByTestId('station-name-en-font-size-slider')).toBeInTheDocument();
        expect(screen.getByTestId('station-name-en-font-size')).toBeInTheDocument();
        expect(screen.getByTestId('station-name-en-font-class')).toBeInTheDocument();

        // Adjusting Chinese font size via slider thumb updates both store and paired number input
        const zhSliderThumb = screen.getByTestId('station-name-zh-font-size-slider').querySelector('[role="slider"]');
        expect(zhSliderThumb).toBeTruthy();
        (zhSliderThumb as HTMLElement).focus();
        await userEvent.keyboard('{ArrowRight}');
        expect(store.getState().param.svgs[0].children?.[0].attrBindings?.['font-size']).toEqual(
            createLiteralAttrBinding(12.5)
        );
        expect((screen.getByTestId('station-name-zh-font-size') as HTMLInputElement).value).toBe('12.5');

        // Adjusting English font size via number input updates both store and paired slider
        const enInput = screen.getByTestId('station-name-en-font-size') as HTMLInputElement;
        await userEvent.clear(enInput);
        await userEvent.type(enInput, '10');
        expect(store.getState().param.svgs[0].children?.[1].attrBindings?.['font-size']).toEqual(
            createLiteralAttrBinding(10)
        );
        const enSliderThumb = screen.getByTestId('station-name-en-font-size-slider').querySelector('[role="slider"]');
        expect(enSliderThumb).toHaveAttribute('aria-valuenow', '10');

        // Changing Chinese font class updates TextCh child in store
        await userEvent.selectOptions(screen.getByTestId('station-name-zh-font-class'), 'rmp-name__mtr__zh');
        expect(store.getState().param.svgs[0].children?.[0].attrBindings?.className).toEqual(
            createLiteralAttrBinding('rmp-name__mtr__zh')
        );

        // Interact workspace shows managed variable summary instead of generic <g> bindings
        store.dispatch(setActivePage('interact'));
        rerender(
            <ChakraProvider>
                <MemoryRouter>
                    <DesignerRoot />
                </MemoryRouter>
            </ChakraProvider>
        );
        expect(screen.getByTestId('station-name-interact-summary')).toBeInTheDocument();
    });
});
