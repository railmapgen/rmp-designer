import { logger } from '@railmapgen/rmg-runtime';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Id, SvgsElem } from '../../constants/constants';
import { Components } from '../../constants/components';
import {
    getStationNameMultilineLayout,
    isLockedContainerElem,
    STATION_NAME_COMPOSITE_ID,
    STATION_NAME_LINE_HEIGHT_RATIO,
} from '../../constants/composite-presets';
import { supportsChildren } from '../../util/svgTagWithChildren';
import { addGlobalAlert } from '../../redux/runtime/runtime-slice';
import { useRootDispatch, useRootSelector } from '../../redux';
import { evaluateSvgAttrs } from '../../util/attr-binding';
import { getLangFromClassName, getLangStyle, loadFont } from '../../util/fonts';

export interface CreateSvgsProps {
    svgsElem: SvgsElem;
    components: Components[];
    prefix: Id[];
    isEditable?: boolean;
    /** True when rendered inside a locked pattern node; keeps pointer events bubbling to the pattern root */
    insidePattern?: boolean;
    /** Optional vertical offset applied to child groups (e.g., multiline station-name alignment) */
    extraYOffset?: number;
    /** Optional multiline growth direction (matches RMP MultilineText) */
    multilineGrow?: 'up' | 'down' | 'bidirectional';
    /** Optional line height override for multiline <text> */
    multilineLineHeight?: number;
    handlePointerDown: (id: Id, path: Id[], e: React.PointerEvent<SVGElement>) => void;
    handlePointerMove: (id: Id, path: Id[], e: React.PointerEvent<SVGElement>) => void;
    handlePointerUp: (id: Id, path: Id[], e: React.PointerEvent<SVGElement>) => void;
    handlePointerCancel?: (id: Id, path: Id[], e: React.PointerEvent<SVGElement>) => void;
}

const svgAttrNameOverrides: Record<string, string> = {
    class: 'className',
    'xlink:href': 'xlinkHref',
    'xml:space': 'xmlSpace',
    'xmlns:xlink': 'xmlnsXlink',
};

const normalizeSvgAttrsForReact = (attrs: Record<string, unknown>): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    Object.entries(attrs).forEach(([key, val]) => {
        if (key === '_rmp_children_text') return;
        if (key in svgAttrNameOverrides) {
            out[svgAttrNameOverrides[key]] = val;
        } else if (key.startsWith('aria-') || key.startsWith('data-')) {
            out[key] = val;
        } else if (key.includes('-')) {
            out[key.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())] = val;
        } else {
            out[key] = val;
        }
    });
    return out;
};

const CreateSvgsComponent = (props: CreateSvgsProps) => {
    const { t } = useTranslation();
    const {
        svgsElem,
        components,
        prefix,
        isEditable = true,
        insidePattern = false,
        extraYOffset = 0,
        multilineGrow = 'down',
        multilineLineHeight,
        handlePointerUp,
        handlePointerCancel,
        handlePointerMove,
        handlePointerDown,
    } = props;
    const { id, type, attrs } = svgsElem;
    const dispatch = useRootDispatch();
    const hasGlobalAlert = useRootSelector(state => state.runtime.globalAlerts.has(id));
    const isSelected = useRootSelector(state => state.runtime.selected.has(id));
    const hasSelected = useRootSelector(state => state.runtime.selected.size > 0);
    const currentPath = React.useMemo(() => [...prefix, id], [id, prefix]);

    const onPointerDown = React.useCallback(
        (e: React.PointerEvent<SVGElement>) => handlePointerDown(id, currentPath, e),
        [currentPath, id, handlePointerDown]
    );
    const onPointerMove = React.useCallback(
        (e: React.PointerEvent<SVGElement>) => handlePointerMove(id, currentPath, e),
        [currentPath, id, handlePointerMove]
    );
    const onPointerUp = React.useCallback(
        (e: React.PointerEvent<SVGElement>) => handlePointerUp(id, currentPath, e),
        [currentPath, id, handlePointerUp]
    );
    const onPointerCancel = React.useCallback(
        (e: React.PointerEvent<SVGElement>) => (handlePointerCancel ?? handlePointerUp)(id, currentPath, e),
        [currentPath, id, handlePointerCancel, handlePointerUp]
    );

    const evaluatedAttrs = React.useMemo(() => {
        if (hasGlobalAlert) return { attrs: {} };
        return evaluateSvgAttrs(attrs, svgsElem.attrBindings, components);
    }, [attrs, svgsElem.attrBindings, components, hasGlobalAlert]);
    const newAttrs = evaluatedAttrs.attrs;
    const styleError = 'style' in newAttrs && typeof newAttrs.style !== 'object' ? t('validation.style') : undefined;
    const error = evaluatedAttrs.error ?? styleError;

    React.useEffect(() => {
        if (error && !hasGlobalAlert) {
            dispatch(addGlobalAlert({ id: id, str: error }));
        }
    }, [dispatch, error, hasGlobalAlert, id]);

    const childInsidePattern = insidePattern || isLockedContainerElem(svgsElem);
    const stationNameLayout = React.useMemo(
        () =>
            svgsElem.compositePresetId === STATION_NAME_COMPOSITE_ID
                ? getStationNameMultilineLayout(svgsElem, components)
                : undefined,
        [components, svgsElem]
    );
    const hasChildElements = supportsChildren(type) && Boolean(svgsElem.children);
    const rawTextValue =
        !hasChildElements && '_rmp_children_text' in newAttrs ? newAttrs._rmp_children_text : undefined;
    const isMultilineText = type === 'text' && typeof rawTextValue === 'string' && rawTextValue.includes('\n');

    const Children = hasChildElements
        ? svgsElem.children!.map((s, i) => (
              <CreateSvgs
                  key={s.id ?? i}
                  svgsElem={s}
                  components={components}
                  prefix={currentPath}
                  isEditable={childInsidePattern ? false : isEditable}
                  insidePattern={childInsidePattern}
                  extraYOffset={stationNameLayout ? stationNameLayout.groupDy : 0}
                  multilineGrow={
                      stationNameLayout ? (i === 0 ? stationNameLayout.chGrow : stationNameLayout.enGrow) : 'down'
                  }
                  multilineLineHeight={
                      stationNameLayout
                          ? i === 0
                              ? stationNameLayout.zhLineHeight
                              : stationNameLayout.enLineHeight
                          : undefined
                  }
                  handlePointerDown={handlePointerDown}
                  handlePointerMove={handlePointerMove}
                  handlePointerUp={handlePointerUp}
                  handlePointerCancel={handlePointerCancel}
              />
          ))
        : '_rmp_children_text' in newAttrs
          ? [rawTextValue as React.ReactNode]
          : [];

    const interactiveSelf = isEditable && !insidePattern;
    const reactAttrs = React.useMemo(() => normalizeSvgAttrsForReact(newAttrs), [newAttrs]);
    const lang = React.useMemo(() => getLangFromClassName(reactAttrs.className), [reactAttrs.className]);
    const langStyle = React.useMemo(() => (lang ? getLangStyle(lang) : undefined), [lang]);

    React.useEffect(() => {
        if (lang) {
            void loadFont(lang).catch(err => logger.warn('Failed to load font', lang, err));
        }
    }, [lang]);

    const resolvedReactAttrs = React.useMemo(() => {
        if (!langStyle) return reactAttrs;
        const { style: _langInlineStyle, ...langPresentationAttrs } = langStyle;
        const hasExplicitFontFamily =
            typeof reactAttrs.fontFamily === 'string' && reactAttrs.fontFamily.trim().length > 0;
        return hasExplicitFontFamily
            ? { ...langPresentationAttrs, ...reactAttrs }
            : { ...reactAttrs, ...langPresentationAttrs };
    }, [langStyle, reactAttrs]);

    const userInlineStyle =
        'style' in newAttrs && typeof newAttrs.style === 'object' ? (newAttrs.style as React.CSSProperties) : undefined;
    const mergedTextStyle =
        langStyle?.style || userInlineStyle ? { ...langStyle?.style, ...userInlineStyle } : undefined;
    const newStyle: React.CSSProperties = {
        ...mergedTextStyle,
        cursor: interactiveSelf || insidePattern ? 'move' : 'default',
    };

    const baseY = Number(newAttrs.y ?? 0);
    const effectiveY =
        extraYOffset !== 0 && Number.isFinite(baseY) ? Number((baseY + extraYOffset).toFixed(2)) : newAttrs.y ?? 0;

    const interactiveProps = {
        onPointerDown: interactiveSelf ? onPointerDown : undefined,
        onPointerMove: interactiveSelf ? onPointerMove : undefined,
        onPointerUp: interactiveSelf ? onPointerUp : undefined,
        onPointerCancel: interactiveSelf ? onPointerCancel : undefined,
        style: newStyle,
    };

    const renderedNode = isMultilineText
        ? (() => {
              const lines = (rawTextValue as string).split(/\r?\n/);
              const fontSize = Number(newAttrs['font-size']);
              const lineHeight =
                  multilineLineHeight ??
                  (Number.isFinite(fontSize) && fontSize > 0
                      ? Number((fontSize * STATION_NAME_LINE_HEIGHT_RATIO).toFixed(2))
                      : 14);
              const orderedLines = multilineGrow === 'up' ? [...lines].reverse() : lines;
              const direction = multilineGrow === 'up' ? -1 : 1;
              const offset = multilineGrow === 'bidirectional' ? -((lines.length - 1) * lineHeight) / 2 : 0;
              return (
                  <g id={id} key={id} {...interactiveProps}>
                      {orderedLines.map((line, i) => (
                          <text
                              key={`${line}_${i}`}
                              {...resolvedReactAttrs}
                              style={mergedTextStyle}
                              x={0}
                              y={0}
                              dy={Number((i * lineHeight * direction + offset).toFixed(2))}
                          >
                              {line || '\u200B'}
                          </text>
                      ))}
                  </g>
              );
          })()
        : React.createElement(
              type,
              {
                  ...resolvedReactAttrs,
                  id: id,
                  key: id,
                  x: 0,
                  y: 0,
                  ...interactiveProps,
              },
              ...Children
          );

    return (
        <g
            id={`g_${id}`}
            key={`g_${id}`}
            transform={`translate(${newAttrs.x ?? 0}, ${effectiveY})`}
            opacity={!insidePattern && isEditable && !isSelected && hasSelected ? 0.55 : 1}
            pointerEvents={!isEditable && !insidePattern ? 'none' : undefined}
        >
            {renderedNode}
        </g>
    );
};

export const CreateSvgs = React.memo(CreateSvgsComponent);
