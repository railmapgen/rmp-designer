import { ChakraProvider } from '@chakra-ui/react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createLiteralAttrBinding } from '../../constants/attr-binding';
import type { SvgsElem } from '../../constants/constants';
import { createPatternElemFromPreset } from '../../constants/pattern-presets';
import { createTestStore, render } from '../../test-utils';
import { StylePresetPicker } from './style-preset-picker';

describe('StylePresetPicker', () => {
    it('filters built-in pattern presets by category and triggers selection callback', async () => {
        const store = createTestStore();
        const patternElem = createPatternElemFromPreset('rmp-bjsubway-int', 0, 0, []);
        const onApplyStylePreset = vi.fn();
        const onApplyPatternPreset = vi.fn();

        render(
            <ChakraProvider>
                <StylePresetPicker
                    elem={patternElem}
                    components={[]}
                    onApplyStylePreset={onApplyStylePreset}
                    onApplyPatternPreset={onApplyPatternPreset}
                />
            </ChakraProvider>,
            { store }
        );

        // All patterns visible by default (including both Chinese interchange and new international station patterns)
        expect(screen.getByTestId('pattern-preset-rmp-bjsubway-int')).toBeInTheDocument();
        expect(screen.getByTestId('pattern-preset-rmp-paris-halo')).toBeInTheDocument();
        expect(screen.getByTestId('pattern-preset-rmp-neva-trefoil')).toBeInTheDocument();

        // Filter by station category
        await userEvent.click(screen.getByTestId('pattern-category-station'));
        expect(screen.getByTestId('pattern-preset-rmp-paris-halo')).toBeInTheDocument();
        expect(screen.getByTestId('pattern-preset-rmp-castilla-lozenge')).toBeInTheDocument();
        expect(screen.queryByTestId('pattern-preset-rmp-bjsubway-int')).not.toBeInTheDocument();

        // Click a station pattern preset
        await userEvent.click(screen.getByTestId('pattern-preset-rmp-paris-halo'));
        expect(onApplyPatternPreset).toHaveBeenCalledWith('rmp-paris-halo');

        // Filter by marker category
        await userEvent.click(screen.getByTestId('pattern-category-marker'));
        expect(screen.getByTestId('pattern-preset-rmp-harbour-octagon')).toBeInTheDocument();
        expect(screen.queryByTestId('pattern-preset-rmp-paris-halo')).not.toBeInTheDocument();
    });

    it('renders new shape and text style presets with custom preview text and applies them on click', async () => {
        const store = createTestStore();
        const textElem: SvgsElem = {
            id: 'id_text_1',
            type: 'text',
            label: 'label',
            attrs: {},
            attrBindings: {
                _rmp_children_text: createLiteralAttrBinding('Station'),
            },
        };
        const onApplyStylePreset = vi.fn();

        render(
            <ChakraProvider>
                <StylePresetPicker
                    elem={textElem}
                    components={[]}
                    onApplyStylePreset={onApplyStylePreset}
                    onApplyPatternPreset={vi.fn()}
                />
            </ChakraProvider>,
            { store }
        );

        expect(screen.getByText('Zürich')).toBeInTheDocument();
        expect(screen.getByText('Central')).toBeInTheDocument();
        expect(screen.getByText('201')).toBeInTheDocument();

        await userEvent.click(screen.getByTestId('style-preset-text-euro-sans'));
        expect(onApplyStylePreset).toHaveBeenCalledWith(expect.objectContaining({ id: 'text-euro-sans' }));
    });
});
