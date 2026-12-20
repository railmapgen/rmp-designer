import { ChakraProvider } from '@chakra-ui/react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { defaultParam, type SvgsElem } from '../../constants/constants';
import { createPatternElemFromPreset } from '../../constants/pattern-presets';
import { setParam } from '../../redux/param/param-slice';
import { createTestStore, render } from '../../test-utils';
import { LayerTray } from './layer-tray';

const rectElem: SvgsElem = {
    id: 'id_bottom',
    type: 'rect',
    label: 'Bottom Box',
    attrs: { x: '1"0"', y: '1"0"', width: '1"20"', height: '1"10"' },
};

const circleElem: SvgsElem = {
    id: 'id_top',
    type: 'circle',
    label: 'Top Dot',
    attrs: { x: '1"0"', y: '1"0"', r: '1"4"' },
};

describe('LayerTray', () => {
    it('renders elements in top-down z-order and selects clicked layers', async () => {
        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [rectElem, circleElem] }));

        render(
            <ChakraProvider>
                <LayerTray />
            </ChakraProvider>,
            { store }
        );

        const items = screen.getAllByTestId(/^layer-item-/);
        // Top-most element in SVG (last in array) appears first in Layer Tray
        expect(items[0]).toHaveAttribute('data-testid', 'layer-item-id_top');
        expect(items[1]).toHaveAttribute('data-testid', 'layer-item-id_bottom');

        await userEvent.click(items[1]);
        expect(store.getState().runtime.selected).toEqual(new Set(['id_bottom']));
    });

    it('keeps locked pattern nodes unexpandable without showing internal children', () => {
        const store = createTestStore();
        const pattern = createPatternElemFromPreset('rmp-bjsubway-int', 0, 0, []);
        store.dispatch(setParam({ ...defaultParam, svgs: [pattern] }));

        render(
            <ChakraProvider>
                <LayerTray />
            </ChakraProvider>,
            { store }
        );

        expect(screen.getAllByTestId(/^layer-item-/)).toHaveLength(1);
        expect(screen.queryByText('arrow')).not.toBeInTheDocument();
    });
});
