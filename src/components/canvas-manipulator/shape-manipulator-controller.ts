import { createLiteralAttrBinding, type AttrBinding } from '../../constants/attr-binding';
import i18n from '../../i18n/config';
import type { Components } from '../../constants/components';
import type { Id, Param, SvgsElem } from '../../constants/constants';
import { compileAttrRecord, evaluateSvgAttrs, legacyAttrToBinding } from '../../util/attr-binding';
import { isUserGroup } from '../../util/group-ops';
import { SMOOTH_PATH_DATA_ATTR } from '../../util/smooth-path';
import { updateSvgAtPath } from '../../util/svg-panel';
import { getScreenToSvgScale } from '../../util/helper';
import {
    getElemWorldBox,
    makeSnapBox,
    snapCoordinate,
    snapMatchingDimensions,
    snapRotationAngle,
    type SnapBox,
    type SnapGuide,
} from '../../util/smart-snap';

export type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export type ManipulatorHandleKind =
    | `resize-${ResizeDirection}`
    | 'rect-radius'
    | 'circle-radius-e'
    | 'circle-radius-w'
    | 'circle-radius-n'
    | 'circle-radius-s'
    | 'ellipse-rx'
    | 'ellipse-ry'
    | 'stroke-width'
    | 'rotate'
    | 'line-start'
    | 'line-end'
    | 'text-size'
    | 'pattern-scale';

export interface ManipulatorScaleMetrics {
    scale: number;
    handleRadius: number;
    squareSize: number;
    strokeWidth: number;
    guideStrokeWidth: number;
    dashArray: string;
    rotateStemLength: number;
    fontSize: number;
    badgePadX: number;
    badgePadY: number;
}

export interface LocatedSvgsElem {
    elem: SvgsElem;
    path: number[];
    parentOffset: { x: number; y: number };
}

export interface ManipulatorTarget {
    elem: SvgsElem;
    path: number[];
    parentOffset: { x: number; y: number };
    origin: { x: number; y: number };
    box: SnapBox;
    attrs: Record<string, any>;
    rotation: number;
    scale: number;
    strokeWidth: number;
    locks: {
        x: boolean;
        y: boolean;
        width: boolean;
        height: boolean;
        r: boolean;
        rx: boolean;
        ry: boolean;
        strokeWidth: boolean;
        transform: boolean;
        fontSize: boolean;
        lineStart: boolean;
        lineEnd: boolean;
    };
}

const toNum = (value: unknown, fallback = 0): number => {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
};

export const roundStep = (value: number, step = 0.5): number => {
    const rounded = Math.round(value / step) * step;
    return Number(rounded.toFixed(2));
};

export const getManipulatorScaleMetrics = (svgViewBoxZoom: number): ManipulatorScaleMetrics => {
    const scale = getScreenToSvgScale(svgViewBoxZoom);
    return {
        scale,
        handleRadius: 4.5 * scale,
        squareSize: 7.5 * scale,
        strokeWidth: 1.4 * scale,
        guideStrokeWidth: 1.2 * scale,
        dashArray: `${4 * scale} ${3 * scale}`,
        rotateStemLength: 20 * scale,
        fontSize: 11 * scale,
        badgePadX: 5 * scale,
        badgePadY: 3 * scale,
    };
};

export const isAttrLiteralEditable = (elem: SvgsElem, attrKey: string, components: Components[]): boolean => {
    const binding = elem.attrBindings?.[attrKey];
    if (binding) return binding.kind === 'literal';
    const legacy = elem.attrs[attrKey];
    if (legacy === undefined) return true;
    return legacyAttrToBinding(legacy, components).kind === 'literal';
};

export const parseTransformParts = (transform?: string): { rotate: number; scale: number } => {
    if (!transform) return { rotate: 0, scale: 1 };
    const rotMatch = transform.match(/rotate\(\s*([+-]?\d*\.?\d+)/);
    const scaleMatch = transform.match(/scale\(\s*([+-]?\d*\.?\d+)/);
    return {
        rotate: rotMatch ? toNum(rotMatch[1], 0) : 0,
        scale: scaleMatch ? Math.max(0.05, Math.abs(toNum(scaleMatch[1], 1))) : 1,
    };
};

export const upsertRotateInTransform = (
    transform: string | undefined,
    angle: number,
    cx?: number,
    cy?: number
): string => {
    const cleanAngle = roundStep(angle, 1);
    const rotateToken =
        cleanAngle === 0
            ? ''
            : cx !== undefined && cy !== undefined && (Math.abs(cx) > 0.01 || Math.abs(cy) > 0.01)
              ? `rotate(${cleanAngle}, ${roundStep(cx, 0.5)}, ${roundStep(cy, 0.5)})`
              : `rotate(${cleanAngle})`;
    const base = (transform ?? '').trim();
    const rotateRegex = /rotate\([^)]*\)/;
    if (rotateRegex.test(base)) {
        return base.replace(rotateRegex, rotateToken).replace(/\s+/g, ' ').trim();
    }
    return [base, rotateToken].filter(Boolean).join(' ').trim();
};

export const upsertScaleInTransform = (transform: string | undefined, nextScale: number): string => {
    const safeScale = Math.max(0.1, roundStep(nextScale, 0.05));
    const scaleToken = safeScale === 1 ? '' : `scale(${safeScale})`;
    const base = (transform ?? '').trim();
    const scaleRegex = /scale\([^)]*\)/;
    if (scaleRegex.test(base)) {
        return base.replace(scaleRegex, scaleToken).replace(/\s+/g, ' ').trim();
    }
    return [base, scaleToken].filter(Boolean).join(' ').trim();
};

export const locateSvgElemById = (
    svgs: SvgsElem[],
    targetId: Id,
    components: Components[],
    pathPrefix: number[] = [],
    parentOffset = { x: 0, y: 0 }
): LocatedSvgsElem | undefined => {
    for (let i = 0; i < svgs.length; i++) {
        const elem = svgs[i];
        const currentPath = [...pathPrefix, i];
        if (elem.id === targetId) {
            return { elem, path: currentPath, parentOffset };
        }
        if (elem.children && elem.children.length > 0 && !elem.isPattern) {
            const { attrs } = evaluateSvgAttrs(elem.attrs, elem.attrBindings, components);
            const nextOffset = {
                x: parentOffset.x + toNum(attrs.x, 0),
                y: parentOffset.y + toNum(attrs.y, 0),
            };
            const found = locateSvgElemById(elem.children, targetId, components, currentPath, nextOffset);
            if (found) return found;
        }
    }
    return undefined;
};

export const isHandledBySpecializedEditor = (elem: SvgsElem): boolean => {
    if (elem.isPattern) return false;
    if (elem.type === 'polygon') return true;
    if (
        elem.type === 'path' &&
        (SMOOTH_PATH_DATA_ATTR in elem.attrs || SMOOTH_PATH_DATA_ATTR in (elem.attrBindings ?? {}))
    ) {
        return true;
    }
    return false;
};

export const buildManipulatorTarget = (
    param: Param,
    selected: Set<Id>,
    components: Components[],
    measureDomBox?: (id: Id) => { x: number; y: number; width: number; height: number } | undefined
): ManipulatorTarget | undefined => {
    if (selected.size !== 1) return undefined;
    const [selectedId] = Array.from(selected);
    const located = locateSvgElemById(param.svgs, selectedId, components);
    if (!located || isHandledBySpecializedEditor(located.elem) || isUserGroup(located.elem)) return undefined;

    const { elem, path, parentOffset } = located;
    const { attrs } = evaluateSvgAttrs(elem.attrs, elem.attrBindings, components);
    const origin = {
        x: parentOffset.x + toNum(attrs.x, 0),
        y: parentOffset.y + toNum(attrs.y, 0),
    };
    const box = getElemWorldBox(elem, components, parentOffset, measureDomBox);
    const { rotate, scale } = parseTransformParts(typeof attrs.transform === 'string' ? attrs.transform : undefined);
    const strokeWidth = Math.max(0, toNum(attrs['stroke-width'], 0));

    return {
        elem,
        path,
        parentOffset,
        origin,
        box,
        attrs,
        rotation: rotate,
        scale,
        strokeWidth,
        locks: {
            x: !isAttrLiteralEditable(elem, 'x', components),
            y: !isAttrLiteralEditable(elem, 'y', components),
            width: !isAttrLiteralEditable(elem, 'width', components),
            height: !isAttrLiteralEditable(elem, 'height', components),
            r: !isAttrLiteralEditable(elem, 'r', components),
            rx: !isAttrLiteralEditable(elem, 'rx', components),
            ry: !isAttrLiteralEditable(elem, 'ry', components),
            strokeWidth: !isAttrLiteralEditable(elem, 'stroke-width', components),
            transform: !isAttrLiteralEditable(elem, 'transform', components),
            fontSize: !isAttrLiteralEditable(elem, 'font-size', components),
            lineStart: !isAttrLiteralEditable(elem, 'x1', components) || !isAttrLiteralEditable(elem, 'y1', components),
            lineEnd: !isAttrLiteralEditable(elem, 'x2', components) || !isAttrLiteralEditable(elem, 'y2', components),
        },
    };
};

const applyLiteralUpdates = (
    svgs: SvgsElem[],
    path: number[],
    updates: Record<string, string | number>,
    components: Components[]
): SvgsElem[] =>
    updateSvgAtPath(svgs, path, elem => {
        const nextBindings: Record<string, AttrBinding> = { ...(elem.attrBindings ?? {}) };
        Object.entries(updates).forEach(([key, value]) => {
            nextBindings[key] = createLiteralAttrBinding(value);
        });
        return {
            ...elem,
            attrBindings: nextBindings,
            attrs: compileAttrRecord(elem.attrs, nextBindings, components),
        };
    });

export interface HandleUpdateResult {
    svgs: SvgsElem[];
    guides: SnapGuide[];
    callout?: { x: number; y: number; text: string };
}

export const computeManipulatorDragUpdate = (options: {
    param: Param;
    target: ManipulatorTarget;
    handle: ManipulatorHandleKind;
    pointer: { x: number; y: number };
    startPointer: { x: number; y: number };
    startTarget: ManipulatorTarget;
    targets: SnapBox[];
    components: Components[];
    svgViewBoxZoom: number;
    snapEnabled: boolean;
    shiftKey: boolean;
    altKey: boolean;
}): HandleUpdateResult | undefined => {
    const {
        param,
        handle,
        pointer,
        startPointer,
        startTarget,
        targets,
        components,
        svgViewBoxZoom,
        snapEnabled,
        shiftKey,
        altKey,
    } = options;
    const { elem, path, parentOffset, locks, box: startBox } = startTarget;
    const step = shiftKey ? 0.1 : 0.5;
    const scale = getScreenToSvgScale(svgViewBoxZoom);

    // 1. Rect 8-way resize
    if (handle.startsWith('resize-') && elem.type === 'rect') {
        const dir = handle.slice(7) as ResizeDirection;
        const movingLeft = dir.includes('w');
        const movingRight = dir.includes('e');
        const movingTop = dir.includes('n');
        const movingBottom = dir.includes('s');

        if ((movingLeft && (locks.x || locks.width)) || (movingRight && locks.width)) return undefined;
        if ((movingTop && (locks.y || locks.height)) || (movingBottom && locks.height)) return undefined;

        let left = startBox.left;
        let right = startBox.right;
        let top = startBox.top;
        let bottom = startBox.bottom;
        const guides: SnapGuide[] = [];

        if (movingLeft) {
            const snapped = snapCoordinate({
                value: pointer.x,
                axis: 'x',
                crossStart: top,
                crossEnd: bottom,
                targets,
                svgViewBoxZoom,
                enabled: snapEnabled,
                bypass: altKey,
            });
            left = Math.min(right - 1, snapped.value);
            guides.push(...snapped.guides);
        }
        if (movingRight) {
            const snapped = snapCoordinate({
                value: pointer.x,
                axis: 'x',
                crossStart: top,
                crossEnd: bottom,
                targets,
                svgViewBoxZoom,
                enabled: snapEnabled,
                bypass: altKey,
            });
            right = Math.max(left + 1, snapped.value);
            guides.push(...snapped.guides);
        }
        if (movingTop) {
            const snapped = snapCoordinate({
                value: pointer.y,
                axis: 'y',
                crossStart: left,
                crossEnd: right,
                targets,
                svgViewBoxZoom,
                enabled: snapEnabled,
                bypass: altKey,
            });
            top = Math.min(bottom - 1, snapped.value);
            guides.push(...snapped.guides);
        }
        if (movingBottom) {
            const snapped = snapCoordinate({
                value: pointer.y,
                axis: 'y',
                crossStart: left,
                crossEnd: right,
                targets,
                svgViewBoxZoom,
                enabled: snapEnabled,
                bypass: altKey,
            });
            bottom = Math.max(top + 1, snapped.value);
            guides.push(...snapped.guides);
        }

        // Equal width / equal height matching when edge did not snap directly
        const candidateBox = makeSnapBox(left, top, right - left, bottom - top);
        const dimSnap = snapMatchingDimensions({
            box: candidateBox,
            targets,
            svgViewBoxZoom,
            enabled: snapEnabled && guides.length === 0,
            bypass: altKey,
            matchWidth: movingLeft || movingRight,
            matchHeight: movingTop || movingBottom,
        });
        if (dimSnap.snappedWidth) {
            if (movingLeft) left = right - dimSnap.width;
            else right = left + dimSnap.width;
        }
        if (dimSnap.snappedHeight) {
            if (movingTop) top = bottom - dimSnap.height;
            else bottom = top + dimSnap.height;
        }
        guides.push(...dimSnap.guides);

        let width = Math.max(1, roundStep(right - left, step));
        let height = Math.max(1, roundStep(bottom - top, step));

        if (shiftKey && (movingLeft || movingRight) && (movingTop || movingBottom)) {
            const side = Math.max(width, height);
            if (movingLeft) left = right - side;
            if (movingTop) top = bottom - side;
            width = side;
            height = side;
        }

        const updates: Record<string, number> = { width, height };
        if (movingLeft) updates.x = roundStep(left - parentOffset.x, step);
        if (movingTop) updates.y = roundStep(top - parentOffset.y, step);

        return {
            svgs: applyLiteralUpdates(param.svgs, path, updates, components),
            guides,
            callout: { x: left + width / 2, y: top - 14 * scale, text: `${width} × ${height}` },
        };
    }

    // 2. Rect corner radius handle
    if (handle === 'rect-radius' && elem.type === 'rect') {
        if (locks.rx && locks.ry) return undefined;
        const maxR = Math.min(startBox.width, startBox.height) / 2;
        const rawRx = Math.max(0, Math.min(maxR, pointer.x - startBox.left));
        const rawRy = Math.max(0, Math.min(maxR, pointer.y - startBox.top));
        const uniform = roundStep(Math.max(rawRx, rawRy), step);
        const rx = altKey ? roundStep(rawRx, step) : uniform;
        const ry = altKey ? roundStep(rawRy, step) : uniform;
        const updates: Record<string, number> = {};
        if (!locks.rx) updates.rx = rx;
        if (!locks.ry) updates.ry = ry;
        return {
            svgs: applyLiteralUpdates(param.svgs, path, updates, components),
            guides: [],
            callout: { x: startBox.left + rx, y: startBox.top - 14 * scale, text: `R ${rx}` },
        };
    }

    // 3. Circle radius handles
    if (handle.startsWith('circle-radius-') && elem.type === 'circle') {
        if (locks.r) return undefined;
        const cx = startBox.centerX;
        const cy = startBox.centerY;
        const rawR = Math.max(0.5, Math.hypot(pointer.x - cx, pointer.y - cy));
        let nextR = roundStep(rawR, step);
        const guides: SnapGuide[] = [];

        // Snap diameter to matching target width/height
        const dimSnap = snapMatchingDimensions({
            box: makeSnapBox(cx - nextR, cy - nextR, nextR * 2, nextR * 2),
            targets,
            svgViewBoxZoom,
            enabled: snapEnabled,
            bypass: altKey,
            matchWidth: true,
            matchHeight: false,
        });
        if (dimSnap.snappedWidth) {
            nextR = roundStep(dimSnap.width / 2, 0.5);
            guides.push(...dimSnap.guides);
        }

        return {
            svgs: applyLiteralUpdates(param.svgs, path, { r: nextR }, components),
            guides,
            callout: { x: cx + nextR / 2, y: cy - 14 * scale, text: `R ${nextR}` },
        };
    }

    // 4. Ellipse rx / ry
    if ((handle === 'ellipse-rx' || handle === 'ellipse-ry') && elem.type === 'ellipse') {
        const cx = startBox.centerX;
        const cy = startBox.centerY;
        if (handle === 'ellipse-rx') {
            if (locks.rx) return undefined;
            const rx = Math.max(0.5, roundStep(Math.abs(pointer.x - cx), step));
            return {
                svgs: applyLiteralUpdates(param.svgs, path, { rx }, components),
                guides: [],
                callout: { x: cx + rx / 2, y: cy - 14 * scale, text: `RX ${rx}` },
            };
        } else {
            if (locks.ry) return undefined;
            const ry = Math.max(0.5, roundStep(Math.abs(pointer.y - cy), step));
            return {
                svgs: applyLiteralUpdates(param.svgs, path, { ry }, components),
                guides: [],
                callout: { x: cx + 18 * scale, y: cy + ry / 2, text: `RY ${ry}` },
            };
        }
    }

    // 5. Stroke-width handle (rect & circle)
    if (handle === 'stroke-width') {
        if (locks.strokeWidth) return undefined;
        const baseEdge = elem.type === 'circle' ? startBox.centerY + startBox.height / 2 : startBox.bottom;
        const rawStroke = Math.max(0, (pointer.y - baseEdge) * 0.5);
        const nextStroke = roundStep(rawStroke, shiftKey ? 0.1 : 0.5);
        const updates: Record<string, string | number> = { 'stroke-width': nextStroke };
        const currentStroke = String(startTarget.attrs.stroke ?? 'none');
        if (nextStroke > 0 && (currentStroke === 'none' || currentStroke === '')) {
            updates.stroke = '#000000';
        }
        return {
            svgs: applyLiteralUpdates(param.svgs, path, updates, components),
            guides: [],
            callout: {
                x: startBox.centerX,
                y: pointer.y + 18 * scale,
                text: i18n.t('canvas.callout.strokeWidth', { value: nextStroke }),
            },
        };
    }

    // 6. Rotation handle
    if (handle === 'rotate') {
        if (locks.transform) return undefined;
        const cx = startBox.centerX;
        const cy = startBox.centerY;
        const rawAngle = (Math.atan2(pointer.y - cy, pointer.x - cx) * 180) / Math.PI + 90;
        const { angle } = snapRotationAngle(rawAngle, {
            enabled: snapEnabled,
            shiftKey,
            bypass: altKey,
        });
        const localCx = cx - startTarget.origin.x;
        const localCy = cy - startTarget.origin.y;
        const currentTransform = typeof startTarget.attrs.transform === 'string' ? startTarget.attrs.transform : '';
        const nextTransform = upsertRotateInTransform(currentTransform, angle, localCx, localCy);
        return {
            svgs: applyLiteralUpdates(param.svgs, path, { transform: nextTransform }, components),
            guides: [],
            callout: { x: cx, y: startBox.top - 28 * scale, text: `${angle}°` },
        };
    }

    // 7. Line start / end
    if ((handle === 'line-start' || handle === 'line-end') && elem.type === 'line') {
        const isStart = handle === 'line-start';
        if ((isStart && locks.lineStart) || (!isStart && locks.lineEnd)) return undefined;
        const localX = roundStep(pointer.x - startTarget.origin.x, step);
        const localY = roundStep(pointer.y - startTarget.origin.y, step);
        const updates: Record<string, number> = isStart ? { x1: localX, y1: localY } : { x2: localX, y2: localY };
        return {
            svgs: applyLiteralUpdates(param.svgs, path, updates, components),
            guides: [],
            callout: { x: pointer.x, y: pointer.y - 16 * scale, text: `${localX}, ${localY}` },
        };
    }

    // 8. Text font-size handle
    if (handle === 'text-size' && elem.type === 'text') {
        if (locks.fontSize) return undefined;
        const startSize = Math.max(4, toNum(startTarget.attrs['font-size'], 12));
        const delta = pointer.y - startPointer.y + (pointer.x - startPointer.x) * 0.5;
        const nextSize = Math.max(4, roundStep(startSize + delta * 0.4, 0.5));
        return {
            svgs: applyLiteralUpdates(param.svgs, path, { 'font-size': nextSize }, components),
            guides: [],
            callout: { x: startBox.right + 18 * scale, y: startBox.bottom, text: `Aa ${nextSize}` },
        };
    }

    // 9. Pattern / group proportional scale handle
    if (handle === 'pattern-scale') {
        if (locks.transform) return undefined;
        const cx = startBox.centerX;
        const cy = startBox.centerY;
        const startDist = Math.max(2, Math.hypot(startPointer.x - cx, startPointer.y - cy));
        const curDist = Math.max(1, Math.hypot(pointer.x - cx, pointer.y - cy));
        const nextScale = Math.max(0.1, roundStep(startTarget.scale * (curDist / startDist), 0.05));
        const currentTransform = typeof startTarget.attrs.transform === 'string' ? startTarget.attrs.transform : '';
        const nextTransform = upsertScaleInTransform(currentTransform, nextScale);
        return {
            svgs: applyLiteralUpdates(param.svgs, path, { transform: nextTransform }, components),
            guides: [],
            callout: { x: startBox.centerX, y: startBox.top - 16 * scale, text: `${Math.round(nextScale * 100)}%` },
        };
    }

    return undefined;
};
