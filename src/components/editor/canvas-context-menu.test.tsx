import { ChakraProvider } from '@chakra-ui/react';
import { screen, within } from '@testing-library/react';
import React from 'react';
import { createTestStore, render } from '../../test-utils';
import { CanvasContextMenu } from './canvas-context-menu';

const baseProps = {
    position: { x: 100, y: 120 },
    canGroup: true,
    canUngroup: true,
    canCopy: true,
    canDelete: true,
    onClose: vi.fn(),
    onGroup: vi.fn(),
    onUngroup: vi.fn(),
    onCopy: vi.fn(),
    onPaste: vi.fn(),
    onDelete: vi.fn(),
};

const getKbdTexts = (testId: string) =>
    Array.from(screen.getByTestId(testId).querySelectorAll('kbd')).map(el => el.textContent);

describe('CanvasContextMenu', () => {
    it('renders macOS Kbd shortcut glyphs when isMac is true', () => {
        const store = createTestStore();
        render(
            <ChakraProvider>
                <CanvasContextMenu {...baseProps} isMac />
            </ChakraProvider>,
            { store }
        );

        expect(getKbdTexts('ctx-menu-group')).toEqual(['⌘', 'g']);
        expect(getKbdTexts('ctx-menu-ungroup')).toEqual(['⇧', '⌘', 'g']);
        expect(getKbdTexts('ctx-menu-copy')).toEqual(['⌘', 'c']);
        expect(getKbdTexts('ctx-menu-paste')).toEqual(['⌘', 'v']);
        expect(getKbdTexts('ctx-menu-delete')).toEqual(['⌫']);

        const menu = screen.getByTestId('canvas-context-menu');
        expect(within(menu).queryByText('ctrl')).not.toBeInTheDocument();
        expect(within(menu).queryByText('delete')).not.toBeInTheDocument();
    });

    it('renders Windows/Linux Kbd shortcut keys when isMac is false', () => {
        const store = createTestStore();
        render(
            <ChakraProvider>
                <CanvasContextMenu {...baseProps} isMac={false} />
            </ChakraProvider>,
            { store }
        );

        expect(getKbdTexts('ctx-menu-group')).toEqual(['ctrl', 'g']);
        expect(getKbdTexts('ctx-menu-ungroup')).toEqual(['ctrl', 'shift', 'g']);
        expect(getKbdTexts('ctx-menu-copy')).toEqual(['ctrl', 'c']);
        expect(getKbdTexts('ctx-menu-paste')).toEqual(['ctrl', 'v']);
        expect(getKbdTexts('ctx-menu-delete')).toEqual(['delete']);

        const menu = screen.getByTestId('canvas-context-menu');
        expect(within(menu).queryByText('⌘')).not.toBeInTheDocument();
        expect(within(menu).queryByText('⇧')).not.toBeInTheDocument();
        expect(within(menu).queryByText('⌫')).not.toBeInTheDocument();
    });
});
