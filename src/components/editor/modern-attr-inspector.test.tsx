import { ChakraProvider } from '@chakra-ui/react';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createLiteralAttrBinding, type AttrBinding } from '../../constants/attr-binding';
import type { Components } from '../../constants/components';
import { CityCode, type SvgsElem } from '../../constants/constants';
import { render } from '../../test-utils';
import { GroupSharedInspector } from './group-shared-inspector';
import { ModernAttrInspector } from './modern-attr-inspector';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgAutoComplete: () => <input />,
    RmgFields: () => <div />,
    RmgAppClip: () => null,
}));

const sampleComponents: Components[] = [
    {
        id: 'var_radius',
        label: 'StationRadius',
        name: 'Station Radius',
        type: 'number',
        defaultValue: 8,
    },
    {
        id: 'var_color',
        label: 'LineColor',
        name: 'Line Colour',
        type: 'color',
        defaultValue: [CityCode.Beijing, 'bj1', '#C23A30', MonoColour.white],
    },
    {
        id: 'var_text',
        label: 'StationLabel',
        name: 'Station Label',
        type: 'text',
        defaultValue: '中央车站',
    },
];

describe('Edit inspector literal-only enforcement', () => {
    it('removes variable-link popovers and block editors, locks dynamic fields with tooltip, and allows typing literal values', async () => {
        let currentElem: SvgsElem = {
            id: 'id_elem_rect',
            type: 'rect',
            label: 'Test Rect',
            attrs: {
                x: '1"10"',
                y: '1"0"',
                width: 'StationRadius * 2',
                height: '1"12"',
                rx: 'StationRadius',
                ry: '1"2"',
                fill: '1"#FFFFFF"',
                stroke: '1"#000000"',
                'stroke-width': '1"1.5"',
                opacity: '1"0.8"',
                transform: 'rotate(30)',
            },
            attrBindings: {
                x: createLiteralAttrBinding(10),
                y: createLiteralAttrBinding(0),
                width: { kind: 'formula', expression: '{StationRadius} * 2' },
                height: createLiteralAttrBinding(12),
                rx: { kind: 'variable', componentId: 'var_radius' },
                ry: createLiteralAttrBinding(2),
                fill: { kind: 'variable', componentId: 'var_color', path: 'hex' },
                stroke: createLiteralAttrBinding('#000000'),
                'stroke-width': { kind: 'variable', componentId: 'var_radius' },
                opacity: { kind: 'formula', expression: '0.5 + 0.25' },
                transform: { kind: 'formula', expression: 'rotate({StationRadius} * 5)' },
            },
        };

        const onChangeAttr = vi.fn();
        const onRemoveAttr = vi.fn();
        const onAddAttr = vi.fn();
        const onReplaceElem = vi.fn();

        const StatefulHarness = () => {
            const [elem, setElem] = React.useState<SvgsElem>(currentElem);
            return (
                <ModernAttrInspector
                    elem={elem}
                    components={sampleComponents}
                    onChangeAttr={(key, binding) => {
                        onChangeAttr(key, binding);
                        setElem(prev => {
                            const next = {
                                ...prev,
                                attrBindings: { ...(prev.attrBindings ?? {}), [key]: binding },
                            };
                            currentElem = next;
                            return next;
                        });
                    }}
                    onRemoveAttr={onRemoveAttr}
                    onAddAttr={onAddAttr}
                    onReplaceElem={next => {
                        onReplaceElem(next);
                        currentElem = next;
                        setElem(next);
                    }}
                />
            );
        };

        render(
            <ChakraProvider>
                <StatefulHarness />
            </ChakraProvider>
        );

        // No variable-link popover button anywhere in Edit inspector
        expect(screen.queryByRole('button', { name: /link variable/i })).not.toBeInTheDocument();

        // Dynamic formula width displays evaluated result (= 16) and shows Interact tooltip on hover
        const lockedWidth = screen.getByTestId('locked-field-width');
        expect(lockedWidth).toHaveTextContent('= 16');
        await userEvent.hover(lockedWidth);
        await waitFor(() => {
            expect(screen.getByText(/cannot be edited here/i)).toBeInTheDocument();
        });
        await userEvent.unhover(lockedWidth);

        // Dynamic color variable fill displays evaluated hex and has no editable input
        const lockedFill = screen.getByTestId('locked-field-fill');
        expect(lockedFill).toHaveTextContent('#C23A30');
        expect(screen.queryByTestId('attr-input-fill')).not.toBeInTheDocument();

        // Linked corner radius is disabled when rx is dynamic, but unlocking allows typing ry
        const linkedRadiusInput = screen.getByTestId('attr-input-corner-radius');
        expect(linkedRadiusInput).toBeDisabled();
        await userEvent.click(screen.getByRole('button', { name: 'toggle-radius-lock' }));
        expect(screen.getByTestId('locked-field-rx')).toHaveTextContent('= 8');
        const ryInput = screen.getByTestId('attr-input-ry');
        expect(ryInput).not.toBeDisabled();

        // Dynamic transform keeps rotation section visible and disabled
        expect(screen.getByTestId('attr-input-rotate')).toBeDisabled();

        // Dynamic stroke-width is disabled
        expect(screen.getByTestId('attr-input-stroke-width')).toBeDisabled();

        // Dynamic opacity still displays evaluated percentage (75%)
        expect(screen.getByText('75%')).toBeInTheDocument();

        // Literal number field x can be cleared and typed directly
        const xInput = screen.getByTestId('attr-input-x');
        await userEvent.clear(xInput);
        await userEvent.type(xInput, '24');
        expect(onChangeAttr).toHaveBeenCalledWith('x', createLiteralAttrBinding(24));

        // Literal stroke color input can be typed directly
        const strokeInput = screen.getByTestId('attr-input-stroke');
        await userEvent.clear(strokeInput);
        await userEvent.type(strokeInput, '#123456');
        expect(onChangeAttr).toHaveBeenCalledWith('stroke', createLiteralAttrBinding('#123456'));

        // Expand Advanced panel: no block editor, dynamic attrs locked, literal typing stays literal
        await userEvent.click(screen.getByRole('button', { name: /advanced/i }));
        expect(screen.queryByRole('button', { name: /edit blocks/i })).not.toBeInTheDocument();
        expect(screen.getByTestId('visual-attr-locked-width')).toHaveTextContent('16');
        expect(screen.getByTestId('visual-attr-remove-width')).toBeDisabled();

        const advancedHeightInput = screen.getByTestId('visual-attr-input-height');
        await userEvent.clear(advancedHeightInput);
        await userEvent.type(advancedHeightInput, '18');
        expect(onChangeAttr).toHaveBeenCalledWith('height', createLiteralAttrBinding(18));

        // Typing expression-like text into a literal attribute in Edit stays strictly literal
        const advancedStrokeInput = screen.getByTestId('visual-attr-input-stroke');
        await userEvent.clear(advancedStrokeInput);
        await userEvent.type(advancedStrokeInput, '1 + 2');
        expect(onChangeAttr).toHaveBeenLastCalledWith('stroke', createLiteralAttrBinding('1 + 2'));
        expect(currentElem.attrBindings?.stroke).toEqual(createLiteralAttrBinding('1 + 2'));
    });

    it('locks dynamic text content in Edit and allows typing literal text', async () => {
        const textElem: SvgsElem = {
            id: 'id_elem_text',
            type: 'text',
            label: 'Station Text',
            attrs: { x: '1"0"', y: '1"0"', _rmp_children_text: 'StationLabel', 'font-size': '1"12"' },
            attrBindings: {
                x: createLiteralAttrBinding(0),
                y: createLiteralAttrBinding(0),
                _rmp_children_text: { kind: 'variable', componentId: 'var_text' },
                'font-size': createLiteralAttrBinding(12),
            },
        };
        const onChangeAttr = vi.fn();

        render(
            <ChakraProvider>
                <ModernAttrInspector
                    elem={textElem}
                    components={sampleComponents}
                    onChangeAttr={onChangeAttr}
                    onRemoveAttr={vi.fn()}
                    onAddAttr={vi.fn()}
                    onReplaceElem={vi.fn()}
                />
            </ChakraProvider>
        );

        const textInput = screen.getByTestId('attr-input-_rmp_children_text');
        expect(textInput).toHaveAttribute('readonly');
        expect(textInput).toHaveValue('中央车站');

        await userEvent.hover(textInput);
        await waitFor(() => {
            expect(screen.getByText(/cannot be edited here/i)).toBeInTheDocument();
        });

        const fontSizeInput = screen.getByTestId('attr-input-font-size');
        await userEvent.clear(fontSizeInput);
        await userEvent.type(fontSizeInput, '16');
        expect(onChangeAttr).toHaveBeenCalledWith('font-size', createLiteralAttrBinding(16));
    });

    it('locks shared group controls that include dynamic bindings and keeps literal shared controls editable', async () => {
        const members: SvgsElem[] = [
            {
                id: 'id_c1',
                type: 'circle',
                label: 'C1',
                attrs: { r: 'StationRadius', fill: '1"#FFFFFF"' },
                attrBindings: {
                    r: { kind: 'variable', componentId: 'var_radius' },
                    fill: createLiteralAttrBinding('#FFFFFF'),
                },
            },
            {
                id: 'id_c2',
                type: 'circle',
                label: 'C2',
                attrs: { r: '1"5"', fill: '1"#FFFFFF"' },
                attrBindings: {
                    r: createLiteralAttrBinding(5),
                    fill: createLiteralAttrBinding('#FFFFFF'),
                },
            },
        ];
        const onApplyAttr = vi.fn();

        const StatefulGroupHarness = () => {
            const [groupMembers, setGroupMembers] = React.useState<SvgsElem[]>(members);
            return (
                <GroupSharedInspector
                    members={groupMembers}
                    components={sampleComponents}
                    onApplyAttr={(attrKey, binding) => {
                        onApplyAttr(attrKey, binding);
                        setGroupMembers(prev =>
                            prev.map(m => ({
                                ...m,
                                attrBindings: { ...(m.attrBindings ?? {}), [attrKey]: binding },
                            }))
                        );
                    }}
                />
            );
        };

        render(
            <ChakraProvider>
                <StatefulGroupHarness />
            </ChakraProvider>
        );

        const sharedRadiusInput = screen.getByTestId('shared-input-r');
        expect(sharedRadiusInput).toBeDisabled();
        await userEvent.hover(sharedRadiusInput.parentElement as HTMLElement);
        await waitFor(() => {
            expect(screen.getByText(/cannot be edited here/i)).toBeInTheDocument();
        });

        const sharedFillInput = screen.getByTestId('shared-input-fill');
        expect(sharedFillInput).not.toBeDisabled();
        await userEvent.clear(sharedFillInput);
        await userEvent.type(sharedFillInput, '#ABCDEF');
        expect(onApplyAttr).toHaveBeenCalledWith('fill', createLiteralAttrBinding('#ABCDEF'));
    });
});
