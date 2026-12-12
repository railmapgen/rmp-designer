import { RmgErrorBoundary, RmgPage, RmgThemeProvider, RmgWindow } from '@railmapgen/rmg-components';
import React from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Param } from '../constants/constants';
import { MetadataDetail } from '../constants/marketplace';
import { useRootDispatch, useRootSelector } from '../redux';
import { setLogin } from '../redux/app/app-slice';
import { setParam } from '../redux/param/param-slice';
import {
    clearSelected,
    closePaletteAppClip,
    onPaletteAppClipEmit,
    resetGalleryDraft,
    setActivePage,
    setGalleryDraft,
} from '../redux/runtime/runtime-slice';
import { loadFontCss } from '../util/fonts';
import { normalizeTranslationMap } from '../util/gallery-publish';
import { upgrade } from '../util/save';
import DesignerRoot from './designer-root';
import ExportRoot from './export-root';
import WindowHeader from './header/window-header';
import RmgPaletteAppClip from './panel/rmg-palette-app-clip';

const RMP_GALLERY_CHANNEL_NAME = 'RMP_GALLERY_CHANNEL';
const RMP_GALLERY_CHANNEL_OPEN_EVENT = 'OPEN_DESIGNER';
const RMP_GALLERY_CHANNEL_NEW_EVENT = 'NEW_DESIGNER';

const LegacyNewRouteBridge = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useRootDispatch();

    React.useEffect(() => {
        const hydrate = async () => {
            const state = location.state as { metadata?: MetadataDetail } | null;
            const meta = state?.metadata;
            if (meta) {
                if (meta.param) {
                    try {
                        const upgraded = JSON.parse(await upgrade(meta.param)) as Param;
                        dispatch(clearSelected());
                        dispatch(setParam({ ...upgraded, type: meta.type ?? upgraded.type }));
                    } catch {
                        // ignore invalid legacy param payload
                    }
                }
                dispatch(
                    setGalleryDraft({
                        id: Number.isFinite(Number(meta.id)) ? Number(meta.id) : -1,
                        name: normalizeTranslationMap(meta.name),
                        desc: normalizeTranslationMap(meta.desc),
                    })
                );
            }
            dispatch(setActivePage('publish'));
            navigate('/', { replace: true });
        };
        void hydrate();
    }, [dispatch, location.state, navigate]);

    return (
        <>
            <WindowHeader />
            <DesignerRoot />
        </>
    );
};

export default function AppRoot() {
    const navigate = useNavigate();
    const dispatch = useRootDispatch();
    const {
        paletteAppClip: { input },
    } = useRootSelector(state => state.runtime);

    React.useEffect(() => {
        const syncLogin = () => {
            try {
                const raw = localStorage.getItem('rmg-home__account');
                dispatch(setLogin(raw ? JSON.parse(raw) : undefined));
            } catch {
                dispatch(setLogin(undefined));
            }
        };
        syncLogin();
        const handleStorage = (e: StorageEvent) => {
            if (e.key === 'rmg-home__account') syncLogin();
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, [dispatch]);

    const handleOpenTemplate = React.useCallback(
        async (paramStr: string) => {
            const param = JSON.parse(await upgrade(paramStr)) as Param;
            dispatch(clearSelected());
            dispatch(setParam(param));
            dispatch(resetGalleryDraft());
            dispatch(setActivePage('edit'));
            navigate('/');
        },
        [dispatch, navigate]
    );

    const handleEditGalleryWork = React.useCallback(
        async (data: {
            id?: number | string;
            name?: unknown;
            desc?: unknown;
            data?: string;
            type?: 'MiscNode' | 'Station';
        }) => {
            if (data?.data) {
                try {
                    const param = JSON.parse(await upgrade(data.data)) as Param;
                    dispatch(clearSelected());
                    dispatch(setParam({ ...param, type: data.type ?? param.type }));
                } catch {
                    // keep current param if payload cannot be parsed
                }
            }
            const parsedId = Number(data?.id);
            dispatch(
                setGalleryDraft({
                    id: Number.isFinite(parsedId) && parsedId > 0 ? parsedId : -1,
                    name: normalizeTranslationMap(data?.name),
                    desc: normalizeTranslationMap(data?.desc),
                })
            );
            dispatch(setActivePage('publish'));
            navigate('/');
        },
        [dispatch, navigate]
    );

    React.useEffect(() => {
        const handleMessage = (e: MessageEvent) => {
            const { event, data } = (e.data ?? {}) as { event?: string; data?: any };
            if (event === RMP_GALLERY_CHANNEL_OPEN_EVENT && typeof data === 'string') {
                void handleOpenTemplate(data);
            } else if (event === RMP_GALLERY_CHANNEL_NEW_EVENT && data) {
                void handleEditGalleryWork(data);
            }
        };

        if (document.readyState === 'complete') {
            loadFontCss();
        } else {
            window.addEventListener('load', loadFontCss);
        }

        const channel =
            typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(RMP_GALLERY_CHANNEL_NAME) : undefined;
        channel?.addEventListener('message', handleMessage);

        return () => {
            channel?.removeEventListener('message', handleMessage);
            channel?.close();
            window.removeEventListener('load', loadFontCss);
        };
    }, [handleEditGalleryWork, handleOpenTemplate]);

    return (
        <RmgThemeProvider>
            <RmgWindow>
                <RmgPage>
                    <Routes>
                        <Route
                            path="/"
                            element={
                                <RmgErrorBoundary allowReset>
                                    <WindowHeader />
                                    <DesignerRoot />
                                </RmgErrorBoundary>
                            }
                        />
                        <Route
                            path="/new"
                            element={
                                <RmgErrorBoundary allowReset>
                                    <LegacyNewRouteBridge />
                                </RmgErrorBoundary>
                            }
                        />
                        <Route
                            path="/export"
                            element={
                                <RmgErrorBoundary>
                                    <ExportRoot />
                                </RmgErrorBoundary>
                            }
                        />
                    </Routes>

                    <RmgPaletteAppClip
                        isOpen={!!input}
                        onClose={() => dispatch(closePaletteAppClip())}
                        defaultTheme={input}
                        onSelect={nextTheme => dispatch(onPaletteAppClipEmit(nextTheme))}
                    />
                </RmgPage>
            </RmgWindow>
        </RmgThemeProvider>
    );
}
