import React from 'react';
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

export const SmartSnapOverlay = (props: SmartSnapOverlayProps) => {
    const { guides, svgViewBoxZoom } = props;
    if (guides.length === 0) return null;

    const scale = Math.max(0.15, svgViewBoxZoom / 100);
    const strokeWidth = 1.15 * scale;
    const dashArray = `${4 * scale} ${2.5 * scale}`;
    const markerSize = 2.6 * scale;
    const arrowSize = 4.2 * scale;
    const fontSize = 10 * scale;
    const pillH = 14 * scale;
    const pillPad = 4 * scale;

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
                            {guide.isOrigin && guide.label && (
                                <g
                                    transform={`translate(${guide.axis === 'x' ? guide.position + 6 * scale : (x1 + x2) / 2}, ${
                                        guide.axis === 'x' ? (y1 + y2) / 2 : guide.position - 6 * scale
                                    })`}
                                >
                                    <rect
                                        x={-14 * scale}
                                        y={-pillH / 2}
                                        width={28 * scale}
                                        height={pillH}
                                        rx={3 * scale}
                                        fill={color}
                                    />
                                    <text
                                        x={0}
                                        y={fontSize * 0.35}
                                        textAnchor="middle"
                                        fontSize={fontSize}
                                        fill="#FFFFFF"
                                        fontWeight="bold"
                                    >
                                        {guide.label}
                                    </text>
                                </g>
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
                                const pillW = Math.max(18 * scale, text.length * fontSize * 0.7 + pillPad * 2);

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
                                        <rect
                                            x={midX - pillW / 2}
                                            y={midY - pillH / 2 - (isX ? 9 * scale : 0)}
                                            width={pillW}
                                            height={pillH}
                                            rx={3 * scale}
                                            fill={SPACING_COLOR}
                                        />
                                        <text
                                            x={midX}
                                            y={midY - (isX ? 9 * scale : 0) + fontSize * 0.35}
                                            textAnchor="middle"
                                            fontSize={fontSize}
                                            fill="#FFFFFF"
                                            fontWeight="bold"
                                        >
                                            {text}
                                        </text>
                                    </g>
                                );
                            })}
                        </g>
                    );
                }

                // Equal width / height match guide
                const offset = 8 * scale;
                const text = `${guide.axis === 'x' ? 'W' : 'H'} ${guide.size}`;
                const pillW = Math.max(28 * scale, text.length * fontSize * 0.65 + pillPad * 2);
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
                                    <rect
                                        x={midX - pillW / 2}
                                        y={midY + (isX ? 3 * scale : -pillH / 2)}
                                        width={pillW}
                                        height={pillH}
                                        rx={3 * scale}
                                        fill={SIZE_COLOR}
                                    />
                                    <text
                                        x={midX}
                                        y={midY + (isX ? 3 * scale + pillH / 2 : 0) + fontSize * 0.35}
                                        textAnchor="middle"
                                        fontSize={fontSize}
                                        fill="#FFFFFF"
                                        fontWeight="bold"
                                    >
                                        {text}
                                    </text>
                                </g>
                            );
                        })}
                    </g>
                );
            })}
        </g>
    );
};
