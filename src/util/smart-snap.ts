import type { Components } from '../constants/components';
import {
    getStationNameMultilineLayout,
    STATION_NAME_COMPOSITE_ID,
    STATION_NAME_LINE_HEIGHT_RATIO,
} from '../constants/composite-presets/station-name';
import type { Id, SvgsElem } from '../constants/constants';
import { evaluateSvgAttrs } from './attr-binding';
import { parsePolygonPoints } from './polygon-points';

export interface SnapBox {
    id?: Id;
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
    centerX: number;
    centerY: number;
}

export interface SnapAlignGuide {
    kind: 'align';
    axis: 'x' | 'y';
    /** Coordinate on `axis` */
    position: number;
    /** Span along the perpendicular axis */
    from: number;
    to: number;
    /** Marker cross coordinates along the guide */
    markers: Array<{ x: number; y: number }>;
    isOrigin: boolean;
    label?: string;
}

export interface SnapSpacingGuide {
    kind: 'spacing';
    axis: 'x' | 'y';
    /** Segments with identical gap */
    segments: Array<{
        start: number;
        end: number;
        crossPos: number;
        gap: number;
    }>;
}

export interface SnapSizeMatchGuide {
    kind: 'size-match';
    axis: 'x' | 'y';
    size: number;
    boxes: Array<{
        start: number;
        end: number;
        crossPos: number;
    }>;
}

export type SnapGuide = SnapAlignGuide | SnapSpacingGuide | SnapSizeMatchGuide;

export interface SnapMoveResult {
    dx: number;
    dy: number;
    snappedX: boolean;
    snappedY: boolean;
    guides: SnapGuide[];
}

export interface SnapEdgeResult {
    value: number;
    snapped: boolean;
    guides: SnapGuide[];
}

export interface SnapSizeResult {
    width: number;
    height: number;
    snappedWidth: boolean;
    snappedHeight: boolean;
    guides: SnapGuide[];
}

export const getSnapThreshold = (svgViewBoxZoom: number): number =>
    Math.min(12, Math.max(0.5, (6 * svgViewBoxZoom) / 100));

export const makeSnapBox = (left: number, top: number, width: number, height: number, id?: Id): SnapBox => {
    const safeW = Math.max(0, width);
    const safeH = Math.max(0, height);
    return {
        id,
        left,
        right: left + safeW,
        top,
        bottom: top + safeH,
        width: safeW,
        height: safeH,
        centerX: left + safeW / 2,
        centerY: top + safeH / 2,
    };
};

export const shiftSnapBox = (box: SnapBox, dx: number, dy: number): SnapBox =>
    makeSnapBox(box.left + dx, box.top + dy, box.width, box.height, box.id);

export const unionSnapBoxes = (boxes: SnapBox[]): SnapBox | undefined => {
    if (boxes.length === 0) return undefined;
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const b of boxes) {
        if (b.left < left) left = b.left;
        if (b.top < top) top = b.top;
        if (b.right > right) right = b.right;
        if (b.bottom > bottom) bottom = b.bottom;
    }
    return makeSnapBox(left, top, right - left, bottom - top);
};

const toNum = (v: unknown, fallback = 0): number => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
};

const parseTransformScale = (transform?: string): { sx: number; sy: number } => {
    if (!transform) return { sx: 1, sy: 1 };
    const match = transform.match(/scale\(\s*([+-]?\d*\.?\d+)(?:[\s,]+([+-]?\d*\.?\d+))?\s*\)/);
    if (!match) return { sx: 1, sy: 1 };
    const sx = Number(match[1]);
    const sy = match[2] !== undefined ? Number(match[2]) : sx;
    return {
        sx: Number.isFinite(sx) && sx !== 0 ? Math.abs(sx) : 1,
        sy: Number.isFinite(sy) && sy !== 0 ? Math.abs(sy) : 1,
    };
};

const estimateTextWidth = (content: string, fontSize: number): number => {
    let units = 0;
    for (const ch of content) {
        units += /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/.test(ch) ? 1 : 0.6;
    }
    return Math.max(fontSize * 0.6, units * fontSize);
};

/**
 * Estimates an element's world-space bounding box in SVG coordinates.
 * Uses DOM getBBox when provided via `measureDomBox`, falling back to analytical SVG geometry.
 */
export const getElemWorldBox = (
    elem: SvgsElem,
    components: Components[],
    parentOffset = { x: 0, y: 0 },
    measureDomBox?: (id: Id) => { x: number; y: number; width: number; height: number } | undefined,
    multilineGrow: 'up' | 'down' | 'bidirectional' = 'down'
): SnapBox => {
    const { attrs } = evaluateSvgAttrs(elem.attrs, elem.attrBindings, components);
    const ox = parentOffset.x + toNum(attrs.x, 0);
    const oy = parentOffset.y + toNum(attrs.y, 0);

    if (elem.type === 'rect') {
        const w = Math.max(0, toNum(attrs.width, 0));
        const h = Math.max(0, toNum(attrs.height, 0));
        return makeSnapBox(ox, oy, w, h, elem.id);
    }

    if (elem.type === 'circle') {
        const cx = ox + toNum(attrs.cx, 0);
        const cy = oy + toNum(attrs.cy, 0);
        const r = Math.max(0, toNum(attrs.r, 0));
        return makeSnapBox(cx - r, cy - r, r * 2, r * 2, elem.id);
    }

    if (elem.type === 'ellipse') {
        const cx = ox + toNum(attrs.cx, 0);
        const cy = oy + toNum(attrs.cy, 0);
        const rx = Math.max(0, toNum(attrs.rx, 0));
        const ry = Math.max(0, toNum(attrs.ry, 0));
        return makeSnapBox(cx - rx, cy - ry, rx * 2, ry * 2, elem.id);
    }

    if (elem.type === 'line') {
        const x1 = ox + toNum(attrs.x1, 0);
        const y1 = oy + toNum(attrs.y1, 0);
        const x2 = ox + toNum(attrs.x2, 0);
        const y2 = oy + toNum(attrs.y2, 0);
        return makeSnapBox(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1), elem.id);
    }

    if (elem.type === 'polygon' || elem.type === 'polyline') {
        const points = parsePolygonPoints(typeof attrs.points === 'string' ? attrs.points : '');
        if (points && points.length > 0) {
            const xs = points.map(p => ox + p.x);
            const ys = points.map(p => oy + p.y);
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const minY = Math.min(...ys);
            const maxY = Math.max(...ys);
            return makeSnapBox(minX, minY, maxX - minX, maxY - minY, elem.id);
        }
    }

    if (elem.children && elem.children.length > 0 && !elem.isPattern) {
        const stationNameLayout =
            elem.compositePresetId === STATION_NAME_COMPOSITE_ID
                ? getStationNameMultilineLayout(elem, components)
                : undefined;
        const childBoxes = elem.children.map((child, idx) => {
            const extraY = stationNameLayout ? stationNameLayout.groupDy : 0;
            const childGrow = stationNameLayout
                ? idx === 0
                    ? stationNameLayout.chGrow
                    : stationNameLayout.enGrow
                : 'down';
            return getElemWorldBox(child, components, { x: ox, y: oy + extraY }, measureDomBox, childGrow);
        });
        const union = unionSnapBoxes(childBoxes);
        if (union) return { ...union, id: elem.id };
    }

    const domBox = measureDomBox?.(elem.id);
    if (domBox && Number.isFinite(domBox.width) && Number.isFinite(domBox.height)) {
        const { sx, sy } = parseTransformScale(typeof attrs.transform === 'string' ? attrs.transform : undefined);
        return makeSnapBox(ox + domBox.x * sx, oy + domBox.y * sy, domBox.width * sx, domBox.height * sy, elem.id);
    }

    if (elem.type === 'text') {
        const fontSize = Math.max(1, toNum(attrs['font-size'], 12));
        const content = String(attrs._rmp_children_text ?? 'text');
        const lines = content.split(/\r?\n/);
        const estWidth = Math.max(...lines.map(line => estimateTextWidth(line, fontSize)));
        const lineHeight = fontSize * STATION_NAME_LINE_HEIGHT_RATIO;
        const extraH = (lines.length - 1) * lineHeight;
        const totalHeight = extraH + fontSize * 1.1;
        const anchor = String(attrs['text-anchor'] ?? 'start');
        const baseline = String(attrs['dominant-baseline'] ?? 'auto');
        const left = anchor === 'middle' ? ox - estWidth / 2 : anchor === 'end' ? ox - estWidth : ox;
        const baseTop = baseline === 'central' || baseline === 'middle' ? oy - fontSize * 0.55 : oy - fontSize * 0.85;
        const top =
            multilineGrow === 'up'
                ? baseTop - extraH
                : multilineGrow === 'bidirectional'
                  ? baseTop - extraH / 2
                  : baseTop;
        return makeSnapBox(left, top, estWidth, totalHeight, elem.id);
    }

    // Fallback for patterns or generic paths without DOM measurement
    const { sx, sy } = parseTransformScale(typeof attrs.transform === 'string' ? attrs.transform : undefined);
    const half = elem.isPattern ? 5 : 6;
    return makeSnapBox(ox - half * sx, oy - half * sy, half * 2 * sx, half * 2 * sy, elem.id);
};

export const collectSnapTargetBoxes = (
    svgs: SvgsElem[],
    excludeIds: Set<Id>,
    components: Components[],
    measureDomBox?: (id: Id) => { x: number; y: number; width: number; height: number } | undefined
): SnapBox[] => {
    const boxes: SnapBox[] = [];
    for (const elem of svgs) {
        if (excludeIds.has(elem.id)) continue;
        boxes.push(getElemWorldBox(elem, components, { x: 0, y: 0 }, measureDomBox));
    }
    return boxes;
};

interface AxisCandidate {
    delta: number;
    distance: number;
    priority: number; // Lower is higher priority: 1=origin, 2=center, 3=edge, 4=spacing
    guide: SnapGuide;
}

const pickBestCandidate = (candidates: AxisCandidate[], tieTolerance: number): AxisCandidate | undefined => {
    if (candidates.length === 0) return undefined;
    candidates.sort((a, b) => {
        if (Math.abs(a.distance - b.distance) <= tieTolerance) {
            return a.priority - b.priority || a.distance - b.distance;
        }
        return a.distance - b.distance;
    });
    return candidates[0];
};

const spansOverlap = (aStart: number, aEnd: number, bStart: number, bEnd: number): boolean =>
    Math.min(aEnd, bEnd) - Math.max(aStart, bStart) >= -4;

const buildAlignCandidatesForAxis = (
    moving: SnapBox,
    targets: SnapBox[],
    axis: 'x' | 'y',
    threshold: number
): AxisCandidate[] => {
    const candidates: AxisCandidate[] = [];
    const movingAnchors =
        axis === 'x'
            ? [
                  { pos: moving.centerX, isCenter: true },
                  { pos: moving.left, isCenter: false },
                  { pos: moving.right, isCenter: false },
              ]
            : [
                  { pos: moving.centerY, isCenter: true },
                  { pos: moving.top, isCenter: false },
                  { pos: moving.bottom, isCenter: false },
              ];

    const movingCrossStart = axis === 'x' ? moving.top : moving.left;
    const movingCrossEnd = axis === 'x' ? moving.bottom : moving.right;
    const movingCrossCenter = axis === 'x' ? moving.centerY : moving.centerX;

    // Priority 1: Canvas origin axis (x = 0 or y = 0)
    for (const anchor of movingAnchors) {
        const delta = 0 - anchor.pos;
        const distance = Math.abs(delta);
        if (distance <= threshold) {
            const spanFrom = Math.min(0, movingCrossStart) - 18;
            const spanTo = Math.max(0, movingCrossEnd) + 18;
            candidates.push({
                delta,
                distance,
                priority: anchor.isCenter ? 1 : 1.5,
                guide: {
                    kind: 'align',
                    axis,
                    position: 0,
                    from: spanFrom,
                    to: spanTo,
                    markers: [
                        axis === 'x' ? { x: 0, y: movingCrossCenter } : { x: movingCrossCenter, y: 0 },
                        { x: 0, y: 0 },
                    ],
                    isOrigin: true,
                    label: anchor.isCenter ? '0' : undefined,
                },
            });
        }
    }

    // Priority 2 & 3: Target centers and edges
    for (const target of targets) {
        const targetAnchors =
            axis === 'x'
                ? [
                      { pos: target.centerX, isCenter: true },
                      { pos: target.left, isCenter: false },
                      { pos: target.right, isCenter: false },
                  ]
                : [
                      { pos: target.centerY, isCenter: true },
                      { pos: target.top, isCenter: false },
                      { pos: target.bottom, isCenter: false },
                  ];

        const targetCrossStart = axis === 'x' ? target.top : target.left;
        const targetCrossEnd = axis === 'x' ? target.bottom : target.right;
        const targetCrossCenter = axis === 'x' ? target.centerY : target.centerX;

        for (const mAnchor of movingAnchors) {
            for (const tAnchor of targetAnchors) {
                // Avoid matching edge to center unless very close or intentional; allow all Office-style matches with priority
                const delta = tAnchor.pos - mAnchor.pos;
                const distance = Math.abs(delta);
                if (distance > threshold) continue;

                const priority =
                    mAnchor.isCenter && tAnchor.isCenter ? 2 : !mAnchor.isCenter && !tAnchor.isCenter ? 3 : 3.5;

                const spanFrom = Math.min(movingCrossStart, targetCrossStart);
                const spanTo = Math.max(movingCrossEnd, targetCrossEnd);
                candidates.push({
                    delta,
                    distance,
                    priority,
                    guide: {
                        kind: 'align',
                        axis,
                        position: tAnchor.pos,
                        from: spanFrom,
                        to: spanTo,
                        markers: [
                            axis === 'x'
                                ? { x: tAnchor.pos, y: movingCrossCenter }
                                : { x: movingCrossCenter, y: tAnchor.pos },
                            axis === 'x'
                                ? { x: tAnchor.pos, y: targetCrossCenter }
                                : { x: targetCrossCenter, y: tAnchor.pos },
                        ],
                        isOrigin: false,
                    },
                });
            }
        }
    }

    return candidates;
};

const buildSpacingCandidatesForAxis = (
    moving: SnapBox,
    targets: SnapBox[],
    axis: 'x' | 'y',
    threshold: number
): AxisCandidate[] => {
    const candidates: AxisCandidate[] = [];
    const mCrossStart = axis === 'x' ? moving.top : moving.left;
    const mCrossEnd = axis === 'x' ? moving.bottom : moving.right;

    // Filter targets roughly in the same row (for x) or column (for y)
    const rowTargets = targets
        .filter(t => {
            const tCrossStart = axis === 'x' ? t.top : t.left;
            const tCrossEnd = axis === 'x' ? t.bottom : t.right;
            return spansOverlap(mCrossStart, mCrossEnd, tCrossStart, tCrossEnd);
        })
        .sort((a, b) => (axis === 'x' ? a.left - b.left : a.top - b.top));

    if (rowTargets.length < 2) return candidates;

    const getStart = (b: SnapBox) => (axis === 'x' ? b.left : b.top);
    const getEnd = (b: SnapBox) => (axis === 'x' ? b.right : b.bottom);
    const getSize = (b: SnapBox) => (axis === 'x' ? b.width : b.height);
    const getCrossCenter = (b: SnapBox) => (axis === 'x' ? b.centerY : b.centerX);

    for (let i = 0; i < rowTargets.length; i++) {
        for (let j = i + 1; j < rowTargets.length; j++) {
            const a = rowTargets[i];
            const b = rowTargets[j];
            const aEnd = getEnd(a);
            const bStart = getStart(b);
            const bEnd = getEnd(b);
            const aStart = getStart(a);
            const mStart = getStart(moving);
            const mSize = getSize(moving);
            const crossPos = (getCrossCenter(moving) + getCrossCenter(a) + getCrossCenter(b)) / 3;

            // Case 1: Midpoint between A and B (A -- [moving] -- B)
            const availableBetween = bStart - aEnd - mSize;
            if (availableBetween >= 0) {
                const idealStart = aEnd + availableBetween / 2;
                const delta = idealStart - mStart;
                const distance = Math.abs(delta);
                if (distance <= threshold) {
                    const gap = Number((availableBetween / 2).toFixed(1));
                    candidates.push({
                        delta,
                        distance,
                        priority: 4,
                        guide: {
                            kind: 'spacing',
                            axis,
                            segments: [
                                { start: aEnd, end: idealStart, crossPos, gap },
                                { start: idealStart + mSize, end: bStart, crossPos, gap },
                            ],
                        },
                    });
                }
            }

            // Case 2: Equal-gap extension after B (A -- B -- [moving])
            const gapAB = bStart - aEnd;
            if (gapAB > 0) {
                const idealAfterB = bEnd + gapAB;
                const deltaAfter = idealAfterB - mStart;
                if (Math.abs(deltaAfter) <= threshold) {
                    const gap = Number(gapAB.toFixed(1));
                    candidates.push({
                        delta: deltaAfter,
                        distance: Math.abs(deltaAfter),
                        priority: 4,
                        guide: {
                            kind: 'spacing',
                            axis,
                            segments: [
                                { start: aEnd, end: bStart, crossPos, gap },
                                { start: bEnd, end: idealAfterB, crossPos, gap },
                            ],
                        },
                    });
                }

                // Case 3: Equal-gap extension before A ([moving] -- A -- B)
                const idealBeforeA = aStart - gapAB - mSize;
                const deltaBefore = idealBeforeA - mStart;
                if (Math.abs(deltaBefore) <= threshold) {
                    const gap = Number(gapAB.toFixed(1));
                    candidates.push({
                        delta: deltaBefore,
                        distance: Math.abs(deltaBefore),
                        priority: 4,
                        guide: {
                            kind: 'spacing',
                            axis,
                            segments: [
                                { start: idealBeforeA + mSize, end: aStart, crossPos, gap },
                                { start: aEnd, end: bStart, crossPos, gap },
                            ],
                        },
                    });
                }
            }
        }
    }

    return candidates;
};

const roundGentle = (value: number, zoom: number): number => {
    const step = zoom > 150 ? 1 : 0.5;
    return Math.round(value / step) * step;
};

/**
 * Office-style smart snap when moving one or more selected elements.
 */
export const snapMoveBox = (options: {
    proposedBox: SnapBox;
    targets: SnapBox[];
    svgViewBoxZoom: number;
    enabled: boolean;
    bypass?: boolean;
}): SnapMoveResult => {
    const { proposedBox, targets, svgViewBoxZoom, enabled, bypass } = options;
    if (!enabled || bypass) {
        return { dx: 0, dy: 0, snappedX: false, snappedY: false, guides: [] };
    }

    const threshold = getSnapThreshold(svgViewBoxZoom);
    const tieTolerance = Math.max(0.15, (0.5 * svgViewBoxZoom) / 100);

    const xCandidates = [
        ...buildAlignCandidatesForAxis(proposedBox, targets, 'x', threshold),
        ...buildSpacingCandidatesForAxis(proposedBox, targets, 'x', threshold),
    ];
    const yCandidates = [
        ...buildAlignCandidatesForAxis(proposedBox, targets, 'y', threshold),
        ...buildSpacingCandidatesForAxis(proposedBox, targets, 'y', threshold),
    ];

    const bestX = pickBestCandidate(xCandidates, tieTolerance);
    const bestY = pickBestCandidate(yCandidates, tieTolerance);

    const guides: SnapGuide[] = [];
    let dx = 0;
    let dy = 0;

    if (bestX) {
        dx = bestX.delta;
        guides.push(bestX.guide);
    } else {
        const roundedLeft = roundGentle(proposedBox.left, svgViewBoxZoom);
        dx = roundedLeft - proposedBox.left;
    }

    if (bestY) {
        dy = bestY.delta;
        guides.push(bestY.guide);
    } else {
        const roundedTop = roundGentle(proposedBox.top, svgViewBoxZoom);
        dy = roundedTop - proposedBox.top;
    }

    return {
        dx,
        dy,
        snappedX: Boolean(bestX),
        snappedY: Boolean(bestY),
        guides,
    };
};

/**
 * Snaps a single coordinate (active edge during resize or drag-draw) to canvas origin & target anchors.
 */
export const snapCoordinate = (options: {
    value: number;
    axis: 'x' | 'y';
    crossStart: number;
    crossEnd: number;
    targets: SnapBox[];
    svgViewBoxZoom: number;
    enabled: boolean;
    bypass?: boolean;
}): SnapEdgeResult => {
    const { value, axis, crossStart, crossEnd, targets, svgViewBoxZoom, enabled, bypass } = options;
    if (!enabled || bypass) {
        return { value, snapped: false, guides: [] };
    }

    const threshold = getSnapThreshold(svgViewBoxZoom);
    const tieTolerance = Math.max(0.15, (0.5 * svgViewBoxZoom) / 100);
    const candidates: AxisCandidate[] = [];

    // Canvas origin
    if (Math.abs(value) <= threshold) {
        candidates.push({
            delta: -value,
            distance: Math.abs(value),
            priority: 1,
            guide: {
                kind: 'align',
                axis,
                position: 0,
                from: Math.min(0, crossStart) - 16,
                to: Math.max(0, crossEnd) + 16,
                markers: [{ x: 0, y: 0 }],
                isOrigin: true,
                label: '0',
            },
        });
    }

    // Targets
    for (const target of targets) {
        const targetCrossStart = axis === 'x' ? target.top : target.left;
        const targetCrossEnd = axis === 'x' ? target.bottom : target.right;
        const targetCrossCenter = axis === 'x' ? target.centerY : target.centerX;
        const anchors =
            axis === 'x'
                ? [
                      { pos: target.centerX, priority: 2 },
                      { pos: target.left, priority: 3 },
                      { pos: target.right, priority: 3 },
                  ]
                : [
                      { pos: target.centerY, priority: 2 },
                      { pos: target.top, priority: 3 },
                      { pos: target.bottom, priority: 3 },
                  ];

        for (const anchor of anchors) {
            const delta = anchor.pos - value;
            const distance = Math.abs(delta);
            if (distance > threshold) continue;
            candidates.push({
                delta,
                distance,
                priority: anchor.priority,
                guide: {
                    kind: 'align',
                    axis,
                    position: anchor.pos,
                    from: Math.min(crossStart, targetCrossStart),
                    to: Math.max(crossEnd, targetCrossEnd),
                    markers: [
                        axis === 'x'
                            ? { x: anchor.pos, y: targetCrossCenter }
                            : { x: targetCrossCenter, y: anchor.pos },
                    ],
                    isOrigin: false,
                },
            });
        }
    }

    const best = pickBestCandidate(candidates, tieTolerance);
    if (!best) {
        return { value: roundGentle(value, svgViewBoxZoom), snapped: false, guides: [] };
    }
    return { value: value + best.delta, snapped: true, guides: [best.guide] };
};

/**
 * Office-style equal-width / equal-height snapping during resize or drag-draw.
 */
export const snapMatchingDimensions = (options: {
    box: SnapBox;
    targets: SnapBox[];
    svgViewBoxZoom: number;
    enabled: boolean;
    bypass?: boolean;
    matchWidth?: boolean;
    matchHeight?: boolean;
}): SnapSizeResult => {
    const { box, targets, svgViewBoxZoom, enabled, bypass, matchWidth = true, matchHeight = true } = options;
    if (!enabled || bypass) {
        return { width: box.width, height: box.height, snappedWidth: false, snappedHeight: false, guides: [] };
    }

    const threshold = getSnapThreshold(svgViewBoxZoom);
    const guides: SnapGuide[] = [];
    let width = box.width;
    let height = box.height;
    let snappedWidth = false;
    let snappedHeight = false;

    if (matchWidth && box.width > 0) {
        let bestTarget: SnapBox | undefined;
        let bestDiff = Infinity;
        for (const target of targets) {
            if (target.width <= 0) continue;
            const diff = Math.abs(target.width - box.width);
            if (diff <= threshold && diff < bestDiff) {
                bestDiff = diff;
                bestTarget = target;
            }
        }
        if (bestTarget) {
            width = bestTarget.width;
            snappedWidth = true;
            guides.push({
                kind: 'size-match',
                axis: 'x',
                size: Number(width.toFixed(1)),
                boxes: [
                    { start: box.left, end: box.left + width, crossPos: box.bottom },
                    { start: bestTarget.left, end: bestTarget.right, crossPos: bestTarget.bottom },
                ],
            });
        }
    }

    if (matchHeight && box.height > 0) {
        let bestTarget: SnapBox | undefined;
        let bestDiff = Infinity;
        for (const target of targets) {
            if (target.height <= 0) continue;
            const diff = Math.abs(target.height - box.height);
            if (diff <= threshold && diff < bestDiff) {
                bestDiff = diff;
                bestTarget = target;
            }
        }
        if (bestTarget) {
            height = bestTarget.height;
            snappedHeight = true;
            guides.push({
                kind: 'size-match',
                axis: 'y',
                size: Number(height.toFixed(1)),
                boxes: [
                    { start: box.top, end: box.top + height, crossPos: box.right },
                    { start: bestTarget.top, end: bestTarget.bottom, crossPos: bestTarget.right },
                ],
            });
        }
    }

    return { width, height, snappedWidth, snappedHeight, guides };
};

/**
 * Rotation snapping: gently snaps to 45° multiples (standard rail-map angles), or 15° when Shift is held.
 */
export const snapRotationAngle = (
    rawDeg: number,
    options: { enabled: boolean; shiftKey?: boolean; bypass?: boolean }
): { angle: number; snapped: boolean } => {
    const normalized = ((((rawDeg + 180) % 360) + 360) % 360) - 180;
    if (options.bypass) {
        return { angle: Math.round(normalized), snapped: false };
    }
    if (options.shiftKey) {
        const snapped15 = Math.round(normalized / 15) * 15;
        return { angle: snapped15 === -180 ? 180 : snapped15, snapped: true };
    }
    if (!options.enabled) {
        return { angle: Math.round(normalized), snapped: false };
    }
    const nearest45 = Math.round(normalized / 45) * 45;
    if (Math.abs(normalized - nearest45) <= 4) {
        return { angle: nearest45 === -180 ? 180 : nearest45, snapped: true };
    }
    return { angle: Math.round(normalized), snapped: false };
};
