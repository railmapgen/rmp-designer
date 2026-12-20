import React from 'react';
import { createLiteralAttrBinding } from '../../constants/attr-binding';
import type { SvgsElem } from '../../constants/constants';
import { createTestStore, render } from '../../test-utils';
import { CreateSvgs } from './createSvgs';

const noop = () => {};

describe('CreateSvgs font display', () => {
    it('renders RMG Sans and Noto Sans CJK SC styles from rmp-name classes and allows explicit font-family override', () => {
        const store = createTestStore();
        const enElem: SvgsElem = {
            id: 'id_text_en',
            type: 'text',
            label: 'en',
            attrs: {},
            attrBindings: {
                _rmp_children_text: createLiteralAttrBinding('Tamsui'),
                className: createLiteralAttrBinding('rmp-name__en'),
            },
        };
        const zhElem: SvgsElem = {
            id: 'id_text_zh',
            type: 'text',
            label: 'zh',
            attrs: {},
            attrBindings: {
                _rmp_children_text: createLiteralAttrBinding('淡水\n站'),
                className: createLiteralAttrBinding('rmp-name__zh'),
            },
        };
        const customElem: SvgsElem = {
            id: 'id_text_custom',
            type: 'text',
            label: 'custom',
            attrs: {},
            attrBindings: {
                _rmp_children_text: createLiteralAttrBinding('Custom'),
                className: createLiteralAttrBinding('rmp-name__en'),
                'font-family': createLiteralAttrBinding('Georgia, serif'),
            },
        };

        const { container } = render(
            <svg>
                <CreateSvgs
                    svgsElem={enElem}
                    components={[]}
                    prefix={[]}
                    handlePointerDown={noop}
                    handlePointerMove={noop}
                    handlePointerUp={noop}
                />
                <CreateSvgs
                    svgsElem={zhElem}
                    components={[]}
                    prefix={[]}
                    handlePointerDown={noop}
                    handlePointerMove={noop}
                    handlePointerUp={noop}
                />
                <CreateSvgs
                    svgsElem={customElem}
                    components={[]}
                    prefix={[]}
                    handlePointerDown={noop}
                    handlePointerMove={noop}
                    handlePointerUp={noop}
                />
            </svg>,
            { store }
        );

        const enText = container.querySelector('#id_text_en');
        expect(enText).toHaveAttribute('font-family', "'RMG Sans', sans-serif");

        const zhLines = container.querySelectorAll('#id_text_zh text');
        expect(zhLines).toHaveLength(2);
        zhLines.forEach(line => {
            expect(line).toHaveAttribute('font-family', "'Noto Sans CJK SC', sans-serif");
            expect((line as SVGTextElement).style.fontSynthesis).toBe('none');
        });

        const customText = container.querySelector('#id_text_custom');
        expect(customText).toHaveAttribute('font-family', 'Georgia, serif');
    });
});
