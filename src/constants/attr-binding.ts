export type AttrLiteralValue = string | number | boolean | Record<string, unknown> | unknown[];

export type AttrBinding =
    | { kind: 'literal'; value: AttrLiteralValue }
    | { kind: 'variable'; componentId: string; path?: string }
    | { kind: 'formula'; expression: string }
    | { kind: 'legacy'; expression: string };

export const createLiteralAttrBinding = (value: AttrLiteralValue): AttrBinding => ({
    kind: 'literal',
    value,
});
