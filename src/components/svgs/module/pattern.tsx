import React from 'react';
import { createLiteralAttrBinding } from '../../../constants/attr-binding';
import type { Svgs } from '../../../constants/svgs';

const defaultPatternSvgAttrBindings = {
    opacity: createLiteralAttrBinding(1),
} satisfies Svgs['defaultAttrBindings'];

const patternIcon = (
    <svg viewBox="0 0 24 24" height={40} width={40} focusable={false}>
        <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path
            d="M8.5 13.5 C8.5 10.5 10.2 9 13 9 L13 7.5 L16 10 L13 12.5 L13 11 C11.2 11 10.2 11.8 10.2 13.5 Z"
            fill="currentColor"
        />
        <path
            d="M15.5 10.5 C15.5 13.5 13.8 15 11 15 L11 16.5 L8 14 L11 11.5 L11 13 C12.8 13 13.8 12.2 13.8 10.5 Z"
            fill="currentColor"
        />
    </svg>
);

const patternSvgs: Svgs = {
    icon: patternIcon,
    defaultAttrBindings: defaultPatternSvgAttrBindings,
    displayName: 'Pattern',
};

export default patternSvgs;
