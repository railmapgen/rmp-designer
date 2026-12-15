import type React from 'react';
import type { Components } from '../components';
import type { Id, SvgsElem } from '../constants';
import type { SvgsType } from '../svgs';

export interface CompositeDragCapability {
    /** Whether the composite can move horizontally / vertically in the current state */
    canMoveX: boolean;
    canMoveY: boolean;
    /** Optional delta clamp applied to both 60fps DOM preview and final drag commit */
    clampDelta?: (dx: number, dy: number) => { dx: number; dy: number };
}

export interface CompositeCreateResult {
    elem: SvgsElem;
    nextComponents: Components[];
    addedComponents: Components[];
}

export interface CompositeInspectorProps {
    elem: SvgsElem;
    components: Components[];
    onReplaceElem: (nextElem: SvgsElem) => void;
    onUpdateComponents: (nextComponents: Components[]) => void;
}

export interface CompositePresetDefinition {
    /** Unique identifier stored in SvgsElem.compositePresetId */
    id: string;
    /** Corresponding SvgsType tool mode */
    toolType: SvgsType;
    /** i18n key and fallback label used in the toolbar, layer tray, and inspector badge */
    labelKey: string;
    defaultLabel: string;
    /** 24x24 icon rendered in the toolbar and layer tray */
    icon: JSX.Element;
    /** Chakra UI colorScheme for badges and icon accents */
    badgeColorScheme?: string;
    /** When true, internal children stay locked to this composite root on canvas and in LayerTray */
    lockChildren: boolean;
    /** When false/omitted, generic canvas scale/rotate manipulator handles are hidden */
    allowTransformHandles?: boolean;
    /** Create a new composite SvgsElem and ensure any required variables exist */
    create: (
        anchorX: number,
        anchorY: number,
        components: Components[],
        options?: { id?: Id; label?: string }
    ) => CompositeCreateResult;
    /** Describe canvas dragging axes and optional delta clamping for the current variable state */
    getDragCapability?: (elem: SvgsElem, components: Components[]) => CompositeDragCapability;
    /** Commit a canvas drag delta (dx, dy) into an updated SvgsElem */
    applyDragDelta?: (elem: SvgsElem, dx: number, dy: number, components: Components[]) => SvgsElem;
    /** Custom inspector UI rendered in Edit workspace when this composite is selected */
    InspectorComponent: React.ComponentType<CompositeInspectorProps>;
    /** Optional summary UI rendered in Interact workspace when this composite is selected */
    InteractComponent?: React.ComponentType<CompositeInspectorProps>;
    /** Optional ghost preview rendered on canvas while placing the tool */
    renderPlacementPreview?: (geom: { start: { x: number; y: number } }, zoomScale: number) => React.ReactNode;
}
