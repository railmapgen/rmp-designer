import { ChakraProvider } from '@chakra-ui/react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createTestStore, render } from '../../test-utils';
import WindowHeader from './window-header';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgEnvBadge: () => <span data-testid="env-badge">Env</span>,
    RmgWindowHeader: ({ children }: { children: React.ReactNode }) => <header>{children}</header>,
}));

vi.mock('./zoom-popover', () => ({
    ZoomPopover: () => <button>Zoom</button>,
}));

vi.mock('./open-actions', () => ({
    default: () => <button>Open</button>,
}));

vi.mock('./export-actions', () => ({
    default: () => <button>Export</button>,
}));

vi.mock('./about-modal', () => ({
    default: () => null,
}));

vi.mock('./settings-modal', () => ({
    default: () => null,
}));

describe('WindowHeader single-row layout & navigation', () => {
    const originalInnerWidth = window.innerWidth;

    afterEach(() => {
        Object.defineProperty(window, 'innerWidth', {
            writable: true,
            configurable: true,
            value: originalInnerWidth,
        });
    });

    it('removes Copy/Paste buttons from header and keeps version badge + icon-only page tabs on mobile', async () => {
        Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
        const store = createTestStore();

        render(
            <ChakraProvider>
                <WindowHeader />
            </ChakraProvider>,
            { store }
        );

        // Copy & Paste buttons are removed from the top-right header
        expect(screen.queryByRole('button', { name: /copy/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /paste/i })).not.toBeInTheDocument();

        // Top-left version badge stays visible on small screens
        expect(screen.getByTestId('env-badge')).toBeInTheDocument();

        // Page tabs render icon-only (no visible text labels like Edit/Interact/Publish) on mobile
        const editTab = screen.getByTestId('nav-tab-edit');
        const interactTab = screen.getByTestId('nav-tab-interact');
        const publishTab = screen.getByTestId('nav-tab-publish');
        expect(editTab.textContent?.trim()).toBe('');
        expect(interactTab.textContent?.trim()).toBe('');
        expect(publishTab.textContent?.trim()).toBe('');

        await userEvent.click(interactTab);
        expect(store.getState().runtime.activePage).toBe('interact');
    });
});
