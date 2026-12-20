import { ChakraProvider } from '@chakra-ui/react';
import { screen } from '@testing-library/react';
import React from 'react';
import { createTestStore, render } from '../../test-utils';
import SettingsModal from './settings-modal';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgFields: () => <div data-testid="rmg-fields" />,
}));

const getAllKbdTexts = () => Array.from(document.querySelectorAll('kbd')).map(el => el.textContent);

describe('SettingsModal shortcuts table', () => {
    it('renders macOS Kbd shortcut glyphs when isMac is true', () => {
        const store = createTestStore();
        render(
            <ChakraProvider>
                <SettingsModal isOpen onClose={vi.fn()} isMac />
            </ChakraProvider>,
            { store }
        );

        expect(screen.getByText('Shortcuts')).toBeInTheDocument();
        const kbds = getAllKbdTexts();
        expect(kbds).toContain('⌘');
        expect(kbds).toContain('⇧');
        expect(kbds).toContain('⌥');
        expect(kbds).toContain('⌫');
        expect(kbds).not.toContain('ctrl');
        expect(kbds).not.toContain('shift');
        expect(kbds).not.toContain('alt');
        expect(kbds).not.toContain('delete');
        expect(kbds).not.toContain('y');
    });

    it('renders Windows/Linux Kbd shortcut labels when isMac is false', () => {
        const store = createTestStore();
        render(
            <ChakraProvider>
                <SettingsModal isOpen onClose={vi.fn()} isMac={false} />
            </ChakraProvider>,
            { store }
        );

        expect(screen.getByText('Shortcuts')).toBeInTheDocument();
        const kbds = getAllKbdTexts();
        expect(kbds).toContain('ctrl');
        expect(kbds).toContain('shift');
        expect(kbds).toContain('alt');
        expect(kbds).toContain('delete');
        expect(kbds).toContain('y');
        expect(kbds).not.toContain('⌘');
        expect(kbds).not.toContain('⇧');
        expect(kbds).not.toContain('⌥');
        expect(kbds).not.toContain('⌫');
    });
});
