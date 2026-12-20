import { COMPOSITE_PRESETS } from '../../../constants/composite-presets';
import { SvgsType, type Svgs } from '../../../constants/svgs';
import { getCompositePresetUiById } from '../composite';
import rectSvgs from './rect';
import circleSvgs from './circle';
import pathSvgs from './path';
import textSvgs from './text';
import polygonSvgs from './polygon';
import patternSvgs from './pattern';
import gSvgs from './g';
import anySvgs from './any';

const compositeSvgs = Object.fromEntries(
    COMPOSITE_PRESETS.map(preset => {
        const ui = getCompositePresetUiById(preset.id);
        if (!ui) {
            throw new Error(`Missing composite UI registration for preset "${preset.id}"`);
        }
        return [
            preset.toolType,
            {
                icon: ui.icon,
                defaultAttrBindings: {},
                displayName: preset.defaultLabel,
            } satisfies Svgs,
        ];
    })
) as Record<SvgsType.StationName, Svgs>;

const svgs: Record<SvgsType, Svgs> = {
    [SvgsType.Rect]: rectSvgs,
    [SvgsType.Circle]: circleSvgs,
    [SvgsType.Polygon]: polygonSvgs,
    [SvgsType.Path]: pathSvgs,
    [SvgsType.Text]: textSvgs,
    ...compositeSvgs,
    [SvgsType.Pattern]: patternSvgs,
    [SvgsType.G]: gSvgs,
    [SvgsType.Any]: anySvgs,
};

export default svgs;
