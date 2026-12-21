import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { DesignerPage, Id, Param, RuntimeActive, RuntimeMode, Theme } from '../../constants/constants';
import { createDefaultGalleryDraft, type GalleryPublishDraft } from '../../util/gallery-publish';

export interface PreviewLinesState {
    horizontal: boolean;
    vertical: boolean;
    diag45: boolean;
    diag135: boolean;
}

export const DEFAULT_SVG_VIEWBOX_ZOOM = 20;

/**
 * RuntimeState contains all the data that do not require any persistence.
 * All of them can be initiated with default value.
 */
interface RuntimeState {
    activePage: DesignerPage;
    selected: Set<Id>;
    hoveredId?: Id;
    snapEnabled: boolean;
    previewLines: PreviewLinesState;
    galleryDraft: GalleryPublishDraft;
    active: RuntimeActive;
    mode: RuntimeMode;
    svgViewBoxZoom: number;
    svgViewBoxMin: {
        x: number;
        y: number;
    };
    svgCursorPosition?: {
        x: number;
        y: number;
    };
    paletteAppClip: {
        input: Theme | undefined;
        output: Theme | undefined;
        requestId: string | undefined;
        outputRequestId: string | undefined;
    };
    globalAlerts: Map<string, string>;
    history: Param[];
    undo_history: Param[];
}

const initialState: RuntimeState = {
    activePage: 'edit',
    selected: new Set<Id>(),
    hoveredId: undefined,
    snapEnabled: true,
    previewLines: {
        horizontal: false,
        vertical: false,
        diag45: false,
        diag135: false,
    },
    galleryDraft: createDefaultGalleryDraft(),
    active: undefined,
    mode: 'free',
    svgViewBoxZoom: DEFAULT_SVG_VIEWBOX_ZOOM,
    svgViewBoxMin: {
        x: -100,
        y: -80,
    },
    svgCursorPosition: undefined,
    paletteAppClip: {
        input: undefined,
        output: undefined,
        requestId: undefined,
        outputRequestId: undefined,
    },
    globalAlerts: new Map<string, string>(),
    history: [],
    undo_history: [],
};

const runtimeSlice = createSlice({
    name: 'runtime',
    initialState,
    reducers: {
        setActivePage: (state, action: PayloadAction<DesignerPage>) => {
            state.activePage = action.payload;
        },
        setHoveredId: (state, action: PayloadAction<Id | undefined>) => {
            state.hoveredId = action.payload;
        },
        setSnapEnabled: (state, action: PayloadAction<boolean>) => {
            state.snapEnabled = action.payload;
        },
        togglePreviewLine: (state, action: PayloadAction<keyof PreviewLinesState>) => {
            state.previewLines[action.payload] = !state.previewLines[action.payload];
        },
        setPreviewLines: (state, action: PayloadAction<Partial<PreviewLinesState>>) => {
            state.previewLines = { ...state.previewLines, ...action.payload };
        },
        setGalleryDraft: (state, action: PayloadAction<Partial<GalleryPublishDraft>>) => {
            state.galleryDraft = { ...state.galleryDraft, ...action.payload };
        },
        resetGalleryDraft: state => {
            state.galleryDraft = createDefaultGalleryDraft();
        },
        setSelected: (state, action: PayloadAction<Set<Id>>) => {
            state.selected = action.payload;
        },
        addSelected: (state, action: PayloadAction<Id>) => {
            state.selected.add(action.payload);
        },
        removeSelected: (state, action: PayloadAction<Id>) => {
            state.selected.delete(action.payload);
        },
        clearSelected: state => {
            state.selected = new Set<Id>();
        },
        setActive: (state, action: PayloadAction<Id | 'background' | undefined>) => {
            state.active = action.payload;
        },
        setMode: (state, action: PayloadAction<RuntimeMode>) => {
            state.mode = action.payload;
        },
        openPaletteAppClip: (state, action: PayloadAction<Theme | { theme: Theme; requestId?: string }>) => {
            if (Array.isArray(action.payload)) {
                state.paletteAppClip.input = action.payload;
                state.paletteAppClip.requestId = undefined;
            } else {
                state.paletteAppClip.input = action.payload.theme;
                state.paletteAppClip.requestId = action.payload.requestId;
            }
            state.paletteAppClip.output = undefined;
            state.paletteAppClip.outputRequestId = undefined;
        },
        closePaletteAppClip: state => {
            state.paletteAppClip.input = undefined;
            state.paletteAppClip.requestId = undefined;
        },
        onPaletteAppClipEmit: (state, action: PayloadAction<Theme>) => {
            state.paletteAppClip.output = action.payload;
            state.paletteAppClip.outputRequestId = state.paletteAppClip.requestId;
            state.paletteAppClip.input = undefined;
            state.paletteAppClip.requestId = undefined;
        },
        clearPaletteAppClipOutput: state => {
            state.paletteAppClip.output = undefined;
            state.paletteAppClip.outputRequestId = undefined;
        },
        addGlobalAlert: (state, action: PayloadAction<{ id: string; str: string }>) => {
            state.globalAlerts.set(action.payload.id, action.payload.str);
        },
        removeGlobalAlert: (state, action: PayloadAction<string>) => {
            state.globalAlerts.has(action.payload) && state.globalAlerts.delete(action.payload);
        },
        removeGlobalAlertArray: (state, action: PayloadAction<string[] | Set<string>>) => {
            action.payload.forEach(s => {
                state.globalAlerts.has(s) && state.globalAlerts.delete(s);
            });
        },
        clearGlobalAlerts: state => {
            state.globalAlerts.clear();
        },
        setSvgViewBoxZoom: (state, action: PayloadAction<number>) => {
            state.svgViewBoxZoom = action.payload;
        },
        setSvgViewBoxMin: (state, action: PayloadAction<{ x: number; y: number }>) => {
            state.svgViewBoxMin = action.payload;
        },
        setSvgViewport: (state, action: PayloadAction<{ zoom: number; min: { x: number; y: number } }>) => {
            state.svgViewBoxZoom = action.payload.zoom;
            state.svgViewBoxMin = action.payload.min;
        },
        setSvgCursorPosition: (state, action: PayloadAction<{ x: number; y: number } | undefined>) => {
            state.svgCursorPosition = action.payload;
        },
        backupParam: (state, action: PayloadAction<Param>) => {
            state.history.push(action.payload);
            state.undo_history = [];
        },
        backupUndo: (state, action: PayloadAction<Param>) => {
            state.undo_history.push(action.payload);
        },
        backupRedo: state => {
            state.undo_history.pop();
        },
        backupRemove: state => {
            state.history.pop();
        },
    },
});

export const {
    setActivePage,
    setHoveredId,
    setSnapEnabled,
    togglePreviewLine,
    setPreviewLines,
    setGalleryDraft,
    resetGalleryDraft,
    setSelected,
    addSelected,
    removeSelected,
    clearSelected,
    setActive,
    setMode,
    openPaletteAppClip,
    closePaletteAppClip,
    onPaletteAppClipEmit,
    clearPaletteAppClipOutput,
    addGlobalAlert,
    removeGlobalAlert,
    removeGlobalAlertArray,
    clearGlobalAlerts,
    setSvgViewBoxZoom,
    setSvgViewBoxMin,
    setSvgViewport,
    setSvgCursorPosition,
    backupParam,
    backupUndo,
    backupRedo,
    backupRemove,
} = runtimeSlice.actions;

const runtimeReducer = runtimeSlice.reducer;
export default runtimeReducer;
