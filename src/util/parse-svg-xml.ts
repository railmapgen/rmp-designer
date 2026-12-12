export interface ParsedXmlAttr {
    name: string;
    value: string;
}

export interface ParsedXmlNode {
    tagName: string;
    attributes: ParsedXmlAttr[];
    children: ParsedXmlNode[];
    textContent: string;
}

const NAMED_ENTITIES: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
};

const decodeXmlEntities = (input: string): string => {
    if (!input.includes('&')) return input;
    return input.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (match, body: string) => {
        if (body.startsWith('#x') || body.startsWith('#X')) {
            const code = Number.parseInt(body.slice(2), 16);
            return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
        }
        if (body.startsWith('#')) {
            const code = Number.parseInt(body.slice(1), 10);
            return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
        }
        return NAMED_ENTITIES[body] ?? match;
    });
};

const isWhitespace = (ch: string): boolean => ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';

const isNameStartChar = (ch: string): boolean => {
    const code = ch.charCodeAt(0);
    return (
        (code >= 65 && code <= 90) || // A-Z
        (code >= 97 && code <= 122) || // a-z
        code === 95 || // _
        code === 58 // :
    );
};

const isNameChar = (ch: string): boolean => {
    if (isNameStartChar(ch)) return true;
    const code = ch.charCodeAt(0);
    return (
        (code >= 48 && code <= 57) || // 0-9
        code === 45 || // -
        code === 46 // .
    );
};

/**
 * Pure linear-time XML parser for SVG documents.
 *
 * Parses SVG markup into a plain AST without invoking `DOMParser` or HTML parsing,
 * avoiding DOM-based XSS sinks while preserving strict XML well-formedness checks.
 */
export const parseSvgXml = (input: string): ParsedXmlNode | null => {
    const src = input.startsWith('\uFEFF') ? input.slice(1) : input;
    const len = src.length;
    let pos = 0;

    const skipWhitespace = () => {
        while (pos < len && isWhitespace(src[pos])) pos++;
    };

    const readName = (): string | null => {
        if (pos >= len || !isNameStartChar(src[pos])) return null;
        const start = pos;
        pos++;
        while (pos < len && isNameChar(src[pos])) pos++;
        return src.slice(start, pos);
    };

    const skipDoctype = (): boolean => {
        // Assumes positioned right after "<!DOCTYPE"
        let inQuote: string | null = null;
        let bracketDepth = 0;
        while (pos < len) {
            const ch = src[pos];
            if (inQuote) {
                if (ch === inQuote) inQuote = null;
                pos++;
                continue;
            }
            if (ch === '"' || ch === "'") {
                inQuote = ch;
                pos++;
                continue;
            }
            if (ch === '[') {
                bracketDepth++;
                pos++;
                continue;
            }
            if (ch === ']') {
                if (bracketDepth > 0) bracketDepth--;
                pos++;
                continue;
            }
            if (ch === '>' && bracketDepth === 0) {
                pos++;
                return true;
            }
            pos++;
        }
        return false;
    };

    const stack: ParsedXmlNode[] = [];
    let root: ParsedXmlNode | null = null;

    while (pos < len) {
        if (src[pos] !== '<') {
            const nextTag = src.indexOf('<', pos);
            const end = nextTag === -1 ? len : nextTag;
            const rawText = src.slice(pos, end);
            pos = end;
            if (stack.length > 0) {
                stack[stack.length - 1].textContent += decodeXmlEntities(rawText);
            } else if (rawText.trim().length > 0) {
                return null;
            }
            continue;
        }

        // Comment: <!-- ... -->
        if (src.startsWith('<!--', pos)) {
            const end = src.indexOf('-->', pos + 4);
            if (end === -1) return null;
            pos = end + 3;
            continue;
        }

        // CDATA: <![CDATA[ ... ]]>
        if (src.startsWith('<![CDATA[', pos)) {
            const end = src.indexOf(']]>', pos + 9);
            if (end === -1 || stack.length === 0) return null;
            stack[stack.length - 1].textContent += src.slice(pos + 9, end);
            pos = end + 3;
            continue;
        }

        // Processing instruction: <? ... ?>
        if (src.startsWith('<?', pos)) {
            const end = src.indexOf('?>', pos + 2);
            if (end === -1) return null;
            pos = end + 2;
            continue;
        }

        // DOCTYPE declaration
        if (src.slice(pos, pos + 9).toUpperCase() === '<!DOCTYPE') {
            pos += 9;
            if (!skipDoctype()) return null;
            continue;
        }

        // Closing tag: </name>
        if (src.startsWith('</', pos)) {
            pos += 2;
            const closeName = readName();
            if (!closeName) return null;
            skipWhitespace();
            if (pos >= len || src[pos] !== '>') return null;
            pos++;

            const openNode = stack.pop();
            if (!openNode || openNode.tagName !== closeName) return null;
            continue;
        }

        // Opening or self-closing tag: <name ...>
        pos++; // consume '<'
        const tagName = readName();
        if (!tagName) return null;

        const attributes: ParsedXmlAttr[] = [];
        let selfClosing = false;

        while (pos < len) {
            skipWhitespace();
            if (pos >= len) return null;

            if (src.startsWith('/>', pos)) {
                selfClosing = true;
                pos += 2;
                break;
            }
            if (src[pos] === '>') {
                pos++;
                break;
            }

            const attrName = readName();
            if (!attrName) return null;
            skipWhitespace();
            if (pos >= len || src[pos] !== '=') return null;
            pos++;
            skipWhitespace();
            if (pos >= len || (src[pos] !== '"' && src[pos] !== "'")) return null;
            const quote = src[pos];
            pos++;
            const valEnd = src.indexOf(quote, pos);
            if (valEnd === -1) return null;
            const rawVal = src.slice(pos, valEnd);
            pos = valEnd + 1;
            attributes.push({ name: attrName, value: decodeXmlEntities(rawVal) });
        }

        const node: ParsedXmlNode = {
            tagName,
            attributes,
            children: [],
            textContent: '',
        };

        if (stack.length > 0) {
            stack[stack.length - 1].children.push(node);
        } else {
            if (root !== null) return null; // multiple root elements
            root = node;
        }

        if (!selfClosing) {
            stack.push(node);
        }
    }

    if (stack.length !== 0 || !root) return null;
    return root;
};
