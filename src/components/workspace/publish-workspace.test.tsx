import { ChakraProvider } from '@chakra-ui/react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createLiteralAttrBinding } from '../../constants/attr-binding';
import { defaultParam, type SvgsElem } from '../../constants/constants';
import { setLogin } from '../../redux/app/app-slice';
import { setParam } from '../../redux/param/param-slice';
import { setActivePage } from '../../redux/runtime/runtime-slice';
import { createTestStore, render } from '../../test-utils';
import { PublishWorkspace } from './publish-workspace';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgAppClip: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
        isOpen ? <div data-testid="mock-gallery-clip">{children}</div> : null,
}));

const sampleCircle: SvgsElem = {
    id: 'id_pub_circle',
    type: 'circle',
    label: 'Station Circle',
    attrs: { x: '1"0"', y: '1"0"', r: '1"5"', fill: '1"#FFFFFF"', stroke: '1"#000000"', 'stroke-width': '1"1"' },
    attrBindings: {
        x: createLiteralAttrBinding(0),
        y: createLiteralAttrBinding(0),
        r: createLiteralAttrBinding(5),
        fill: createLiteralAttrBinding('#FFFFFF'),
        stroke: createLiteralAttrBinding('#000000'),
        'stroke-width': createLiteralAttrBinding(1),
    },
};

describe('PublishWorkspace integrated Gallery publish & update flow', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('publishes a new work (POST) and smoothly switches to update existing work (PATCH) while preserving draft state', async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce({
            status: 201,
            statusText: 'Created',
            json: async () => ({ id: 99 }),
        });
        vi.stubGlobal('fetch', fetchMock);

        const store = createTestStore();
        store.dispatch(setParam({ ...defaultParam, svgs: [sampleCircle] }));
        store.dispatch(setLogin({ name: 'Tester', email: 't@example.com', token: 'tok-abc', refreshToken: 'ref' }));
        store.dispatch(setActivePage('publish'));

        render(
            <ChakraProvider>
                <PublishWorkspace />
            </ChakraProvider>,
            { store }
        );

        // Initially disabled until English name is entered
        const submitBtn = screen.getByTestId('gallery-submit-btn');
        expect(submitBtn).toBeDisabled();

        const enNameInput = screen.getByTestId('gallery-name-input-en');
        await userEvent.type(enNameInput, 'Metro Interchange');
        expect(submitBtn).not.toBeDisabled();

        // Submit new work -> POST /designer/public
        await userEvent.click(submitBtn);
        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringMatching(/\/designer\/public$/),
            expect.objectContaining({ method: 'POST' })
        );

        // Automatically syncs returned id (#99) into galleryDraft so follow-up tweaks update cleanly
        await waitFor(() => expect(store.getState().runtime.galleryDraft.id).toBe(99));

        // Clicking back to Edit switches activePage while preserving galleryDraft (#99 + name)
        await userEvent.click(screen.getByTestId('publish-back-to-edit-btn'));
        expect(store.getState().runtime.activePage).toBe('edit');
        expect(store.getState().runtime.galleryDraft).toMatchObject({
            id: 99,
            name: { en: 'Metro Interchange' },
        });

        // Submitting again in update mode sends PATCH /designer/public/99
        fetchMock.mockResolvedValueOnce({
            status: 200,
            statusText: 'OK',
            json: async () => ({ id: 99 }),
        });
        await userEvent.click(screen.getByTestId('gallery-submit-btn'));
        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
        expect(fetchMock).toHaveBeenLastCalledWith(
            expect.stringMatching(/\/designer\/public\/99$/),
            expect.objectContaining({ method: 'PATCH' })
        );
    });

    it('loads an existing Gallery work into Designer canvas for seamless editing and updating', async () => {
        const remoteParam = {
            ...defaultParam,
            label: 'Remote Station',
            type: 'Station' as const,
            svgs: [sampleCircle],
        };
        const fetchMock = vi.fn().mockResolvedValueOnce({
            status: 200,
            statusText: 'OK',
            json: async () => ({
                id: 42,
                name: JSON.stringify({ en: 'Remote Station', 'zh-Hans': '远程车站' }),
                desc: JSON.stringify({ en: 'Imported from gallery' }),
                type: 'Station',
                data: JSON.stringify(remoteParam),
            }),
        });
        vi.stubGlobal('fetch', fetchMock);

        const store = createTestStore();
        store.dispatch(setLogin({ name: 'Tester', email: 't@example.com', token: 'tok-abc', refreshToken: 'ref' }));

        render(
            <ChakraProvider>
                <PublishWorkspace />
            </ChakraProvider>,
            { store }
        );

        await userEvent.click(screen.getByTestId('gallery-mode-update'));
        const idInput = screen.getByTestId('gallery-target-id-input');
        await userEvent.clear(idInput);
        await userEvent.type(idInput, '42');

        await userEvent.click(screen.getByTestId('gallery-load-existing-btn'));
        await waitFor(() => expect(store.getState().param.label).toBe('Remote Station'));
        expect(store.getState().param.svgs).toHaveLength(1);
        expect(store.getState().runtime.galleryDraft).toEqual({
            id: 42,
            name: { en: 'Remote Station', 'zh-Hans': '远程车站' },
            desc: { en: 'Imported from gallery' },
        });
    });

    it('renders simplified RMP app-clip import view without gallery upload controls and posts directly via BroadcastChannel', async () => {
        const posted: Array<{ channel: string; message: unknown }> = [];
        class MockBroadcastChannel {
            name: string;
            constructor(name: string) {
                this.name = name;
            }
            postMessage(message: unknown) {
                posted.push({ channel: this.name, message });
            }
            close() {}
        }
        vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);

        const originalHref = window.location.href;
        window.history.replaceState({}, '', '/rmp-designer/?requestId=req_clip_42#/export');

        try {
            const store = createTestStore();
            store.dispatch(setParam({ ...defaultParam, label: 'Clip Master', svgs: [sampleCircle] }));

            render(
                <ChakraProvider>
                    <PublishWorkspace mode="rmp-import" />
                </ChakraProvider>,
                { store }
            );

            expect(screen.queryByTestId('gallery-publish-card')).not.toBeInTheDocument();
            expect(screen.queryByTestId('publish-back-to-edit-btn')).not.toBeInTheDocument();
            expect(screen.queryByTestId('gallery-submit-btn')).not.toBeInTheDocument();

            const importBtn = screen.getByTestId('rmp-app-clip-import-btn');
            expect(importBtn).toBeEnabled();
            await userEvent.click(importBtn);

            expect(posted).toHaveLength(1);
            expect(posted[0].channel).toBe('RMP_MASTER_CHANNEL');
            expect(posted[0].message).toMatchObject({
                event: 'MASTER_POST',
                requestId: 'req_clip_42',
            });
            const payload = JSON.parse((posted[0].message as { data: string }).data);
            expect(payload.label).toBe('Clip Master');
            expect(payload.svgs).toHaveLength(1);
        } finally {
            window.history.replaceState({}, '', originalHref);
        }
    });
});
