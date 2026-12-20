import { Box, Flex, HStack, Text, Tooltip, useColorModeValue } from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Components } from '../../constants/components';
import type { SvgsElem } from '../../constants/constants';
import { getPatternPresetById, getPatternSlotBindings } from '../../constants/pattern-presets';
import { evaluateSvgAttrs } from '../../util/attr-binding';

const PURPLE = '#805AD5';
const BLUE = '#3182CE';
const ORANGE = '#DD6B20';
const TEAL = '#319795';
const PINK = '#D53F8C';

/**
 * 28x28 self-explanatory visual pictogram for every shape attribute.
 * Allows non-technical users to recognize what a property controls without reading jargon.
 */
export const AttrPictogram = (props: {
    attrKey: string;
    liveColor?: string;
    isBound?: boolean;
    isHighlighted?: boolean;
}) => {
    const { attrKey, liveColor, isBound, isHighlighted } = props;
    const bg = useColorModeValue('gray.100', 'gray.700');
    const boundBg = useColorModeValue('purple.50', 'rgba(128, 90, 213, 0.24)');
    const borderColor = isHighlighted ? ORANGE : isBound ? PURPLE : useColorModeValue('gray.200', 'gray.600');
    const ink = useColorModeValue('#2D3748', '#EDF2F7');
    const subtle = useColorModeValue('#A0AEC0', '#718096');

    const safeColor = liveColor && liveColor !== 'none' && liveColor !== 'transparent' ? liveColor : undefined;

    const renderGlyph = () => {
        if (attrKey === 'fill' || attrKey.startsWith('pattern-slot-')) {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <rect
                        x="4"
                        y="4"
                        width="16"
                        height="16"
                        rx="4"
                        fill={safeColor ?? 'none'}
                        stroke={safeColor ? subtle : '#E53E3E'}
                        strokeWidth="1.6"
                    />
                    {!safeColor && <line x1="6" y1="18" x2="18" y2="6" stroke="#E53E3E" strokeWidth="1.8" />}
                </svg>
            );
        }

        if (attrKey === 'stroke') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <rect
                        x="4.5"
                        y="4.5"
                        width="15"
                        height="15"
                        rx="4"
                        fill="none"
                        stroke={safeColor ?? '#E53E3E'}
                        strokeWidth="3.2"
                    />
                    {!safeColor && <line x1="6" y1="18" x2="18" y2="6" stroke="#E53E3E" strokeWidth="1.6" />}
                </svg>
            );
        }

        if (attrKey === 'stroke-width') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <line x1="4" y1="6" x2="20" y2="6" stroke={ink} strokeWidth="1.2" strokeLinecap="round" />
                    <line x1="4" y1="12" x2="20" y2="12" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
                    <line x1="4" y1="18.5" x2="20" y2="18.5" stroke={TEAL} strokeWidth="4.2" strokeLinecap="round" />
                </svg>
            );
        }

        if (attrKey === 'r') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <circle cx="12" cy="12" r="8" fill="none" stroke={subtle} strokeWidth="1.6" />
                    <circle cx="12" cy="12" r="1.8" fill={ORANGE} />
                    <line x1="12" y1="12" x2="19.5" y2="12" stroke={ORANGE} strokeWidth="2" />
                    <polygon points="17.5,9.5 21,12 17.5,14.5" fill={ORANGE} />
                </svg>
            );
        }

        if (attrKey === 'width') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <rect x="4" y="10" width="16" height="9" rx="2" fill="none" stroke={subtle} strokeWidth="1.5" />
                    <line x1="5" y1="5.5" x2="19" y2="5.5" stroke={BLUE} strokeWidth="1.8" />
                    <polygon points="7.5,3.2 3.5,5.5 7.5,7.8" fill={BLUE} />
                    <polygon points="16.5,3.2 20.5,5.5 16.5,7.8" fill={BLUE} />
                </svg>
            );
        }

        if (attrKey === 'height') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <rect x="4" y="4" width="10" height="16" rx="2" fill="none" stroke={subtle} strokeWidth="1.5" />
                    <line x1="18.5" y1="5" x2="18.5" y2="19" stroke={PINK} strokeWidth="1.8" />
                    <polygon points="16.2,7.5 18.5,3.5 20.8,7.5" fill={PINK} />
                    <polygon points="16.2,16.5 18.5,20.5 20.8,16.5" fill={PINK} />
                </svg>
            );
        }

        if (attrKey === 'rx' || attrKey === 'ry' || attrKey === 'radius-corner') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <path
                        d="M 5 19 L 5 12 A 7 7 0 0 1 12 5 L 19 5"
                        fill="none"
                        stroke={ORANGE}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                    />
                    <path d="M 5 12 L 5 5 L 12 5" fill="none" stroke={subtle} strokeWidth="1.2" strokeDasharray="2 2" />
                    <circle cx="11" cy="11" r="2" fill={ORANGE} />
                </svg>
            );
        }

        if (attrKey === 'x') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <line x1="3" y1="12" x2="21" y2="12" stroke={BLUE} strokeWidth="1.8" />
                    <polygon points="6.5,9.5 2.5,12 6.5,14.5" fill={BLUE} />
                    <polygon points="17.5,9.5 21.5,12 17.5,14.5" fill={BLUE} />
                    <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill={ink} />
                </svg>
            );
        }

        if (attrKey === 'y') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <line x1="12" y1="3" x2="12" y2="21" stroke={TEAL} strokeWidth="1.8" />
                    <polygon points="9.5,6.5 12,2.5 14.5,6.5" fill={TEAL} />
                    <polygon points="9.5,17.5 12,21.5 14.5,17.5" fill={TEAL} />
                    <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill={ink} />
                </svg>
            );
        }

        if (attrKey === 'opacity') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <rect x="4" y="4" width="8" height="8" fill={ink} opacity="1" />
                    <rect x="12" y="4" width="8" height="8" fill={ink} opacity="0.55" />
                    <rect x="4" y="12" width="8" height="8" fill={ink} opacity="0.55" />
                    <rect x="12" y="12" width="8" height="8" fill={ink} opacity="0.18" />
                    <rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke={subtle} strokeWidth="1.2" />
                </svg>
            );
        }

        if (attrKey === '_rmp_children_text') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke={subtle} strokeWidth="1.4" />
                    <text x="12" y="15.5" textAnchor="middle" fontSize="10" fontWeight="bold" fill={ink}>
                        Aa
                    </text>
                </svg>
            );
        }

        if (attrKey === 'font-size') {
            return (
                <svg viewBox="0 0 24 24" width="22" height="22">
                    <text x="5" y="17" fontSize="9" fontWeight="bold" fill={subtle}>
                        a
                    </text>
                    <text x="11" y="18" fontSize="15" fontWeight="bold" fill={BLUE}>
                        A
                    </text>
                </svg>
            );
        }

        return (
            <svg viewBox="0 0 24 24" width="22" height="22">
                <circle cx="12" cy="12" r="5" fill="none" stroke={ink} strokeWidth="1.8" />
            </svg>
        );
    };

    return (
        <Flex
            w="28px"
            h="28px"
            borderRadius="md"
            bg={isBound ? boundBg : bg}
            borderWidth="1.5px"
            borderColor={borderColor}
            align="center"
            justify="center"
            flexShrink={0}
            transition="all 0.12s"
        >
            {renderGlyph()}
        </Flex>
    );
};

interface ShapeAnatomyDiagramProps {
    elem: SvgsElem;
    components: Components[];
    boundKeys: Set<string>;
    activeAttrKey?: string;
    hoveredAttrKey?: string;
    hintText?: string;
    onSelectAttr: (attrKey: string) => void;
    onHoverAttr: (attrKey: string | undefined) => void;
}

/**
 * Interactive miniature visual blueprint of the selected element.
 * Clicking any visual part (corner, border, fill, radius, width, height, position) focuses that property card below.
 */
export const ShapeAnatomyDiagram = (props: ShapeAnatomyDiagramProps) => {
    const { elem, components, boundKeys, activeAttrKey, hoveredAttrKey, hintText, onSelectAttr, onHoverAttr } = props;
    const { t } = useTranslation();

    const stageBg = useColorModeValue('#F7FAFC', '#1A202C');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const subtleInk = useColorModeValue('#718096', '#A0AEC0');
    const strongInk = useColorModeValue('#2D3748', '#EDF2F7');

    const { attrs } = React.useMemo(
        () => evaluateSvgAttrs(elem.attrs, elem.attrBindings, components),
        [components, elem.attrBindings, elem.attrs]
    );

    const fillVal = typeof attrs.fill === 'string' && attrs.fill !== 'none' ? attrs.fill : '#E2E8F0';
    const strokeVal = typeof attrs.stroke === 'string' && attrs.stroke !== 'none' ? attrs.stroke : '#4A5568';
    const isHot = (key: string) => hoveredAttrKey === key || activeAttrKey === key;
    const isBound = (key: string) => boundKeys.has(key);

    const hotspotColor = (key: string, defaultColor: string) =>
        isHot(key) ? ORANGE : isBound(key) ? PURPLE : defaultColor;

    const renderHotspotDot = (key: string, cx: number, cy: number, title: string, color = BLUE) => {
        const active = isHot(key);
        const bound = isBound(key);
        const fill = active ? ORANGE : bound ? PURPLE : '#FFFFFF';
        const stroke = active ? ORANGE : bound ? '#FFFFFF' : color;
        return (
            <g
                key={key}
                cursor="pointer"
                onClick={() => onSelectAttr(key)}
                onMouseEnter={() => onHoverAttr(key)}
                onMouseLeave={() => onHoverAttr(undefined)}
                data-testid={`anatomy-hotspot-${key}`}
            >
                <title>{title}</title>
                <circle cx={cx} cy={cy} r={active ? 7.5 : 6} fill="transparent" />
                <circle cx={cx} cy={cy} r={active ? 4.8 : 3.8} fill={fill} stroke={stroke} strokeWidth={1.6} />
            </g>
        );
    };

    const renderDiagram = () => {
        if (elem.isPattern) {
            const preset = getPatternPresetById(elem.patternPresetId);
            const slots = preset ? getPatternSlotBindings(elem, components) : [];
            return (
                <svg viewBox="0 0 240 92" width="100%" height="92" style={{ display: 'block' }}>
                    {/* Position origin crosshair */}
                    <g
                        cursor="pointer"
                        onClick={() => onSelectAttr('x')}
                        onMouseEnter={() => onHoverAttr('x')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                    >
                        <line
                            x1="22"
                            y1="46"
                            x2="54"
                            y2="46"
                            stroke={hotspotColor('x', subtleInk)}
                            strokeWidth="1.4"
                            strokeDasharray="3 2"
                        />
                        <line
                            x1="38"
                            y1="30"
                            x2="38"
                            y2="62"
                            stroke={hotspotColor('y', subtleInk)}
                            strokeWidth="1.4"
                            strokeDasharray="3 2"
                        />
                        <circle cx="38" cy="46" r="3" fill={hotspotColor('x', BLUE)} />
                    </g>

                    {/* Center pattern frame */}
                    <rect
                        x="90"
                        y="16"
                        width="60"
                        height="60"
                        rx="12"
                        fill={useColorModeValue('#FFFFFF', '#2D3748')}
                        stroke={isHot('opacity') ? ORANGE : PURPLE}
                        strokeWidth="1.6"
                        strokeDasharray="4 2"
                        cursor="pointer"
                        onClick={() => onSelectAttr('opacity')}
                        onMouseEnter={() => onHoverAttr('opacity')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                    />
                    {/* Color slot orbs */}
                    {slots.length > 0 ? (
                        slots.map((s, idx) => {
                            const key = `pattern-slot-${s.slot.id}`;
                            const cx = 120 + (idx - (slots.length - 1) / 2) * 18;
                            return (
                                <g
                                    key={key}
                                    cursor="pointer"
                                    onClick={() => onSelectAttr(key)}
                                    onMouseEnter={() => onHoverAttr(key)}
                                    onMouseLeave={() => onHoverAttr(undefined)}
                                    data-testid={`anatomy-hotspot-${key}`}
                                >
                                    <circle
                                        cx={cx}
                                        cy={46}
                                        r={isHot(key) ? 10 : 8}
                                        fill={s.evaluatedColor}
                                        stroke={isHot(key) ? ORANGE : isBound(key) ? PURPLE : '#FFFFFF'}
                                        strokeWidth={isHot(key) || isBound(key) ? 2.4 : 1.5}
                                    />
                                </g>
                            );
                        })
                    ) : (
                        <text x="120" y="50" textAnchor="middle" fontSize="11" fill={subtleInk}>
                            Pattern
                        </text>
                    )}

                    {/* Opacity visual badge on right */}
                    <g
                        cursor="pointer"
                        onClick={() => onSelectAttr('opacity')}
                        onMouseEnter={() => onHoverAttr('opacity')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                    >
                        <rect x="186" y="34" width="12" height="12" fill={strongInk} opacity="0.9" />
                        <rect x="198" y="34" width="12" height="12" fill={strongInk} opacity="0.45" />
                        <rect x="186" y="46" width="12" height="12" fill={strongInk} opacity="0.45" />
                        <rect x="198" y="46" width="12" height="12" fill={strongInk} opacity="0.15" />
                        <rect
                            x="186"
                            y="34"
                            width="24"
                            height="24"
                            rx="3"
                            fill="none"
                            stroke={hotspotColor('opacity', subtleInk)}
                            strokeWidth="1.5"
                        />
                    </g>
                </svg>
            );
        }

        if (elem.type === 'circle') {
            return (
                <svg viewBox="0 0 240 96" width="100%" height="96" style={{ display: 'block' }}>
                    {/* Origin crosshair */}
                    <line x1="62" y1="48" x2="178" y2="48" stroke={subtleInk} strokeOpacity="0.25" strokeWidth="1" />
                    <line x1="120" y1="10" x2="120" y2="86" stroke={subtleInk} strokeOpacity="0.25" strokeWidth="1" />

                    {/* Interactive Circle Fill */}
                    <circle
                        cx="120"
                        cy="48"
                        r="28"
                        fill={fillVal}
                        stroke="none"
                        cursor="pointer"
                        onClick={() => onSelectAttr('fill')}
                        onMouseEnter={() => onHoverAttr('fill')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-fill"
                    />
                    {/* Interactive Circle Border (Stroke / Stroke-Width) */}
                    <circle
                        cx="120"
                        cy="48"
                        r="28"
                        fill="none"
                        stroke={isHot('stroke') || isHot('stroke-width') ? ORANGE : strokeVal}
                        strokeWidth={isHot('stroke-width') ? 6 : 3.5}
                        cursor="pointer"
                        onClick={() => onSelectAttr('stroke')}
                        onMouseEnter={() => onHoverAttr('stroke')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-stroke"
                    />

                    {/* Radius arrow diagram */}
                    <g
                        cursor="pointer"
                        onClick={() => onSelectAttr('r')}
                        onMouseEnter={() => onHoverAttr('r')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-r"
                    >
                        <line
                            x1="120"
                            y1="48"
                            x2="147"
                            y2="48"
                            stroke={hotspotColor('r', ORANGE)}
                            strokeWidth={isHot('r') ? 2.6 : 1.8}
                        />
                        <polygon points="143,44.5 149,48 143,51.5" fill={hotspotColor('r', ORANGE)} />
                        <text
                            x="133"
                            y="42"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="bold"
                            fill={hotspotColor('r', ORANGE)}
                        >
                            R
                        </text>
                    </g>

                    {/* Position center dot */}
                    {renderHotspotDot('x', 120, 48, t('inspector.fields.positionXY'), BLUE)}
                    {/* Stroke-width indicator at bottom */}
                    <line
                        x1="120"
                        y1="76"
                        x2="120"
                        y2="85"
                        stroke={hotspotColor('stroke-width', TEAL)}
                        strokeWidth="1.6"
                        strokeDasharray="2 2"
                    />
                    {renderHotspotDot('stroke-width', 120, 86, t('inspector.fields.strokeWidth'), TEAL)}
                    {/* Fill hotspot on left interior */}
                    {renderHotspotDot('fill', 104, 48, t('inspector.fields.fill'), BLUE)}
                    {/* Border color hotspot on top */}
                    {renderHotspotDot('stroke', 120, 20, t('inspector.fields.stroke'), TEAL)}
                </svg>
            );
        }

        if (elem.type === 'rect') {
            return (
                <svg viewBox="0 0 240 100" width="100%" height="100" style={{ display: 'block' }}>
                    {/* Width dimension bar at top */}
                    <g
                        cursor="pointer"
                        onClick={() => onSelectAttr('width')}
                        onMouseEnter={() => onHoverAttr('width')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-width"
                    >
                        <line
                            x1="70"
                            y1="14"
                            x2="170"
                            y2="14"
                            stroke={hotspotColor('width', BLUE)}
                            strokeWidth={isHot('width') ? 2.4 : 1.5}
                        />
                        <polygon points="75,11 69,14 75,17" fill={hotspotColor('width', BLUE)} />
                        <polygon points="165,11 171,14 165,17" fill={hotspotColor('width', BLUE)} />
                        <rect x="111" y="6" width="18" height="15" rx="3" fill={stageBg} />
                        <text
                            x="120"
                            y="17"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="bold"
                            fill={hotspotColor('width', BLUE)}
                        >
                            W
                        </text>
                    </g>

                    {/* Height dimension bar on right */}
                    <g
                        cursor="pointer"
                        onClick={() => onSelectAttr('height')}
                        onMouseEnter={() => onHoverAttr('height')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-height"
                    >
                        <line
                            x1="184"
                            y1="26"
                            x2="184"
                            y2="76"
                            stroke={hotspotColor('height', PINK)}
                            strokeWidth={isHot('height') ? 2.4 : 1.5}
                        />
                        <polygon points="181,31 184,25 187,31" fill={hotspotColor('height', PINK)} />
                        <polygon points="181,71 184,77 187,71" fill={hotspotColor('height', PINK)} />
                        <rect x="176" y="44" width="16" height="14" rx="3" fill={stageBg} />
                        <text
                            x="184"
                            y="54"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="bold"
                            fill={hotspotColor('height', PINK)}
                        >
                            H
                        </text>
                    </g>

                    {/* Main Rectangle Fill */}
                    <rect
                        x="70"
                        y="26"
                        width="100"
                        height="50"
                        rx="11"
                        fill={fillVal}
                        stroke="none"
                        cursor="pointer"
                        onClick={() => onSelectAttr('fill')}
                        onMouseEnter={() => onHoverAttr('fill')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-fill"
                    />
                    {/* Main Rectangle Stroke */}
                    <rect
                        x="70"
                        y="26"
                        width="100"
                        height="50"
                        rx="11"
                        fill="none"
                        stroke={isHot('stroke') || isHot('stroke-width') ? ORANGE : strokeVal}
                        strokeWidth={isHot('stroke-width') ? 5.5 : 3}
                        cursor="pointer"
                        onClick={() => onSelectAttr('stroke')}
                        onMouseEnter={() => onHoverAttr('stroke')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-stroke"
                    />

                    {/* Corner radius arc indicator */}
                    <g
                        cursor="pointer"
                        onClick={() => onSelectAttr('rx')}
                        onMouseEnter={() => onHoverAttr('rx')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-rx"
                    >
                        <path
                            d="M 70 38 A 12 12 0 0 1 82 26"
                            fill="none"
                            stroke={hotspotColor('rx', ORANGE)}
                            strokeWidth="3"
                        />
                        {renderHotspotDot('rx', 82, 36, t('inspector.fields.cornerRadius'), ORANGE)}
                    </g>

                    {/* Fill center dot */}
                    {renderHotspotDot('fill', 120, 51, t('inspector.fields.fill'), BLUE)}
                    {/* Position origin dot at top-left */}
                    {renderHotspotDot('x', 70, 26, t('inspector.fields.positionXY'), BLUE)}
                    {/* Stroke-width dot at bottom */}
                    <line
                        x1="120"
                        y1="76"
                        x2="120"
                        y2="87"
                        stroke={hotspotColor('stroke-width', TEAL)}
                        strokeWidth="1.5"
                        strokeDasharray="2 2"
                    />
                    {renderHotspotDot('stroke-width', 120, 88, t('inspector.fields.strokeWidth'), TEAL)}
                </svg>
            );
        }

        if (elem.type === 'text' || elem.type === 'tspan') {
            const sample = String(attrs._rmp_children_text ?? '站名').slice(0, 6);
            return (
                <svg viewBox="0 0 240 90" width="100%" height="90" style={{ display: 'block' }}>
                    {/* Baseline & anchor */}
                    <line x1="40" y1="62" x2="200" y2="62" stroke={subtleInk} strokeWidth="1" strokeDasharray="3 2" />
                    <text
                        x="120"
                        y="56"
                        textAnchor="middle"
                        fontSize="26"
                        fontWeight="bold"
                        fill={isHot('fill') ? ORANGE : fillVal === '#E2E8F0' ? strongInk : fillVal}
                        cursor="pointer"
                        onClick={() => onSelectAttr('_rmp_children_text')}
                        onMouseEnter={() => onHoverAttr('_rmp_children_text')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-_rmp_children_text"
                    >
                        {sample || 'Aa'}
                    </text>

                    {/* Font size vertical arrow */}
                    <g
                        cursor="pointer"
                        onClick={() => onSelectAttr('font-size')}
                        onMouseEnter={() => onHoverAttr('font-size')}
                        onMouseLeave={() => onHoverAttr(undefined)}
                        data-testid="anatomy-hotspot-font-size"
                    >
                        <line
                            x1="182"
                            y1="30"
                            x2="182"
                            y2="62"
                            stroke={hotspotColor('font-size', PINK)}
                            strokeWidth="1.8"
                        />
                        <polygon points="179,35 182,29 185,35" fill={hotspotColor('font-size', PINK)} />
                        <polygon points="179,57 182,63 185,57" fill={hotspotColor('font-size', PINK)} />
                        <text x="195" y="49" fontSize="10" fontWeight="bold" fill={hotspotColor('font-size', PINK)}>
                            Aa
                        </text>
                    </g>

                    {renderHotspotDot('x', 120, 62, t('inspector.fields.positionXY'), BLUE)}
                    {renderHotspotDot('fill', 58, 46, t('inspector.fields.textColor'), ORANGE)}
                </svg>
            );
        }

        // Generic shape (path / polygon / ellipse / group)
        return (
            <svg viewBox="0 0 240 88" width="100%" height="88" style={{ display: 'block' }}>
                <polygon
                    points="96,18 144,18 164,44 144,70 96,70 76,44"
                    fill={fillVal}
                    stroke={isHot('stroke') || isHot('stroke-width') ? ORANGE : strokeVal}
                    strokeWidth={isHot('stroke-width') ? 5.5 : 3}
                    cursor="pointer"
                    onClick={() => onSelectAttr('fill')}
                    onMouseEnter={() => onHoverAttr('fill')}
                    onMouseLeave={() => onHoverAttr(undefined)}
                />
                {renderHotspotDot('fill', 120, 44, t('inspector.fields.fill'), BLUE)}
                {renderHotspotDot('stroke', 144, 18, t('inspector.fields.stroke'), TEAL)}
                {renderHotspotDot('stroke-width', 120, 70, t('inspector.fields.strokeWidth'), TEAL)}
                {renderHotspotDot('x', 76, 44, t('inspector.fields.positionXY'), BLUE)}
            </svg>
        );
    };

    return (
        <Box
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="md"
            bg={stageBg}
            overflow="hidden"
            mb={2.5}
            data-testid="shape-anatomy-diagram"
        >
            {renderDiagram()}
            <Flex
                px={2.5}
                py={1}
                borderTopWidth="1px"
                borderTopColor={borderColor}
                justify="space-between"
                align="center"
                gap={2}
                fontSize="2xs"
                color={subtleInk}
            >
                <Text noOfLines={1} minW={0}>
                    {hintText ?? t('interactWorkspace.anatomyHint')}
                </Text>
                <HStack spacing={2} flexShrink={0}>
                    <Tooltip label={t('interactWorkspace.boundBadge')}>
                        <HStack spacing={1}>
                            <Box w="7px" h="7px" borderRadius="full" bg={PURPLE} />
                            <Text>{t('interactWorkspace.boundBadge')}</Text>
                        </HStack>
                    </Tooltip>
                    <Tooltip label={t('interactWorkspace.anatomyCurrent')}>
                        <HStack spacing={1}>
                            <Box w="7px" h="7px" borderRadius="full" bg={ORANGE} />
                            <Text>{t('interactWorkspace.anatomyCurrent')}</Text>
                        </HStack>
                    </Tooltip>
                </HStack>
            </Flex>
        </Box>
    );
};
