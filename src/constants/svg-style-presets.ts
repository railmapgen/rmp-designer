import { createLiteralAttrBinding, type AttrBinding } from './attr-binding';
import type { Components } from './components';
import type { SvgsElem } from './constants';
import { compileAttrRecord, evaluateAttrBinding } from '../util/attr-binding';
import { getBindingForAttr } from '../util/svg-panel';

export interface SvgStylePreset {
    id: string;
    labelKey: string;
    defaultLabel: string;
    specLabel: string;
    /** Dark stage background for light/white text presets */
    darkStage?: boolean;
    /** Show a faint horizontal RMP rail line behind the preview shape */
    showTrackRef?: boolean;
    /** Optional sample text shown in the text preset thumbnail */
    previewText?: string;
    attrBindings: Record<string, AttrBinding>;
}

const lit = (value: string | number | boolean): AttrBinding => createLiteralAttrBinding(value);

export const SVG_STYLE_PRESETS: Record<string, SvgStylePreset[]> = {
    circle: [
        {
            id: 'circle-micro-3',
            labelKey: 'presets.circle.micro3',
            defaultLabel: '精致微站',
            specLabel: 'R3 · 边0.5',
            showTrackRef: true,
            attrBindings: {
                r: lit(3),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-color-ring-3',
            labelKey: 'presets.circle.colorRing3',
            defaultLabel: '线色小圆',
            specLabel: 'R3 · 边1',
            showTrackRef: true,
            attrBindings: {
                r: lit(3),
                fill: lit('#FFFFFF'),
                stroke: lit('#E4002B'),
                'stroke-width': lit(1),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-beijing-4',
            labelKey: 'presets.circle.beijing4',
            defaultLabel: '标准圆站',
            specLabel: 'R4 · 边0.5',
            showTrackRef: true,
            attrBindings: {
                r: lit(4),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-shanghai-5',
            labelKey: 'presets.circle.shanghai5',
            defaultLabel: '经典圆站',
            specLabel: 'R5 · 边1',
            showTrackRef: true,
            attrBindings: {
                r: lit(5),
                fill: lit('#FFFFFF'),
                stroke: lit('#393332'),
                'stroke-width': lit(1),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-dashed-4',
            labelKey: 'presets.circle.dashed4',
            defaultLabel: '在建虚线圆',
            specLabel: 'R4 · 虚线',
            showTrackRef: true,
            attrBindings: {
                r: lit(4),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit('1.5'),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-transfer-7',
            labelKey: 'presets.circle.transfer7',
            defaultLabel: '醒目换乘圆',
            specLabel: 'R7 · 边2',
            showTrackRef: true,
            attrBindings: {
                r: lit(7),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(2),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-solid-dot-3',
            labelKey: 'presets.circle.solidDot3',
            defaultLabel: '实心色点',
            specLabel: 'R3 · 实心',
            showTrackRef: true,
            attrBindings: {
                r: lit(3),
                fill: lit('#C23A30'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-paris-halo',
            labelKey: 'presets.circle.parisHalo',
            defaultLabel: '巴黎白晕色点',
            specLabel: 'R3.8 · 白晕1.4',
            showTrackRef: true,
            attrBindings: {
                r: lit(3.8),
                fill: lit('#0055A4'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(1.4),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-ny-express',
            labelKey: 'presets.circle.nyExpress',
            defaultLabel: '纽约快车粗环',
            specLabel: 'R4.5 · 边1.8',
            showTrackRef: true,
            attrBindings: {
                r: lit(4.5),
                fill: lit('#FFFFFF'),
                stroke: lit('#1A1A1A'),
                'stroke-width': lit(1.8),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-ny-local',
            labelKey: 'presets.circle.nyLocal',
            defaultLabel: '纽约慢车黑点',
            specLabel: 'R3.2 · 实心',
            showTrackRef: true,
            attrBindings: {
                r: lit(3.2),
                fill: lit('#1A1A1A'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.8),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-seoul-ring',
            labelKey: 'presets.circle.seoulRing',
            defaultLabel: '首尔线色厚环',
            specLabel: 'R5.5 · 边2',
            showTrackRef: true,
            attrBindings: {
                r: lit(5.5),
                fill: lit('#FFFFFF'),
                stroke: lit('#00A84D'),
                'stroke-width': lit(2),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'circle-nordic-dot',
            labelKey: 'presets.circle.nordicDot',
            defaultLabel: '北欧清透大圆',
            specLabel: 'R5 · 实心',
            showTrackRef: true,
            attrBindings: {
                r: lit(5),
                fill: lit('#0072B2'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(1.2),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
    ],
    rect: [
        {
            id: 'rect-square-3-round',
            labelKey: 'presets.rect.square3Round',
            defaultLabel: '微圆角方标',
            specLabel: '3×3 · R0.5',
            showTrackRef: true,
            attrBindings: {
                width: lit(3),
                height: lit(3),
                rx: lit(0.5),
                ry: lit(0.5),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-square-3-sharp',
            labelKey: 'presets.rect.square3Sharp',
            defaultLabel: '直角小方标',
            specLabel: '3×3 · 边0.5',
            showTrackRef: true,
            attrBindings: {
                width: lit(3),
                height: lit(3),
                rx: lit(0),
                ry: lit(0),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-tick-bar',
            labelKey: 'presets.rect.tickBar',
            defaultLabel: '刻度短柱',
            specLabel: '4×8 · 实心',
            showTrackRef: true,
            attrBindings: {
                width: lit(4),
                height: lit(8),
                rx: lit(0),
                ry: lit(0),
                fill: lit('#E4002B'),
                stroke: lit('none'),
                'stroke-width': lit(0),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-capsule-int',
            labelKey: 'presets.rect.capsuleInt',
            defaultLabel: '换乘胶囊',
            specLabel: '15×9 · 圆角',
            showTrackRef: true,
            attrBindings: {
                width: lit(15),
                height: lit(9),
                rx: lit(4.5),
                ry: lit(4.5),
                fill: lit('#FFFFFF'),
                stroke: lit('#393332'),
                'stroke-width': lit(1),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-cq-square',
            labelKey: 'presets.rect.cqSquare',
            defaultLabel: '线色圆角方站',
            specLabel: '12×12 · R2',
            showTrackRef: true,
            attrBindings: {
                width: lit(12),
                height: lit(12),
                rx: lit(2),
                ry: lit(2),
                fill: lit('#FFFFFF'),
                stroke: lit('#E4002B'),
                'stroke-width': lit(1.2),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-tokyo-badge',
            labelKey: 'presets.rect.tokyoBadge',
            defaultLabel: '竖式编号牌',
            specLabel: '10×15 · R2',
            showTrackRef: true,
            attrBindings: {
                width: lit(10),
                height: lit(15),
                rx: lit(2),
                ry: lit(2),
                fill: lit('#FFFFFF'),
                stroke: lit('#0072BC'),
                'stroke-width': lit(1.5),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-mrt-pill',
            labelKey: 'presets.rect.mrtPill',
            defaultLabel: '异形椭圆牌',
            specLabel: '18×10 · 实心',
            showTrackRef: true,
            attrBindings: {
                width: lit(18),
                height: lit(10),
                rx: lit(3),
                ry: lit(6),
                fill: lit('#009645'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(1),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-jr-black',
            labelKey: 'presets.rect.jrBlack',
            defaultLabel: '重点黑胶囊',
            specLabel: '18×9 · 枢纽',
            showTrackRef: true,
            attrBindings: {
                width: lit(18),
                height: lit(9),
                rx: lit(4.5),
                ry: lit(4.5),
                fill: lit('#000000'),
                stroke: lit('none'),
                'stroke-width': lit(0),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-aztec-squircle',
            labelKey: 'presets.rect.aztecSquircle',
            defaultLabel: '墨西哥圆方徽',
            specLabel: '11×11 · R3.2',
            showTrackRef: true,
            attrBindings: {
                width: lit(11),
                height: lit(11),
                rx: lit(3.2),
                ry: lit(3.2),
                fill: lit('#E85D04'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(1),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-swiss-pill',
            labelKey: 'presets.rect.swissPill',
            defaultLabel: '瑞士精密横标',
            specLabel: '12×7 · R1.5',
            showTrackRef: true,
            attrBindings: {
                width: lit(12),
                height: lit(7),
                rx: lit(1.5),
                ry: lit(1.5),
                fill: lit('#FFFFFF'),
                stroke: lit('#2D3748'),
                'stroke-width': lit(1.2),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-milan-block',
            labelKey: 'presets.rect.milanBlock',
            defaultLabel: '米兰现代方站',
            specLabel: '7×7 · 实心',
            showTrackRef: true,
            attrBindings: {
                width: lit(7),
                height: lit(7),
                rx: lit(0.6),
                ry: lit(0.6),
                fill: lit('#D62828'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(1),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-madrid-bar',
            labelKey: 'presets.rect.madridBar',
            defaultLabel: '马德里扁胶囊',
            specLabel: '14×6.5 · 实心',
            showTrackRef: true,
            attrBindings: {
                width: lit(14),
                height: lit(6.5),
                rx: lit(3.25),
                ry: lit(3.25),
                fill: lit('#1D3557'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.9),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-nordic-terminal',
            labelKey: 'presets.rect.nordicTerminal',
            defaultLabel: '北欧终点端帽',
            specLabel: '5×10 · R1.5',
            showTrackRef: true,
            attrBindings: {
                width: lit(5),
                height: lit(10),
                rx: lit(1.5),
                ry: lit(1.5),
                fill: lit('#0077B6'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.8),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'rect-dashed-planned',
            labelKey: 'presets.rect.dashedPlanned',
            defaultLabel: '规划虚线方站',
            specLabel: '8×8 · 虚线',
            showTrackRef: true,
            attrBindings: {
                width: lit(8),
                height: lit(8),
                rx: lit(1.5),
                ry: lit(1.5),
                fill: lit('#FFFFFF'),
                stroke: lit('#1A1A1A'),
                'stroke-width': lit(0.9),
                'stroke-dasharray': lit('2 1.2'),
                opacity: lit(1),
            },
        },
    ],
    polygon: [
        {
            id: 'polygon-hex-outline',
            labelKey: 'presets.polygon.hexOutline',
            defaultLabel: '细框六边形',
            specLabel: '白底 · 边0.5',
            showTrackRef: true,
            attrBindings: {
                points: lit('-3,-5 3,-5 6,0 3,5 -3,5 -6,0'),
                fill: lit('#FFFFFF'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-diamond',
            labelKey: 'presets.polygon.diamond',
            defaultLabel: '线色菱形站',
            specLabel: '菱形 · 边1',
            showTrackRef: true,
            attrBindings: {
                points: lit('0,-5 5,0 0,5 -5,0'),
                fill: lit('#FFFFFF'),
                stroke: lit('#E4002B'),
                'stroke-width': lit(1),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-arrow',
            labelKey: 'presets.polygon.arrow',
            defaultLabel: '方向三角',
            specLabel: '实心箭头',
            showTrackRef: true,
            attrBindings: {
                points: lit('-4,-3.5 5,0 -4,3.5'),
                fill: lit('#E4002B'),
                stroke: lit('none'),
                'stroke-width': lit(0),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-hex-solid',
            labelKey: 'presets.polygon.hexSolid',
            defaultLabel: '实心六边形',
            specLabel: '实心 · 白边',
            showTrackRef: true,
            attrBindings: {
                points: lit('-3,-5 3,-5 6,0 3,5 -3,5 -6,0'),
                fill: lit('#0072BC'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.5),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-harbour-octagon',
            labelKey: 'presets.polygon.harbourOctagon',
            defaultLabel: '悉尼八角框',
            specLabel: '八角 · 边1.4',
            showTrackRef: true,
            attrBindings: {
                points: lit('-2.3,-5.5 2.3,-5.5 5.5,-2.3 5.5,2.3 2.3,5.5 -2.3,5.5 -5.5,2.3 -5.5,-2.3'),
                fill: lit('#FFFFFF'),
                stroke: lit('#008B8B'),
                'stroke-width': lit(1.4),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-madrid-lozenge',
            labelKey: 'presets.polygon.madridLozenge',
            defaultLabel: '马德里粗菱徽',
            specLabel: '宽菱 · 边1.6',
            showTrackRef: true,
            attrBindings: {
                points: lit('0,-5.5 7,0 0,5.5 -7,0'),
                fill: lit('#FFFFFF'),
                stroke: lit('#D90429'),
                'stroke-width': lit(1.6),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-express-diamond',
            labelKey: 'presets.polygon.expressDiamond',
            defaultLabel: '实心快车菱标',
            specLabel: '菱形 · 实心',
            showTrackRef: true,
            attrBindings: {
                points: lit('0,-5 5,0 0,5 -5,0'),
                fill: lit('#0066CC'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.9),
                opacity: lit(1),
            },
        },
        {
            id: 'polygon-shield-pentagon',
            labelKey: 'presets.polygon.shieldPentagon',
            defaultLabel: '城际盾形标',
            specLabel: '盾形 · 实心',
            showTrackRef: true,
            attrBindings: {
                points: lit('-4.5,-5 4.5,-5 4.5,1 0,5.5 -4.5,1'),
                fill: lit('#1E3A8A'),
                stroke: lit('#FFFFFF'),
                'stroke-width': lit(0.8),
                opacity: lit(1),
            },
        },
    ],
    path: [
        {
            id: 'path-thin',
            labelKey: 'presets.path.thin',
            defaultLabel: '细辅助线',
            specLabel: '粗0.5 · 圆头',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#000000'),
                'stroke-width': lit(0.5),
                'stroke-linecap': lit('round'),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'path-main-line',
            labelKey: 'presets.path.mainLine',
            defaultLabel: '标准正线',
            specLabel: '粗5 · 圆头',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#C23A30'),
                'stroke-width': lit(5),
                'stroke-linecap': lit('round'),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'path-dashed',
            labelKey: 'presets.path.dashed',
            defaultLabel: '在建虚线',
            specLabel: '粗1.5 · 虚线',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#000000'),
                'stroke-width': lit(1.5),
                'stroke-linecap': lit('butt'),
                'stroke-dasharray': lit('3 2'),
                opacity: lit(1),
            },
        },
        {
            id: 'path-rail-bold',
            labelKey: 'presets.path.railBold',
            defaultLabel: '市域粗线',
            specLabel: '粗3 · 平头',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#393332'),
                'stroke-width': lit(3),
                'stroke-linecap': lit('square'),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'path-transfer-bridge',
            labelKey: 'presets.path.transferBridge',
            defaultLabel: '换乘连廊粗线',
            specLabel: '粗4 · 炭黑圆头',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#1A1A1A'),
                'stroke-width': lit(4),
                'stroke-linecap': lit('round'),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'path-tram-fine',
            labelKey: 'presets.path.tramFine',
            defaultLabel: '有轨电车细线',
            specLabel: '粗2.2 · 圆头',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#2A9D8F'),
                'stroke-width': lit(2.2),
                'stroke-linecap': lit('round'),
                'stroke-dasharray': lit(''),
                opacity: lit(1),
            },
        },
        {
            id: 'path-express-dash',
            labelKey: 'presets.path.expressDash',
            defaultLabel: '规划长虚轨',
            specLabel: '粗3.5 · 长虚线',
            attrBindings: {
                fill: lit('none'),
                stroke: lit('#0072BC'),
                'stroke-width': lit(3.5),
                'stroke-linecap': lit('butt'),
                'stroke-dasharray': lit('5 2.5'),
                opacity: lit(1),
            },
        },
    ],
    text: [
        {
            id: 'text-zh-main',
            labelKey: 'presets.text.zhMain',
            defaultLabel: '中文主站名',
            specLabel: '12号 · 居中',
            previewText: '站名',
            attrBindings: {
                className: lit('rmp-name__zh'),
                'font-size': lit(12),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-en-sub',
            labelKey: 'presets.text.enSub',
            defaultLabel: '英文副站名',
            specLabel: '6.5号 · 居中',
            previewText: 'Station',
            attrBindings: {
                className: lit('rmp-name__en'),
                'font-size': lit(6.5),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-badge-white',
            labelKey: 'presets.text.badgeWhite',
            defaultLabel: '站牌白字编号',
            specLabel: '7号 · 粗体白',
            darkStage: true,
            previewText: 'G01',
            attrBindings: {
                className: lit('rmp-name__tokyo_en'),
                'font-size': lit(7),
                'font-weight': lit('bold'),
                fill: lit('#FFFFFF'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('central'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-mtr-zh',
            labelKey: 'presets.text.mtrZh',
            defaultLabel: '港铁风格中文',
            specLabel: '10号 · 港铁',
            previewText: '站名',
            attrBindings: {
                className: lit('rmp-name__mtr__zh'),
                'font-size': lit(10),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-jr-ja',
            labelKey: 'presets.text.jrJa',
            defaultLabel: '日系轨交字体',
            specLabel: '10号 · JR',
            previewText: '東京',
            attrBindings: {
                className: lit('rmp-name__jreast_ja'),
                'font-size': lit(10),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-euro-sans',
            labelKey: 'presets.text.euroSans',
            defaultLabel: '欧陆无衬线站名',
            specLabel: '9号 · 柏林风',
            previewText: 'Zürich',
            attrBindings: {
                className: lit('rmp-name__berlin'),
                'font-size': lit(9),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-tube-classic',
            labelKey: 'presets.text.tubeClassic',
            defaultLabel: '英伦经典站名',
            specLabel: '9号 · 伦敦风',
            previewText: 'Central',
            attrBindings: {
                className: lit('rmp-name__tube'),
                'font-size': lit(9),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-code-dark',
            labelKey: 'presets.text.codeDark',
            defaultLabel: '白底圆内站码',
            specLabel: '5.5号 · 居中黑',
            previewText: '201',
            attrBindings: {
                className: lit('rmp-name__tokyo_en'),
                'font-size': lit(5.5),
                'font-weight': lit('bold'),
                fill: lit('#1A1A1A'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('central'),
                opacity: lit(1),
            },
        },
        {
            id: 'text-mrt-en',
            labelKey: 'presets.text.mrtEn',
            defaultLabel: '现代清晰英文',
            specLabel: '8号 · 几何体',
            previewText: 'Harbour',
            attrBindings: {
                className: lit('rmp-name__mrt'),
                'font-size': lit(8),
                'font-weight': lit('normal'),
                fill: lit('#000000'),
                'text-anchor': lit('middle'),
                'dominant-baseline': lit('auto'),
                opacity: lit(1),
            },
        },
    ],
};

export const getStylePresetsForType = (type: string): SvgStylePreset[] => SVG_STYLE_PRESETS[type] ?? [];

/**
 * Applies a style preset to an element while preserving its x/y position and unrelated attributes.
 */
export const applyStylePresetToElem = (elem: SvgsElem, preset: SvgStylePreset, components: Components[]): SvgsElem => {
    const nextAttrBindings: Record<string, AttrBinding> = {
        ...(elem.attrBindings ?? {}),
    };

    Object.entries(preset.attrBindings).forEach(([key, binding]) => {
        nextAttrBindings[key] = structuredClone(binding);
    });

    return {
        ...elem,
        attrBindings: nextAttrBindings,
        attrs: compileAttrRecord(elem.attrs, nextAttrBindings, components),
    };
};

const normalizeComparableValue = (value: unknown): string => {
    if (value === undefined || value === null) return '';
    if (typeof value === 'number') return String(Number(value.toFixed(4)));
    const str = String(value).trim();
    if (/^#[0-9a-f]{3,8}$/i.test(str)) return str.toUpperCase();
    if (str === 'white') return '#FFFFFF';
    if (str === 'black') return '#000000';
    return str;
};

/**
 * Returns the id of the style preset that matches the element's current evaluated values, if any.
 */
export const matchStylePreset = (
    elem: SvgsElem,
    presets: SvgStylePreset[],
    components: Components[]
): string | undefined => {
    for (const preset of presets) {
        const matched = Object.entries(preset.attrBindings).every(([key, presetBinding]) => {
            const currentBinding = getBindingForAttr(key, elem, components);
            const currentEval = evaluateAttrBinding(currentBinding, { components });
            const presetEval = evaluateAttrBinding(presetBinding, { components });
            if (currentEval.error || presetEval.error) return false;
            return normalizeComparableValue(currentEval.value) === normalizeComparableValue(presetEval.value);
        });
        if (matched) return preset.id;
    }
    return undefined;
};
