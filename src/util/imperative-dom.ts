import type { SnapGuide } from './smart-snap';

export interface DragDomTarget {
    el: Element;
    baseTransform: string | null;
    baseX: number;
    baseY: number;
    canMoveX: boolean;
    canMoveY: boolean;
    clampDelta?: (dx: number, dy: number) => { dx: number; dy: number };
}

const TRANSLATE_REGEX = /translate\(\s*([+-]?\d*\.?\d+(?:e[+-]?\d+)?)(?:[\s,]+([+-]?\d*\.?\d+(?:e[+-]?\d+)?))?\s*\)/i;

/**
 * Parses the `translate(x, y)` portion of an SVG `transform` attribute.
 */
export const parseTranslateTransform = (transform: string | null): { x: number; y: number } => {
    if (!transform) return { x: 0, y: 0 };
    const match = transform.match(TRANSLATE_REGEX);
    if (!match) return { x: 0, y: 0 };
    const x = Number.parseFloat(match[1]);
    const y = match[2] !== undefined ? Number.parseFloat(match[2]) : 0;
    return {
        x: Number.isFinite(x) ? x : 0,
        y: Number.isFinite(y) ? y : 0,
    };
};

/**
 * Imperatively offsets dragged `<g id="g_${id}">` wrappers and the selection overlay group
 * directly on the DOM to avoid React/Redux work on high-frequency pointermove events.
 */
export const applyDragDomOffset = (
    targets: DragDomTarget[],
    overlayGroup: SVGGElement | null,
    dx: number,
    dy: number,
    overlayAxes: { x: boolean; y: boolean }
) => {
    for (const target of targets) {
        const clamped = target.clampDelta ? target.clampDelta(dx, dy) : { dx, dy };
        const tx = target.baseX + (target.canMoveX ? clamped.dx : 0);
        const ty = target.baseY + (target.canMoveY ? clamped.dy : 0);
        target.el.setAttribute('transform', `translate(${tx}, ${ty})`);
    }
    if (overlayGroup && (overlayAxes.x || overlayAxes.y)) {
        const overlayDelta = targets.length === 1 && targets[0].clampDelta ? targets[0].clampDelta(dx, dy) : { dx, dy };
        const ox = overlayAxes.x ? overlayDelta.dx : 0;
        const oy = overlayAxes.y ? overlayDelta.dy : 0;
        overlayGroup.setAttribute('transform', `translate(${ox}, ${oy})`);
    }
};

/**
 * Restores dragged `<g>` wrappers and the overlay group to their pre-drag DOM state
 * right before committing to Redux (or cancelling the drag).
 */
export const restoreDragDomTransforms = (targets: DragDomTarget[], overlayGroup: SVGGElement | null) => {
    for (const target of targets) {
        if (target.baseTransform === null) {
            target.el.removeAttribute('transform');
        } else {
            target.el.setAttribute('transform', target.baseTransform);
        }
    }
    overlayGroup?.removeAttribute('transform');
};

/**
 * Structural equality for snap guide arrays so unchanged guides (especially empty -> empty)
 * do not trigger unnecessary React state updates during dragging.
 */
export const areSnapGuidesEqual = (a: SnapGuide[], b: SnapGuide[]): boolean => {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        const ga = a[i];
        const gb = b[i];
        if (ga.kind !== gb.kind || ga.axis !== gb.axis) return false;
        if (ga.kind === 'align' && gb.kind === 'align') {
            if (
                ga.position !== gb.position ||
                ga.from !== gb.from ||
                ga.to !== gb.to ||
                ga.isOrigin !== gb.isOrigin ||
                ga.label !== gb.label ||
                ga.markers.length !== gb.markers.length
            ) {
                return false;
            }
            for (let j = 0; j < ga.markers.length; j++) {
                if (ga.markers[j].x !== gb.markers[j].x || ga.markers[j].y !== gb.markers[j].y) return false;
            }
        } else if (ga.kind === 'spacing' && gb.kind === 'spacing') {
            if (ga.segments.length !== gb.segments.length) return false;
            for (let j = 0; j < ga.segments.length; j++) {
                const sa = ga.segments[j];
                const sb = gb.segments[j];
                if (sa.start !== sb.start || sa.end !== sb.end || sa.crossPos !== sb.crossPos || sa.gap !== sb.gap) {
                    return false;
                }
            }
        } else if (ga.kind === 'size-match' && gb.kind === 'size-match') {
            if (ga.size !== gb.size || ga.boxes.length !== gb.boxes.length) return false;
            for (let j = 0; j < ga.boxes.length; j++) {
                const ba = ga.boxes[j];
                const bb = gb.boxes[j];
                if (ba.start !== bb.start || ba.end !== bb.end || ba.crossPos !== bb.crossPos) return false;
            }
        }
    }
    return true;
};
