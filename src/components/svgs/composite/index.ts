import type { SvgsType } from '../../../constants/svgs';
import { stationNameCompositeUi } from './station-name';
import type { CompositePresetUi } from './types';

export * from './types';
export * from './station-name';

export const COMPOSITE_PRESET_UIS: CompositePresetUi[] = [stationNameCompositeUi];

export const getCompositePresetUiById = (id?: string): CompositePresetUi | undefined =>
    id ? COMPOSITE_PRESET_UIS.find(ui => ui.id === id) : undefined;

export const getCompositePresetUiByToolType = (type: SvgsType): CompositePresetUi | undefined =>
    COMPOSITE_PRESET_UIS.find(ui => ui.toolType === type);
