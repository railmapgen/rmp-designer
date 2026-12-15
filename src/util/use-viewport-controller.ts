import React from 'react';
import { useRootDispatch, useRootStore } from '../redux';
import { setSvgViewport } from '../redux/runtime/runtime-slice';

export interface LiveViewport {
    x: number;
    y: number;
    zoom: number;
}

interface Point {
    x: number;
    y: number;
}

interface UseViewportControllerOptions {
    viewport: LiveViewport;
}

interface DragState {
    isDragging: boolean;
    start: Point;
    latestPointer: Point;
    initialMin: Point;
    zoom: number;
}

interface ViewportFrameState {
    viewport: LiveViewport;
    rafId: number | null;
    timeoutId: number | null;
}

export const MIN_VIEWBOX_ZOOM = 5;
export const MAX_VIEWBOX_ZOOM = 400;

/**
 * Computes the next SVG viewBox zoom value from a wheel or trackpad pinch event
 * using a gentle proportional exponential curve so both high-frequency trackpads
 * and notched mouse wheels stay smooth and controllable.
 */
export const computeNextWheelZoom = (currentZoom: number, deltaY: number, deltaMode = 0, isPinch = false): number => {
    if (!Number.isFinite(deltaY) || deltaY === 0) return currentZoom;

    const pixelDelta = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 100 : deltaY;
    const clampedDelta = Math.max(-120, Math.min(120, pixelDelta));
    const zoomIntensity = isPinch ? 0.0008 : 0.0006;
    const rawNext = currentZoom * Math.exp(clampedDelta * zoomIntensity);
    const clampedZoom = Math.max(MIN_VIEWBOX_ZOOM, Math.min(MAX_VIEWBOX_ZOOM, rawNext));
    return Math.round(clampedZoom * 1000) / 1000;
};

/**
 * Formats the world-space `<g>` transform equivalent to an SVG viewBox at `(x, y)` with `zoom`.
 */
export const formatViewportTransform = (viewport: LiveViewport): string => {
    const scale = 100 / viewport.zoom;
    const tx = -viewport.x * scale;
    const ty = -viewport.y * scale;
    return `translate(${tx}, ${ty}) scale(${scale})`;
};

/**
 * Centralizes the imperative pan/zoom hot path for the main SVG viewport,
 * mirroring Rail Map Painter's viewport controller.
 *
 * Intermediate pan and wheel-zoom frames update the inner `<g>` transform directly
 * at most once per animation frame without pushing transient state through Redux
 * or React reconciliation. Redux receives a single `setSvgViewport` commit once
 * the interaction settles.
 */
export const useViewportController = ({ viewport }: UseViewportControllerOptions) => {
    const dispatch = useRootDispatch();
    const store = useRootStore();

    const viewportRef = React.useRef<SVGGElement>(null);
    const svgRef = React.useRef<SVGSVGElement>(null);

    const viewportFrameRef = React.useRef<ViewportFrameState>({
        viewport,
        rafId: null,
        timeoutId: null,
    });

    const dragRef = React.useRef<DragState>({
        isDragging: false,
        start: { x: 0, y: 0 },
        latestPointer: { x: 0, y: 0 },
        initialMin: { x: 0, y: 0 },
        zoom: viewport.zoom,
    });

    const viewportGetLatest = React.useCallback((): LiveViewport => {
        return viewportFrameRef.current.viewport;
    }, []);

    const updateViewportTransform = React.useCallback((nextViewport: LiveViewport) => {
        viewportFrameRef.current.viewport = nextViewport;
        viewportRef.current?.setAttribute('transform', formatViewportTransform(nextViewport));
    }, []);

    const clearPreviewTimeout = React.useCallback(() => {
        if (viewportFrameRef.current.timeoutId !== null) {
            window.clearTimeout(viewportFrameRef.current.timeoutId);
            viewportFrameRef.current.timeoutId = null;
        }
    }, []);

    const clearViewportRaf = React.useCallback(() => {
        if (viewportFrameRef.current.rafId !== null) {
            window.cancelAnimationFrame(viewportFrameRef.current.rafId);
            viewportFrameRef.current.rafId = null;
        }
    }, []);

    const clearPendingWork = React.useCallback(() => {
        clearViewportRaf();
        clearPreviewTimeout();
    }, [clearPreviewTimeout, clearViewportRaf]);

    const rebaseDragSession = React.useCallback((nextViewport: LiveViewport) => {
        if (!dragRef.current.isDragging) return;

        dragRef.current.start = dragRef.current.latestPointer;
        dragRef.current.initialMin = { x: nextViewport.x, y: nextViewport.y };
        dragRef.current.zoom = nextViewport.zoom;
    }, []);

    React.useLayoutEffect(() => {
        clearPendingWork();
        rebaseDragSession(viewport);
        updateViewportTransform(viewport);
    }, [clearPendingWork, rebaseDragSession, updateViewportTransform, viewport.x, viewport.y, viewport.zoom]);

    React.useEffect(() => clearPendingWork, [clearPendingWork]);

    // Prevent browser page zoom on trackpad pinch / ctrl+wheel over the SVG canvas.
    React.useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;

        const preventBrowserZoom = (e: WheelEvent) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
            }
        };

        svg.addEventListener('wheel', preventBrowserZoom, { passive: false });
        return () => {
            svg.removeEventListener('wheel', preventBrowserZoom);
        };
    }, []);

    const scheduleViewportFrame = React.useCallback(
        (nextViewport: LiveViewport) => {
            viewportFrameRef.current.viewport = nextViewport;

            if (viewportFrameRef.current.rafId !== null) return;

            viewportFrameRef.current.rafId = window.requestAnimationFrame(() => {
                viewportFrameRef.current.rafId = null;
                updateViewportTransform(viewportFrameRef.current.viewport);
            });
        },
        [updateViewportTransform]
    );

    const calculateDraggedViewport = React.useCallback((): LiveViewport => {
        const { start, latestPointer, initialMin, zoom } = dragRef.current;
        const dx = latestPointer.x - start.x;
        const dy = latestPointer.y - start.y;

        return {
            x: initialMin.x - (dx * zoom) / 100,
            y: initialMin.y - (dy * zoom) / 100,
            zoom,
        };
    }, []);

    const viewportCommitNow = React.useCallback(
        (nextViewport?: LiveViewport) => {
            clearPendingWork();
            const target = nextViewport ?? viewportFrameRef.current.viewport;
            updateViewportTransform(target);

            const { svgViewBoxMin, svgViewBoxZoom } = store.getState().runtime;
            if (svgViewBoxZoom !== target.zoom || svgViewBoxMin.x !== target.x || svgViewBoxMin.y !== target.y) {
                dispatch(setSvgViewport({ zoom: target.zoom, min: { x: target.x, y: target.y } }));
            }
        },
        [clearPendingWork, dispatch, store, updateViewportTransform]
    );

    const panStart = React.useCallback(
        (pointer: Point) => {
            const currentViewport = viewportGetLatest();
            dragRef.current = {
                isDragging: true,
                start: pointer,
                latestPointer: pointer,
                initialMin: { x: currentViewport.x, y: currentViewport.y },
                zoom: currentViewport.zoom,
            };
            clearPendingWork();
        },
        [clearPendingWork, viewportGetLatest]
    );

    const panMove = React.useCallback(
        (pointer: Point): boolean => {
            if (!dragRef.current.isDragging) return false;

            dragRef.current.latestPointer = pointer;
            scheduleViewportFrame(calculateDraggedViewport());
            return true;
        },
        [calculateDraggedViewport, scheduleViewportFrame]
    );

    const panEnd = React.useCallback(
        (pointer?: Point): boolean => {
            if (!dragRef.current.isDragging) return false;

            if (pointer) {
                dragRef.current.latestPointer = pointer;
            }
            const nextViewport = calculateDraggedViewport();
            dragRef.current.isDragging = false;
            viewportCommitNow(nextViewport);
            return true;
        },
        [calculateDraggedViewport, viewportCommitNow]
    );

    const panCancel = React.useCallback((): boolean => {
        if (!dragRef.current.isDragging) return false;

        dragRef.current.isDragging = false;
        clearPendingWork();
        const { svgViewBoxMin, svgViewBoxZoom } = store.getState().runtime;
        updateViewportTransform({ x: svgViewBoxMin.x, y: svgViewBoxMin.y, zoom: svgViewBoxZoom });
        return true;
    }, [clearPendingWork, store, updateViewportTransform]);

    const viewportPreview = React.useCallback(
        (nextViewport: LiveViewport) => {
            rebaseDragSession(nextViewport);
            scheduleViewportFrame(nextViewport);
        },
        [rebaseDragSession, scheduleViewportFrame]
    );

    const viewportScheduleCommit = React.useCallback(
        (delayMs = 150) => {
            clearPreviewTimeout();
            viewportFrameRef.current.timeoutId = window.setTimeout(() => {
                viewportFrameRef.current.timeoutId = null;
                viewportCommitNow(viewportFrameRef.current.viewport);
            }, delayMs);
        },
        [clearPreviewTimeout, viewportCommitNow]
    );

    return {
        viewportRef,
        svgRef,
        viewportGetLatest,
        viewportPreview,
        viewportScheduleCommit,
        viewportCommitNow,
        panStart,
        panMove,
        panEnd,
        panCancel,
    };
};
