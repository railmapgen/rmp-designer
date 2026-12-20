import type { AttrBinding } from '../constants/attr-binding';
import i18n from '../i18n/config';
import type { Components } from '../constants/components';
import type { Id, SvgsElem } from '../constants/constants';
import { evaluateAttrBinding } from './attr-binding';
import { nanoid } from './helper';
import { getBindingForAttr, stringifyValue, updateAttrBinding } from './svg-panel';

/**
 * A user group is a plain `<g>` node (neither a locked pattern nor a managed composite preset)
 * that only maintains a parent-child relationship.
 * It holds NO SVG attributes (`attrs: {}`, `attrBindings: {}`) and cannot be nested.
 */
export const isUserGroup = (elem: SvgsElem): boolean => elem.type === 'g' && !elem.isPattern && !elem.compositePresetId;

/**
 * Finds the parent user group that directly contains `targetId` (groups cannot be nested).
 */
export const findParentGroup = (svgs: SvgsElem[], targetId: Id): SvgsElem | undefined => {
    for (const elem of svgs) {
        if (isUserGroup(elem) && elem.children?.some(child => child.id === targetId)) {
            return elem;
        }
    }
    return undefined;
};

/**
 * Given an element clicked on the canvas, returns the ID that should be selected:
 * - If the element belongs to a user group, enter the group first unless that exact child
 *   is already the sole individually selected element (so the user can drag a single child
 *   after explicitly picking it from the group panel).
 */
export const getEffectiveCanvasSelectionId = (svgs: SvgsElem[], clickedId: Id, currentSelected: Set<Id>): Id => {
    const parentGroup = findParentGroup(svgs, clickedId);
    if (!parentGroup) return clickedId;
    if (currentSelected.size === 1 && currentSelected.has(clickedId)) {
        return clickedId;
    }
    return parentGroup.id;
};

/**
 * Expands a selection set into the concrete movable/editable leaf/pattern elements:
 * - Selecting a user group expands to all its children (so dragging moves every member, never `<g>`).
 */
export const expandSelectedToMembers = (svgs: SvgsElem[], selected: Set<Id>): SvgsElem[] => {
    const result: SvgsElem[] = [];
    const seen = new Set<Id>();

    const pushUnique = (elem: SvgsElem) => {
        if (isUserGroup(elem)) {
            (elem.children ?? []).forEach(pushUnique);
            return;
        }
        if (!seen.has(elem.id)) {
            seen.add(elem.id);
            result.push(elem);
        }
    };

    const walk = (list: SvgsElem[]) => {
        for (const elem of list) {
            if (selected.has(elem.id)) {
                pushUnique(elem);
            } else if (isUserGroup(elem) && elem.children) {
                walk(elem.children);
            }
        }
    };

    walk(svgs);
    return result;
};

/**
 * Returns true if the current selection can be grouped into a relation-only group.
 */
export const canGroupSelected = (svgs: SvgsElem[], selected: Set<Id>): boolean => {
    if (selected.size < 2) return false;
    const members = expandSelectedToMembers(svgs, selected);
    return members.length >= 2;
};

/**
 * Returns true if the current selection contains at least one user group that can be ungrouped.
 */
export const canUngroupSelected = (svgs: SvgsElem[], selected: Set<Id>): boolean => {
    for (const elem of svgs) {
        if (selected.has(elem.id) && isUserGroup(elem)) return true;
    }
    return false;
};

/**
 * Groups the selected elements into a single relation-only `<g>` node (no SVG attrs, no nested groups).
 * Any selected user group is flattened into the new group's children.
 */
export const groupSelectedSvgs = (
    svgs: SvgsElem[],
    selected: Set<Id>,
    label: string = i18n.t('elemTypes.group')
): { svgs: SvgsElem[]; groupId: Id } | undefined => {
    if (!canGroupSelected(svgs, selected)) return undefined;

    const collectedMembers: SvgsElem[] = [];
    const seenIds = new Set<Id>();
    let insertIndex = -1;

    const addMember = (node: SvgsElem) => {
        if (isUserGroup(node)) {
            (node.children ?? []).forEach(addMember);
            return;
        }
        if (!seenIds.has(node.id)) {
            seenIds.add(node.id);
            collectedMembers.push(node);
        }
    };

    const remaining: SvgsElem[] = [];

    svgs.forEach(elem => {
        if (selected.has(elem.id)) {
            if (insertIndex === -1) insertIndex = remaining.length;
            addMember(elem);
            return;
        }

        if (isUserGroup(elem) && elem.children) {
            const keptChildren: SvgsElem[] = [];
            let tookAny = false;
            for (const child of elem.children) {
                if (selected.has(child.id)) {
                    tookAny = true;
                    addMember(child);
                } else {
                    keptChildren.push(child);
                }
            }
            if (tookAny && insertIndex === -1) {
                insertIndex = remaining.length;
            }
            if (keptChildren.length > 0) {
                remaining.push({ ...elem, attrs: {}, attrBindings: {}, children: keptChildren });
            }
            return;
        }

        remaining.push(elem);
    });

    if (collectedMembers.length < 2) return undefined;

    const groupId: Id = `id_${nanoid(10)}`;
    const groupNode: SvgsElem = {
        id: groupId,
        type: 'g',
        label,
        attrs: {},
        attrBindings: {},
        children: collectedMembers,
    };

    const targetIndex = insertIndex < 0 ? remaining.length : insertIndex;
    const nextSvgs = [...remaining.slice(0, targetIndex), groupNode, ...remaining.slice(targetIndex)];
    return { svgs: nextSvgs, groupId };
};

/**
 * Ungroups any selected user groups in place, returning the freed child IDs as the new selection.
 */
export const ungroupSelectedSvgs = (
    svgs: SvgsElem[],
    selected: Set<Id>
): { svgs: SvgsElem[]; ungroupedIds: Id[] } | undefined => {
    if (!canUngroupSelected(svgs, selected)) return undefined;

    const nextSvgs: SvgsElem[] = [];
    const ungroupedIds: Id[] = [];

    for (const elem of svgs) {
        if (selected.has(elem.id) && isUserGroup(elem)) {
            const children = elem.children ?? [];
            children.forEach(child => {
                nextSvgs.push(child);
                ungroupedIds.push(child.id);
            });
        } else {
            nextSvgs.push(elem);
        }
    }

    return { svgs: nextSvgs, ungroupedIds };
};

/**
 * Checks whether a shared group attribute is applicable to a concrete member element.
 * Position attributes (`x`, `y`) are intentionally excluded from shared editing (groups are moved via dragging).
 */
export const isSharedAttrApplicableToElem = (elem: SvgsElem, attrKey: string): boolean => {
    if (attrKey === 'x' || attrKey === 'y') return false;
    if (isUserGroup(elem)) return false;

    if (elem.isPattern) {
        return attrKey === 'opacity';
    }
    if (elem.compositePresetId) {
        return false;
    }

    switch (attrKey) {
        case 'fill':
        case 'stroke':
        case 'stroke-width':
        case 'stroke-dasharray':
        case 'opacity':
            return true;
        case 'r':
            return elem.type === 'circle';
        case 'width':
        case 'height':
            return elem.type === 'rect';
        case 'rx':
        case 'ry':
            return elem.type === 'rect' || elem.type === 'ellipse';
        case 'font-size':
            return elem.type === 'text' || elem.type === 'tspan';
        default:
            return false;
    }
};

export interface SharedAttrSummary {
    applicableCount: number;
    state: 'empty' | 'same' | 'mixed';
    value: string;
    hasDynamic: boolean;
}

/**
 * Computes the shared display summary for `attrKey` across `members`.
 * Returns `state: 'mixed'` and `value: '...'` when members hold different values.
 */
export const getSharedAttrSummary = (
    members: SvgsElem[],
    attrKey: string,
    components: Components[]
): SharedAttrSummary => {
    const applicable = members.filter(m => isSharedAttrApplicableToElem(m, attrKey));
    if (applicable.length === 0) {
        return { applicableCount: 0, state: 'empty', value: '', hasDynamic: false };
    }

    const values: string[] = [];
    let hasDynamic = false;

    for (const member of applicable) {
        const binding = getBindingForAttr(attrKey, member, components);
        if (binding.kind !== 'literal') hasDynamic = true;
        const evalRes = evaluateAttrBinding(binding, { components });
        const raw = evalRes.error ? '' : stringifyValue(evalRes.value).trim();
        values.push(raw);
    }

    const first = values[0];
    const allSame = values.every(v => v.toLowerCase() === first.toLowerCase());
    if (!allSame) {
        return {
            applicableCount: applicable.length,
            state: 'mixed',
            value: '...',
            hasDynamic,
        };
    }

    return {
        applicableCount: applicable.length,
        state: 'same',
        value: first,
        hasDynamic,
    };
};

/**
 * Loops over every target member element that supports `attrKey` and updates each member's own
 * `attrs` / `attrBindings`. Never attaches any SVG attribute to user `<g>` nodes.
 */
export const applySharedAttrToMembers = (
    svgs: SvgsElem[],
    memberIds: Set<Id>,
    attrKey: string,
    nextBinding: AttrBinding,
    components: Components[]
): SvgsElem[] => {
    if (attrKey === 'x' || attrKey === 'y') return svgs;

    const walk = (list: SvgsElem[]): SvgsElem[] =>
        list.map(elem => {
            if (isUserGroup(elem)) {
                return {
                    ...elem,
                    attrs: {},
                    attrBindings: {},
                    children: elem.children ? walk(elem.children) : undefined,
                };
            }
            if (memberIds.has(elem.id) && isSharedAttrApplicableToElem(elem, attrKey)) {
                const updated = updateAttrBinding(elem, attrKey, nextBinding, components);
                return { ...elem, attrs: updated.attrs, attrBindings: updated.attrBindings };
            }
            return elem;
        });

    return walk(svgs);
};
