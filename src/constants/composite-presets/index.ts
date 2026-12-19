import type { SvgsElem } from '../constants';
import type { SvgsType } from '../svgs';
import { stationNameCompositePreset } from './station-name';
import type { CompositePresetDefinition } from './types';

export * from './types';
export * from './station-name';

/**
 * Central registry for all managed composite preset tools.
 * Register new composite tools here to automatically enable toolbar buttons,
 * canvas placement, undoable variable auto-creation, locked-container handling,
 * custom dragging, and custom Inspector/Interact panels.
 */
export const COMPOSITE_PRESETS: CompositePresetDefinition[] = [stationNameCompositePreset];

export const getCompositePresetById = (id?: string): CompositePresetDefinition | undefined =>
    id ? COMPOSITE_PRESETS.find(preset => preset.id === id) : undefined;

export const getCompositePresetByToolType = (type: SvgsType): CompositePresetDefinition | undefined =>
    COMPOSITE_PRESETS.find(preset => preset.toolType === type);

export const isCompositePresetElem = (elem: SvgsElem): boolean =>
    Boolean(elem.compositePresetId && getCompositePresetById(elem.compositePresetId));

/**
 * Returns true when a container element locks its internal children from direct selection
 * and editing (either a locked Pattern graphic or a lockChildren Composite Preset).
 */
export const isLockedContainerElem = (elem: SvgsElem): boolean => {
    if (elem.isPattern) return true;
    const preset = getCompositePresetById(elem.compositePresetId);
    return Boolean(preset?.lockChildren);
};
