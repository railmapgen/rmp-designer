import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultParam } from '../../constants/constants';
import store, { runWithoutParamPersistence } from '../../redux';
import { setLabel } from '../../redux/param/param-slice';
import { buildGalleryReplaceUrl } from '../header/rmp-gallery-app-clip';
import { getMasterRequestIdFromLocation, postMasterParamToRmp } from './export';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgAppClip: ({ children }: { children?: unknown }) => children ?? null,
}));

class MockBroadcastChannel {
    static posted: { name: string; data: unknown }[] = [];
    name: string;

    constructor(name: string) {
        this.name = name;
    }

    postMessage(data: unknown) {
        MockBroadcastChannel.posted.push({ name: this.name, data });
    }

    close() {}
}

describe('rmp-designer master export and storage sync', () => {
    beforeEach(() => {
        MockBroadcastChannel.posted = [];
        vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
        window.localStorage.clear();
    });

    it('parses requestId from search or hash query', () => {
        expect(getMasterRequestIdFromLocation('https://example.com/rmp-designer/?requestId=req_1#/export')).toBe(
            'req_1'
        );
        expect(getMasterRequestIdFromLocation('https://example.com/rmp-designer/#/export?requestId=req_2')).toBe(
            'req_2'
        );
        expect(getMasterRequestIdFromLocation('https://example.com/rmp-designer/#/export')).toBeNull();
    });

    it('flushes persisted state and posts MASTER_POST with requestId', () => {
        store.dispatch(setLabel('Updated Designer Node'));
        postMasterParamToRmp({ ...defaultParam, label: 'Updated Designer Node' }, 'req_export');

        expect(window.localStorage.getItem('rmp-designer__param')).toContain('Updated Designer Node');
        expect(MockBroadcastChannel.posted).toHaveLength(1);
        expect(MockBroadcastChannel.posted[0].name).toBe('RMP_MASTER_CHANNEL');
        const payload = MockBroadcastChannel.posted[0].data as { event: string; data: string; requestId?: string };
        expect(payload.event).toBe('MASTER_POST');
        expect(payload.requestId).toBe('req_export');
        expect(JSON.parse(payload.data).label).toBe('Updated Designer Node');
    });

    it('hydrates store inside runWithoutParamPersistence without writing back to localStorage', () => {
        vi.useFakeTimers();
        const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

        runWithoutParamPersistence(() => {
            store.dispatch(setLabel('Hydrated From Storage'));
        });
        vi.advanceTimersByTime(500);

        expect(store.getState().param.label).toBe('Hydrated From Storage');
        expect(setItemSpy).not.toHaveBeenCalled();

        setItemSpy.mockRestore();
        vi.useRealTimers();
    });

    it('builds gallery replace URL with master=replace and requestId', () => {
        expect(buildGalleryReplaceUrl('req_gal')).toBe('/rmp-gallery/?tabId=user&master=replace&requestId=req_gal');
    });
});
