import { parseSvgXml } from './parse-svg-xml';

describe('parseSvgXml', () => {
    it('parses valid SVG with XML prolog, comments, nested elements, attributes, and entities', () => {
        const svg = `<?xml version="1.0" encoding="UTF-8"?>
            <!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
            <!-- sample comment -->
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
                <g id="layer1" transform='translate(10, 20)'>
                    <rect x="0" y="0" width="20" height="10" fill="#ff0000" />
                    <text x="5" y="8">A &amp; B &#x21;</text>
                </g>
            </svg>`;
        const root = parseSvgXml(svg);
        expect(root).not.toBeNull();
        expect(root!.tagName).toBe('svg');
        expect(root!.children).toHaveLength(1);
        const group = root!.children[0];
        expect(group.tagName).toBe('g');
        expect(group.attributes).toEqual([
            { name: 'id', value: 'layer1' },
            { name: 'transform', value: 'translate(10, 20)' },
        ]);
        expect(group.children).toHaveLength(2);
        expect(group.children[1].textContent).toBe('A & B !');
    });

    it('returns null for malformed or unclosed XML', () => {
        expect(parseSvgXml('<svg><rect></svg>')).toBeNull();
        expect(parseSvgXml('<svg><rect /></svg><svg/>')).toBeNull();
        expect(parseSvgXml('not xml')).toBeNull();
        expect(parseSvgXml('<svg><!-- unclosed')).toBeNull();
    });
});
