import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { createTestStore, render } from '../test-utils';
import AppRoot from './app-root';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgErrorBoundary: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    RmgThemeProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    RmgWindow: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    RmgPage: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    RmgWindowHeader: ({ children }: { children: React.ReactNode }) => <header>{children}</header>,
    RmgEnvBadge: () => <span data-testid="env-badge">Env</span>,
    RmgAppClip: () => null,
    RmgFields: () => <div />,
    RmgAutoComplete: () => <input />,
}));

vi.mock('../util/fonts', () => ({
    loadFontCss: vi.fn(),
}));

vi.mock('./workspace/edit-workspace', () => ({
    EditWorkspace: () => <div data-testid="mock-edit-workspace">Edit</div>,
}));

vi.mock('./workspace/interact-workspace', () => ({
    InteractWorkspace: () => <div data-testid="mock-interact-workspace">Interact</div>,
}));

vi.mock('./workspace/publish-workspace', () => ({
    PublishWorkspace: ({ mode }: { mode?: 'publish' | 'rmp-import' }) => (
        <div data-testid={mode === 'rmp-import' ? 'mock-rmp-import-workspace' : 'mock-publish-workspace'}>
            {mode ?? 'publish'}
        </div>
    ),
}));

const LocationObserver = () => {
    const location = useLocation();
    return <div data-testid="current-pathname">{location.pathname}</div>;
};

describe('AppRoot hash route preservation & export app-clip route', () => {
    it('redirects root / to /edit and syncs URL routes when switching between the three workspace tabs', async () => {
        const store = createTestStore();

        render(
            <MemoryRouter initialEntries={['/']}>
                <AppRoot />
                <LocationObserver />
            </MemoryRouter>,
            { store }
        );

        await waitFor(() => expect(screen.getByTestId('current-pathname')).toHaveTextContent('/edit'));
        expect(screen.getByTestId('mock-edit-workspace')).toBeInTheDocument();
        expect(store.getState().runtime.activePage).toBe('edit');

        await userEvent.click(screen.getByTestId('nav-tab-interact'));
        await waitFor(() => expect(screen.getByTestId('current-pathname')).toHaveTextContent('/interact'));
        expect(screen.getByTestId('mock-interact-workspace')).toBeInTheDocument();
        expect(store.getState().runtime.activePage).toBe('interact');

        await userEvent.click(screen.getByTestId('nav-tab-publish'));
        await waitFor(() => expect(screen.getByTestId('current-pathname')).toHaveTextContent('/publish'));
        expect(screen.getByTestId('mock-publish-workspace')).toBeInTheDocument();
        expect(store.getState().runtime.activePage).toBe('publish');
    });

    it('opens directly on /interact and /publish hashes with synced activePage', async () => {
        const store = createTestStore();

        render(
            <MemoryRouter initialEntries={['/publish']}>
                <AppRoot />
                <LocationObserver />
            </MemoryRouter>,
            { store }
        );

        expect(screen.getByTestId('mock-publish-workspace')).toBeInTheDocument();
        await waitFor(() => expect(store.getState().runtime.activePage).toBe('publish'));
        expect(screen.getByTestId('current-pathname')).toHaveTextContent('/publish');
    });

    it('renders RMP app-clip import view at /export without workspace header', () => {
        const store = createTestStore();

        render(
            <MemoryRouter initialEntries={['/export']}>
                <AppRoot />
                <LocationObserver />
            </MemoryRouter>,
            { store }
        );

        expect(screen.getByTestId('export-root')).toBeInTheDocument();
        expect(screen.getByTestId('mock-rmp-import-workspace')).toBeInTheDocument();
        expect(screen.queryByTestId('workspace-switcher')).not.toBeInTheDocument();
        expect(screen.getByTestId('current-pathname')).toHaveTextContent('/export');
    });
});
