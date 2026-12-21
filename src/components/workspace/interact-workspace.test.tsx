import { ChakraProvider } from '@chakra-ui/react';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createLiteralAttrBinding } from '../../constants/attr-binding';
import { CityCode, defaultColorTheme, defaultParam, type SvgsElem } from '../../constants/constants';
import { setParam } from '../../redux/param/param-slice';
import { closePaletteAppClip, onPaletteAppClipEmit } from '../../redux/runtime/runtime-slice';
import { createTestStore, render } from '../../test-utils';
import { InteractWorkspace } from './interact-workspace';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgAutoComplete: () => <input />,
    RmgFields: ({ fields }: { fields: Array<{ hidden?: boolean; type: string; component?: React.ReactNode }> }) => (
        <div data-testid="mock-rmg-fields">
            {fields
                .filter(f => !f.hidden)
                .map((f, idx) => (
                    <div key={idx}>{f.type === 'custom' ? f.component : null}</div>
                ))}
        </div>
    ),
}));

const sampleCircle: SvgsElem = {
    id: 'id_interact_circle',
    type: 'circle',
    label: 'Station Dot',
    attrs: { x: '1"0"', y: '1"0"', r: '1"5"', fill: '1"#FFFFFF"' },
    attrBindings: {
        x: createLiteralAttrBinding(0),
        y: createLiteralAttrBinding(0),
        r: createLiteralAttrBinding(5),
        fill: createLiteralAttrBinding('#FFFFFF'),
    },
};

describe('InteractWorkspace UI refinements', () => {
    it('renders variable creation buttons in category order with icons, row-based options editor, and top-right LayerTray', async () => {
        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [sampleCircle] }));

        render(
            <ChakraProvider>
                <InteractWorkspace />
            </ChakraProvider>,
            { store }
        );

        // Top-right LayerTray is used in Interact workspace
        expect(screen.getByTestId('layer-tray')).toBeInTheDocument();
        expect(screen.getByTestId('layer-item-id_interact_circle')).toBeInTheDocument();

        // Variable creation buttons are ordered by category
        const addButtons = screen.getAllByTestId(/^add-var-/);
        expect(addButtons.map(btn => btn.getAttribute('data-testid'))).toEqual([
            'add-var-text',
            'add-var-textarea',
            'add-var-number',
            'add-var-option',
            'add-var-switch',
            'add-var-color',
        ]);

        // Add an option variable and expand its settings to test the row-based OptionValuesEditor
        await userEvent.click(screen.getByTestId('add-var-option'));
        const created = store.getState().param.components[0];
        expect(created.type).toBe('option');

        const varCard = screen.getByTestId(`var-card-${created.id}`);
        const settingsBtn = varCard.querySelector('button[class*="chakra-button"]') as HTMLButtonElement;
        await userEvent.click(settingsBtn);

        expect(screen.getByTestId('option-values-editor')).toBeInTheDocument();
        expect(screen.getByTestId('option-value-input-0')).toHaveValue('Option A');
        expect(screen.getByTestId('option-value-input-1')).toHaveValue('Option B');

        // Add a new option row via the full-width + button
        await userEvent.click(screen.getByTestId('option-value-add-btn'));
        const newInput = screen.getByTestId('option-value-input-2');
        await userEvent.type(newInput, 'Option C');
        expect(store.getState().param.components[0].constraints?.options).toEqual(['Option A', 'Option B', 'Option C']);

        // Delete the second option row
        await userEvent.click(screen.getByTestId('option-value-delete-1'));
        expect(store.getState().param.components[0].constraints?.options).toEqual(['Option A', 'Option C']);
    });

    it('isolates left color variable palette cancellation from right binding panel color selection', async () => {
        const store = createTestStore();
        store.dispatch(
            setParam({
                ...defaultParam,
                svgs: [sampleCircle],
                components: [
                    {
                        id: 'v_line_color',
                        label: 'lineColor',
                        name: 'Line Colour',
                        type: 'color',
                        defaultValue: defaultColorTheme,
                    },
                ],
            })
        );

        render(
            <ChakraProvider>
                <InteractWorkspace />
            </ChakraProvider>,
            { store }
        );

        expect(document.querySelector('input[type="color"]')).toBeNull();

        // Open palette from left color variable card and cancel
        const varCard = screen.getByTestId('var-card-v_line_color');
        const varColorBtn = varCard.querySelector('button[aria-label="Colour"]') as HTMLButtonElement;
        await userEvent.click(varColorBtn);
        expect(store.getState().runtime.paletteAppClip.input).toEqual(defaultColorTheme);

        act(() => {
            store.dispatch(closePaletteAppClip());
        });

        // Open palette from right binding panel and select a color
        await userEvent.click(screen.getByTestId('binding-color-picker-fill'));
        const pickedTheme: [CityCode, string, `#${string}`, MonoColour] = [
            CityCode.Beijing,
            'bj1',
            '#c23a30',
            MonoColour.white,
        ];
        act(() => {
            store.dispatch(onPaletteAppClipEmit(pickedTheme));
        });

        await waitFor(() =>
            expect(store.getState().param.svgs[0].attrBindings?.fill).toEqual(createLiteralAttrBinding('#C23A30'))
        );
        // Left color variable must remain untouched
        expect(store.getState().param.components[0].value).toBeUndefined();
        expect(store.getState().param.components[0].defaultValue).toEqual(defaultColorTheme);
    });
});
