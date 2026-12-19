import { ChakraProvider } from '@chakra-ui/react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createTestStore, render } from '../../test-utils';
import OpenActions from './open-actions';

vi.mock('./rmp-gallery-app-clip', () => ({
    default: () => null,
}));

describe('OpenActions import menu', () => {
    it('merges SVG import actions into a single menu item that opens the unified ImportFromSvg modal', async () => {
        const store = createTestStore();

        render(
            <ChakraProvider>
                <OpenActions />
            </ChakraProvider>,
            { store }
        );

        const menuBtn = screen.getByRole('button');
        await userEvent.click(menuBtn);

        const items = screen.getAllByRole('menuitem');
        // New project, Upload project, Import SVG, Import from gallery
        expect(items).toHaveLength(4);
        expect(screen.getByTestId('open-import-svg-menu-item')).toBeInTheDocument();

        await userEvent.click(screen.getByTestId('open-import-svg-menu-item'));
        expect(screen.getByTestId('import-mode-component')).toBeInTheDocument();
        expect(screen.getByTestId('import-mode-pattern')).toBeInTheDocument();
    });
});
