import { useColorModeValue } from '@chakra-ui/react';
import React from 'react';
import useEvent from 'react-use-event-hook';
import { useRootDispatch, useRootSelector } from '../redux';
import {
    addSelected,
    backupParam,
    backupRedo,
    backupRemove,
    backupUndo,
    clearGlobalAlerts,
    clearSelected,
    removeSelected,
    setActive,
    setMode,
    setSelected,
    setSvgCursorPosition,
} from '../redux/runtime/runtime-slice';
import { addSvg, setComponents, setParam, setSvgs } from '../redux/param/param-slice';
import { createLiteralAttrBinding, type AttrBinding } from '../constants/attr-binding';
import type { Components } from '../constants/components';
import {
    getCompositePresetById,
    getCompositePresetByToolType,
    isLockedContainerElem,
} from '../constants/composite-presets';
import { Id, Param, SvgsElem } from '../constants/constants';
import { SvgsType } from '../constants/svgs';
import { createPatternElemFromPreset, DEFAULT_PATTERN_PRESET_ID } from '../constants/pattern-presets';
import {
    getMousePosition,
    getScreenToSvgScale,
    isMacClient,
    nanoid,
    pointerPosToSVGCoord,
    roundToNearestN,
} from '../util/helper';
import { useWindowSize } from '../util/hook';
import { CreateSvgs } from './svgs/createSvgs';
import { getCompositePresetUiByToolType } from './svgs/composite';
import svgs from './svgs/module/svgs';
import { updateTransformString } from '../util/parse';
import { useSvgClipboardActions } from '../util/use-svg-clipboard';
import { countSvgNodes, MAX_EDITABLE_SVG_NODE_COUNT } from '../util/svg-node-count';
import { useSmoothPathEditor } from './smooth-path/use-smooth-path-editor';
import { SmoothPathOverlay } from './smooth-path/smooth-path-overlay';
import { compileAttrBindingToLegacyAttr, compileAttrRecord, legacyAttrToBinding } from '../util/attr-binding';
import { usePolygonEditor } from './polygon/use-polygon-editor';
import { PolygonOverlay } from './polygon/polygon-overlay';
import {
    collectSnapTargetBoxes,
    getElemWorldBox,
    makeSnapBox,
    shiftSnapBox,
    snapCoordinate,
    snapMatchingDimensions,
    snapMoveBox,
    unionSnapBoxes,
    type SnapBox,
    type SnapGuide,
} from '../util/smart-snap';
import { SmartSnapOverlay } from './canvas-manipulator/smart-snap-overlay';
import { ShapeManipulatorOverlay } from './canvas-manipulator/shape-manipulator-overlay';
import { useShapeManipulator } from './canvas-manipulator/use-shape-manipulator';
import { locateSvgElemById, roundStep } from './canvas-manipulator/shape-manipulator-controller';
import {
    canGroupSelected,
    canUngroupSelected,
    expandSelectedToMembers,
    getEffectiveCanvasSelectionId,
    groupSelectedSvgs,
    isUserGroup,
    ungroupSelectedSvgs,
} from '../util/group-ops';
import { CanvasContextMenu } from './editor/canvas-context-menu';
import { computeNextWheelZoom, useViewportController } from '../util/use-viewport-controller';
import {
    applyDragDomOffset,
    areSnapGuidesEqual,
    parseTranslateTransform,
    restoreDragDomTransforms,
    type DragDomTarget,
} from '../util/imperative-dom';

type AttrPatch = {
    attrs: Record<string, string>;
    attrBindings: Record<string, AttrBinding>;
};

type DomBox = { x: number; y: number; width: number; height: number };

const ANALYTICAL_BOX_TYPES = new Set(['rect', 'circle', 'ellipse', 'line']);

const collectElemMeasurableIds = (elem: SvgsElem, out: Set<Id>) => {
    if (elem.isPattern) {
        out.add(elem.id);
        return;
    }
    if (elem.children && elem.children.length > 0) {
        for (const child of elem.children) {
            collectElemMeasurableIds(child, out);
        }
        return;
    }
    if (!ANALYTICAL_BOX_TYPES.has(elem.type)) {
        out.add(elem.id);
    }
};

const collectOverlayMeasurableIds = (svgs: SvgsElem[], selected: Set<Id>, hoveredId: Id | undefined): Set<Id> => {
    const ids = new Set<Id>();
    if (selected.size === 0 && !hoveredId) return ids;
    const walk = (list: SvgsElem[]) => {
        for (const elem of list) {
            if (selected.has(elem.id) || elem.id === hoveredId) {
                collectElemMeasurableIds(elem, ids);
                continue;
            }
            if (elem.children && elem.children.length > 0 && !elem.isPattern) {
                walk(elem.children);
            }
        }
    };
    walk(svgs);
    return ids;
};

const areDomBoxMapsEqual = (a: Map<Id, DomBox>, b: Map<Id, DomBox>): boolean => {
    if (a.size !== b.size) return false;
    for (const [id, boxA] of a) {
        const boxB = b.get(id);
        if (!boxB) return false;
        if (
            Math.abs(boxA.x - boxB.x) > 0.01 ||
            Math.abs(boxA.y - boxB.y) > 0.01 ||
            Math.abs(boxA.width - boxB.width) > 0.01 ||
            Math.abs(boxA.height - boxB.height) > 0.01
        ) {
            return false;
        }
    }
    return true;
};

interface DrawingDraft {
    type: SvgsType;
    start: { x: number; y: number };
    current: { x: number; y: number };
    shiftKey: boolean;
    altKey: boolean;
    snapTargets: SnapBox[];
}

interface NodeDragState {
    nodeId: Id;
    moveIds: Set<Id>;
    startClient: { x: number; y: number };
    latestClient: { x: number; y: number };
    latestAltKey: boolean;
    startParam: Param;
    startZoom: number;
    startSelectedBox: SnapBox | undefined;
    snapTargets: SnapBox[];
    domTargets: DragDomTarget[];
    overlayAxes: { x: boolean; y: boolean };
    hasMoved: boolean;
    rafId: number | null;
}

interface MarqueeDraft {
    start: { x: number; y: number };
    current: { x: number; y: number };
    shiftKey: boolean;
}

const numericLiteralValue = (value: unknown): number | undefined => {
    if (typeof value !== 'number' && typeof value !== 'string') return undefined;
    if (String(value).trim() === '') return undefined;
    const numberValue = Number(value);
    return Number.isNaN(numberValue) ? undefined : numberValue;
};

const getMovableNumericAttrValue = (elem: SvgsElem, key: 'x' | 'y', components: Components[]): number | undefined => {
    const binding = elem.attrBindings?.[key];
    if (binding) return binding.kind === 'literal' ? numericLiteralValue(binding.value) : undefined;

    const attr = elem.attrs[key];
    if (attr === undefined) return 0;

    const legacyBinding = legacyAttrToBinding(attr, components);
    return legacyBinding.kind === 'literal' ? numericLiteralValue(legacyBinding.value) : undefined;
};

const getMovedNumericAttrPatch = (
    elem: SvgsElem,
    key: 'x' | 'y',
    delta: number,
    components: Components[]
): { attr: string; binding: AttrBinding } | undefined => {
    const currentValue = getMovableNumericAttrValue(elem, key, components);
    if (currentValue === undefined) return undefined;

    const binding = createLiteralAttrBinding(roundStep(currentValue + delta, 0.5));
    return {
        attr: compileAttrBindingToLegacyAttr(binding, components),
        binding,
    };
};

const hasSvgAttr = (elem: SvgsElem, key: string): boolean =>
    elem.attrs[key] !== undefined || !!elem.attrBindings?.[key];

const getMovedPositionPatch = (
    elem: SvgsElem,
    dx: number,
    dy: number,
    components: Components[]
): AttrPatch | undefined => {
    const xPatch = getMovedNumericAttrPatch(elem, 'x', dx, components);
    const yPatch = getMovedNumericAttrPatch(elem, 'y', dy, components);
    if (!xPatch && !yPatch) return undefined;

    return {
        attrs: {
            ...(xPatch ? { x: xPatch.attr } : {}),
            ...(yPatch ? { y: yPatch.attr } : {}),
        },
        attrBindings: {
            ...(xPatch ? { x: xPatch.binding } : {}),
            ...(yPatch ? { y: yPatch.binding } : {}),
        },
    };
};

const getMovedTransformPatch = (
    elem: SvgsElem,
    dx: number,
    dy: number,
    components: Components[]
): AttrPatch | undefined => {
    const binding = elem.attrBindings?.transform;
    if (binding && binding.kind !== 'literal') return undefined;

    const currentAttr = binding ? compileAttrBindingToLegacyAttr(binding, components) : elem.attrs.transform;
    if (!currentAttr) return undefined;

    const nextAttr = updateTransformString(currentAttr, dx, dy);
    return {
        attrs: { transform: nextAttr },
        attrBindings: { transform: legacyAttrToBinding(nextAttr, components) },
    };
};

const applyAttrPatch = (elem: SvgsElem, patch: AttrPatch | undefined): SvgsElem =>
    patch
        ? {
              ...elem,
              attrs: { ...elem.attrs, ...patch.attrs },
              attrBindings: { ...(elem.attrBindings ?? {}), ...patch.attrBindings },
          }
        : elem;

const buildMovedSvgs = (
    list: SvgsElem[],
    moveIds: Set<Id>,
    dx: number,
    dy: number,
    components: Components[]
): SvgsElem[] => {
    if (list.length === 0) return [];
    return list.map(s => {
        if (isUserGroup(s)) {
            const ch = s.children ? buildMovedSvgs(s.children, moveIds, dx, dy, components) : undefined;
            return { ...s, attrs: {}, attrBindings: {}, children: ch && ch.length !== 0 ? ch : undefined };
        }
        if (moveIds.has(s.id)) {
            const compositePreset = getCompositePresetById(s.compositePresetId);
            if (compositePreset?.applyDragDelta) {
                return compositePreset.applyDragDelta(s, dx, dy, components);
            }
            const hasPositionAttr = hasSvgAttr(s, 'x') || hasSvgAttr(s, 'y');
            const hasTransformAttr = hasSvgAttr(s, 'transform');
            if (hasPositionAttr || (!hasPositionAttr && !hasTransformAttr)) {
                return applyAttrPatch(s, getMovedPositionPatch(s, dx, dy, components));
            } else if (hasTransformAttr) {
                return applyAttrPatch(s, getMovedTransformPatch(s, dx, dy, components));
            }
            return s;
        }
        if (s.children && s.children.length > 0 && !isLockedContainerElem(s)) {
            const ch = buildMovedSvgs(s.children, moveIds, dx, dy, components);
            return { ...s, children: ch.length !== 0 ? ch : undefined };
        }
        return s;
    });
};

const collectDragDomTargets = (
    list: SvgsElem[],
    moveIds: Set<Id>,
    components: Components[],
    svgEl: SVGSVGElement | null
): DragDomTarget[] => {
    if (!svgEl) return [];
    const targets: DragDomTarget[] = [];
    const walk = (items: SvgsElem[]) => {
        for (const s of items) {
            if (isUserGroup(s)) {
                if (s.children) walk(s.children);
                continue;
            }
            if (moveIds.has(s.id)) {
                const compositePreset = getCompositePresetById(s.compositePresetId);
                let canMoveX = false;
                let canMoveY = false;
                let clampDelta: DragDomTarget['clampDelta'];
                if (compositePreset?.getDragCapability) {
                    const cap = compositePreset.getDragCapability(s, components);
                    canMoveX = cap.canMoveX;
                    canMoveY = cap.canMoveY;
                    clampDelta = cap.clampDelta;
                } else {
                    const hasPositionAttr = hasSvgAttr(s, 'x') || hasSvgAttr(s, 'y');
                    const hasTransformAttr = hasSvgAttr(s, 'transform');
                    if (hasPositionAttr || (!hasPositionAttr && !hasTransformAttr)) {
                        canMoveX = getMovableNumericAttrValue(s, 'x', components) !== undefined;
                        canMoveY = getMovableNumericAttrValue(s, 'y', components) !== undefined;
                    } else if (hasTransformAttr) {
                        const binding = s.attrBindings?.transform;
                        const currentAttr =
                            !binding || binding.kind === 'literal'
                                ? binding
                                    ? compileAttrBindingToLegacyAttr(binding, components)
                                    : s.attrs.transform
                                : undefined;
                        const movable = Boolean(currentAttr);
                        canMoveX = movable;
                        canMoveY = movable;
                    }
                }
                if (canMoveX || canMoveY) {
                    const gId = `g_${s.id}`;
                    const el = svgEl.querySelector(`#${CSS.escape ? CSS.escape(gId) : gId}`);
                    if (el) {
                        const baseTransform = el.getAttribute('transform');
                        const { x: baseX, y: baseY } = parseTranslateTransform(baseTransform);
                        targets.push({ el, baseTransform, baseX, baseY, canMoveX, canMoveY, clampDelta });
                    }
                }
                continue;
            }
            if (s.children && s.children.length > 0 && !isLockedContainerElem(s)) {
                walk(s.children);
            }
        }
    };
    walk(list);
    return targets;
};

interface SvgElementsLayerProps {
    svgs: SvgsElem[];
    components: Components[];
    rootPrefixes: Map<Id, Id[]>;
    isEditable: boolean;
    handlePointerDown: (id: Id, path: Id[], e: React.PointerEvent<SVGElement>) => void;
    handlePointerMove: (id: Id, path: Id[], e: React.PointerEvent<SVGElement>) => void;
    handlePointerUp: (id: Id, path: Id[], e: React.PointerEvent<SVGElement>) => void;
    handlePointerCancel: (id: Id, path: Id[], e: React.PointerEvent<SVGElement>) => void;
}

const SvgElementsLayer = React.memo(function SvgElementsLayer(props: SvgElementsLayerProps) {
    const {
        svgs: svgList,
        components,
        rootPrefixes,
        isEditable,
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handlePointerCancel,
    } = props;
    return (
        <>
            {svgList.map(s => (
                <CreateSvgs
                    key={s.id}
                    svgsElem={s}
                    components={components}
                    prefix={rootPrefixes.get(s.id) ?? [s.id]}
                    isEditable={isEditable}
                    handlePointerDown={handlePointerDown}
                    handlePointerMove={handlePointerMove}
                    handlePointerUp={handlePointerUp}
                    handlePointerCancel={handlePointerCancel}
                />
            ))}
        </>
    );
});

const isClipboardShortcut = (e: React.KeyboardEvent<SVGSVGElement>, key: 'c' | 'v') =>
    e.key.toLowerCase() === key && (e.ctrlKey || (isMacClient && e.metaKey)) && !e.shiftKey && !e.altKey;

const buildHexagonPoints = (rx: number, ry: number): string => {
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${roundStep(Math.cos(angle) * rx, 0.5)},${roundStep(Math.sin(angle) * ry, 0.5)}`);
    }
    return pts.join(' ');
};

const computeDraftGeometry = (draft: DrawingDraft) => {
    const { type, start, current, shiftKey } = draft;
    let endX = current.x;
    let endY = current.y;

    if (shiftKey && (type === SvgsType.Rect || type === SvgsType.Polygon)) {
        const dx = endX - start.x;
        const dy = endY - start.y;
        const side = Math.max(Math.abs(dx), Math.abs(dy));
        endX = start.x + (dx >= 0 ? side : -side);
        endY = start.y + (dy >= 0 ? side : -side);
    } else if (shiftKey && type === SvgsType.Path) {
        const dx = endX - start.x;
        const dy = endY - start.y;
        const dist = Math.hypot(dx, dy);
        const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
        endX = start.x + Math.cos(angle) * dist;
        endY = start.y + Math.sin(angle) * dist;
    }

    const left = Math.min(start.x, endX);
    const top = Math.min(start.y, endY);
    const width = Math.abs(endX - start.x);
    const height = Math.abs(endY - start.y);
    const dist = Math.hypot(endX - start.x, endY - start.y);

    return { start, end: { x: endX, y: endY }, left, top, width, height, dist };
};

export default function SvgWrapper(props: {
    height?: number;
    readOnly?: boolean;
    selectOnly?: boolean;
    highlightAttr?: string;
}) {
    const { height, readOnly = false, selectOnly = false, highlightAttr } = props;
    const dispatch = useRootDispatch();
    const param = useRootSelector(store => store.param);
    const canvasColor = useRootSelector(store => store.app.canvasColor);
    const selected = useRootSelector(state => state.runtime.selected);
    const hoveredId = useRootSelector(state => state.runtime.hoveredId);
    const snapEnabled = useRootSelector(state => state.runtime.snapEnabled);
    const previewLines = useRootSelector(state => state.runtime.previewLines);
    const mode = useRootSelector(state => state.runtime.mode);
    const active = useRootSelector(state => state.runtime.active);
    const svgViewBoxMin = useRootSelector(state => state.runtime.svgViewBoxMin);
    const svgViewBoxZoom = useRootSelector(state => state.runtime.svgViewBoxZoom);
    const history = useRootSelector(state => state.runtime.history);
    const undo_history = useRootSelector(state => state.runtime.undo_history);
    const size = useWindowSize();
    const {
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
    } = useViewportController({
        viewport: { x: svgViewBoxMin.x, y: svgViewBoxMin.y, zoom: svgViewBoxZoom },
    });
    const containerRef = React.useRef<HTMLDivElement | null>(null);
    const dragOverlayGroupRef = React.useRef<SVGGElement | null>(null);
    const svgCursorPositionRef = React.useRef<{ x: number; y: number } | undefined>(undefined);
    const snapGuidesRef = React.useRef<SnapGuide[]>([]);
    const [containerSize, setContainerSize] = React.useState<{ width: number; height: number }>({
        width: 0,
        height: 0,
    });

    React.useEffect(() => {
        const el = containerRef.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const update = () => {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                setContainerSize({ width: rect.width, height: rect.height });
            }
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const svgWidth = containerSize.width > 0 ? containerSize.width : (size.width ?? 720) - 40;
    const svgHeight =
        height ?? (containerSize.height > 0 ? containerSize.height : Math.max(320, (size.height ?? 720) - 44));

    const [drawingDraft, setDrawingDraft] = React.useState<DrawingDraft>();
    const [marqueeDraft, setMarqueeDraft] = React.useState<MarqueeDraft>();
    const [contextMenuPos, setContextMenuPos] = React.useState<{ x: number; y: number }>();
    const nodeDragRef = React.useRef<NodeDragState>();
    const [snapGuides, setSnapGuides] = React.useState<SnapGuide[]>([]);

    const updateSnapGuides = React.useCallback((next: SnapGuide[]) => {
        if (!areSnapGuidesEqual(snapGuidesRef.current, next)) {
            snapGuidesRef.current = next;
            setSnapGuides(next);
        }
    }, []);

    React.useEffect(() => {
        return () => {
            if (nodeDragRef.current?.rafId !== null && nodeDragRef.current?.rafId !== undefined) {
                window.cancelAnimationFrame(nodeDragRef.current.rafId);
            }
        };
    }, []);

    const components = React.useMemo(() => param.components, [param.components]);
    const svgNodeCount = React.useMemo(() => countSvgNodes(param.svgs), [param.svgs]);
    const svgTreeEditable = !readOnly && !selectOnly && svgNodeCount <= MAX_EDITABLE_SVG_NODE_COUNT;
    const svgNodesClickable = svgTreeEditable || selectOnly;
    const rootPrefixes = React.useMemo(() => new Map(param.svgs.map(s => [s.id, [s.id] as Id[]])), [param.svgs]);
    const autoCanvasFilter = useColorModeValue('none', 'brightness(0.78) contrast(0.95)');
    const canvasFilter =
        canvasColor === 'dark'
            ? 'brightness(0.78) contrast(0.95)'
            : canvasColor === 'white'
              ? 'none'
              : autoCanvasFilter;

    const [measuredDomBoxes, setMeasuredDomBoxes] = React.useState<Map<Id, DomBox>>(() => new Map());
    const measuredDomBoxesRef = React.useRef<Map<Id, DomBox>>(measuredDomBoxes);
    const [fontsVersion, setFontsVersion] = React.useState(0);

    React.useEffect(() => {
        if (typeof document === 'undefined' || !document.fonts) return;
        let mounted = true;
        const bump = () => {
            if (mounted) setFontsVersion(v => v + 1);
        };
        document.fonts.ready?.then(bump).catch(() => undefined);
        document.fonts.addEventListener?.('loadingdone', bump);
        return () => {
            mounted = false;
            document.fonts.removeEventListener?.('loadingdone', bump);
        };
    }, []);

    const readDomBoxLive = React.useCallback(
        (id: Id): DomBox | undefined => {
            const svgEl = svgRef.current;
            if (!svgEl) return undefined;
            const escapedId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(id) : id;
            const node = svgEl.querySelector(`#${escapedId}`) as SVGGraphicsElement | null;
            if (!node || typeof node.getBBox !== 'function') return undefined;
            try {
                const bbox = node.getBBox();
                if (
                    Number.isFinite(bbox.width) &&
                    Number.isFinite(bbox.height) &&
                    (bbox.width > 0 || bbox.height > 0)
                ) {
                    return { x: bbox.x, y: bbox.y, width: bbox.width, height: bbox.height };
                }
            } catch {
                // getBBox throws if element is hidden or not rendered in jsdom
            }
            return undefined;
        },
        [svgRef]
    );

    // Measure SVG DOM bounding boxes after React commits updated attributes (e.g. font-size, font-family, text content)
    // so selection/hover dashed boxes always track the newly committed DOM geometry before paint.
    React.useLayoutEffect(() => {
        const ids = collectOverlayMeasurableIds(param.svgs, selected, hoveredId);
        const nextMap = new Map<Id, DomBox>();
        ids.forEach(id => {
            const box = readDomBoxLive(id);
            if (box) nextMap.set(id, box);
        });
        if (!areDomBoxMapsEqual(measuredDomBoxesRef.current, nextMap)) {
            measuredDomBoxesRef.current = nextMap;
            setMeasuredDomBoxes(nextMap);
        }
    }, [param.svgs, components, selected, hoveredId, fontsVersion, readDomBoxLive]);

    const measureDomBox = React.useCallback(
        (id: Id) => measuredDomBoxes.get(id) ?? readDomBoxLive(id),
        [measuredDomBoxes, readDomBoxLive]
    );

    const smoothPathEditor = useSmoothPathEditor({
        param,
        components,
        selected,
        mode: readOnly ? 'free' : mode,
        active,
        svgViewBoxZoom,
        svgViewBoxMin,
        getViewport: viewportGetLatest,
    });
    const polygonEditor = usePolygonEditor({
        param,
        components,
        selected,
        mode: readOnly ? 'free' : mode,
        svgViewBoxZoom,
        svgViewBoxMin,
        getViewport: viewportGetLatest,
    });
    const shapeManipulator = useShapeManipulator({
        param,
        components,
        selected,
        mode: readOnly ? 'free' : mode,
        svgViewBoxZoom,
        svgViewBoxMin,
        getViewport: viewportGetLatest,
        snapEnabled,
        measureDomBox,
        onSnapGuidesChange: updateSnapGuides,
    });

    const hoveredBox = React.useMemo(() => {
        if (!hoveredId || !svgNodesClickable) return undefined;
        const located = locateSvgElemById(param.svgs, hoveredId, components);
        if (!located) return undefined;
        return getElemWorldBox(located.elem, components, located.parentOffset, measureDomBox);
    }, [components, hoveredId, measureDomBox, param.svgs, svgNodesClickable]);

    const selectOnlyBox = React.useMemo(() => {
        if ((!selectOnly && !highlightAttr) || selected.size === 0) return undefined;
        const boxes: SnapBox[] = [];
        selected.forEach(selId => {
            const located = locateSvgElemById(param.svgs, selId, components);
            if (located) boxes.push(getElemWorldBox(located.elem, components, located.parentOffset, measureDomBox));
        });
        return unionSnapBoxes(boxes);
    }, [components, highlightAttr, measureDomBox, param.svgs, selectOnly, selected]);

    const { canCopy, copySelectedSvg, pasteSvg } = useSvgClipboardActions();

    const canGroup = React.useMemo(() => canGroupSelected(param.svgs, selected), [param.svgs, selected]);
    const canUngroup = React.useMemo(() => canUngroupSelected(param.svgs, selected), [param.svgs, selected]);

    const handleGroupSelected = useEvent(() => {
        const result = groupSelectedSvgs(param.svgs, selected);
        if (!result) return;
        dispatch(backupParam(param));
        dispatch(setSvgs(result.svgs));
        dispatch(setSelected(new Set<Id>([result.groupId])));
    });

    const handleUngroupSelected = useEvent(() => {
        const result = ungroupSelectedSvgs(param.svgs, selected);
        if (!result) return;
        dispatch(backupParam(param));
        dispatch(setSvgs(result.svgs));
        dispatch(setSelected(new Set<Id>(result.ungroupedIds)));
    });

    const handleDeleteSelected = useEvent(() => {
        if (selected.size === 0) return;
        const dfsRemove = (data: SvgsElem[]): SvgsElem[] =>
            data
                .filter(s => !selected.has(s.id))
                .map(s => {
                    const children = s.children ? dfsRemove(s.children) : undefined;
                    return { ...s, children: children && children.length > 0 ? children : undefined };
                })
                .filter(s => !(isUserGroup(s) && (!s.children || s.children.length === 0)));
        dispatch(backupParam(param));
        dispatch(setSvgs(dfsRemove(param.svgs)));
        dispatch(clearGlobalAlerts());
        dispatch(clearSelected());
    });

    const multiOrGroupSelectionBoxes = React.useMemo(() => {
        if (!svgTreeEditable || selected.size === 0)
            return { union: undefined as SnapBox | undefined, items: [] as SnapBox[] };
        const selectedArr = Array.from(selected);
        const isSingleUserGroup =
            selectedArr.length === 1 &&
            (() => {
                const loc = locateSvgElemById(param.svgs, selectedArr[0], components);
                return Boolean(loc && isUserGroup(loc.elem));
            })();
        if (selectedArr.length <= 1 && !isSingleUserGroup) {
            return { union: undefined as SnapBox | undefined, items: [] as SnapBox[] };
        }
        const members = expandSelectedToMembers(param.svgs, selected);
        const items: SnapBox[] = [];
        members.forEach(m => {
            const loc = locateSvgElemById(param.svgs, m.id, components);
            if (loc) items.push(getElemWorldBox(loc.elem, components, loc.parentOffset, measureDomBox));
        });
        return { union: unionSnapBoxes(items), items };
    }, [components, measureDomBox, param.svgs, selected, svgTreeEditable]);

    const commitDrawnShape = useEvent((draft: DrawingDraft) => {
        const geom = computeDraftGeometry(draft);
        const isDrag = geom.dist >= 2;
        const type = draft.type;
        const id: Id = `id_${nanoid(10)}`;

        const compositePreset = getCompositePresetByToolType(type);
        if (compositePreset) {
            const ax = roundToNearestN(geom.start.x, 1);
            const ay = roundToNearestN(geom.start.y, 1);
            const created = compositePreset.create(ax, ay, components, { id });
            dispatch(backupParam(param));
            if (created.addedComponents.length > 0) {
                dispatch(setComponents(created.nextComponents));
            }
            dispatch(addSvg(created.elem));
            dispatch(setMode('free'));
            dispatch(setSelected(new Set<Id>([created.elem.id])));
            return;
        }

        let newElem: SvgsElem;
        if (type === SvgsType.Pattern) {
            const cx = isDrag ? roundStep(geom.left + geom.width / 2, 0.5) : roundToNearestN(geom.start.x, 1);
            const cy = isDrag ? roundStep(geom.top + geom.height / 2, 0.5) : roundToNearestN(geom.start.y, 1);
            const scale = isDrag ? Math.max(0.4, roundStep(Math.max(geom.width, geom.height) / 10, 0.1)) : 1;
            newElem = createPatternElemFromPreset(DEFAULT_PATTERN_PRESET_ID, cx, cy, components, { id, scale });
        } else {
            const attrBindings: Record<string, AttrBinding> = {
                ...structuredClone(svgs[type].defaultAttrBindings),
                x: createLiteralAttrBinding(roundToNearestN(geom.start.x, 1)),
                y: createLiteralAttrBinding(roundToNearestN(geom.start.y, 1)),
            };

            if (isDrag) {
                if (type === SvgsType.Rect) {
                    attrBindings.x = createLiteralAttrBinding(roundStep(geom.left, 0.5));
                    attrBindings.y = createLiteralAttrBinding(roundStep(geom.top, 0.5));
                    attrBindings.width = createLiteralAttrBinding(Math.max(1, roundStep(geom.width, 0.5)));
                    attrBindings.height = createLiteralAttrBinding(Math.max(1, roundStep(geom.height, 0.5)));
                } else if (type === SvgsType.Circle) {
                    attrBindings.x = createLiteralAttrBinding(roundStep(geom.start.x, 0.5));
                    attrBindings.y = createLiteralAttrBinding(roundStep(geom.start.y, 0.5));
                    attrBindings.r = createLiteralAttrBinding(Math.max(1, roundStep(geom.dist, 0.5)));
                } else if (type === SvgsType.Polygon) {
                    attrBindings.x = createLiteralAttrBinding(roundStep(geom.left + geom.width / 2, 0.5));
                    attrBindings.y = createLiteralAttrBinding(roundStep(geom.top + geom.height / 2, 0.5));
                    attrBindings.points = createLiteralAttrBinding(
                        buildHexagonPoints(Math.max(2, geom.width / 2), Math.max(2, geom.height / 2))
                    );
                } else if (type === SvgsType.Path) {
                    const dx = roundStep(geom.end.x - geom.start.x, 0.5);
                    const dy = roundStep(geom.end.y - geom.start.y, 0.5);
                    attrBindings.x = createLiteralAttrBinding(roundStep(geom.start.x, 0.5));
                    attrBindings.y = createLiteralAttrBinding(roundStep(geom.start.y, 0.5));
                    attrBindings.d = createLiteralAttrBinding(`M 0 0 L ${dx} ${dy}`);
                } else if (type === SvgsType.Text) {
                    const fontSize = Math.min(48, Math.max(6, roundStep(Math.max(geom.height, 8), 0.5)));
                    attrBindings.x = createLiteralAttrBinding(roundStep(geom.start.x, 0.5));
                    attrBindings.y = createLiteralAttrBinding(roundStep(geom.start.y, 0.5));
                    attrBindings['font-size'] = createLiteralAttrBinding(fontSize);
                }
            }

            newElem = {
                id,
                type,
                label: nanoid(5),
                attrs: compileAttrRecord({}, attrBindings, components),
                attrBindings,
            };
        }

        dispatch(backupParam(param));
        dispatch(addSvg(newElem));
        dispatch(setMode('free'));
        dispatch(setSelected(new Set<Id>([newElem.id])));
    });

    const handleBackgroundDown = useEvent((e: React.PointerEvent<SVGSVGElement>) => {
        if (e.button === 2) return;
        if (contextMenuPos) setContextMenuPos(undefined);

        if (!svgTreeEditable && (mode.startsWith('svgs-') || mode === 'draw-smooth-path')) {
            dispatch(setMode('free'));
            return;
        }

        if (!readOnly && !selectOnly && smoothPathEditor.handleBackgroundDown(e)) return;

        const { x, y } = getMousePosition(e);
        const currentViewport = viewportGetLatest();
        const currentViewBoxMin = { x: currentViewport.x, y: currentViewport.y };
        if (!readOnly && !selectOnly && mode === 'select') {
            if (currentViewport.zoom !== svgViewBoxZoom) viewportCommitNow(currentViewport);
            const start = pointerPosToSVGCoord(x, y, currentViewport.zoom, currentViewBoxMin);
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setMarqueeDraft({ start, current: start, shiftKey: e.shiftKey });
        } else if (!readOnly && !selectOnly && mode.startsWith('svgs-')) {
            if (currentViewport.zoom !== svgViewBoxZoom) viewportCommitNow(currentViewport);
            const rawCoord = pointerPosToSVGCoord(x, y, currentViewport.zoom, currentViewBoxMin);
            const snapTargets = collectSnapTargetBoxes(param.svgs, new Set(), components, measureDomBox);
            const sx = snapCoordinate({
                value: rawCoord.x,
                axis: 'x',
                crossStart: rawCoord.y - 10,
                crossEnd: rawCoord.y + 10,
                targets: snapTargets,
                svgViewBoxZoom: currentViewport.zoom,
                enabled: snapEnabled,
                bypass: e.altKey,
            });
            const sy = snapCoordinate({
                value: rawCoord.y,
                axis: 'y',
                crossStart: rawCoord.x - 10,
                crossEnd: rawCoord.x + 10,
                targets: snapTargets,
                svgViewBoxZoom: currentViewport.zoom,
                enabled: snapEnabled,
                bypass: e.altKey,
            });
            const start = { x: sx.value, y: sy.value };
            const type = mode.slice(5) as SvgsType;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setDrawingDraft({ type, start, current: start, shiftKey: e.shiftKey, altKey: e.altKey, snapTargets });
            updateSnapGuides([...sx.guides, ...sy.guides]);
        } else if (mode === 'free' || readOnly || selectOnly) {
            if (!e.shiftKey) {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                panStart({ x, y });
                dispatch(setActive('background'));
                if (!readOnly && !selectOnly) dispatch(clearSelected());
            }
        }
    });

    const handleBackgroundMove = useEvent((e: React.PointerEvent<SVGSVGElement>) => {
        if (!readOnly && smoothPathEditor.handleBackgroundMove(e)) return;

        const { x, y } = getMousePosition(e);
        const currentViewport = viewportGetLatest();
        const currentViewBoxMin = { x: currentViewport.x, y: currentViewport.y };
        if (marqueeDraft) {
            const current = pointerPosToSVGCoord(x, y, currentViewport.zoom, currentViewBoxMin);
            setMarqueeDraft({ ...marqueeDraft, current, shiftKey: e.shiftKey });
            return;
        }
        if (drawingDraft) {
            const rawCoord = pointerPosToSVGCoord(x, y, currentViewport.zoom, currentViewBoxMin);
            const snapTargets = drawingDraft.snapTargets;
            const sx = snapCoordinate({
                value: rawCoord.x,
                axis: 'x',
                crossStart: Math.min(drawingDraft.start.y, rawCoord.y),
                crossEnd: Math.max(drawingDraft.start.y, rawCoord.y),
                targets: snapTargets,
                svgViewBoxZoom: currentViewport.zoom,
                enabled: snapEnabled,
                bypass: e.altKey,
            });
            const sy = snapCoordinate({
                value: rawCoord.y,
                axis: 'y',
                crossStart: Math.min(drawingDraft.start.x, rawCoord.x),
                crossEnd: Math.max(drawingDraft.start.x, rawCoord.x),
                targets: snapTargets,
                svgViewBoxZoom: currentViewport.zoom,
                enabled: snapEnabled,
                bypass: e.altKey,
            });

            let curX = sx.value;
            let curY = sy.value;
            const nextGuides: SnapGuide[] = [...sx.guides, ...sy.guides];

            // Equal width/height snapping during rect drag-draw when edge did not snap directly
            if (drawingDraft.type === SvgsType.Rect && nextGuides.length === 0) {
                const draftBox = makeSnapBox(
                    Math.min(drawingDraft.start.x, curX),
                    Math.min(drawingDraft.start.y, curY),
                    Math.abs(curX - drawingDraft.start.x),
                    Math.abs(curY - drawingDraft.start.y)
                );
                const dimSnap = snapMatchingDimensions({
                    box: draftBox,
                    targets: snapTargets,
                    svgViewBoxZoom: currentViewport.zoom,
                    enabled: snapEnabled,
                    bypass: e.altKey,
                });
                if (dimSnap.snappedWidth) {
                    curX = drawingDraft.start.x + (curX >= drawingDraft.start.x ? dimSnap.width : -dimSnap.width);
                }
                if (dimSnap.snappedHeight) {
                    curY = drawingDraft.start.y + (curY >= drawingDraft.start.y ? dimSnap.height : -dimSnap.height);
                }
                nextGuides.push(...dimSnap.guides);
            }

            setDrawingDraft({
                ...drawingDraft,
                current: { x: curX, y: curY },
                shiftKey: e.shiftKey,
                altKey: e.altKey,
            });
            updateSnapGuides(nextGuides);
            return;
        }

        panMove({ x, y });
    });

    const handleBackgroundUp = useEvent((e: React.PointerEvent<SVGSVGElement>) => {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        }
        if (!readOnly && smoothPathEditor.handleBackgroundUp(e)) return;

        if (marqueeDraft) {
            const left = Math.min(marqueeDraft.start.x, marqueeDraft.current.x);
            const right = Math.max(marqueeDraft.start.x, marqueeDraft.current.x);
            const top = Math.min(marqueeDraft.start.y, marqueeDraft.current.y);
            const bottom = Math.max(marqueeDraft.start.y, marqueeDraft.current.y);
            const hitIds: Id[] = [];
            for (const elem of param.svgs) {
                const box = getElemWorldBox(elem, components, { x: 0, y: 0 }, measureDomBox);
                const intersects = box.right >= left && box.left <= right && box.bottom >= top && box.top <= bottom;
                if (intersects) hitIds.push(elem.id);
            }
            const nextSelected = new Set<Id>([...(marqueeDraft.shiftKey ? Array.from(selected) : []), ...hitIds]);
            dispatch(setSelected(nextSelected));
            dispatch(setMode('free'));
            setMarqueeDraft(undefined);
            return;
        }

        if (drawingDraft) {
            const finalDraft = drawingDraft;
            setDrawingDraft(undefined);
            updateSnapGuides([]);
            commitDrawnShape(finalDraft);
            return;
        }

        if (panEnd()) {
            dispatch(setActive(undefined));
            return;
        }

        if (active === 'background' && !e.shiftKey) {
            dispatch(setActive(undefined));
        }
    });

    const handleBackgroundCancel = useEvent((e: React.PointerEvent<SVGSVGElement>) => {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        }
        if (marqueeDraft) {
            setMarqueeDraft(undefined);
        }
        if (drawingDraft) {
            setDrawingDraft(undefined);
            updateSnapGuides([]);
        }
        if (panCancel()) {
            dispatch(setActive(undefined));
        }
    });

    const handlePointerDown = useEvent((node: Id, _path: Id[], e: React.PointerEvent<SVGElement>) => {
        if (readOnly || e.button === 2) return;
        if (contextMenuPos) setContextMenuPos(undefined);

        if (selectOnly) {
            e.stopPropagation();
            dispatch(setSelected(new Set<Id>([node])));
            return;
        }
        if (mode === 'select') {
            dispatch(setMode('free'));
        } else if (mode !== 'free') {
            // If user is in shape-drawing mode, let the click start drawing instead of selecting underlying shapes
            return;
        }

        e.stopPropagation();

        const el = e.currentTarget;
        el.setPointerCapture?.(e.pointerId);

        const targetId = getEffectiveCanvasSelectionId(param.svgs, node, selected);

        if (e.shiftKey) {
            if (selected.has(targetId)) {
                dispatch(removeSelected(targetId));
            } else {
                dispatch(addSelected(targetId));
            }
            return;
        }

        const alreadySelected = selected.has(targetId);

        if (!alreadySelected) {
            // Select-first-then-adjust: clicking an unselected element (or group) selects it cleanly without moving
            dispatch(setSelected(new Set<Id>([targetId])));
            return;
        }

        // Element or group is already selected -> start smart-snapped imperative drag move
        const membersToMove = expandSelectedToMembers(param.svgs, selected);
        const moveIds = new Set<Id>(membersToMove.map(m => m.id));
        const selectedBoxes: SnapBox[] = [];
        selected.forEach(selId => {
            const located = locateSvgElemById(param.svgs, selId, components);
            if (located) {
                selectedBoxes.push(getElemWorldBox(located.elem, components, located.parentOffset, measureDomBox));
            }
        });
        const startSelectedBox = unionSnapBoxes(selectedBoxes);
        const excludeFromSnap = new Set<Id>([...Array.from(selected), ...Array.from(moveIds)]);
        const snapTargets = collectSnapTargetBoxes(param.svgs, excludeFromSnap, components, measureDomBox);
        const domTargets = collectDragDomTargets(param.svgs, moveIds, components, svgRef.current);
        const overlayAxes = {
            x: domTargets.some(target => target.canMoveX),
            y: domTargets.some(target => target.canMoveY),
        };
        const currentViewport = viewportGetLatest();
        if (currentViewport.zoom !== svgViewBoxZoom) viewportCommitNow(currentViewport);

        dispatch(setActive(node));
        nodeDragRef.current = {
            nodeId: node,
            moveIds,
            startClient: { x: e.clientX, y: e.clientY },
            latestClient: { x: e.clientX, y: e.clientY },
            latestAltKey: e.altKey,
            startParam: param,
            startZoom: currentViewport.zoom,
            startSelectedBox,
            snapTargets,
            domTargets,
            overlayAxes,
            hasMoved: false,
            rafId: null,
        };
    });

    const computeDragMoveResult = useEvent((drag: NodeDragState) => {
        const clientDx = drag.latestClient.x - drag.startClient.x;
        const clientDy = drag.latestClient.y - drag.startClient.y;
        const rawDx = (clientDx * drag.startZoom) / 100;
        const rawDy = (clientDy * drag.startZoom) / 100;

        let finalDx = rawDx;
        let finalDy = rawDy;
        let guides: SnapGuide[] = [];
        if (drag.startSelectedBox) {
            const proposed = shiftSnapBox(drag.startSelectedBox, rawDx, rawDy);
            const snapped = snapMoveBox({
                proposedBox: proposed,
                targets: drag.snapTargets,
                svgViewBoxZoom: drag.startZoom,
                enabled: snapEnabled,
                bypass: drag.latestAltKey,
            });
            finalDx = rawDx + snapped.dx;
            finalDy = rawDy + snapped.dy;
            guides = snapped.guides;
        }
        if (drag.domTargets.length === 1 && drag.domTargets[0].clampDelta) {
            const clamped = drag.domTargets[0].clampDelta(finalDx, finalDy);
            finalDx = clamped.dx;
            finalDy = clamped.dy;
        }
        return { finalDx, finalDy, guides };
    });

    const cancelActiveNodeDrag = useEvent((): boolean => {
        const drag = nodeDragRef.current;
        if (!drag) return false;
        if (drag.rafId !== null) {
            window.cancelAnimationFrame(drag.rafId);
            drag.rafId = null;
        }
        nodeDragRef.current = undefined;
        restoreDragDomTransforms(drag.domTargets, dragOverlayGroupRef.current);
        updateSnapGuides([]);
        dispatch(setActive(undefined));
        return true;
    });

    const handlePointerMove = useEvent((node: Id, _path: Id[], e: React.PointerEvent<SVGElement>) => {
        if (readOnly || selectOnly) return;
        const drag = nodeDragRef.current;
        if (mode !== 'free' || !drag || drag.nodeId !== node) return;

        e.stopPropagation();

        const clientDx = e.clientX - drag.startClient.x;
        const clientDy = e.clientY - drag.startClient.y;
        if (!drag.hasMoved && Math.hypot(clientDx, clientDy) < 2) {
            return;
        }

        drag.hasMoved = true;
        drag.latestClient = { x: e.clientX, y: e.clientY };
        drag.latestAltKey = e.altKey;

        if (drag.rafId === null) {
            drag.rafId = window.requestAnimationFrame(() => {
                const current = nodeDragRef.current;
                if (!current || current !== drag) return;
                current.rafId = null;
                const { finalDx, finalDy, guides } = computeDragMoveResult(current);
                applyDragDomOffset(
                    current.domTargets,
                    dragOverlayGroupRef.current,
                    finalDx,
                    finalDy,
                    current.overlayAxes
                );
                updateSnapGuides(guides);
            });
        }
    });

    const handlePointerUp = useEvent((_node: Id, _path: Id[], e: React.PointerEvent<SVGElement>) => {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        }
        const drag = nodeDragRef.current;
        if (drag) {
            if (drag.rafId !== null) {
                window.cancelAnimationFrame(drag.rafId);
                drag.rafId = null;
            }
            nodeDragRef.current = undefined;
            restoreDragDomTransforms(drag.domTargets, dragOverlayGroupRef.current);
            updateSnapGuides([]);

            if (drag.hasMoved) {
                const { finalDx, finalDy } = computeDragMoveResult(drag);
                const movedSvgs = buildMovedSvgs(drag.startParam.svgs, drag.moveIds, finalDx, finalDy, components);
                dispatch(backupParam(drag.startParam));
                dispatch(setSvgs(movedSvgs));
            }
        }
        dispatch(setActive(undefined));
    });

    const handlePointerCancel = useEvent((_node: Id, _path: Id[], e: React.PointerEvent<SVGElement>) => {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        }
        cancelActiveNodeDrag();
    });

    const handleBackgroundWheel = useEvent((e: React.WheelEvent<SVGSVGElement>) => {
        e.stopPropagation();
        const currentViewport = viewportGetLatest();
        const newSvgViewBoxZoom = computeNextWheelZoom(
            currentViewport.zoom,
            e.deltaY,
            e.deltaMode,
            e.ctrlKey || e.metaKey
        );
        if (newSvgViewBoxZoom === currentViewport.zoom) return;

        const { x, y } = getMousePosition(e);
        const nextViewport = {
            x: currentViewport.x + (x * currentViewport.zoom) / 100 - (x * newSvgViewBoxZoom) / 100,
            y: currentViewport.y + (y * currentViewport.zoom) / 100 - (y * newSvgViewBoxZoom) / 100,
            zoom: newSvgViewBoxZoom,
        };

        viewportPreview(nextViewport);
        viewportScheduleCommit(150);
    });

    const updateSvgCursorPosition = useEvent((e: React.PointerEvent<SVGSVGElement>) => {
        const { x, y } = getMousePosition(e);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const currentViewport = viewportGetLatest();
        svgCursorPositionRef.current = pointerPosToSVGCoord(x, y, currentViewport.zoom, {
            x: currentViewport.x,
            y: currentViewport.y,
        });
    });

    const handleKeyDown = useEvent(async (e: React.KeyboardEvent<SVGSVGElement>) => {
        if (readOnly || selectOnly) return;
        if (isClipboardShortcut(e, 'c')) {
            e.preventDefault();
            await copySelectedSvg();
        } else if (isClipboardShortcut(e, 'v')) {
            e.preventDefault();
            await pasteSvg(svgCursorPositionRef.current);
        } else if (e.key.toLowerCase() === 'g' && (isMacClient ? e.metaKey : e.ctrlKey) && !e.altKey) {
            e.preventDefault();
            if (e.shiftKey) {
                handleUngroupSelected();
            } else {
                handleGroupSelected();
            }
        } else if (e.key === 'Escape') {
            if (cancelActiveNodeDrag()) {
                return;
            } else if (panCancel()) {
                dispatch(setActive(undefined));
                return;
            } else if (contextMenuPos) {
                setContextMenuPos(undefined);
            } else if (marqueeDraft) {
                setMarqueeDraft(undefined);
            } else if (drawingDraft) {
                setDrawingDraft(undefined);
                updateSnapGuides([]);
            } else if (mode !== 'free') {
                dispatch(setMode('free'));
            } else {
                dispatch(clearSelected());
            }
        } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'v') {
            dispatch(setMode('free'));
        } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'r') {
            dispatch(setMode(`svgs-${SvgsType.Rect}`));
        } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'c') {
            dispatch(setMode(`svgs-${SvgsType.Circle}`));
        } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 't') {
            dispatch(setMode(`svgs-${SvgsType.Text}`));
        } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'p') {
            dispatch(setMode(`svgs-${SvgsType.Path}`));
        } else if (isMacClient ? e.key === 'Backspace' : e.key === 'Delete') {
            if (smoothPathEditor.handleKeyDelete()) {
                e.preventDefault();
                return;
            }
            if (polygonEditor.handleKeyDelete()) {
                e.preventDefault();
                return;
            }
            if (selected.size > 0) {
                handleDeleteSelected();
            }
        } else if (e.key.startsWith('Arrow')) {
            const d = 100;
            const x_factor = e.key.endsWith('Left') ? -1 : e.key.endsWith('Right') ? 1 : 0;
            const y_factor = e.key.endsWith('Up') ? -1 : e.key.endsWith('Down') ? 1 : 0;
            const currentViewport = viewportGetLatest();
            const nextMin = pointerPosToSVGCoord(d * x_factor, d * y_factor, currentViewport.zoom, {
                x: currentViewport.x,
                y: currentViewport.y,
            });
            viewportCommitNow({ x: nextMin.x, y: nextMin.y, zoom: currentViewport.zoom });
        } else if (
            e.key.toLowerCase() === 'z' &&
            (isMacClient ? e.metaKey && !e.shiftKey : e.ctrlKey && !e.shiftKey) &&
            !e.altKey
        ) {
            if (isMacClient) e.preventDefault();
            if (history.length > 0) {
                dispatch(backupUndo(param));
                dispatch(setParam(history[history.length - 1]));
                dispatch(backupRemove());
            }
        } else if (
            ((isMacClient && e.key.toLowerCase() === 'z' && e.metaKey && e.shiftKey) ||
                (!isMacClient && e.key.toLowerCase() === 'y' && e.ctrlKey && !e.shiftKey)) &&
            !e.altKey
        ) {
            e.preventDefault();
            if (undo_history.length > 0) {
                dispatch(backupParam(param));
                dispatch(setParam(undo_history[undo_history.length - 1]));
                dispatch(backupRedo());
            }
        }
    });

    const zoomScale = getScreenToSvgScale(svgViewBoxZoom);
    const axisStrokeWidth = 0.8 * zoomScale;
    const axisColor = '#CBD5E0';

    const renderDrawingPreview = () => {
        if (!drawingDraft) return null;
        const geom = computeDraftGeometry(drawingDraft);
        const strokeW = 1.2 * zoomScale;
        const pixelFontSize = 11;

        const compositePresetUi = getCompositePresetUiByToolType(drawingDraft.type);
        if (compositePresetUi?.renderPlacementPreview) {
            return <g pointerEvents="none">{compositePresetUi.renderPlacementPreview(geom, zoomScale)}</g>;
        }

        let shapeNode: React.ReactNode = null;
        let labelText = '';
        let labelX = geom.end.x;
        let labelY = geom.top - 12 * zoomScale;

        if (drawingDraft.type === SvgsType.Rect) {
            shapeNode = (
                <rect
                    x={geom.left}
                    y={geom.top}
                    width={Math.max(0.5, geom.width)}
                    height={Math.max(0.5, geom.height)}
                    rx={1.5 * zoomScale}
                    fill="rgba(49, 130, 206, 0.16)"
                    stroke="#3182CE"
                    strokeWidth={strokeW}
                />
            );
            labelText = `${roundStep(geom.width, 0.5)} × ${roundStep(geom.height, 0.5)}`;
            labelX = geom.left + geom.width / 2;
        } else if (drawingDraft.type === SvgsType.Circle) {
            const r = Math.max(0.5, geom.dist);
            shapeNode = (
                <>
                    <circle
                        cx={geom.start.x}
                        cy={geom.start.y}
                        r={r}
                        fill="rgba(49, 130, 206, 0.16)"
                        stroke="#3182CE"
                        strokeWidth={strokeW}
                    />
                    <line
                        x1={geom.start.x}
                        y1={geom.start.y}
                        x2={geom.end.x}
                        y2={geom.end.y}
                        stroke="#DD6B20"
                        strokeWidth={strokeW}
                        strokeDasharray={`${3 * zoomScale} ${2 * zoomScale}`}
                    />
                </>
            );
            labelText = `R ${roundStep(r, 0.5)}`;
            labelX = (geom.start.x + geom.end.x) / 2;
            labelY = (geom.start.y + geom.end.y) / 2 - 12 * zoomScale;
        } else if (drawingDraft.type === SvgsType.Polygon) {
            const cx = geom.left + geom.width / 2;
            const cy = geom.top + geom.height / 2;
            shapeNode = (
                <polygon
                    transform={`translate(${cx}, ${cy})`}
                    points={buildHexagonPoints(Math.max(1, geom.width / 2), Math.max(1, geom.height / 2))}
                    fill="rgba(49, 130, 206, 0.16)"
                    stroke="#3182CE"
                    strokeWidth={strokeW}
                />
            );
            labelText = `${roundStep(geom.width, 0.5)} × ${roundStep(geom.height, 0.5)}`;
            labelX = cx;
        } else if (drawingDraft.type === SvgsType.Path) {
            shapeNode = (
                <line
                    x1={geom.start.x}
                    y1={geom.start.y}
                    x2={geom.end.x}
                    y2={geom.end.y}
                    stroke="#3182CE"
                    strokeWidth={Math.max(strokeW * 2, 2 * zoomScale)}
                    strokeLinecap="round"
                />
            );
            labelText = `L ${roundStep(geom.dist, 0.5)}`;
            labelX = (geom.start.x + geom.end.x) / 2;
            labelY = (geom.start.y + geom.end.y) / 2 - 12 * zoomScale;
        } else {
            shapeNode = (
                <rect
                    x={geom.left}
                    y={geom.top}
                    width={Math.max(2 * zoomScale, geom.width)}
                    height={Math.max(2 * zoomScale, geom.height)}
                    fill="rgba(49, 130, 206, 0.12)"
                    stroke="#3182CE"
                    strokeWidth={strokeW}
                    strokeDasharray={`${3 * zoomScale} ${2 * zoomScale}`}
                />
            );
            labelText = `${roundStep(geom.width, 0.5)} × ${roundStep(geom.height, 0.5)}`;
            labelX = geom.left + geom.width / 2;
        }

        const pillW = Math.max(pixelFontSize * 3, labelText.length * pixelFontSize * 0.65 + 10);
        const pillH = pixelFontSize + 6;

        return (
            <g pointerEvents="none">
                {shapeNode}
                {geom.dist >= 2 && (
                    <g transform={`translate(${labelX}, ${labelY}) scale(${zoomScale})`}>
                        <rect
                            x={-pillW / 2}
                            y={-pillH / 2}
                            width={pillW}
                            height={pillH}
                            rx={pillH / 3}
                            fill="#3182CE"
                        />
                        <text
                            x={0}
                            y={pixelFontSize * 0.35}
                            textAnchor="middle"
                            fontSize={pixelFontSize}
                            fill="#FFFFFF"
                            fontWeight="600"
                        >
                            {labelText}
                        </text>
                    </g>
                )}
            </g>
        );
    };

    const handleContextMenu = useEvent((e: React.MouseEvent<SVGSVGElement>) => {
        if (!svgTreeEditable) return;
        e.preventDefault();

        const rect = e.currentTarget.getBoundingClientRect();
        const relX = e.clientX - rect.left;
        const relY = e.clientY - rect.top;
        if (Number.isFinite(relX) && Number.isFinite(relY)) {
            const currentViewport = viewportGetLatest();
            const pos = pointerPosToSVGCoord(relX, relY, currentViewport.zoom, {
                x: currentViewport.x,
                y: currentViewport.y,
            });
            svgCursorPositionRef.current = pos;
            dispatch(setSvgCursorPosition(pos));
        }

        // Check whether the user right-clicked directly on an SVG shape element
        let cur = e.target as Element | null;
        let hitId: Id | undefined;
        while (cur && cur !== e.currentTarget) {
            if (cur.id && cur.id.startsWith('id_') && locateSvgElemById(param.svgs, cur.id as Id, components)) {
                hitId = cur.id as Id;
                break;
            }
            cur = cur.parentElement;
        }

        if (hitId) {
            const targetId = getEffectiveCanvasSelectionId(param.svgs, hitId, selected);
            if (!selected.has(targetId) && !selected.has(hitId)) {
                dispatch(setSelected(new Set<Id>([targetId])));
            }
        }
        setContextMenuPos({ x: e.clientX, y: e.clientY });
    });

    const cursorStyle = readOnly
        ? active === 'background'
            ? 'grabbing'
            : 'grab'
        : mode === 'select' || mode.startsWith('svgs-') || mode === 'draw-smooth-path'
          ? 'crosshair'
          : active === 'background'
            ? 'grabbing'
            : 'default';

    return (
        <div
            ref={containerRef}
            style={{
                position: 'relative',
                flex: 1,
                width: '100%',
                height: height ? `${height}px` : '100%',
                minWidth: 0,
                minHeight: 0,
                overflow: 'hidden',
            }}
        >
            <svg
                ref={svgRef}
                id="rmp-style-gen-svg"
                xmlns="http://www.w3.org/2000/svg"
                xmlnsXlink="http://www.w3.org/1999/xlink"
                width={svgWidth}
                height={svgHeight}
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                colorInterpolationFilters="sRGB"
                style={{
                    display: 'block',
                    width: '100%',
                    height: '100%',
                    userSelect: 'none',
                    touchAction: 'none',
                    backgroundColor: '#ffffff',
                    filter: canvasFilter,
                    cursor: cursorStyle,
                }}
                onPointerDown={handleBackgroundDown}
                onPointerDownCapture={updateSvgCursorPosition}
                onPointerMove={handleBackgroundMove}
                onPointerMoveCapture={updateSvgCursorPosition}
                onPointerUp={handleBackgroundUp}
                onPointerCancel={handleBackgroundCancel}
                onWheel={handleBackgroundWheel}
                onKeyDown={handleKeyDown}
                onContextMenu={handleContextMenu}
                tabIndex={0}
            >
                <g ref={viewportRef} data-testid="svg-viewport-group">
                    {/* Clean subtle canvas center axes */}
                    <line
                        id="canvas-x"
                        x1={-200000}
                        y1={0}
                        x2={200000}
                        y2={0}
                        stroke={axisColor}
                        strokeWidth={axisStrokeWidth}
                        pointerEvents="none"
                    />
                    <line
                        id="canvas-y"
                        x1={0}
                        y1={-200000}
                        x2={0}
                        y2={200000}
                        stroke={axisColor}
                        strokeWidth={axisStrokeWidth}
                        pointerEvents="none"
                    />
                    <circle cx={0} cy={0} r={2.2 * zoomScale} fill={axisColor} pointerEvents="none" />

                    {/* Standard 5px transit reference preview lines (horizontal, vertical, 45° diagonals) */}
                    {(previewLines.horizontal ||
                        previewLines.vertical ||
                        previewLines.diag45 ||
                        previewLines.diag135) && (
                        <g id="rmp-preview-lines" data-testid="canvas-preview-lines" pointerEvents="none">
                            {previewLines.horizontal && (
                                <line
                                    data-testid="preview-line-horizontal"
                                    x1={-10000}
                                    y1={0}
                                    x2={10000}
                                    y2={0}
                                    stroke="#C23A30"
                                    strokeWidth={5}
                                    strokeLinecap="round"
                                    opacity={0.85}
                                />
                            )}
                            {previewLines.vertical && (
                                <line
                                    data-testid="preview-line-vertical"
                                    x1={0}
                                    y1={-10000}
                                    x2={0}
                                    y2={10000}
                                    stroke="#C23A30"
                                    strokeWidth={5}
                                    strokeLinecap="round"
                                    opacity={0.85}
                                />
                            )}
                            {previewLines.diag45 && (
                                <line
                                    data-testid="preview-line-diag45"
                                    x1={-10000}
                                    y1={10000}
                                    x2={10000}
                                    y2={-10000}
                                    stroke="#C23A30"
                                    strokeWidth={5}
                                    strokeLinecap="round"
                                    opacity={0.85}
                                />
                            )}
                            {previewLines.diag135 && (
                                <line
                                    data-testid="preview-line-diag135"
                                    x1={-10000}
                                    y1={-10000}
                                    x2={10000}
                                    y2={10000}
                                    stroke="#C23A30"
                                    strokeWidth={5}
                                    strokeLinecap="round"
                                    opacity={0.85}
                                />
                            )}
                        </g>
                    )}

                    {!readOnly && smoothPathEditor.drawingPreviewPath && (
                        <path
                            d={smoothPathEditor.drawingPreviewPath}
                            fill="#D6ABC1"
                            opacity={0.45}
                            stroke="none"
                            pointerEvents="none"
                        />
                    )}

                    <SvgElementsLayer
                        svgs={param.svgs}
                        components={components}
                        rootPrefixes={rootPrefixes}
                        isEditable={svgNodesClickable}
                        handlePointerDown={handlePointerDown}
                        handlePointerMove={handlePointerMove}
                        handlePointerUp={handlePointerUp}
                        handlePointerCancel={handlePointerCancel}
                    />

                    {(selectOnly || Boolean(highlightAttr)) && selectOnlyBox && (
                        <g pointerEvents="none">
                            <rect
                                x={selectOnlyBox.left - 2 * zoomScale}
                                y={selectOnlyBox.top - 2 * zoomScale}
                                width={Math.max(2 * zoomScale, selectOnlyBox.width + 4 * zoomScale)}
                                height={Math.max(2 * zoomScale, selectOnlyBox.height + 4 * zoomScale)}
                                fill={
                                    highlightAttr === 'fill' ? 'rgba(221, 107, 32, 0.22)' : 'rgba(128, 90, 213, 0.08)'
                                }
                                stroke={
                                    highlightAttr === 'stroke' || highlightAttr === 'stroke-width'
                                        ? '#DD6B20'
                                        : '#805AD5'
                                }
                                strokeWidth={
                                    (highlightAttr === 'stroke' || highlightAttr === 'stroke-width' ? 3 : 1.5) *
                                    zoomScale
                                }
                                strokeDasharray={
                                    highlightAttr === 'stroke' || highlightAttr === 'stroke-width'
                                        ? undefined
                                        : `${4 * zoomScale} ${3 * zoomScale}`
                                }
                            />
                            {highlightAttr === 'r' && (
                                <g>
                                    <circle
                                        cx={selectOnlyBox.centerX}
                                        cy={selectOnlyBox.centerY}
                                        r={2.4 * zoomScale}
                                        fill="#DD6B20"
                                    />
                                    <line
                                        x1={selectOnlyBox.centerX}
                                        y1={selectOnlyBox.centerY}
                                        x2={selectOnlyBox.right}
                                        y2={selectOnlyBox.centerY}
                                        stroke="#DD6B20"
                                        strokeWidth={2.4 * zoomScale}
                                    />
                                </g>
                            )}
                            {highlightAttr === 'width' && (
                                <g>
                                    <line
                                        x1={selectOnlyBox.left}
                                        y1={selectOnlyBox.top - 8 * zoomScale}
                                        x2={selectOnlyBox.right}
                                        y2={selectOnlyBox.top - 8 * zoomScale}
                                        stroke="#3182CE"
                                        strokeWidth={2.2 * zoomScale}
                                    />
                                    <circle
                                        cx={selectOnlyBox.left}
                                        cy={selectOnlyBox.top - 8 * zoomScale}
                                        r={2.5 * zoomScale}
                                        fill="#3182CE"
                                    />
                                    <circle
                                        cx={selectOnlyBox.right}
                                        cy={selectOnlyBox.top - 8 * zoomScale}
                                        r={2.5 * zoomScale}
                                        fill="#3182CE"
                                    />
                                </g>
                            )}
                            {(highlightAttr === 'height' || highlightAttr === 'font-size') && (
                                <g>
                                    <line
                                        x1={selectOnlyBox.right + 8 * zoomScale}
                                        y1={selectOnlyBox.top}
                                        x2={selectOnlyBox.right + 8 * zoomScale}
                                        y2={selectOnlyBox.bottom}
                                        stroke="#D53F8C"
                                        strokeWidth={2.2 * zoomScale}
                                    />
                                    <circle
                                        cx={selectOnlyBox.right + 8 * zoomScale}
                                        cy={selectOnlyBox.top}
                                        r={2.5 * zoomScale}
                                        fill="#D53F8C"
                                    />
                                    <circle
                                        cx={selectOnlyBox.right + 8 * zoomScale}
                                        cy={selectOnlyBox.bottom}
                                        r={2.5 * zoomScale}
                                        fill="#D53F8C"
                                    />
                                </g>
                            )}
                            {(highlightAttr === 'rx' || highlightAttr === 'ry') && (
                                <path
                                    d={`M ${selectOnlyBox.left} ${selectOnlyBox.top + Math.min(selectOnlyBox.height / 2, 10 * zoomScale)} A ${Math.min(selectOnlyBox.width / 2, 10 * zoomScale)} ${Math.min(selectOnlyBox.height / 2, 10 * zoomScale)} 0 0 1 ${selectOnlyBox.left + Math.min(selectOnlyBox.width / 2, 10 * zoomScale)} ${selectOnlyBox.top}`}
                                    fill="none"
                                    stroke="#DD6B20"
                                    strokeWidth={3.2 * zoomScale}
                                />
                            )}
                            {highlightAttr === 'x' && (
                                <line
                                    x1={selectOnlyBox.left - 18 * zoomScale}
                                    y1={selectOnlyBox.centerY}
                                    x2={selectOnlyBox.right + 18 * zoomScale}
                                    y2={selectOnlyBox.centerY}
                                    stroke="#3182CE"
                                    strokeWidth={2 * zoomScale}
                                    strokeDasharray={`${4 * zoomScale} ${2 * zoomScale}`}
                                />
                            )}
                            {highlightAttr === 'y' && (
                                <line
                                    x1={selectOnlyBox.centerX}
                                    y1={selectOnlyBox.top - 18 * zoomScale}
                                    x2={selectOnlyBox.centerX}
                                    y2={selectOnlyBox.bottom + 18 * zoomScale}
                                    stroke="#319795"
                                    strokeWidth={2 * zoomScale}
                                    strokeDasharray={`${4 * zoomScale} ${2 * zoomScale}`}
                                />
                            )}
                        </g>
                    )}

                    {selectOnly && hoveredBox && hoveredBox.id !== Array.from(selected)[0] && (
                        <rect
                            x={hoveredBox.left - 1.5 * zoomScale}
                            y={hoveredBox.top - 1.5 * zoomScale}
                            width={Math.max(2 * zoomScale, hoveredBox.width + 3 * zoomScale)}
                            height={Math.max(2 * zoomScale, hoveredBox.height + 3 * zoomScale)}
                            fill="rgba(56, 178, 172, 0.08)"
                            stroke="#319795"
                            strokeWidth={1.4 * zoomScale}
                            strokeDasharray={`${4 * zoomScale} ${3 * zoomScale}`}
                            pointerEvents="none"
                        />
                    )}

                    {!readOnly && !selectOnly && marqueeDraft && (
                        <rect
                            x={Math.min(marqueeDraft.start.x, marqueeDraft.current.x)}
                            y={Math.min(marqueeDraft.start.y, marqueeDraft.current.y)}
                            width={Math.abs(marqueeDraft.current.x - marqueeDraft.start.x)}
                            height={Math.abs(marqueeDraft.current.y - marqueeDraft.start.y)}
                            rx={1.5 * zoomScale}
                            fill="rgba(49, 130, 206, 0.14)"
                            stroke="#3182CE"
                            strokeWidth={1.4 * zoomScale}
                            strokeDasharray={`${4 * zoomScale} ${3 * zoomScale}`}
                            pointerEvents="none"
                            data-testid="marquee-selection-rect"
                        />
                    )}

                    {!readOnly && !selectOnly && renderDrawingPreview()}

                    <g ref={dragOverlayGroupRef} data-testid="drag-overlay-group">
                        {svgTreeEditable && multiOrGroupSelectionBoxes.union && (
                            <g pointerEvents="none" data-testid="group-selection-outline">
                                {multiOrGroupSelectionBoxes.items.map(item => (
                                    <rect
                                        key={item.id}
                                        x={item.left - 1 * zoomScale}
                                        y={item.top - 1 * zoomScale}
                                        width={Math.max(1 * zoomScale, item.width + 2 * zoomScale)}
                                        height={Math.max(1 * zoomScale, item.height + 2 * zoomScale)}
                                        fill="none"
                                        stroke="#63B3ED"
                                        strokeWidth={1 * zoomScale}
                                        strokeDasharray={`${3 * zoomScale} ${2 * zoomScale}`}
                                    />
                                ))}
                                <rect
                                    x={multiOrGroupSelectionBoxes.union.left - 2.5 * zoomScale}
                                    y={multiOrGroupSelectionBoxes.union.top - 2.5 * zoomScale}
                                    width={Math.max(
                                        2 * zoomScale,
                                        multiOrGroupSelectionBoxes.union.width + 5 * zoomScale
                                    )}
                                    height={Math.max(
                                        2 * zoomScale,
                                        multiOrGroupSelectionBoxes.union.height + 5 * zoomScale
                                    )}
                                    fill="rgba(49, 130, 206, 0.04)"
                                    stroke="#3182CE"
                                    strokeWidth={1.5 * zoomScale}
                                    strokeDasharray={`${5 * zoomScale} ${3 * zoomScale}`}
                                />
                            </g>
                        )}

                        {svgTreeEditable && (
                            <>
                                <ShapeManipulatorOverlay
                                    target={shapeManipulator.target}
                                    hoveredBox={hoveredBox}
                                    metrics={shapeManipulator.metrics}
                                    activeHandle={shapeManipulator.activeHandle}
                                    activeCallout={shapeManipulator.activeCallout}
                                    handlers={shapeManipulator.handlers}
                                />
                                <SmoothPathOverlay
                                    selectedSmoothPath={smoothPathEditor.selectedSmoothPath}
                                    handleSize={smoothPathEditor.handleSize}
                                    handleSelection={smoothPathEditor.handleSelection}
                                    handlers={smoothPathEditor.overlayHandlers}
                                />
                                <PolygonOverlay
                                    selectedPolygon={polygonEditor.selectedPolygon}
                                    handleSize={polygonEditor.handleSize}
                                    handleSelection={polygonEditor.handleSelection}
                                    handlers={polygonEditor.overlayHandlers}
                                />
                            </>
                        )}
                    </g>

                    {svgTreeEditable && <SmartSnapOverlay guides={snapGuides} svgViewBoxZoom={svgViewBoxZoom} />}
                </g>
            </svg>

            {svgTreeEditable && (
                <CanvasContextMenu
                    position={contextMenuPos}
                    canGroup={canGroup}
                    canUngroup={canUngroup}
                    canCopy={canCopy}
                    canDelete={selected.size > 0}
                    onClose={() => setContextMenuPos(undefined)}
                    onGroup={handleGroupSelected}
                    onUngroup={handleUngroupSelected}
                    onCopy={() => void copySelectedSvg()}
                    onPaste={() => void pasteSvg(svgCursorPositionRef.current)}
                    onDelete={handleDeleteSelected}
                />
            )}
        </div>
    );
}
