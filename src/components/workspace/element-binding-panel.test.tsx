import { ChakraProvider } from '@chakra-ui/react';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { CityCode, defaultParam, type SvgsElem } from '../../constants/constants';
import { setParam } from '../../redux/param/param-slice';
import { onPaletteAppClipEmit, setSelected } from '../../redux/runtime/runtime-slice';
import { createTestStore, render } from '../../test-utils';
import { ElementBindingPanel } from './element-binding-panel';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgAutoComplete: () => <input />,
}));

const circleElem: SvgsElem = {
    id: 'id_circle1',
    type: 'circle',
    label: 'Station Dot',
    attrs: { x: '1"0"', y: '1"0"', r: '1"5"', fill: '1"#FFFFFF"' },
    attrBindings: {
        x: { kind: 'literal', value: 0 },
        y: { kind: 'literal', value: 0 },
        r: { kind: 'literal', value: 5 },
        fill: { kind: 'literal', value: '#FFFFFF' },
    },
};

describe('ElementBindingPanel variable binding & simple calculation', () => {
    it('replaces a fixed radius with a numeric variable and supports adding simple calculation (+ 2)', async () => {
        const store = createTestStore();
        store.dispatch(
            setParam({
                ...defaultParam,
                svgs: [circleElem],
                components: [
                    {
                        id: 'v_radius',
                        label: 'param_radius',
                        name: 'Base Radius',
                        type: 'number',
                        defaultValue: 4,
                    },
                ],
            })
        );
        store.dispatch(setSelected(new Set([circleElem.id])));

        render(
            <ChakraProvider>
                <ElementBindingPanel />
            </ChakraProvider>,
            { store }
        );

        // Verify visual anatomy diagram is rendered and clickable
        expect(screen.getByTestId('shape-anatomy-diagram')).toBeInTheDocument();
        await userEvent.click(screen.getByTestId('anatomy-hotspot-r'));

        // One-click bind variable to radius
        await userEvent.click(screen.getByTestId('quick-bind-r-v_radius'));
        await waitFor(() =>
            expect(store.getState().param.svgs[0].attrBindings?.r).toEqual({
                kind: 'variable',
                componentId: 'v_radius',
            })
        );

        // Click simple calculation "+2" button to turn {param_radius} into formula "{param_radius} + 2"
        await userEvent.click(screen.getByTestId('calc-op-r-add2'));
        await waitFor(() =>
            expect(store.getState().param.svgs[0].attrBindings?.r).toEqual({
                kind: 'formula',
                expression: '{param_radius} + 2',
            })
        );
    });

    it('uses rmg-palette for fixed color values in binding cards without native color inputs', async () => {
        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [circleElem] }));
        store.dispatch(setSelected(new Set([circleElem.id])));

        render(
            <ChakraProvider>
                <ElementBindingPanel />
            </ChakraProvider>,
            { store }
        );

        expect(document.querySelector('input[type="color"]')).toBeNull();

        await userEvent.click(screen.getByTestId('binding-color-picker-fill'));
        expect(store.getState().runtime.paletteAppClip.input).toEqual([
            CityCode.Other,
            'other',
            '#FFFFFF',
            MonoColour.black,
        ]);

        act(() => {
            store.dispatch(onPaletteAppClipEmit([CityCode.Tokyo, 'g', '#ff9500', MonoColour.black]));
        });

        await waitFor(() =>
            expect(store.getState().param.svgs[0].attrBindings?.fill).toEqual({
                kind: 'literal',
                value: '#FF9500',
            })
        );
    });
});
