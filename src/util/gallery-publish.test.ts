import { defaultParam } from '../constants/constants';
import {
    createDefaultGalleryDraft,
    normalizeTranslationMap,
    serializeCleanPreviewSvg,
    submitGalleryWork,
    validateGalleryPublish,
} from './gallery-publish';

describe('gallery-publish utilities', () => {
    it('validates login, errors, canvas content, English name, and target work id', () => {
        const draft = createDefaultGalleryDraft();
        expect(validateGalleryPublish({ draft, isLoggedIn: false, hasRenderErrors: false, svgCount: 1 })).toEqual({
            canSubmit: false,
            reason: 'notLoggedIn',
        });

        expect(validateGalleryPublish({ draft, isLoggedIn: true, hasRenderErrors: true, svgCount: 1 })).toEqual({
            canSubmit: false,
            reason: 'hasErrors',
        });

        expect(validateGalleryPublish({ draft, isLoggedIn: true, hasRenderErrors: false, svgCount: 0 })).toEqual({
            canSubmit: false,
            reason: 'emptyCanvas',
        });

        expect(validateGalleryPublish({ draft, isLoggedIn: true, hasRenderErrors: false, svgCount: 1 })).toEqual({
            canSubmit: false,
            reason: 'missingEnName',
        });

        expect(
            validateGalleryPublish({
                draft: { id: -1, name: { en: 'Beijing Station' }, desc: { 'zh-Hans': '仅中文' } },
                isLoggedIn: true,
                hasRenderErrors: false,
                svgCount: 1,
            })
        ).toEqual({ canSubmit: false, reason: 'missingEnDesc' });

        expect(
            validateGalleryPublish({
                draft: { id: 0, name: { en: 'Beijing Station' }, desc: { en: '' } },
                isLoggedIn: true,
                hasRenderErrors: false,
                svgCount: 1,
            })
        ).toEqual({ canSubmit: false, reason: 'invalidId' });

        expect(
            validateGalleryPublish({
                draft: { id: 42, name: { en: 'Beijing Station', 'zh-Hans': '北京站' }, desc: { en: '' } },
                isLoggedIn: true,
                hasRenderErrors: false,
                svgCount: 1,
            })
        ).toEqual({ canSubmit: true });
    });

    it('strips data-preview-helper overlays when serializing clean SVG for Gallery', () => {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const helperGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        helperGroup.setAttribute('data-preview-helper', 'true');
        helperGroup.innerHTML = '<path d="M 0 0 L 10 0" />';
        const contentGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        contentGroup.innerHTML = '<circle r="5" />';
        svg.appendChild(helperGroup);
        svg.appendChild(contentGroup);

        const serialized = serializeCleanPreviewSvg(svg);
        expect(serialized).toContain('<circle');
        expect(serialized).not.toContain('data-preview-helper');
        expect(serialized).not.toContain('M 0 0 L 10 0');
        // Original DOM node stays untouched
        expect(svg.querySelectorAll('[data-preview-helper="true"]').length).toBe(1);
    });

    it('normalizes JSON string or object translations and submits POST for new / PATCH for update', async () => {
        expect(normalizeTranslationMap('{"en":"Demo","zh-Hans":"示例"}')).toEqual({ en: 'Demo', 'zh-Hans': '示例' });

        const fetchMock = vi.fn().mockResolvedValue({
            status: 201,
            statusText: 'Created',
            json: async () => ({ id: 88 }),
        });
        vi.stubGlobal('fetch', fetchMock);

        const postRes = await submitGalleryWork({
            param: defaultParam,
            draft: { id: -1, name: { en: 'New Station' }, desc: { en: 'Desc' } },
            svgString: '<svg></svg>',
            token: 'tok-123',
        });
        expect(postRes.ok).toBe(true);
        expect(postRes.id).toBe(88);
        expect(fetchMock).toHaveBeenLastCalledWith(
            expect.stringMatching(/\/designer\/public$/),
            expect.objectContaining({ method: 'POST' })
        );

        fetchMock.mockResolvedValueOnce({
            status: 200,
            statusText: 'OK',
            json: async () => ({ id: 88 }),
        });
        const patchRes = await submitGalleryWork({
            param: defaultParam,
            draft: { id: 88, name: { en: 'Updated Station' }, desc: { en: 'Updated' } },
            svgString: '<svg></svg>',
            token: 'tok-123',
        });
        expect(patchRes.ok).toBe(true);
        expect(fetchMock).toHaveBeenLastCalledWith(
            expect.stringMatching(/\/designer\/public\/88$/),
            expect.objectContaining({ method: 'PATCH' })
        );

        vi.unstubAllGlobals();
    });
});
