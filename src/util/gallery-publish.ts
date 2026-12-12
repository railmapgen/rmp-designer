import type { Translation } from '@railmapgen/rmg-translate';
import { RMT_SERVER, type Param } from '../constants/constants';
import { compressToBase64, createHash } from './helper';
import { stringifyParam } from './save';

export interface GalleryPublishDraft {
    /** -1 means publish a new work (POST); > 0 means update an existing Gallery work (PATCH) */
    id: number;
    name: Translation;
    desc: Translation;
}

export const createDefaultGalleryDraft = (): GalleryPublishDraft => ({
    id: -1,
    name: { en: '' },
    desc: { en: '' },
});

export const normalizeTranslationMap = (raw: unknown): Translation => {
    if (!raw) return { en: '' };
    let parsed: unknown = raw;
    if (typeof raw === 'string') {
        try {
            parsed = JSON.parse(raw);
        } catch {
            return { en: raw };
        }
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return { en: '' };
    }
    const entries = Object.entries(parsed as Record<string, unknown>).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
    );
    if (entries.length === 0) return { en: '' };
    return Object.fromEntries(entries) as Translation;
};

export const normalizeGalleryNameSlug = (name: Translation): string =>
    (name.en ?? '').replace(/[^A-Za-z0-9]/g, '').toLowerCase();

export const hasNonEmptyDesc = (desc: Translation): boolean =>
    Object.values(desc).some(v => typeof v === 'string' && v.trim().length > 0);

export const validateGalleryPublish = (params: {
    draft: GalleryPublishDraft;
    isLoggedIn: boolean;
    hasRenderErrors: boolean;
    svgCount: number;
}): {
    canSubmit: boolean;
    reason?: 'notLoggedIn' | 'hasErrors' | 'emptyCanvas' | 'missingEnName' | 'missingEnDesc' | 'invalidId';
} => {
    const { draft, isLoggedIn, hasRenderErrors, svgCount } = params;
    if (!isLoggedIn) return { canSubmit: false, reason: 'notLoggedIn' };
    if (hasRenderErrors) return { canSubmit: false, reason: 'hasErrors' };
    if (svgCount === 0) return { canSubmit: false, reason: 'emptyCanvas' };
    if (normalizeGalleryNameSlug(draft.name) === '') return { canSubmit: false, reason: 'missingEnName' };
    if (hasNonEmptyDesc(draft.desc) && !('en' in draft.desc && (draft.desc.en ?? '').trim() !== '')) {
        return { canSubmit: false, reason: 'missingEnDesc' };
    }
    if (draft.id !== -1 && (!Number.isInteger(draft.id) || draft.id <= 0)) {
        return { canSubmit: false, reason: 'invalidId' };
    }
    return { canSubmit: true };
};

/**
 * Serializes the live preview SVG element while stripping temporary preview-only overlays
 * marked with `data-preview-helper="true"` (such as reference lines or sample badges).
 */
export const serializeCleanPreviewSvg = (svgElement: SVGSVGElement | null): string => {
    if (!svgElement) return '';
    const cloned = svgElement.cloneNode(true) as SVGSVGElement;
    cloned.querySelectorAll('[data-preview-helper="true"]').forEach(node => node.remove());
    return new XMLSerializer().serializeToString(cloned);
};

export interface GalleryWorkRemoteDetail {
    id: number;
    name: Translation;
    desc: Translation;
    type: 'MiscNode' | 'Station';
    data: string;
    svg: string;
}

export const fetchGalleryWorkDetail = async (
    id: number,
    token: string
): Promise<GalleryWorkRemoteDetail | undefined> => {
    const rep = await fetch(`${RMT_SERVER}/designer/public/${id}`, {
        headers: {
            accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
    });
    if (rep.status !== 200) return undefined;
    const raw = (await rep.json()) as {
        id: number;
        name: string;
        desc: string;
        type: 'MiscNode' | 'Station';
        data: string;
        svg?: string;
    };
    return {
        id: Number(raw.id),
        name: normalizeTranslationMap(raw.name),
        desc: normalizeTranslationMap(raw.desc),
        type: raw.type === 'Station' ? 'Station' : 'MiscNode',
        data: raw.data,
        svg: raw.svg ?? '',
    };
};

export const submitGalleryWork = async (params: {
    param: Param;
    draft: GalleryPublishDraft;
    svgString: string;
    token: string;
}): Promise<{ ok: boolean; status: number; statusText: string; message?: string; id?: number }> => {
    const { param, draft, svgString, token } = params;
    const exportedParam = stringifyParam(param);
    const payload = {
        data: exportedParam,
        hash: await createHash(exportedParam),
        name: JSON.stringify(draft.name),
        desc: JSON.stringify(draft.desc),
        type: param.type,
        svg: compressToBase64(svgString),
    };

    const isUpdate = draft.id > 0;
    const url = isUpdate ? `${RMT_SERVER}/designer/public/${draft.id}` : `${RMT_SERVER}/designer/public`;
    const rep = await fetch(url, {
        method: isUpdate ? 'PATCH' : 'POST',
        headers: {
            accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
    });

    if (rep.status !== 200 && rep.status !== 201) {
        let message = '';
        try {
            const errJson = (await rep.json()) as { message?: string };
            message = errJson.message ?? '';
        } catch {
            // ignore parse error
        }
        return { ok: false, status: rep.status, statusText: rep.statusText, message };
    }

    let returnedId: number | undefined = isUpdate ? draft.id : undefined;
    try {
        const resJson = (await rep.json()) as { id?: number | string };
        if (resJson?.id !== undefined && Number.isFinite(Number(resJson.id))) {
            returnedId = Number(resJson.id);
        }
    } catch {
        // some endpoints may return empty body
    }

    return { ok: true, status: rep.status, statusText: rep.statusText, id: returnedId };
};
