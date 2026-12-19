import React from 'react';
import { getCompositePresetById } from '../../constants/composite-presets';
import type { SnapBox } from '../../util/smart-snap';
import type {
    ManipulatorHandleKind,
    ManipulatorScaleMetrics,
    ManipulatorTarget,
    ResizeDirection,
} from './shape-manipulator-controller';
import type { ShapeManipulatorHandlers } from './use-shape-manipulator';

interface ShapeManipulatorOverlayProps {
    target?: ManipulatorTarget;
    hoveredBox?: SnapBox;
    metrics: ManipulatorScaleMetrics;
    activeHandle?: ManipulatorHandleKind;
    activeCallout?: { x: number; y: number; text: string };
    handlers: ShapeManipulatorHandlers;
}

const BLUE = '#3182CE';
const ORANGE = '#DD6B20';
const PURPLE = '#805AD5';
const TEAL = '#319795';

const RESIZE_CURSORS: Record<ResizeDirection, string> = {
    n: 'ns-resize',
    s: 'ns-resize',
    e: 'ew-resize',
    w: 'ew-resize',
    ne: 'nesw-resize',
    sw: 'nesw-resize',
    nw: 'nwse-resize',
    se: 'nwse-resize',
};

const toNum = (v: unknown, fallback = 0): number => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
};

export const ShapeManipulatorOverlay = React.memo(function ShapeManipulatorOverlay(
    props: ShapeManipulatorOverlayProps
) {
    const { target, hoveredBox, metrics, activeHandle, activeCallout, handlers } = props;
    const { scale, handleRadius, squareSize, strokeWidth, guideStrokeWidth, dashArray, rotateStemLength, fontSize } =
        metrics;

    const renderPill = (x: number, y: number, text: string, bg = BLUE) => {
        const pixelFontSize = 11;
        const pixelPadX = 5;
        const pixelPadY = 3;
        const width = Math.max(pixelFontSize * 2.2, text.length * pixelFontSize * 0.68 + pixelPadX * 2);
        const height = pixelFontSize + pixelPadY * 2;
        return (
            <g transform={`translate(${x}, ${y}) scale(${scale})`} pointerEvents="none">
                <rect x={-width / 2} y={-height / 2} width={width} height={height} rx={height / 3} fill={bg} />
                <text
                    x={0}
                    y={pixelFontSize * 0.35}
                    textAnchor="middle"
                    fontSize={pixelFontSize}
                    fill="#FFFFFF"
                    fontWeight="600"
                >
                    {text}
                </text>
            </g>
        );
    };

    const renderSquareHandle = (
        handle: ManipulatorHandleKind,
        x: number,
        y: number,
        cursor: string,
        locked: boolean
    ) => {
        const half = squareSize / 2;
        const fill = locked ? PURPLE : activeHandle === handle ? BLUE : '#FFFFFF';
        return (
            <rect
                key={handle}
                x={x - half}
                y={y - half}
                width={squareSize}
                height={squareSize}
                rx={squareSize * 0.18}
                fill={fill}
                stroke={locked ? '#FFFFFF' : BLUE}
                strokeWidth={strokeWidth}
                cursor={locked ? 'not-allowed' : cursor}
                onPointerDown={e => {
                    if (locked) {
                        e.stopPropagation();
                        return;
                    }
                    handlers.onHandlePointerDown(handle, e);
                }}
            />
        );
    };

    const renderCircleHandle = (
        handle: ManipulatorHandleKind,
        x: number,
        y: number,
        color: string,
        cursor: string,
        locked: boolean
    ) => (
        <circle
            key={handle}
            cx={x}
            cy={y}
            r={handleRadius}
            fill={locked ? PURPLE : activeHandle === handle ? color : '#FFFFFF'}
            stroke={locked ? '#FFFFFF' : color}
            strokeWidth={strokeWidth}
            cursor={locked ? 'not-allowed' : cursor}
            onPointerDown={e => {
                if (locked) {
                    e.stopPropagation();
                    return;
                }
                handlers.onHandlePointerDown(handle, e);
            }}
        />
    );

    const renderDiamondHandle = (
        handle: ManipulatorHandleKind,
        x: number,
        y: number,
        color: string,
        cursor: string,
        locked: boolean
    ) => {
        const d = handleRadius * 1.15;
        const pts = `${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}`;
        return (
            <polygon
                key={handle}
                points={pts}
                fill={locked ? PURPLE : activeHandle === handle ? color : '#FFFFFF'}
                stroke={locked ? '#FFFFFF' : color}
                strokeWidth={strokeWidth}
                cursor={locked ? 'not-allowed' : cursor}
                onPointerDown={e => {
                    if (locked) {
                        e.stopPropagation();
                        return;
                    }
                    handlers.onHandlePointerDown(handle, e);
                }}
            />
        );
    };

    return (
        <g
            id="rmp-shape-manipulator-overlay"
            onPointerMove={handlers.onOverlayPointerMove}
            onPointerUp={handlers.onOverlayPointerUp}
            onPointerCancel={handlers.onOverlayPointerUp}
        >
            {/* Hover outline from Layer Tray */}
            {hoveredBox && hoveredBox.id !== target?.elem.id && (
                <rect
                    x={hoveredBox.left - guideStrokeWidth}
                    y={hoveredBox.top - guideStrokeWidth}
                    width={Math.max(guideStrokeWidth * 2, hoveredBox.width + guideStrokeWidth * 2)}
                    height={Math.max(guideStrokeWidth * 2, hoveredBox.height + guideStrokeWidth * 2)}
                    fill="rgba(56, 178, 172, 0.08)"
                    stroke={TEAL}
                    strokeWidth={guideStrokeWidth * 1.4}
                    strokeDasharray={dashArray}
                    pointerEvents="none"
                />
            )}

            {target &&
                (() => {
                    const { elem, box, attrs, locks, strokeWidth: elemStrokeWidth, rotation } = target;
                    const compositePreset = getCompositePresetById(elem.compositePresetId);
                    const allowTransform = compositePreset ? Boolean(compositePreset.allowTransformHandles) : true;
                    const showRotate = allowTransform && (!elem.isPattern || !locks.transform);
                    const rotY = box.top - rotateStemLength;
                    const strokeHandleY = box.bottom + Math.max(handleRadius * 2.2, elemStrokeWidth * 2);

                    return (
                        <g>
                            {/* Bounding box outline */}
                            <rect
                                x={box.left}
                                y={box.top}
                                width={Math.max(0.5, box.width)}
                                height={Math.max(0.5, box.height)}
                                fill="none"
                                stroke={elem.isPattern ? PURPLE : compositePreset ? TEAL : BLUE}
                                strokeWidth={guideStrokeWidth}
                                strokeDasharray={dashArray}
                                pointerEvents="none"
                                data-testid="selection-bounding-box"
                            />

                            {/* Rotation stem + knob */}
                            {showRotate && elem.type !== 'line' && elem.type !== 'circle' && (
                                <g>
                                    <line
                                        x1={box.centerX}
                                        y1={box.top}
                                        x2={box.centerX}
                                        y2={rotY}
                                        stroke={BLUE}
                                        strokeWidth={guideStrokeWidth}
                                        pointerEvents="none"
                                    />
                                    {renderCircleHandle('rotate', box.centerX, rotY, BLUE, 'grab', locks.transform)}
                                </g>
                            )}

                            {/* RECTANGULAR MANIPULATORS */}
                            {elem.type === 'rect' && !elem.isPattern && (
                                <g>
                                    {(
                                        [
                                            ['nw', box.left, box.top],
                                            ['n', box.centerX, box.top],
                                            ['ne', box.right, box.top],
                                            ['e', box.right, box.centerY],
                                            ['se', box.right, box.bottom],
                                            ['s', box.centerX, box.bottom],
                                            ['sw', box.left, box.bottom],
                                            ['w', box.left, box.centerY],
                                        ] as Array<[ResizeDirection, number, number]>
                                    ).map(([dir, hx, hy]) => {
                                        const locked =
                                            ((dir.includes('w') || dir.includes('e')) && locks.width) ||
                                            ((dir.includes('n') || dir.includes('s')) && locks.height) ||
                                            (dir.includes('w') && locks.x) ||
                                            (dir.includes('n') && locks.y);
                                        return renderSquareHandle(`resize-${dir}`, hx, hy, RESIZE_CURSORS[dir], locked);
                                    })}

                                    {/* Corner radius visual diagram & handle */}
                                    {(() => {
                                        const maxR = Math.min(box.width, box.height) / 2;
                                        const rx = Math.min(maxR, Math.max(0, toNum(attrs.rx, 0)));
                                        const ry = Math.min(maxR, Math.max(0, toNum(attrs.ry, rx)));
                                        const handleX = box.left + Math.max(rx, Math.min(maxR, handleRadius * 1.4));
                                        const handleY = box.top + Math.max(ry, Math.min(maxR, handleRadius * 1.4));
                                        return (
                                            <g>
                                                {rx > 0 && (
                                                    <path
                                                        d={`M ${box.left} ${box.top + ry} A ${rx} ${ry} 0 0 1 ${box.left + rx} ${box.top}`}
                                                        fill="none"
                                                        stroke={ORANGE}
                                                        strokeWidth={guideStrokeWidth * 1.5}
                                                        pointerEvents="none"
                                                    />
                                                )}
                                                {renderCircleHandle(
                                                    'rect-radius',
                                                    handleX,
                                                    handleY,
                                                    ORANGE,
                                                    'nwse-resize',
                                                    locks.rx && locks.ry
                                                )}
                                            </g>
                                        );
                                    })()}

                                    {/* Stroke-width diamond handle */}
                                    <line
                                        x1={box.centerX}
                                        y1={box.bottom}
                                        x2={box.centerX}
                                        y2={strokeHandleY}
                                        stroke={TEAL}
                                        strokeWidth={guideStrokeWidth}
                                        strokeDasharray={dashArray}
                                        pointerEvents="none"
                                    />
                                    {renderDiamondHandle(
                                        'stroke-width',
                                        box.centerX,
                                        strokeHandleY,
                                        TEAL,
                                        'ns-resize',
                                        locks.strokeWidth
                                    )}
                                </g>
                            )}

                            {/* CIRCLE MANIPULATORS */}
                            {elem.type === 'circle' && !elem.isPattern && (
                                <g>
                                    {/* Center crosshair */}
                                    <line
                                        x1={box.centerX - handleRadius}
                                        y1={box.centerY}
                                        x2={box.centerX + handleRadius}
                                        y2={box.centerY}
                                        stroke={BLUE}
                                        strokeWidth={guideStrokeWidth}
                                        pointerEvents="none"
                                    />
                                    <line
                                        x1={box.centerX}
                                        y1={box.centerY - handleRadius}
                                        x2={box.centerX}
                                        y2={box.centerY + handleRadius}
                                        stroke={BLUE}
                                        strokeWidth={guideStrokeWidth}
                                        pointerEvents="none"
                                    />
                                    {/* Radius diagram line */}
                                    <line
                                        x1={box.centerX}
                                        y1={box.centerY}
                                        x2={box.right}
                                        y2={box.centerY}
                                        stroke={ORANGE}
                                        strokeWidth={guideStrokeWidth * 1.2}
                                        strokeDasharray={dashArray}
                                        pointerEvents="none"
                                    />
                                    {!activeCallout &&
                                        renderPill(
                                            (box.centerX + box.right) / 2,
                                            box.centerY - fontSize * 0.9,
                                            `R ${Number((box.width / 2).toFixed(1))}`,
                                            ORANGE
                                        )}
                                    {renderCircleHandle(
                                        'circle-radius-e',
                                        box.right,
                                        box.centerY,
                                        ORANGE,
                                        'ew-resize',
                                        locks.r
                                    )}
                                    {renderCircleHandle(
                                        'circle-radius-w',
                                        box.left,
                                        box.centerY,
                                        ORANGE,
                                        'ew-resize',
                                        locks.r
                                    )}
                                    {renderCircleHandle(
                                        'circle-radius-n',
                                        box.centerX,
                                        box.top,
                                        ORANGE,
                                        'ns-resize',
                                        locks.r
                                    )}
                                    {renderCircleHandle(
                                        'circle-radius-s',
                                        box.centerX,
                                        box.bottom,
                                        ORANGE,
                                        'ns-resize',
                                        locks.r
                                    )}

                                    {/* Stroke-width diamond handle */}
                                    <line
                                        x1={box.centerX}
                                        y1={box.bottom}
                                        x2={box.centerX}
                                        y2={strokeHandleY}
                                        stroke={TEAL}
                                        strokeWidth={guideStrokeWidth}
                                        strokeDasharray={dashArray}
                                        pointerEvents="none"
                                    />
                                    {renderDiamondHandle(
                                        'stroke-width',
                                        box.centerX,
                                        strokeHandleY,
                                        TEAL,
                                        'ns-resize',
                                        locks.strokeWidth
                                    )}
                                </g>
                            )}

                            {/* ELLIPSE MANIPULATORS */}
                            {elem.type === 'ellipse' && !elem.isPattern && (
                                <g>
                                    <line
                                        x1={box.centerX}
                                        y1={box.centerY}
                                        x2={box.right}
                                        y2={box.centerY}
                                        stroke={ORANGE}
                                        strokeWidth={guideStrokeWidth}
                                        strokeDasharray={dashArray}
                                        pointerEvents="none"
                                    />
                                    <line
                                        x1={box.centerX}
                                        y1={box.centerY}
                                        x2={box.centerX}
                                        y2={box.bottom}
                                        stroke={ORANGE}
                                        strokeWidth={guideStrokeWidth}
                                        strokeDasharray={dashArray}
                                        pointerEvents="none"
                                    />
                                    {renderCircleHandle(
                                        'ellipse-rx',
                                        box.right,
                                        box.centerY,
                                        ORANGE,
                                        'ew-resize',
                                        locks.rx
                                    )}
                                    {renderCircleHandle(
                                        'ellipse-ry',
                                        box.centerX,
                                        box.bottom,
                                        ORANGE,
                                        'ns-resize',
                                        locks.ry
                                    )}
                                </g>
                            )}

                            {/* LINE MANIPULATORS */}
                            {elem.type === 'line' && !elem.isPattern && (
                                <g>
                                    {renderCircleHandle(
                                        'line-start',
                                        target.origin.x + toNum(attrs.x1, 0),
                                        target.origin.y + toNum(attrs.y1, 0),
                                        BLUE,
                                        'move',
                                        locks.lineStart
                                    )}
                                    {renderCircleHandle(
                                        'line-end',
                                        target.origin.x + toNum(attrs.x2, 20),
                                        target.origin.y + toNum(attrs.y2, 0),
                                        BLUE,
                                        'move',
                                        locks.lineEnd
                                    )}
                                </g>
                            )}

                            {/* TEXT MANIPULATORS */}
                            {elem.type === 'text' && !elem.isPattern && (
                                <g>
                                    {/* Anchor marker */}
                                    <circle
                                        cx={target.origin.x}
                                        cy={target.origin.y}
                                        r={handleRadius * 0.75}
                                        fill={ORANGE}
                                        stroke="#FFFFFF"
                                        strokeWidth={strokeWidth * 0.8}
                                        pointerEvents="none"
                                    />
                                    {renderSquareHandle(
                                        'text-size',
                                        box.right,
                                        box.bottom,
                                        'nwse-resize',
                                        locks.fontSize
                                    )}
                                </g>
                            )}

                            {/* PATTERN / GROUP PROPORTIONAL SCALE HANDLES */}
                            {(elem.isPattern || elem.type === 'g') && allowTransform && (
                                <g>
                                    {(
                                        [
                                            [box.left, box.top, 'nwse-resize'],
                                            [box.right, box.top, 'nesw-resize'],
                                            [box.right, box.bottom, 'nwse-resize'],
                                            [box.left, box.bottom, 'nesw-resize'],
                                        ] as Array<[number, number, string]>
                                    ).map(([hx, hy, cursor], idx) => (
                                        <rect
                                            key={`ps-${idx}`}
                                            x={hx - squareSize / 2}
                                            y={hy - squareSize / 2}
                                            width={squareSize}
                                            height={squareSize}
                                            rx={squareSize * 0.2}
                                            fill={locks.transform ? PURPLE : '#FFFFFF'}
                                            stroke={elem.isPattern ? PURPLE : BLUE}
                                            strokeWidth={strokeWidth}
                                            cursor={locks.transform ? 'not-allowed' : cursor}
                                            onPointerDown={e => {
                                                if (locks.transform) {
                                                    e.stopPropagation();
                                                    return;
                                                }
                                                handlers.onHandlePointerDown('pattern-scale', e);
                                            }}
                                        />
                                    ))}
                                </g>
                            )}

                            {/* Static dimension hint for rect when not dragging */}
                            {!activeCallout && elem.type === 'rect' && !elem.isPattern && (
                                <>
                                    {renderPill(
                                        box.centerX,
                                        box.top - fontSize * 0.9,
                                        `${Number(box.width.toFixed(1))} × ${Number(box.height.toFixed(1))}${
                                            rotation !== 0 ? ` · ${rotation}°` : ''
                                        }`,
                                        BLUE
                                    )}
                                </>
                            )}

                            {/* Live drag callout */}
                            {activeCallout && renderPill(activeCallout.x, activeCallout.y, activeCallout.text, BLUE)}
                        </g>
                    );
                })()}
        </g>
    );
});
