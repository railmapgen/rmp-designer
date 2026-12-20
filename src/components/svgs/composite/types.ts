import type React from 'react';
import type { Components } from '../../../constants/components';
import type { SvgsElem } from '../../../constants/constants';
import type { SvgsType } from '../../../constants/svgs';

export interface CompositeInspectorProps {
    elem: SvgsElem;
    components: Components[];
    onReplaceElem: (nextElem: SvgsElem) => void;
    onUpdateComponents: (nextComponents: Components[]) => void;
}

export interface CompositePresetUi {
    /** Matches CompositePresetDefinition.id */
    id: string;
    /** Matches CompositePresetDefinition.toolType */
    toolType: SvgsType;
    /** 24x24 icon rendered in the toolbar and layer tray */
    icon: JSX.Element;
    /** Custom inspector UI rendered in Edit workspace when this composite is selected */
    InspectorComponent: React.ComponentType<CompositeInspectorProps>;
    /** Optional summary UI rendered in Interact workspace when this composite is selected */
    InteractComponent?: React.ComponentType<CompositeInspectorProps>;
    /** Optional ghost preview rendered on canvas while placing the tool */
    renderPlacementPreview?: (geom: { start: { x: number; y: number } }, zoomScale: number) => React.ReactNode;
}
