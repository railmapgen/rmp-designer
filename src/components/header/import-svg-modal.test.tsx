import { ChakraProvider } from '@chakra-ui/react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createTestStore, render } from '../../test-utils';
import { ImportFromSvg, loadSvgs } from './import-svg-modal';

const SIMPLE_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg"><circle r="5" fill="#fff"/><rect width="10" height="4"/></svg>';

const COMPLEX_SVG = `<svg xmlns="http://www.w3.org/2000/svg">${Array.from(
    { length: 105 },
    (_, i) => `<rect x="${i}" y="0" width="1" height="1"/>`
).join('')}</svg>`;

describe('ImportFromSvg dual-mode upload', () => {
    it('imports simple SVG (<= 100 parts) as editable components or as a locked pattern', async () => {
        const store = createTestStore();
        const onClose = vi.fn();
        render(
            <ChakraProvider>
                <ImportFromSvg
                    isOpen={true}
                    onClose={onClose}
                    initialSvgString={SIMPLE_SVG}
                    initialFileName="badge.svg"
                />
            </ChakraProvider>,
            { store }
        );

        await userEvent.click(screen.getByRole('button', { name: /^Import$|^确认导入$/i }));
        await waitFor(() => expect(store.getState().param.svgs).toHaveLength(2));
        expect(store.getState().param.svgs[0].isPattern).toBeUndefined();
    });

    it('blocks component mode for > 100 parts and auto-selects locked pattern mode', async () => {
        const store = createTestStore();
        const onClose = vi.fn();
        render(
            <ChakraProvider>
                <ImportFromSvg
                    isOpen={true}
                    onClose={onClose}
                    initialSvgString={COMPLEX_SVG}
                    initialFileName="complex.svg"
                />
            </ChakraProvider>,
            { store }
        );

        // Trying to click component mode should keep pattern mode active
        await userEvent.click(screen.getByTestId('import-mode-component'));
        await userEvent.click(screen.getByRole('button', { name: /^Import$|^确认导入$/i }));

        await waitFor(() => expect(store.getState().param.svgs).toHaveLength(1));
        const imported = store.getState().param.svgs[0];
        expect(imported.isPattern).toBe(true);
        expect(imported.type).toBe('g');
        expect(imported.children).toHaveLength(105);
    });

    it('strips script elements, event handler attributes, and javascript URLs on import', () => {
        const unsafeSvg =
            '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="10" height="10" onclick="alert(1)" href="javascript:alert(1)" fill="#000"/></svg>';
        const nodes = loadSvgs(unsafeSvg);
        expect(nodes).toHaveLength(1);
        expect(nodes[0].type).toBe('rect');
        expect(nodes[0].attrs.onclick).toBeUndefined();
        expect(nodes[0].attrs.href).toBeUndefined();
        expect(nodes[0].attrs.fill).toBe('1"#000"');
    });
});
