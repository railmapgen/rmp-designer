import React from 'react';
import { act } from '@testing-library/react';
import { render, createTestStore } from '../test-utils';
import { setSvgViewBoxMin, setSvgViewBoxZoom } from '../redux/runtime/runtime-slice';
import { computeNextWheelZoom, formatViewportTransform, useViewportController } from './use-viewport-controller';

describe('useViewportController', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('applies pan frames imperatively via rAF and commits once on panEnd', () => {
        const store = createTestStore();
        store.dispatch(setSvgViewBoxZoom(100));
        store.dispatch(setSvgViewBoxMin({ x: -100, y: -50 }));

        let api!: ReturnType<typeof useViewportController>;
        const Harness = () => {
            const state = store.getState().runtime;
            const [vp, setVp] = React.useState({
                x: state.svgViewBoxMin.x,
                y: state.svgViewBoxMin.y,
                zoom: state.svgViewBoxZoom,
            });
            React.useEffect(() => {
                return store.subscribe(() => {
                    const next = store.getState().runtime;
                    setVp({ x: next.svgViewBoxMin.x, y: next.svgViewBoxMin.y, zoom: next.svgViewBoxZoom });
                });
            }, []);
            api = useViewportController({ viewport: vp });
            return (
                <svg ref={api.svgRef}>
                    <g ref={api.viewportRef} data-testid="vp" />
                </svg>
            );
        };

        const dispatchSpy = vi.spyOn(store, 'dispatch');
        const { getByTestId } = render(<Harness />, { store });
        const vpEl = getByTestId('vp');
        expect(vpEl.getAttribute('transform')).toBe(formatViewportTransform({ x: -100, y: -50, zoom: 100 }));
        dispatchSpy.mockClear();

        act(() => {
            api.panStart({ x: 10, y: 20 });
            api.panMove({ x: 30, y: 50 });
            api.panMove({ x: 60, y: 70 });
        });

        // No Redux dispatch during panMove
        expect(dispatchSpy).not.toHaveBeenCalled();

        // Flush rAF -> DOM transform updates to latest pointer
        act(() => {
            vi.advanceTimersByTime(20);
        });
        expect(vpEl.getAttribute('transform')).toBe(formatViewportTransform({ x: -150, y: -100, zoom: 100 }));
        expect(dispatchSpy).not.toHaveBeenCalled();

        // Commit once on panEnd
        act(() => {
            api.panEnd();
        });
        expect(dispatchSpy).toHaveBeenCalledTimes(1);
        expect(store.getState().runtime.svgViewBoxMin).toEqual({ x: -150, y: -100 });
    });

    it('batches wheel previews and commits once after debounce, cancelling if external update arrives', () => {
        const store = createTestStore();
        store.dispatch(setSvgViewBoxZoom(100));
        store.dispatch(setSvgViewBoxMin({ x: 0, y: 0 }));

        let api!: ReturnType<typeof useViewportController>;
        const Harness = () => {
            const [vp, setVp] = React.useState({ x: 0, y: 0, zoom: 100 });
            React.useEffect(() => {
                return store.subscribe(() => {
                    const next = store.getState().runtime;
                    setVp({ x: next.svgViewBoxMin.x, y: next.svgViewBoxMin.y, zoom: next.svgViewBoxZoom });
                });
            }, []);
            api = useViewportController({ viewport: vp });
            return (
                <svg ref={api.svgRef}>
                    <g ref={api.viewportRef} data-testid="vp" />
                </svg>
            );
        };

        const { getByTestId } = render(<Harness />, { store });
        const vpEl = getByTestId('vp');

        act(() => {
            api.viewportPreview({ x: 10, y: 20, zoom: 90 });
            api.viewportScheduleCommit(150);
            api.viewportPreview({ x: 25, y: 35, zoom: 80 });
            api.viewportScheduleCommit(150);
        });

        // Still not committed to Redux yet
        expect(store.getState().runtime.svgViewBoxZoom).toBe(100);
        expect(api.viewportGetLatest()).toEqual({ x: 25, y: 35, zoom: 80 });

        // Advance past debounce
        act(() => {
            vi.advanceTimersByTime(160);
        });
        expect(store.getState().runtime.svgViewBoxZoom).toBe(80);
        expect(store.getState().runtime.svgViewBoxMin).toEqual({ x: 25, y: 35 });
        expect(vpEl.getAttribute('transform')).toBe(formatViewportTransform({ x: 25, y: 35, zoom: 80 }));

        // External Redux update cancels pending preview commit
        act(() => {
            api.viewportPreview({ x: 99, y: 99, zoom: 50 });
            api.viewportScheduleCommit(150);
            store.dispatch(setSvgViewBoxZoom(100));
            store.dispatch(setSvgViewBoxMin({ x: -10, y: -10 }));
        });
        act(() => {
            vi.advanceTimersByTime(200);
        });
        expect(store.getState().runtime.svgViewBoxZoom).toBe(100);
        expect(store.getState().runtime.svgViewBoxMin).toEqual({ x: -10, y: -10 });
    });

    it('scales wheel zoom gently and proportionally for both trackpad and mouse wheel deltas', () => {
        // Fine trackpad tick moves smoothly by a small fraction rather than jumping by a fixed integer step
        const fineTrackpadZoom = computeNextWheelZoom(20, -4, 0, false);
        expect(fineTrackpadZoom).toBeLessThan(20);
        expect(fineTrackpadZoom).toBeGreaterThan(19.9);

        // Standard mouse notch zooms more gently than the previous 10%-20% fixed step
        const notchZoomIn = computeNextWheelZoom(100, -100, 0, false);
        expect(notchZoomIn).toBeLessThan(96);
        expect(notchZoomIn).toBeGreaterThan(92);

        // Bounds are respected
        expect(computeNextWheelZoom(5, -500, 0, false)).toBe(5);
        expect(computeNextWheelZoom(400, 500, 0, false)).toBe(400);
    });
});
