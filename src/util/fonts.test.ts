import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TextLanguage } from './fonts';

const runtime = vi.hoisted(() => ({
    loadFont: vi.fn(),
    getLoadedFonts: vi.fn(),
    getFontCSS: vi.fn(),
}));

const logger = vi.hoisted(() => ({
    warn: vi.fn(),
}));

vi.mock('@railmapgen/rmg-runtime', () => ({ default: runtime, logger }));

const deferred = <T = void>() => {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((resolvePromise, rejectPromise) => {
        resolve = resolvePromise;
        reject = rejectPromise;
    });
    return { promise, resolve, reject };
};

const makeFont = () => ({
    configs: [
        { source: 'url("font.ttf")', font: { load: vi.fn().mockResolvedValue(undefined) } as unknown as FontFace },
    ],
});

describe('font preparation and display styles', () => {
    let fonts: typeof import('./fonts');
    let loadedFonts: Record<string, ReturnType<typeof makeFont>>;
    const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');

    beforeEach(async () => {
        vi.resetModules();
        vi.clearAllMocks();
        loadedFonts = {};
        runtime.getLoadedFonts.mockReturnValue(loadedFonts);
        runtime.loadFont.mockImplementation(async (name: string) => (loadedFonts[name] ??= makeFont()));
        runtime.getFontCSS.mockImplementation(async (name: string) => `@font-face { font-family: '${name}'; }`);
        Object.defineProperty(document, 'fonts', {
            configurable: true,
            value: { ready: Promise.resolve(), delete: vi.fn() },
        });
        fonts = await import('./fonts');
    });

    afterEach(() => {
        if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts);
        else Reflect.deleteProperty(document, 'fonts');
    });

    it('resolves bundled font files from the application base instead of the current route', async () => {
        await fonts.loadFont(TextLanguage.mrt);
        await fonts.loadFont(TextLanguage.tube);

        expect(runtime.loadFont).toHaveBeenNthCalledWith(1, 'LTAIdentity', {
            configs: [
                {
                    source: 'url("/rmp-designer/fonts/LTAIdentity-Medium.woff")',
                    descriptors: { display: 'swap' },
                },
            ],
        });
        expect(runtime.loadFont).toHaveBeenNthCalledWith(2, 'Railway', {
            configs: [
                {
                    source: 'url("/rmp-designer/fonts/Railway-PlyE.otf")',
                    descriptors: { display: 'swap' },
                },
            ],
        });
    });

    it('registers shared families from the manifest without downloading their subsets', async () => {
        for (const language of [TextLanguage.zh, TextLanguage.en, TextLanguage.jreast_en, TextLanguage.taipei]) {
            await fonts.loadFont(language);
        }

        expect(runtime.loadFont.mock.calls).toEqual([
            ['Noto Sans CJK SC', undefined],
            ['RMG Sans', undefined],
            ['RMG Sans', undefined],
            ['Taipei Sans TC Beta', undefined],
        ]);
        for (const font of Object.values(loadedFonts)) expect(font.configs[0].font.load).not.toHaveBeenCalled();
    });

    it('deduplicates shared families and tolerates individual font failures in loadFonts', async () => {
        runtime.loadFont.mockImplementation(async (name: string) => {
            if (name === 'RMG Sans') throw new Error('Manifest unavailable');
            return (loadedFonts[name] ??= makeFont());
        });

        await expect(
            fonts.loadFonts([
                TextLanguage.zh,
                TextLanguage.en,
                TextLanguage.jreast_en,
                TextLanguage.jreast_ja,
                TextLanguage.tokyo_ja,
            ])
        ).resolves.toBeUndefined();

        expect(runtime.loadFont.mock.calls.map(call => call[0])).toEqual(['Noto Sans CJK SC', 'RMG Sans', 'M PLUS 2']);
        expect(logger.warn).toHaveBeenCalledTimes(1);
    });

    it('waits for browser font layout and supports caller abort without cancelling shared work', async () => {
        const registration = deferred<ReturnType<typeof makeFont>>();
        runtime.loadFont.mockReturnValue(registration.promise);
        const controller = new AbortController();
        const cancelled = fonts.waitForFonts([TextLanguage.mrt], controller.signal);
        const waiting = fonts.waitForFonts([TextLanguage.mrt]);
        const rejection = expect(cancelled).rejects.toMatchObject({ name: 'AbortError' });

        controller.abort();
        await rejection;
        registration.resolve(makeFont());
        await expect(waiting).resolves.toBeUndefined();
    });

    it('embeds each family once without calling loadFont in makeBase64EncodedFontsStyle', async () => {
        const css =
            '@font-face { src: url("data:font/woff2;base64,Zm9udA=="); unicode-range: U+0-FF; font-weight: 400; }';
        runtime.getFontCSS.mockResolvedValue(css);

        const style = await fonts.makeBase64EncodedFontsStyle([
            TextLanguage.jreast_ja,
            TextLanguage.tokyo_ja,
            TextLanguage.en,
            TextLanguage.jreast_en,
        ]);
        expect(style.textContent).toBe(`${css}\n${css}`);
        expect(runtime.loadFont).not.toHaveBeenCalled();
        expect(runtime.getFontCSS.mock.calls).toEqual([['M PLUS 2'], ['RMG Sans']]);
    });

    it('maps RMP font classes and TextLanguage to RMG Sans, Noto Sans CJK SC, and system transit styles', () => {
        expect(fonts.getLangStyle(TextLanguage.en)).toEqual({
            fontFamily: "'RMG Sans', sans-serif",
        });
        expect(fonts.getLangStyle(TextLanguage.jreast_en)).toEqual({
            fontFamily: "'RMG Sans', sans-serif",
        });
        expect(fonts.getLangStyle(TextLanguage.zh)).toEqual({
            fontFamily: "'Noto Sans CJK SC', sans-serif",
            style: { fontSynthesis: 'none' },
        });
        expect(fonts.getLangStyle(TextLanguage.mrt)).toEqual({
            fontFamily: 'LTAIdentity, sans-serif',
        });
        expect(fonts.getLangStyle(TextLanguage.taipei)).toEqual({
            fontFamily: "'Taipei Sans TC Beta', sans-serif",
            style: { fontSynthesis: 'none' },
        });

        expect(fonts.getLangFromClassName('rmp-name__en rmp-name-outline')).toBe(TextLanguage.en);
        expect(fonts.getLangFromClassName('rmp-name__mtr__zh')).toBe(TextLanguage.mtr_zh);
        expect(fonts.getLangFromClassName('rmp-name__mtr_zh')).toBe(TextLanguage.mtr_zh);
        expect(fonts.getLangFromClassName('rmp-name__taipei')).toBe(TextLanguage.taipei);
        expect(fonts.getLangStyleFromClassName('rmp-name__jreast_en')).toEqual({
            fontFamily: "'RMG Sans', sans-serif",
        });
        expect(fonts.getLangStyleFromClassName('unknown-class')).toEqual({});
    });
});
