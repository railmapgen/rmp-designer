import { RootStore } from './index';
import { DEFAULT_SVG_VIEWBOX_ZOOM, setSvgViewBoxMin, setSvgViewBoxZoom } from './runtime/runtime-slice';

export default function initStore(store: RootStore) {
    if (typeof window !== 'undefined') {
        const isMobile = window.innerWidth < 768;
        const estCanvasW = Math.max(240, window.innerWidth - (isMobile ? 40 : 380));
        const estCanvasH = Math.max(240, window.innerHeight - 44);
        const zoomScale = DEFAULT_SVG_VIEWBOX_ZOOM / 100;
        store.dispatch(setSvgViewBoxZoom(DEFAULT_SVG_VIEWBOX_ZOOM));
        store.dispatch(
            setSvgViewBoxMin({
                x: -Math.round((estCanvasW * zoomScale) / 2),
                y: -Math.round((estCanvasH * zoomScale) / 2),
            })
        );
    }
}
