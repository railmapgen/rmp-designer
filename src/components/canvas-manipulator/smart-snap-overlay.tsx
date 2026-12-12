import React from 'react';
import { getScreenToSvgScale } from '../../util/helper';
import type { SnapGuide } from '../../util/smart-snap';

interface SmartSnapOverlayProps {
    guides: SnapGuide[];
    svgViewBoxZoom: number;
}

const ORIGIN_COLOR = '#3182CE';
const ALIGN_COLOR = '#E53E3E';
const SPACING_COLOR = '#DD6B20';
const SIZE_COLOR = '#805AD5';

const renderCrossMarker = (x: number, y: number, size: number, color: string, strokeWidth: number, key: string) => (
    <g key={key} pointerEvents="none">
        <line x1={x - size} y1={y - size} x2={x + size} y2={y + size} stroke={color} strokeWidth={strokeWidth} />
        <line x1={x + size} y1={y - size} x2={x - size} y2={y + size} stroke={color} strokeWidth={strokeWidth} />
    </g>
);

const renderArrowHead = (
    x: number,
    y: number,
    direction: 'left' | 'right' | 'up' | 'down',
    size: number,
    color: string,
    key: string
) => {
    const rot = direction === 'right' ? 0 : direction === 'down' ? 90 : direction === 'left' ? 180 : 270;
    const pts = `${-size},${-size * 0.6} 0,0 ${-size},${size * 0.6}`;
    return (
        <polygon
            key={key}
            points={pts}
            fill={color}
            transform={`translate(${x}, ${y}) rotate(${rot})`}
            pointerEvents="none"
        />
    );
};

export const SmartSnapOverlay = React.memo(function SmartSnapOverlay(props: SmartSnapOverlayProps) {
    const { guides, svgViewBoxZoom } = props;
    if (guides.length === 0) return null;

    const scale = getScreenToSvgScale(svgViewBoxZoom);
    const strokeWidth = 1.15 * scale;
    const dashArray = `${4 * scale} ${2.5 * scale}`;
    const markerSize = 2.6 * scale;
    const arrowSize = 4.2 * scale;
    const pixelFontSize = 10;
    const pixelPillH = 14;
    const pixelPillPad = 4;

    const renderScreenPill = (x: number, y: number, text: string, bg: string, minWidth: number) => {
        const pillW = Math.max(minWidth, text.length * pixelFontSize * 0.7 + pixelPillPad * 2);
        return (
            <g transform={`translate(${x}, ${y}) scale(${scale})`} pointerEvents="none">
                <rect x={-pillW / 2} y={-pixelPillH / 2} width={pillW} height={pixelPillH} rx={3} fill={bg} />
                <text
                    x={0}
                    y={pixelFontSize * 0.35}
                    textAnchor="middle"
                    fontSize={pixelFontSize}
                    fill="#FFFFFF"
                    fontWeight="bold"
                >
                    {text}
                </text>
            </g>
        );
    };

    return (
        <g id="rmp-smart-snap-guides" pointerEvents="none">
            {guides.map((guide, idx) => {
                if (guide.kind === 'align') {
                    const color = guide.isOrigin ? ORIGIN_COLOR : ALIGN_COLOR;
                    const x1 = guide.axis === 'x' ? guide.position : guide.from;
                    const y1 = guide.axis === 'x' ? guide.from : guide.position;
                    const x2 = guide.axis === 'x' ? guide.position : guide.to;
                    const y2 = guide.axis === 'x' ? guide.to : guide.position;
                    return (
                        <g key={`align-${idx}`}>
                            <line
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke={color}
                                strokeWidth={strokeWidth}
                                strokeDasharray={guide.isOrigin ? undefined : dashArray}
                            />
                            {guide.markers.map((m, mIdx) =>
                                renderCrossMarker(m.x, m.y, markerSize, color, strokeWidth, `m-${idx}-${mIdx}`)
                            )}
                            {guide.isOrigin &&
                                guide.label &&
                                renderScreenPill(
                                    guide.axis === 'x' ? guide.position + 18 * scale : (x1 + x2) / 2,
                                    guide.axis === 'x' ? (y1 + y2) / 2 : guide.position - 12 * scale,
                                    guide.label,
                                    color,
                                    28
                                )}
                        </g>
                    );
                }

                if (guide.kind === 'spacing') {
                    return (
                        <g key={`spacing-${idx}`}>
                            {guide.segments.map((seg, sIdx) => {
                                const isX = guide.axis === 'x';
                                const x1 = isX ? seg.start : seg.crossPos;
                                const y1 = isX ? seg.crossPos : seg.start;
                                const x2 = isX ? seg.end : seg.crossPos;
                                const y2 = isX ? seg.crossPos : seg.end;
                                const midX = (x1 + x2) / 2;
                                const midY = (y1 + y2) / 2;
                                const text = String(seg.gap);

                                return (
                                    <g key={`seg-${idx}-${sIdx}`}>
                                        <line
                                            x1={x1}
                                            y1={y1}
                                            x2={x2}
                                            y2={y2}
                                            stroke={SPACING_COLOR}
                                            strokeWidth={strokeWidth}
                                        />
                                        {renderArrowHead(
                                            x1,
                                            y1,
                                            isX ? 'left' : 'up',
                                            arrowSize,
                                            SPACING_COLOR,
                                            `a1-${idx}-${sIdx}`
                                        )}
                                        {renderArrowHead(
                                            x2,
                                            y2,
                                            isX ? 'right' : 'down',
                                            arrowSize,
                                            SPACING_COLOR,
                                            `a2-${idx}-${sIdx}`
                                        )}
                                        {renderScreenPill(midX, midY - (isX ? 11 * scale : 0), text, SPACING_COLOR, 18)}
                                    </g>
                                );
                            })}
                        </g>
                    );
                }

                // Equal width / height match guide
                const offset = 8 * scale;
                const text = `${guide.axis === 'x' ? 'W' : 'H'} ${guide.size}`;
                return (
                    <g key={`size-${idx}`}>
                        {guide.boxes.map((b, bIdx) => {
                            const isX = guide.axis === 'x';
                            const x1 = isX ? b.start : b.crossPos + offset;
                            const y1 = isX ? b.crossPos + offset : b.start;
                            const x2 = isX ? b.end : b.crossPos + offset;
                            const y2 = isX ? b.crossPos + offset : b.end;
                            const midX = (x1 + x2) / 2;
                            const midY = (y1 + y2) / 2;
                            return (
                                <g key={`sb-${idx}-${bIdx}`}>
                                    <line
                                        x1={x1}
                                        y1={y1}
                                        x2={x2}
                                        y2={y2}
                                        stroke={SIZE_COLOR}
                                        strokeWidth={strokeWidth}
                                    />
                                    {renderArrowHead(
                                        x1,
                                        y1,
                                        isX ? 'left' : 'up',
                                        arrowSize,
                                        SIZE_COLOR,
                                        `sa1-${idx}-${bIdx}`
                                    )}
                                    {renderArrowHead(
                                        x2,
                                        y2,
                                        isX ? 'right' : 'down',
                                        arrowSize,
                                        SIZE_COLOR,
                                        `sa2-${idx}-${bIdx}`
                                    )}
                                    {renderScreenPill(
                                        midX,
                                        midY + (isX ? (3 + pixelPillH / 2) * scale : 0),
                                        text,
                                        SIZE_COLOR,
                                        28
                                    )}
                                </g>
                            );
                        })}
                    </g>
                );
            })}
        </g>
    );
});
