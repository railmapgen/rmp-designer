import rmgRuntime, { logger } from '@railmapgen/rmg-runtime';
import type React from 'react';

export enum TextLanguage {
    zh = 'zh',
    en = 'en',
    mtr_zh = 'mtr_zh',
    mtr_en = 'mtr_en',
    berlin = 'berlin',
    mrt = 'mrt',
    jreast_ja = 'jreast_ja',
    jreast_en = 'jreast_en',
    tokyo_ja = 'tokyo_ja',
    tokyo_en = 'tokyo_en',
    tube = 'tube',
    taipei = 'taipei',
}

// Default shared Chinese and English web fonts registered on startup.
export const DEFAULT_LANGUAGES: TextLanguage[] = [TextLanguage.zh, TextLanguage.en];

export const ALL_LANGUAGES: TextLanguage[] = Object.values(TextLanguage);

/**
 * Selected font styles that are a subset of CSS properties.
 */
type FontStyle = Pick<
    React.CSSProperties,
    | 'fontFamily'
    | 'fontSize'
    | 'fontStyle'
    | 'fontWeight'
    | 'fontVariant'
    | 'letterSpacing'
    | 'wordSpacing'
    | 'fontStretch'
    | 'fontSynthesis'
>;

/**
 * Font props that are used to set the font style of text elements in SVG.
 *
 * Note: `fontSynthesis` is not a valid SVG presentation attribute, so it is wrapped in a `style` object.
 */
export type FontProps = Omit<FontStyle, 'fontSynthesis'> & { style?: Pick<React.CSSProperties, 'fontSynthesis'> };

const LANG_STYLE: Record<TextLanguage, FontStyle> = {
    zh: {
        fontFamily: "'Noto Sans CJK SC', sans-serif",
        fontSynthesis: 'none',
    },
    en: {
        fontFamily: "'RMG Sans', sans-serif",
    },
    berlin: {
        fontFamily: 'Roboto, sans-serif',
    },
    /*
     * Special thanks to these blogs for recommending M+ as an alternative to 新ゴ.
     * https://google-sensei.com/it/font-shinmgo/
     * https://mocotan-e.hatenablog.com/entry/2023/01/10/003337
     * Although there are some discussion on the difference, it is still the closest and free.
     * http://fumomit.blogstation.jp/archives/4112965.html
     *
     * https://github.com/coz-m/MPLUS_FONTS
     * This is a free font with SIL OPEN FONT LICENSE.
     */
    jreast_ja: {
        fontFamily: "a-otf-ud-shin-go-pr6n, 'M PLUS 2', sans-serif",
        fontSynthesis: 'none',
    },
    jreast_en: {
        fontFamily: "'RMG Sans', sans-serif",
    },
    /*
     * IdentityFont comes from https://github.com/jglim/IdentityFont
     * Special thanks to @jglim :)
     * For licensing, see discussion at https://github.com/jglim/IdentityFont/pull/2
     * We believe an open Internet but if the project changes its license or there
     * is a direct request from LTA, we need to pull this down from our site.
     */
    mrt: {
        fontFamily: 'LTAIdentity, sans-serif',
    },
    mtr_zh: {
        fontFamily: 'GenYoMinTW-SB, Vegur-Bold, serif',
        fontSynthesis: 'none',
    },
    mtr_en: {
        fontFamily: 'MyriadPro-Semibold, Vegur-Bold, sans-serif',
    },
    /*
     * Taipei Sans TC Beta
     * from 翰字鑄造 JT Foundry
     * https://sites.google.com/view/jtfoundry/zh-tw/downloads
     */
    taipei: {
        fontFamily: "'Taipei Sans TC Beta', sans-serif",
        fontSynthesis: 'none',
    },
    tokyo_ja: {
        // same as jreast_ja
        fontFamily: "a-otf-ud-shin-go-pr6n, 'M PLUS 2', sans-serif",
        fontSynthesis: 'none',
    },
    tokyo_en: {
        fontFamily: 'MontaguSlab, sans-serif',
    },
    /*
     * Railway comes from https://www.fontspace.com/railway-font-f20426
     * Special thanks to @Greg Fleming for bringing this amazing font to the public :)
     * This font is licensed under SIL Open Font License (OFL). https://openfontlicense.org/
     */
    tube: {
        fontFamily: 'Johnston, Railway, sans-serif',
    },
};

const CLASS_NAME_TO_LANG: Record<string, TextLanguage> = {
    'rmp-name__zh': TextLanguage.zh,
    'rmp-name__en': TextLanguage.en,
    'rmp-name__mtr__zh': TextLanguage.mtr_zh,
    'rmp-name__mtr_zh': TextLanguage.mtr_zh,
    'rmp-name__mtr__en': TextLanguage.mtr_en,
    'rmp-name__mtr_en': TextLanguage.mtr_en,
    'rmp-name__berlin': TextLanguage.berlin,
    'rmp-name__mrt': TextLanguage.mrt,
    'rmp-name__jreast_ja': TextLanguage.jreast_ja,
    'rmp-name__jreast_en': TextLanguage.jreast_en,
    'rmp-name__tokyo_ja': TextLanguage.tokyo_ja,
    'rmp-name__tokyo_en': TextLanguage.tokyo_en,
    'rmp-name__tube': TextLanguage.tube,
    'rmp-name__taipei': TextLanguage.taipei,
};

export const getLangFromClassName = (className: unknown): TextLanguage | undefined => {
    if (typeof className !== 'string' || !className.trim()) return undefined;
    for (const token of className.trim().split(/\s+/)) {
        if (token in CLASS_NAME_TO_LANG) {
            return CLASS_NAME_TO_LANG[token];
        }
    }
    return undefined;
};

/**
 * Matches the TextLanguage to a specific font style.
 * Text elements may use this to set the font style based on the language.
 */
export const getLangStyle = (lang: TextLanguage): FontProps => {
    const { fontSynthesis, ...rest } = LANG_STYLE[lang];
    return fontSynthesis ? { ...rest, style: { fontSynthesis } } : { ...rest };
};

export const getLangStyleFromClassName = (className: unknown): FontProps => {
    const lang = getLangFromClassName(className);
    return lang ? getLangStyle(lang) : {};
};

/**
 * Below are the additional font data needs to be loaded separately.
 */

export type FontFaceConfig = {
    source: string;
    descriptors?: FontFaceDescriptors;
};

const getBundledFontSource = (fileName: string) => `url("${import.meta.env.BASE_URL}fonts/${fileName}")`;

const LTAIdentity: FontFaceConfig = {
    source: getBundledFontSource('LTAIdentity-Medium.woff'),
    descriptors: { display: 'swap' },
};
const MPLUS2: FontFaceConfig = {
    source: getBundledFontSource('Mplus2-Medium.otf'),
    descriptors: { display: 'swap' },
};
const Roboto: FontFaceConfig = {
    source: getBundledFontSource('Roboto-Bold.ttf'),
    descriptors: { display: 'swap' },
};
const MontaguSlab: FontFaceConfig = {
    source: getBundledFontSource('MontaguSlab.ttf'),
    descriptors: { display: 'swap' },
};
const Railway: FontFaceConfig = {
    source: getBundledFontSource('Railway-PlyE.otf'),
    descriptors: { display: 'swap' },
};

const FONTS: Partial<Record<TextLanguage, { config: FontFaceConfig | undefined; name: string }>> = {
    zh: { config: undefined, name: 'Noto Sans CJK SC' },
    en: { config: undefined, name: 'RMG Sans' },
    jreast_en: { config: undefined, name: 'RMG Sans' },
    mtr_zh: { config: undefined, name: 'GenYoMinTW-SB' },
    mtr_en: { config: undefined, name: 'Vegur-Bold' },
    mrt: { config: LTAIdentity, name: 'LTAIdentity' },
    jreast_ja: { config: MPLUS2, name: 'M PLUS 2' },
    tokyo_ja: { config: MPLUS2, name: 'M PLUS 2' },
    tokyo_en: { config: MontaguSlab, name: 'MontaguSlab' },
    berlin: { config: Roboto, name: 'Roboto' },
    tube: { config: Railway, name: 'Railway' },
    taipei: { config: undefined, name: 'Taipei Sans TC Beta' },
};

// Register font faces with rmg-runtime without eagerly calling font.load() so browsers
// download Unicode-range shards on demand. Concurrent load deduplication lives in rmg-runtime.
export const loadFont = async (lang: TextLanguage): Promise<void> => {
    const fontObj = FONTS[lang];
    if (!fontObj) return;

    const { config, name } = fontObj;
    const loadedFont = await rmgRuntime.loadFont(name, config && { configs: [config] });
    if (!loadedFont?.configs.length) throw new Error(`Unable to load font ${name}`);
};

/**
 * Register fonts for the given languages without throwing on individual font failures.
 * Deduplicates by resolved family name (e.g. en & jreast_en share RMG Sans; jreast_ja & tokyo_ja share M PLUS 2).
 */
export const loadFonts = async (languages: TextLanguage[] = ALL_LANGUAGES): Promise<void> => {
    const seenFamilies = new Set<string>();
    const targets: TextLanguage[] = [];
    for (const lang of languages) {
        const fontObj = FONTS[lang];
        if (!fontObj || seenFamilies.has(fontObj.name)) continue;
        seenFamilies.add(fontObj.name);
        targets.push(lang);
    }

    await Promise.allSettled(
        targets.map(lang => loadFont(lang).catch(error => logger.warn('Failed to load font', lang, error)))
    );
};

/** Wait for font registration and browser layout without cancelling shared work. */
export const waitForFonts = async (languages: TextLanguage[], signal?: AbortSignal): Promise<void> => {
    signal?.throwIfAborted();
    const preparation = Promise.all([...new Set(languages)].map(loadFont)).then(async () => {
        await document.fonts?.ready;
    });
    if (!signal) return preparation;

    return new Promise<void>((resolve, reject) => {
        const abort = () => {
            signal.removeEventListener('abort', abort);
            reject(signal.reason);
        };
        signal.addEventListener('abort', abort, { once: true });
        preparation.then(
            () => {
                signal.removeEventListener('abort', abort);
                resolve();
            },
            error => {
                signal.removeEventListener('abort', abort);
                reject(error);
            }
        );
    });
};

export const makeBase64EncodedFontsStyle = async (languages: TextLanguage[]) => {
    const s = document.createElement('style');

    // Deduplicate by resolved family name (e.g. jreast_ja and tokyo_ja share M PLUS 2).
    const families = new Set(languages.filter(lang => lang in FONTS).map(lang => FONTS[lang]!.name));
    const cssPromises = await Promise.allSettled([...families].map(family => rmgRuntime.getFontCSS(family)));
    const cssTexts = cssPromises
        .filter((promise): promise is PromiseFulfilledResult<string> => promise.status === 'fulfilled')
        .map(promise => promise.value);
    s.textContent += cssTexts.join('\n');

    return s;
};
