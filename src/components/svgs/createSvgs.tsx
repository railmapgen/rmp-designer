import React from 'react';
import { useTranslation } from 'react-i18next';
import { Id, SvgsElem } from '../../constants/constants';
import { Components } from '../../constants/components';
import { isLockedContainerElem } from '../../constants/composite-presets';
import { supportsChildren } from '../../util/svgTagWithChildren';
import { addGlobalAlert } from '../../redux/runtime/runtime-slice';
import { useRootDispatch, useRootSelector } from '../../redux';
import { evaluateSvgAttrs } from '../../util/attr-binding';

export interface CreateSvgsProps {
    svgsElem: SvgsElem;
    components: Components[];
    prefix: Id[];
    isEditable?: boolean;
    /** True when rendered inside a locked pattern node; keeps pointer events bubbling to the pattern root */
    insidePattern?: boolean;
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
    const Children =
        supportsChildren(type) && svgsElem.children
            ? svgsElem.children.map((s, i) => (
                  <CreateSvgs
                      key={s.id ?? i}
                      svgsElem={s}
                      components={components}
                      prefix={currentPath}
                      isEditable={childInsidePattern ? false : isEditable}
                      insidePattern={childInsidePattern}
                      handlePointerDown={handlePointerDown}
                      handlePointerMove={handlePointerMove}
                      handlePointerUp={handlePointerUp}
                      handlePointerCancel={handlePointerCancel}
                  />
              ))
            : '_rmp_children_text' in newAttrs
              ? [newAttrs._rmp_children_text as React.ReactNode]
              : [];

    const interactiveSelf = isEditable && !insidePattern;
    const newStyle =
        'style' in newAttrs && typeof newAttrs.style === 'object'
            ? { ...(newAttrs.style as object), cursor: interactiveSelf ? 'move' : insidePattern ? 'move' : 'default' }
            : { cursor: interactiveSelf || insidePattern ? 'move' : 'default' };

    const reactAttrs = React.useMemo(() => normalizeSvgAttrsForReact(newAttrs), [newAttrs]);

    return (
        <g
            id={`g_${id}`}
            key={`g_${id}`}
            transform={`translate(${newAttrs.x ?? 0}, ${newAttrs.y ?? 0})`}
            opacity={!insidePattern && isEditable && !isSelected && hasSelected ? 0.55 : 1}
            pointerEvents={!isEditable && !insidePattern ? 'none' : undefined}
        >
            {React.createElement(
                type,
                {
                    ...reactAttrs,
                    id: id,
                    key: id,
                    x: 0,
                    y: 0,
                    onPointerDown: interactiveSelf ? onPointerDown : undefined,
                    onPointerMove: interactiveSelf ? onPointerMove : undefined,
                    onPointerUp: interactiveSelf ? onPointerUp : undefined,
                    onPointerCancel: interactiveSelf ? onPointerCancel : undefined,
                    style: newStyle,
                },
                ...Children
            )}
        </g>
    );
};

export const CreateSvgs = React.memo(CreateSvgsComponent);
