import React from 'react';
import useEvent from 'react-use-event-hook';
import { useRootDispatch } from '../../redux';
import { setSvgs } from '../../redux/param/param-slice';
import { backupParam, setActive } from '../../redux/runtime/runtime-slice';
import type { Components } from '../../constants/components';
import type { Id, Param, RuntimeMode } from '../../constants/constants';
import { pointerPosToSVGCoord } from '../../util/helper';
import { collectSnapTargetBoxes, type SnapGuide } from '../../util/smart-snap';
import {
    buildManipulatorTarget,
    computeManipulatorDragUpdate,
    getManipulatorScaleMetrics,
    type ManipulatorHandleKind,
    type ManipulatorTarget,
} from './shape-manipulator-controller';

interface UseShapeManipulatorOptions {
    param: Param;
    components: Components[];
    selected: Set<Id>;
    mode: RuntimeMode;
    svgViewBoxZoom: number;
    svgViewBoxMin: { x: number; y: number };
    getViewport?: () => { x: number; y: number; zoom: number };
    snapEnabled: boolean;
    measureDomBox?: (id: Id) => { x: number; y: number; width: number; height: number } | undefined;
    onSnapGuidesChange?: (guides: SnapGuide[]) => void;
}

interface ActiveHandleDrag {
    handle: ManipulatorHandleKind;
    startPointer: { x: number; y: number };
    startTarget: ManipulatorTarget;
    startParam: Param;
    snapTargets: ReturnType<typeof collectSnapTargetBoxes>;
}

export interface ShapeManipulatorHandlers {
    onHandlePointerDown: (handle: ManipulatorHandleKind, event: React.PointerEvent<SVGElement>) => void;
    onOverlayPointerMove: (event: React.PointerEvent<SVGElement>) => void;
    onOverlayPointerUp: (event: React.PointerEvent<SVGElement>) => void;
}

export const useShapeManipulator = (options: UseShapeManipulatorOptions) => {
    const {
        param,
        components,
        selected,
        mode,
        svgViewBoxZoom,
        svgViewBoxMin,
        getViewport,
        snapEnabled,
        measureDomBox,
        onSnapGuidesChange,
    } = options;
    const dispatch = useRootDispatch();
    const dragRef = React.useRef<ActiveHandleDrag>();
    const [activeHandle, setActiveHandle] = React.useState<ManipulatorHandleKind>();
    const [activeCallout, setActiveCallout] = React.useState<{ x: number; y: number; text: string }>();

    const target = React.useMemo(
        () => (mode === 'free' ? buildManipulatorTarget(param, selected, components, measureDomBox) : undefined),
        [components, measureDomBox, mode, param, selected]
    );

    const metrics = React.useMemo(() => getManipulatorScaleMetrics(svgViewBoxZoom), [svgViewBoxZoom]);

    const getSvgPointer = useEvent((event: React.PointerEvent<SVGElement>) => {
        const svg = event.currentTarget.ownerSVGElement ?? (event.currentTarget as unknown as SVGSVGElement);
        const bbox = svg.getBoundingClientRect();
        const vp = getViewport?.() ?? { x: svgViewBoxMin.x, y: svgViewBoxMin.y, zoom: svgViewBoxZoom };
        return pointerPosToSVGCoord(event.clientX - bbox.left, event.clientY - bbox.top, vp.zoom, {
            x: vp.x,
            y: vp.y,
        });
    });

    const handleHandlePointerDown = useEvent((handle: ManipulatorHandleKind, event: React.PointerEvent<SVGElement>) => {
        if (!target || event.button !== 0) return;
        event.stopPropagation();
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        const startPointer = getSvgPointer(event);
        const snapTargets = collectSnapTargetBoxes(param.svgs, new Set([target.elem.id]), components, measureDomBox);
        dispatch(backupParam(param));
        dispatch(setActive(target.elem.id));
        dragRef.current = {
            handle,
            startPointer,
            startTarget: target,
            startParam: param,
            snapTargets,
        };
        setActiveHandle(handle);
    });

    const handleOverlayPointerMove = useEvent((event: React.PointerEvent<SVGElement>) => {
        const drag = dragRef.current;
        if (!drag) return;
        event.stopPropagation();
        const pointer = getSvgPointer(event);
        const result = computeManipulatorDragUpdate({
            param: drag.startParam,
            target: target ?? drag.startTarget,
            handle: drag.handle,
            pointer,
            startPointer: drag.startPointer,
            startTarget: drag.startTarget,
            targets: drag.snapTargets,
            components,
            svgViewBoxZoom: getViewport?.().zoom ?? svgViewBoxZoom,
            snapEnabled,
            shiftKey: event.shiftKey,
            altKey: event.altKey,
        });
        if (!result) return;
        dispatch(setSvgs(result.svgs));
        onSnapGuidesChange?.(result.guides);
        setActiveCallout(result.callout);
    });

    const handleOverlayPointerUp = useEvent((event: React.PointerEvent<SVGElement>) => {
        if (!dragRef.current) return;
        event.stopPropagation();
        dragRef.current = undefined;
        setActiveHandle(undefined);
        setActiveCallout(undefined);
        onSnapGuidesChange?.([]);
        dispatch(setActive(undefined));
    });

    const handlers = React.useMemo<ShapeManipulatorHandlers>(
        () => ({
            onHandlePointerDown: handleHandlePointerDown,
            onOverlayPointerMove: handleOverlayPointerMove,
            onOverlayPointerUp: handleOverlayPointerUp,
        }),
        [handleHandlePointerDown, handleOverlayPointerMove, handleOverlayPointerUp]
    );

    return {
        target,
        metrics,
        activeHandle,
        activeCallout,
        handlers,
    };
};
