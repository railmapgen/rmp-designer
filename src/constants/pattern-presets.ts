import { createLiteralAttrBinding, type AttrBinding } from './attr-binding';
import type { Components } from './components';
import type { Id, SvgsElem } from './constants';
import { compileAttrRecord, evaluateAttrBinding } from '../util/attr-binding';
import { nanoid } from '../util/helper';

export interface PatternColorSlot {
    id: string;
    labelKey: string;
    defaultLabel: string;
    defaultColor: string;
    /** Target child indices and attribute key ('fill' or 'stroke') updated by this slot */
    targets: Array<{ childPath: number[]; attr: 'fill' | 'stroke' }>;
}

export type PatternPresetCategory = 'station' | 'interchange' | 'marker';

export interface PatternPreset {
    id: string;
    labelKey: string;
    defaultLabel: string;
    category: PatternPresetCategory;
    specLabel: string;
    colorSlots: PatternColorSlot[];
    buildChildren: (colors: Record<string, AttrBinding>, components: Components[]) => SvgsElem[];
}

const lit = (value: string | number): AttrBinding => createLiteralAttrBinding(value);

const makeChild = (
    type: string,
    label: string,
    bindings: Record<string, AttrBinding>,
    components: Components[],
    children?: SvgsElem[]
): SvgsElem => ({
    id: `id_${nanoid(10)}`,
    type,
    label,
    attrs: compileAttrRecord({}, bindings, components),
    attrBindings: bindings,
    ...(children ? { children } : {}),
});

const BJSUBWAY_INT_ARROW =
    'M -0.406607 4.285714 L -0.405074 3.805223 L -0.345283 3.794155 C -0.312400 3.788069 -0.259278 3.776938 -0.227235 3.769420 C -0.195192 3.761902 -0.144853 3.749016 -0.115371 3.740783 C -0.085889 3.732553 -0.037443 3.717799 -0.007715 3.707999 C 0.022014 3.698199 0.074587 3.679489 0.109115 3.666421 C 0.143644 3.653353 0.200145 3.630171 0.234674 3.614907 C 0.269202 3.599643 0.318976 3.576481 0.345284 3.563437 C 0.371591 3.550393 0.420021 3.524843 0.452905 3.506659 C 0.485789 3.488475 0.533546 3.460737 0.559031 3.445018 C 0.584516 3.429299 0.624874 3.403486 0.648715 3.387654 C 0.672556 3.371823 0.723676 3.335445 0.762315 3.306814 C 0.800954 3.278183 0.855109 3.235940 0.882658 3.212939 C 0.910208 3.189939 0.948549 3.156994 0.967858 3.139729 C 0.987169 3.122464 1.023146 3.089157 1.047810 3.065715 C 1.072473 3.042273 1.137210 2.973587 1.191672 2.913079 C 1.246133 2.852573 1.307594 2.781322 1.328252 2.754743 C 1.348910 2.728165 1.380961 2.685494 1.399475 2.659921 C 1.417990 2.634348 1.450665 2.587223 1.472086 2.555200 C 1.493507 2.523177 1.529037 2.467033 1.551042 2.430435 C 1.573047 2.393836 1.605515 2.336943 1.623195 2.304005 C 1.640874 2.271067 1.668396 2.217558 1.684353 2.185095 C 1.700312 2.152634 1.726761 2.095446 1.743129 2.058010 C 1.759497 2.020573 1.782078 1.966286 1.793310 1.937369 C 1.804542 1.908451 1.823223 1.857843 1.834826 1.824905 C 1.846427 1.791967 1.864769 1.736086 1.875586 1.700724 C 1.886402 1.665363 1.902037 1.611247 1.910330 1.580468 C 1.918623 1.549689 1.932784 1.492066 1.941799 1.452418 C 1.950812 1.412770 1.964850 1.343367 1.972993 1.298190 C 1.981136 1.253013 1.992491 1.179367 1.998228 1.134535 C 2.003963 1.089703 2.010799 1.029067 2.013417 0.999789 C 2.016035 0.970510 2.019598 0.930086 2.021333 0.909957 C 2.023377 0.886241 2.024947 0.632279 2.025795 0.188418 C 2.027102 -0.496524 2.027102 -0.496524 2.020255 -0.494675 C 2.016490 -0.493657 1.881233 -0.463555 1.719685 -0.427782 C 1.558138 -0.392008 1.290611 -0.332699 1.125181 -0.295984 C 0.959751 -0.259269 0.822559 -0.229680 0.820310 -0.230231 C 0.817918 -0.230817 0.894376 -0.335886 1.004465 -0.483300 C 1.107999 -0.621937 1.373684 -0.977131 1.594873 -1.272618 C 1.816062 -1.568106 2.180505 -2.054646 2.404746 -2.353819 C 2.628988 -2.652989 2.818430 -2.905483 2.825731 -2.914913 C 2.839005 -2.932059 2.839005 -2.932059 3.021808 -2.688686 C 3.122350 -2.554830 3.527474 -2.014123 3.922083 -1.487113 C 4.316693 -0.960102 4.689447 -0.461933 4.750426 -0.380071 C 4.818680 -0.288445 4.859654 -0.230854 4.857023 -0.230247 C 4.854672 -0.229705 4.582690 -0.289304 4.252615 -0.362689 C 3.922541 -0.436075 3.652068 -0.495658 3.651563 -0.495095 C 3.651059 -0.494533 3.649881 -0.150467 3.648943 0.269494 C 3.647889 0.742460 3.646030 1.057118 3.644058 1.096274 C 3.642307 1.131042 3.638877 1.183443 3.636435 1.212722 C 3.633994 1.242000 3.629326 1.289910 3.626063 1.319188 C 3.622799 1.348467 3.616713 1.397126 3.612539 1.427319 C 3.608366 1.457512 3.599561 1.512908 3.592972 1.550421 C 3.586383 1.587934 3.574455 1.649563 3.566465 1.687375 C 3.558476 1.725186 3.543141 1.790314 3.532389 1.832103 C 3.521637 1.873891 3.502841 1.941021 3.490618 1.981278 C 3.478396 2.021535 3.459347 2.080675 3.448289 2.112698 C 3.437230 2.144721 3.418143 2.197123 3.405876 2.229146 C 3.393608 2.261170 3.370269 2.318660 3.354008 2.356905 C 3.337749 2.395149 3.308731 2.458779 3.289525 2.498306 C 3.270318 2.537832 3.238722 2.599703 3.219313 2.635797 C 3.199903 2.671890 3.170103 2.725040 3.153089 2.753909 C 3.136077 2.782776 3.108254 2.828105 3.091262 2.854637 C 3.074269 2.881171 3.044247 2.926482 3.024547 2.955329 C 3.004847 2.984174 2.970179 3.032558 2.947507 3.062847 C 2.924835 3.093135 2.890468 3.137656 2.871135 3.161781 C 2.851803 3.185906 2.800230 3.245414 2.756529 3.294019 C 2.712826 3.342626 2.657565 3.401621 2.633723 3.425121 C 2.609882 3.448619 2.572404 3.484459 2.550437 3.504763 C 2.528471 3.525068 2.490884 3.558621 2.466911 3.579327 C 2.442939 3.600033 2.401048 3.634663 2.373819 3.656283 C 2.346591 3.677902 2.302789 3.711309 2.276482 3.730521 C 2.250174 3.749733 2.201745 3.783414 2.168861 3.805366 C 2.135977 3.827318 2.090237 3.856790 2.067219 3.870857 C 2.044201 3.884923 1.997788 3.911747 1.964082 3.930465 C 1.930377 3.949182 1.883964 3.973943 1.860946 3.985491 C 1.837927 3.997040 1.796880 4.016731 1.769730 4.029251 C 1.742581 4.041772 1.698581 4.061055 1.671953 4.072103 C 1.645326 4.083151 1.599603 4.101077 1.570348 4.111937 C 1.541093 4.122796 1.491596 4.139962 1.460357 4.150083 C 1.429117 4.160205 1.376651 4.175966 1.343767 4.185109 C 1.310883 4.194252 1.257073 4.207864 1.224188 4.215358 C 1.191305 4.222854 1.140414 4.233392 1.111099 4.238776 C 1.081785 4.244161 1.032010 4.252297 1.000489 4.256854 C 0.968968 4.261413 0.920308 4.267446 0.892357 4.270263 C 0.864406 4.273079 0.824720 4.276971 0.804167 4.278912 C 0.780278 4.281168 0.555166 4.283031 0.180096 4.284077 L -0.406607 4.285714 Z M 0.406607 -4.285714 L 0.405074 -3.804804 L 0.352758 -3.795465 C 0.323984 -3.790328 0.276899 -3.780815 0.248126 -3.774323 C 0.219353 -3.767833 0.168905 -3.755247 0.136021 -3.746354 C 0.103137 -3.737462 0.050671 -3.721925 0.019431 -3.711828 C -0.011808 -3.701731 -0.067637 -3.682043 -0.104631 -3.668074 C -0.141626 -3.654107 -0.200145 -3.630187 -0.234673 -3.614918 C -0.269202 -3.599647 -0.318976 -3.576488 -0.345283 -3.563449 C -0.371591 -3.550411 -0.420021 -3.524837 -0.452905 -3.506618 C -0.485789 -3.488399 -0.533545 -3.460657 -0.559031 -3.444966 C -0.584516 -3.429277 -0.624874 -3.403486 -0.648715 -3.387655 C -0.672556 -3.371823 -0.723676 -3.335445 -0.762315 -3.306814 C -0.800954 -3.278183 -0.855108 -3.235940 -0.882658 -3.212939 C -0.910208 -3.189939 -0.948548 -3.156994 -0.967858 -3.139730 C -0.987169 -3.122465 -1.023146 -3.089158 -1.047810 -3.065715 C -1.072473 -3.042273 -1.137210 -2.973587 -1.191671 -2.913081 C -1.246133 -2.852574 -1.307594 -2.781322 -1.328252 -2.754743 C -1.348911 -2.728165 -1.380961 -2.685495 -1.399475 -2.659922 C -1.417990 -2.634348 -1.450665 -2.587223 -1.472085 -2.555201 C -1.493506 -2.523177 -1.529037 -2.467033 -1.551042 -2.430435 C -1.573046 -2.393837 -1.605515 -2.336943 -1.623195 -2.304005 C -1.640875 -2.271068 -1.668395 -2.217559 -1.684353 -2.185097 C -1.700311 -2.152635 -1.726761 -2.095446 -1.743129 -2.058010 C -1.759497 -2.020574 -1.782079 -1.966285 -1.793310 -1.937369 C -1.804542 -1.908452 -1.823223 -1.857843 -1.834825 -1.824905 C -1.846427 -1.791967 -1.864769 -1.736086 -1.875585 -1.700725 C -1.886402 -1.665363 -1.902037 -1.611247 -1.910330 -1.580468 C -1.918623 -1.549689 -1.932784 -1.492066 -1.941798 -1.452418 C -1.950812 -1.412770 -1.964850 -1.343368 -1.972993 -1.298190 C -1.981137 -1.253013 -1.992491 -1.179368 -1.998227 -1.134535 C -2.003963 -1.089703 -2.010798 -1.029067 -2.013417 -0.999789 C -2.016035 -0.970510 -2.019597 -0.930086 -2.021332 -0.909957 C -2.023377 -0.886241 -2.024947 -0.632310 -2.025794 -0.188518 C -2.027102 0.496323 -2.027102 0.496323 -2.018760 0.494438 C -2.014173 0.493401 -1.743563 0.433305 -1.417408 0.360891 C -1.091252 0.288478 -0.822553 0.229681 -0.820299 0.230231 C -0.817901 0.230817 -0.900443 0.344015 -1.019395 0.503270 C -1.131151 0.652891 -1.400205 1.012573 -1.617291 1.302564 C -1.834378 1.592555 -2.192142 2.070164 -2.412321 2.363915 C -2.632501 2.657669 -2.818578 2.905673 -2.825826 2.915035 C -2.839004 2.932058 -2.839004 2.932058 -3.021805 2.688683 C -3.122346 2.554827 -3.527470 2.014119 -3.922082 1.487110 C -4.316693 0.960102 -4.689449 0.461934 -4.750427 0.380073 C -4.818681 0.288444 -4.859654 0.230854 -4.857023 0.230246 C -4.854673 0.229704 -4.582689 0.289303 -4.252615 0.362689 C -3.922541 0.436075 -3.652069 0.495658 -3.651566 0.495095 C -3.651063 0.494533 -3.649885 0.150467 -3.648947 -0.269494 C -3.647892 -0.742603 -3.646033 -1.057106 -3.644059 -1.096274 C -3.642307 -1.131042 -3.638893 -1.183443 -3.636472 -1.212722 C -3.634050 -1.242001 -3.629386 -1.289910 -3.626107 -1.319189 C -3.622827 -1.348467 -3.616726 -1.397126 -3.612548 -1.427319 C -3.608370 -1.457512 -3.599560 -1.512909 -3.592971 -1.550421 C -3.586383 -1.587934 -3.574455 -1.649563 -3.566465 -1.687375 C -3.558475 -1.725187 -3.543141 -1.790315 -3.532389 -1.832103 C -3.521637 -1.873892 -3.502840 -1.941021 -3.490618 -1.981278 C -3.478395 -2.021537 -3.459347 -2.080675 -3.448288 -2.112698 C -3.437229 -2.144721 -3.418143 -2.197123 -3.405876 -2.229146 C -3.393608 -2.261170 -3.370268 -2.318660 -3.354009 -2.356905 C -3.337749 -2.395149 -3.308731 -2.458779 -3.289525 -2.498306 C -3.270318 -2.537832 -3.238722 -2.599703 -3.219313 -2.635797 C -3.199903 -2.671890 -3.170102 -2.725041 -3.153090 -2.753909 C -3.136077 -2.782776 -3.108254 -2.828105 -3.091261 -2.854638 C -3.074269 -2.881172 -3.044247 -2.926482 -3.024546 -2.955329 C -3.004846 -2.984174 -2.970178 -3.032558 -2.947507 -3.062847 C -2.924835 -3.093137 -2.890468 -3.137656 -2.871135 -3.161781 C -2.851802 -3.185906 -2.800229 -3.245415 -2.756528 -3.294021 C -2.712827 -3.342626 -2.657565 -3.401621 -2.633723 -3.425121 C -2.609883 -3.448619 -2.572403 -3.484459 -2.550437 -3.504763 C -2.528471 -3.525068 -2.490885 -3.558621 -2.466911 -3.579327 C -2.442939 -3.600033 -2.401047 -3.634663 -2.373819 -3.656283 C -2.346591 -3.677902 -2.302789 -3.711310 -2.276482 -3.730522 C -2.250174 -3.749733 -2.201745 -3.783414 -2.168861 -3.805366 C -2.135977 -3.827319 -2.090238 -3.856790 -2.067219 -3.870857 C -2.044200 -3.884923 -1.997789 -3.911747 -1.964082 -3.930465 C -1.930376 -3.949182 -1.883964 -3.973943 -1.860946 -3.985492 C -1.837927 -3.997040 -1.796879 -4.016731 -1.769730 -4.029252 C -1.742581 -4.041772 -1.698581 -4.061056 -1.671953 -4.072103 C -1.645325 -4.083151 -1.599603 -4.101077 -1.570348 -4.111937 C -1.541093 -4.122796 -1.491596 -4.139962 -1.460356 -4.150083 C -1.429117 -4.160205 -1.376651 -4.175966 -1.343767 -4.185110 C -1.310882 -4.194252 -1.257073 -4.207864 -1.224188 -4.215359 C -1.191304 -4.222854 -1.140414 -4.233392 -1.111099 -4.238777 C -1.081785 -4.244161 -1.032010 -4.252297 -1.000489 -4.256854 C -0.968968 -4.261413 -0.920308 -4.267446 -0.892357 -4.270263 C -0.864406 -4.273079 -0.824720 -4.276972 -0.804167 -4.278912 C -0.780278 -4.281168 -0.555166 -4.283032 -0.180095 -4.284078 L 0.406607 -4.285714 Z';

export const PATTERN_PRESETS: PatternPreset[] = [
    {
        id: 'rmp-bjsubway-int',
        labelKey: 'presets.pattern.bjsubwayInt',
        defaultLabel: '北京双向换乘',
        category: 'interchange',
        specLabel: '经典循环双箭',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.primary',
                defaultLabel: '箭头颜色',
                defaultColor: '#000000',
                targets: [{ childPath: [0], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'path',
                'arrow',
                {
                    d: lit(BJSUBWAY_INT_ARROW),
                    fill: colors.primary ?? lit('#000000'),
                    'fill-rule': lit('evenodd'),
                    stroke: lit('none'),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-csmetro-int',
        labelKey: 'presets.pattern.csmetroInt',
        defaultLabel: '长沙双色循环',
        category: 'interchange',
        specLabel: '双色对向箭头',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.line1',
                defaultLabel: '主线路色',
                defaultColor: '#E4002B',
                targets: [{ childPath: [0, 0], attr: 'fill' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.line2',
                defaultLabel: '副线路色',
                defaultColor: '#0072BC',
                targets: [{ childPath: [0, 1], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild('g', 'inner', { transform: lit('scale(0.87) translate(-25, -25)') }, components, [
                makeChild(
                    'path',
                    'arrow1',
                    {
                        d: lit(
                            'M20.1,29.659l3.475-4.1h-2.4v-.4c0-1.689-.076-2.162.508-3.2a4.284,4.284,0,0,1,1.5-1.5,4.332,4.332,0,0,1,2.333-.65v-1.65a7.281,7.281,0,0,0-3.922.7,6.664,6.664,0,0,0-.745.466,4.978,4.978,0,0,0-1,1,5.772,5.772,0,0,0-.5.833,14.713,14.713,0,0,0-.435,4.4h-2.04Z'
                        ),
                        fill: colors.primary ?? lit('#E4002B'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'arrow2',
                    {
                        d: lit(
                            'M29.875,20.5,26.4,24.6h2.4V25c0,1.689.076,2.162-.508,3.2a4.472,4.472,0,0,1-3.834,2.15V32a7.279,7.279,0,0,0,3.922-.7,6.664,6.664,0,0,0,.745-.466,4.978,4.978,0,0,0,1-1,5.669,5.669,0,0,0,.5-.833,14.713,14.713,0,0,0,.435-4.4H33.1Z'
                        ),
                        fill: colors.secondary ?? lit('#0072BC'),
                        stroke: lit('none'),
                    },
                    components
                ),
            ]),
        ],
    },
    {
        id: 'rmp-kunming-2',
        labelKey: 'presets.pattern.kunming2',
        defaultLabel: '昆明双线回环',
        category: 'interchange',
        specLabel: '胶囊内双箭',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.line1',
                defaultLabel: '左线路色',
                defaultColor: '#EA3222',
                targets: [{ childPath: [0, 0], attr: 'fill' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.line2',
                defaultLabel: '右线路色',
                defaultColor: '#03619E',
                targets: [{ childPath: [0, 1], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild('g', 'inner', { transform: lit('translate(-7.5, -4.5)') }, components, [
                makeChild(
                    'path',
                    'left',
                    {
                        d: lit(
                            'M 3.833333 6.375 C 2.820813 6.375 2 5.535532 2 4.5 C 2 3.464468 2.820813 2.625 3.833333 2.625 L 4.444445 2.625 L 4.444445 2 L 6.888889 2.9375 L 4.444445 3.875 L 4.444445 3.25 L 3.833333 3.25 C 3.158321 3.25 2.611111 3.809647 2.611111 4.5 C 2.611111 5.190353 3.158321 5.75 3.833333 5.75 L 7.5 5.75 L 7.5 6.375 L 3.833333 6.375 Z'
                        ),
                        fill: colors.primary ?? lit('#EA3222'),
                        'fill-rule': lit('evenodd'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'right',
                    {
                        d: lit(
                            'M 11.166667 2.625 C 12.179187 2.625 13 3.464468 13 4.5 C 13 5.535532 12.179187 6.375 11.166667 6.375 L 10.555555 6.375 L 10.555555 7 L 8.111111 6.0625 L 10.555555 5.125 L 10.555555 5.75 L 11.166667 5.75 C 11.841679 5.75 12.388889 5.190353 12.388889 4.5 C 12.388889 3.809647 11.841679 3.25 11.166667 3.25 L 7.5 3.25 L 7.5 2.625 L 11.166667 2.625 Z'
                        ),
                        fill: colors.secondary ?? lit('#03619E'),
                        'fill-rule': lit('evenodd'),
                        stroke: lit('none'),
                    },
                    components
                ),
            ]),
        ],
    },
    {
        id: 'rmp-kunming-3',
        labelKey: 'presets.pattern.kunming3',
        defaultLabel: '昆明三线环绕',
        category: 'interchange',
        specLabel: '三色圆弧箭',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.line1',
                defaultLabel: '线路色 1',
                defaultColor: '#EA3222',
                targets: [{ childPath: [0, 0], attr: 'fill' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.line2',
                defaultLabel: '线路色 2',
                defaultColor: '#03619E',
                targets: [{ childPath: [0, 1], attr: 'fill' }],
            },
            {
                id: 'tertiary',
                labelKey: 'presets.pattern.slots.line3',
                defaultLabel: '线路色 3',
                defaultColor: '#009645',
                targets: [{ childPath: [0, 2], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild('g', 'inner', { transform: lit('translate(-8.5, -8.5)') }, components, [
                makeChild(
                    'path',
                    'arc1',
                    {
                        d: lit(
                            'M 8.900812 14 L 10.286572 11.992442 L 10.63521 12.569632 C 12.188999 11.790696 13.24999 10.23524 13.24999 8.441039 C 13.24999 8.070708 13.203481 7.710487 13.118152 7.365112 L 13.887206 7.365112 C 13.960998 7.712721 14 8.072591 14 8.441039 C 14 10.500518 12.789013 12.288074 11.01168 13.191653 L 11.411587 13.855702 L 8.900812 14 Z'
                        ),
                        fill: colors.primary ?? lit('#EA3222'),
                        'fill-rule': lit('evenodd'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'arc2',
                    {
                        d: lit(
                            'M 8 13.974609 C 5.462755 13.73554 3.426537 11.698185 3.0625 9.090137 L 2.5 9.090137 L 3.5 7 L 4.5 9.090137 L 4.074219 9.090137 C 4.422903 11.120208 6.015293 12.696354 8 12.925459 L 8 13.974609 Z'
                        ),
                        fill: colors.secondary ?? lit('#03619E'),
                        'fill-rule': lit('evenodd'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'arc3',
                    {
                        d: lit(
                            'M 12.68764 6.50351 L 10.588492 5.178213 L 11.35608 4.753726 C 10.531951 4.143034 9.498575 3.778666 8.375084 3.778666 C 6.644794 3.778666 5.125485 4.640751 4.260284 5.940329 L 3.718284 5.421978 C 4.730131 3.997121 6.438381 3.061381 8.375084 3.061381 C 9.781034 3.061381 11.063435 3.556896 12.04896 4.372667 L 12.536759 4.102285 L 12.68764 6.50351 Z'
                        ),
                        fill: colors.tertiary ?? lit('#009645'),
                        'fill-rule': lit('evenodd'),
                        stroke: lit('none'),
                    },
                    components
                ),
            ]),
        ],
    },
    {
        id: 'rmp-wuhan-2',
        labelKey: 'presets.pattern.wuhan2',
        defaultLabel: '武汉竖向双箭',
        category: 'interchange',
        specLabel: '上下对称换乘',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.primary',
                defaultLabel: '图案颜色',
                defaultColor: '#0066A3',
                targets: [
                    { childPath: [0, 0], attr: 'fill' },
                    { childPath: [0, 1], attr: 'fill' },
                ],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild('g', 'inner', { transform: lit('scale(0.32) translate(-49.84, -50.15)') }, components, [
                makeChild(
                    'path',
                    'down',
                    {
                        d: lit(
                            'M42.16,44.08c0-6.09,6.41-7.73,8.38-7.73,0,0-.01-1.41,0-1.41-6.85,0-12.27,4.18-12.27,9.14v8.54h-4.18l6.13,7.27,6.13-7.27h-4.18v-8.54Z'
                        ),
                        fill: colors.primary ?? lit('#0066A3'),
                        'fill-rule': lit('evenodd'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'up',
                    {
                        d: lit(
                            'M57.53,56.22c0,6.09-6.41,7.73-8.38,7.73,0,0,.01,1.41,0,1.41,6.85,0,12.27-4.18,12.27-9.14v-8.54h4.18s-6.13-7.27-6.13-7.27l-6.13,7.27h4.18v8.54Z'
                        ),
                        fill: colors.primary ?? lit('#0066A3'),
                        'fill-rule': lit('evenodd'),
                        stroke: lit('none'),
                    },
                    components
                ),
            ]),
        ],
    },
    {
        id: 'rmp-wuhan-3',
        labelKey: 'presets.pattern.wuhan3',
        defaultLabel: '武汉三线涡旋',
        category: 'interchange',
        specLabel: '三向涡旋换乘',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.primary',
                defaultLabel: '图案颜色',
                defaultColor: '#0066A3',
                targets: [
                    { childPath: [0, 0], attr: 'fill' },
                    { childPath: [0, 1], attr: 'fill' },
                    { childPath: [0, 2], attr: 'fill' },
                ],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild('g', 'inner', { transform: lit('scale(0.036) translate(-274.42, -273.92)') }, components, [
                makeChild(
                    'path',
                    'arm1',
                    {
                        d: lit(
                            'M189.1,164.03s-57.86,38.79-5.12,135.74c.09.17.19.34.28.52l33.73-10.16.34-.1-17.81,78.58-76.06-40.65,32.71-15.29s-62.52-124.06,31.94-148.65Z'
                        ),
                        fill: colors.primary ?? lit('#0066A3'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'arm2',
                    {
                        d: lit(
                            'M408,262.55s-.02-.35-.08-1c-.91-8.89-10.99-74.14-111.98-77.39l-3.29,34.26-63.29-61.94,75.87-37.55-4.84,34.65s135.68-4.65,107.61,108.97Z'
                        ),
                        fill: colors.primary ?? lit('#0066A3'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'arm3',
                    {
                        d: lit(
                            'M216.58,393.19s70.45,32.52,123.1-56.9l-24.19-23.03,78.39-19.74-2.13,82.65-26.32-21.29s-74.32,116.13-148.84,38.32Z'
                        ),
                        fill: colors.primary ?? lit('#0066A3'),
                        stroke: lit('none'),
                    },
                    components
                ),
            ]),
        ],
    },
    {
        id: 'rmp-hzmetro-2',
        labelKey: 'presets.pattern.hzmetro2',
        defaultLabel: '杭州双线交叉',
        category: 'interchange',
        specLabel: '双色环+斜箭',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.line1',
                defaultLabel: '主线路色',
                defaultColor: '#E4002B',
                targets: [
                    { childPath: [0, 1], attr: 'fill' },
                    { childPath: [0, 3], attr: 'fill' },
                ],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.line2',
                defaultLabel: '副线路色',
                defaultColor: '#0072BC',
                targets: [
                    { childPath: [0, 2], attr: 'fill' },
                    { childPath: [0, 4], attr: 'fill' },
                ],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild('g', 'inner', { transform: lit('scale(0.45) translate(-16.63, -16.63)') }, components, [
                makeChild(
                    'circle',
                    'bg',
                    { cx: lit(16.6265), cy: lit(16.6265), r: lit(12.1), fill: lit('#FFFFFF'), stroke: lit('none') },
                    components
                ),
                makeChild(
                    'path',
                    'ring1',
                    {
                        d: lit(
                            'M1.559,18.856A15.122,15.122,0,1,0,31.478,14.43l-.569.084,0-.026-2.842.421A11.493,11.493,0,0,1,5.326,18.273l-2.842.42,0,.026Z'
                        ),
                        transform: lit('rotate(98.355 16.6265 16.6265)'),
                        fill: colors.primary ?? lit('#E4002B'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'ring2',
                    {
                        d: lit(
                            'M1.559,18.856h0l.93-.137,0,.025h0l2.842-.42h0a11.493,11.493,0,0,1,22.739-3.365h0l2.843-.421h0l-.006-.025.569-.084A15.122,15.122,0,1,0,1.559,18.856Z'
                        ),
                        transform: lit('rotate(98.355 16.6265 16.6265)'),
                        fill: colors.secondary ?? lit('#0072BC'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'polygon',
                    'poly1',
                    {
                        points: lit(
                            '22.97 20.858 17.18 24.871 12.135 20.858 9.524 23.469 9.524 13.638 15.919 13.638 15.146 14.41 11.161 14.41 11.161 19.826 12.737 18.25 17.294 22.807 22.97 20.858'
                        ),
                        transform: lit('rotate(45 16.6265 16.6265)'),
                        fill: colors.primary ?? lit('#E4002B'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'polygon',
                    'poly2',
                    {
                        points: lit(
                            '10.284 12.912 16.074 8.899 21.118 12.912 23.729 10.301 23.729 20.132 17.335 20.132 18.107 19.359 22.093 19.359 22.093 13.943 20.516 15.52 15.959 10.963 10.284 12.912'
                        ),
                        transform: lit('rotate(45 16.6265 16.6265)'),
                        fill: colors.secondary ?? lit('#0072BC'),
                        stroke: lit('none'),
                    },
                    components
                ),
            ]),
        ],
    },
    {
        id: 'rmp-hzmetro-3',
        labelKey: 'presets.pattern.hzmetro3',
        defaultLabel: '杭州三线环抱',
        category: 'interchange',
        specLabel: '三色环+三角箭',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.line1',
                defaultLabel: '线路色 1',
                defaultColor: '#E4002B',
                targets: [
                    { childPath: [0, 1], attr: 'fill' },
                    { childPath: [0, 4], attr: 'fill' },
                ],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.line2',
                defaultLabel: '线路色 2',
                defaultColor: '#0072BC',
                targets: [
                    { childPath: [0, 2], attr: 'fill' },
                    { childPath: [0, 5], attr: 'fill' },
                ],
            },
            {
                id: 'tertiary',
                labelKey: 'presets.pattern.slots.line3',
                defaultLabel: '线路色 3',
                defaultColor: '#009645',
                targets: [
                    { childPath: [0, 3], attr: 'fill' },
                    { childPath: [0, 6], attr: 'fill' },
                ],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild('g', 'inner', { transform: lit('scale(0.45) translate(-17.48, -16.91)') }, components, [
                makeChild(
                    'circle',
                    'bg',
                    { cx: lit(17.4805), cy: lit(16.9095), r: lit(12.1), fill: lit('#FFFFFF'), stroke: lit('none') },
                    components
                ),
                makeChild(
                    'path',
                    'ring1',
                    {
                        d: lit(
                            'M5.862,18.648A11.487,11.487,0,0,1,11.636,6.962L9.841,3.855a15.1,15.1,0,0,0,.013,26.169l1.769-3.064A11.46,11.46,0,0,1,5.862,18.648Z'
                        ),
                        fill: colors.primary ?? lit('#E4002B'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'ring2',
                    {
                        d: lit(
                            'M15.551,5.62A11.492,11.492,0,0,1,28.6,15.283c.046.319.07.635.089.949h3.828A15.1,15.1,0,0,0,9.841,3.855l1.8,3.107A11.446,11.446,0,0,1,15.551,5.62Z'
                        ),
                        fill: colors.secondary ?? lit('#0072BC'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'path',
                    'ring3',
                    {
                        d: lit(
                            'M32.515,16.232H28.687A11.47,11.47,0,0,1,11.623,26.96L9.854,30.024A15.107,15.107,0,0,0,32.515,16.232Z'
                        ),
                        fill: colors.tertiary ?? lit('#009645'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'polygon',
                    'poly1',
                    {
                        points: lit(
                            '15.207 22.556 10.276 21.216 10.148 16.543 7.48 16.313 12.937 11.722 15.922 15.271 15.132 15.203 13.272 12.991 10.266 15.52 11.877 15.659 11.475 20.316 15.207 22.556'
                        ),
                        fill: colors.primary ?? lit('#E4002B'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'polygon',
                    'poly2',
                    {
                        points: lit(
                            '14.154 12.92 17.515 9.072 21.774 11.001 23.148 8.702 24.889 15.617 20.392 16.75 20.798 16.069 23.601 15.363 22.642 11.554 21.813 12.942 17.8 10.544 14.154 12.92'
                        ),
                        fill: colors.secondary ?? lit('#0072BC'),
                        stroke: lit('none'),
                    },
                    components
                ),
                makeChild(
                    'polygon',
                    'poly3',
                    {
                        points: lit(
                            '22.509 16.267 24.45 20.993 20.822 23.942 22.266 26.198 15.301 24.668 16.296 20.138 16.723 20.806 16.103 23.629 19.94 24.472 19.068 23.11 23.006 20.59 22.509 16.267'
                        ),
                        fill: colors.tertiary ?? lit('#009645'),
                        stroke: lit('none'),
                    },
                    components
                ),
            ]),
        ],
    },
    {
        id: 'rmp-concentric-ring',
        labelKey: 'presets.pattern.concentricRing',
        defaultLabel: '同心换乘双环',
        category: 'marker',
        specLabel: '出站换乘/城际',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.stroke',
                defaultLabel: '环框颜色',
                defaultColor: '#393332',
                targets: [
                    { childPath: [0], attr: 'stroke' },
                    { childPath: [1], attr: 'stroke' },
                ],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.fill',
                defaultLabel: '内部填充',
                defaultColor: '#FFFFFF',
                targets: [
                    { childPath: [0], attr: 'fill' },
                    { childPath: [1], attr: 'fill' },
                ],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'circle',
                'outer',
                {
                    r: lit(5),
                    fill: colors.secondary ?? lit('#FFFFFF'),
                    stroke: colors.primary ?? lit('#393332'),
                    'stroke-width': lit(1.33),
                },
                components
            ),
            makeChild(
                'circle',
                'inner',
                {
                    r: lit(2.3),
                    fill: colors.secondary ?? lit('#FFFFFF'),
                    stroke: colors.primary ?? lit('#393332'),
                    'stroke-width': lit(1.33),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-direction-arrow',
        labelKey: 'presets.pattern.directionArrow',
        defaultLabel: '单向运行箭头',
        category: 'marker',
        specLabel: '行驶方向标',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.primary',
                defaultLabel: '箭头颜色',
                defaultColor: '#E4002B',
                targets: [{ childPath: [0], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'path',
                'chevron',
                {
                    d: lit('M -4.5 -3.6 L 1.2 -3.6 L 5 0 L 1.2 3.6 L -4.5 3.6 L -1.1 0 Z'),
                    fill: colors.primary ?? lit('#E4002B'),
                    stroke: lit('none'),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-paris-halo',
        labelKey: 'presets.pattern.parisHalo',
        defaultLabel: '巴黎白晕双环',
        category: 'station',
        specLabel: '白晕 · 环核',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.outerRing',
                defaultLabel: '外环颜色',
                defaultColor: '#0055A4',
                targets: [{ childPath: [1], attr: 'stroke' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.innerCore',
                defaultLabel: '内核颜色',
                defaultColor: '#0055A4',
                targets: [{ childPath: [2], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'circle',
                'halo',
                { cx: lit(0), cy: lit(0), r: lit(5.8), fill: lit('#FFFFFF'), stroke: lit('none') },
                components
            ),
            makeChild(
                'circle',
                'ring',
                {
                    cx: lit(0),
                    cy: lit(0),
                    r: lit(4.3),
                    fill: lit('#FFFFFF'),
                    stroke: colors.primary ?? lit('#0055A4'),
                    'stroke-width': lit(1.5),
                },
                components
            ),
            makeChild(
                'circle',
                'core',
                {
                    cx: lit(0),
                    cy: lit(0),
                    r: lit(1.6),
                    fill: colors.secondary ?? lit('#0055A4'),
                    stroke: lit('none'),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-nordic-notch',
        labelKey: 'presets.pattern.nordicNotch',
        defaultLabel: '北欧镂空方盾',
        category: 'station',
        specLabel: '圆方 · 镂空核',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.primary',
                defaultLabel: '盾牌主色',
                defaultColor: '#0072B2',
                targets: [{ childPath: [1], attr: 'fill' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.fill',
                defaultLabel: '内孔填色',
                defaultColor: '#FFFFFF',
                targets: [{ childPath: [2], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'rect',
                'halo',
                {
                    x: lit(-5.3),
                    y: lit(-5.3),
                    width: lit(10.6),
                    height: lit(10.6),
                    rx: lit(3.1),
                    ry: lit(3.1),
                    fill: lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'rect',
                'shield',
                {
                    x: lit(-4.5),
                    y: lit(-4.5),
                    width: lit(9),
                    height: lit(9),
                    rx: lit(2.5),
                    ry: lit(2.5),
                    fill: colors.primary ?? lit('#0072B2'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'circle',
                'core',
                {
                    cx: lit(0),
                    cy: lit(0),
                    r: lit(2.1),
                    fill: colors.secondary ?? lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-alpine-swiss',
        labelKey: 'presets.pattern.alpineSwiss',
        defaultLabel: '阿尔卑斯双端标',
        category: 'station',
        specLabel: '精密横框 · 双色端',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.band',
                defaultLabel: '色标颜色',
                defaultColor: '#D62828',
                targets: [
                    { childPath: [1], attr: 'fill' },
                    { childPath: [2], attr: 'fill' },
                ],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.frame',
                defaultLabel: '框线颜色',
                defaultColor: '#2D3748',
                targets: [{ childPath: [0], attr: 'stroke' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'rect',
                'body',
                {
                    x: lit(-6.5),
                    y: lit(-3.75),
                    width: lit(13),
                    height: lit(7.5),
                    rx: lit(1.6),
                    ry: lit(1.6),
                    fill: lit('#FFFFFF'),
                    stroke: colors.secondary ?? lit('#2D3748'),
                    'stroke-width': lit(1.1),
                },
                components
            ),
            makeChild(
                'rect',
                'leftCap',
                {
                    x: lit(-5.2),
                    y: lit(-2.4),
                    width: lit(2.2),
                    height: lit(4.8),
                    rx: lit(0.7),
                    ry: lit(0.7),
                    fill: colors.primary ?? lit('#D62828'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'rect',
                'rightCap',
                {
                    x: lit(3.0),
                    y: lit(-2.4),
                    width: lit(2.2),
                    height: lit(4.8),
                    rx: lit(0.7),
                    ry: lit(0.7),
                    fill: colors.primary ?? lit('#D62828'),
                    stroke: lit('none'),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-castilla-lozenge',
        labelKey: 'presets.pattern.castillaLozenge',
        defaultLabel: '卡斯蒂利亚菱徽',
        category: 'station',
        specLabel: '菱框 · 水平色带',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.frame',
                defaultLabel: '框线颜色',
                defaultColor: '#D90429',
                targets: [{ childPath: [1], attr: 'stroke' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.band',
                defaultLabel: '横带颜色',
                defaultColor: '#1D3557',
                targets: [{ childPath: [2], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'polygon',
                'halo',
                {
                    points: lit('0,-6.6 8.3,0 0,6.6 -8.3,0'),
                    fill: lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'polygon',
                'diamond',
                {
                    points: lit('0,-5.3 6.8,0 0,5.3 -6.8,0'),
                    fill: lit('#FFFFFF'),
                    stroke: colors.primary ?? lit('#D90429'),
                    'stroke-width': lit(1.5),
                    'stroke-linejoin': lit('round'),
                },
                components
            ),
            makeChild(
                'rect',
                'band',
                {
                    x: lit(-6.4),
                    y: lit(-1.35),
                    width: lit(12.8),
                    height: lit(2.7),
                    rx: lit(1.1),
                    ry: lit(1.1),
                    fill: colors.secondary ?? lit('#1D3557'),
                    stroke: lit('#FFFFFF'),
                    'stroke-width': lit(0.5),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-aztec-squircle',
        labelKey: 'presets.pattern.aztecSquircle',
        defaultLabel: '阿兹特克套框徽',
        category: 'station',
        specLabel: '超椭圆 · 双套框',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.primary',
                defaultLabel: '徽标底色',
                defaultColor: '#E85D04',
                targets: [{ childPath: [1], attr: 'fill' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.frame',
                defaultLabel: '内框线条',
                defaultColor: '#FFFFFF',
                targets: [{ childPath: [2], attr: 'stroke' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'rect',
                'halo',
                {
                    x: lit(-6.1),
                    y: lit(-6.1),
                    width: lit(12.2),
                    height: lit(12.2),
                    rx: lit(3.7),
                    ry: lit(3.7),
                    fill: lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'rect',
                'base',
                {
                    x: lit(-5.4),
                    y: lit(-5.4),
                    width: lit(10.8),
                    height: lit(10.8),
                    rx: lit(3.2),
                    ry: lit(3.2),
                    fill: colors.primary ?? lit('#E85D04'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'rect',
                'innerFrame',
                {
                    x: lit(-4.0),
                    y: lit(-4.0),
                    width: lit(8.0),
                    height: lit(8.0),
                    rx: lit(2.1),
                    ry: lit(2.1),
                    fill: lit('none'),
                    stroke: colors.secondary ?? lit('#FFFFFF'),
                    'stroke-width': lit(0.85),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-vltava-wings',
        labelKey: 'presets.pattern.vltavaWings',
        defaultLabel: '布拉格双翼站标',
        category: 'station',
        specLabel: '椭圆 · 对称色翼',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.primary',
                defaultLabel: '主颜色',
                defaultColor: '#2A9D8F',
                targets: [
                    { childPath: [1], attr: 'fill' },
                    { childPath: [3], attr: 'stroke' },
                ],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.fill',
                defaultLabel: '核心填色',
                defaultColor: '#FFFFFF',
                targets: [{ childPath: [3], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'rect',
                'wingHalo',
                {
                    x: lit(-8.2),
                    y: lit(-1.9),
                    width: lit(16.4),
                    height: lit(3.8),
                    rx: lit(1.9),
                    ry: lit(1.9),
                    fill: lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'rect',
                'wings',
                {
                    x: lit(-7.5),
                    y: lit(-1.15),
                    width: lit(15),
                    height: lit(2.3),
                    rx: lit(1.15),
                    ry: lit(1.15),
                    fill: colors.primary ?? lit('#2A9D8F'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'rect',
                'coreHalo',
                {
                    x: lit(-5.4),
                    y: lit(-4.1),
                    width: lit(10.8),
                    height: lit(8.2),
                    rx: lit(4.1),
                    ry: lit(4.1),
                    fill: lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'rect',
                'core',
                {
                    x: lit(-4.5),
                    y: lit(-3.2),
                    width: lit(9),
                    height: lit(6.4),
                    rx: lit(3.2),
                    ry: lit(3.2),
                    fill: colors.secondary ?? lit('#FFFFFF'),
                    stroke: colors.primary ?? lit('#2A9D8F'),
                    'stroke-width': lit(1.35),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-seoul-split-ring',
        labelKey: 'presets.pattern.seoulSplitRing',
        defaultLabel: '汉江双弧换乘环',
        category: 'interchange',
        specLabel: '双色圆弧 · 留白心',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.line1',
                defaultLabel: '线路色 1',
                defaultColor: '#00A84D',
                targets: [{ childPath: [1], attr: 'stroke' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.line2',
                defaultLabel: '线路色 2',
                defaultColor: '#0052A4',
                targets: [{ childPath: [2], attr: 'stroke' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'circle',
                'bg',
                { cx: lit(0), cy: lit(0), r: lit(6.4), fill: lit('#FFFFFF'), stroke: lit('none') },
                components
            ),
            makeChild(
                'path',
                'leftArc',
                {
                    d: lit('M -0.87 -4.92 A 5 5 0 0 0 -0.87 4.92'),
                    fill: lit('none'),
                    stroke: colors.primary ?? lit('#00A84D'),
                    'stroke-width': lit(2),
                    'stroke-linecap': lit('butt'),
                },
                components
            ),
            makeChild(
                'path',
                'rightArc',
                {
                    d: lit('M 0.87 -4.92 A 5 5 0 0 1 0.87 4.92'),
                    fill: lit('none'),
                    stroke: colors.secondary ?? lit('#0052A4'),
                    'stroke-width': lit(2),
                    'stroke-linecap': lit('butt'),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-iberia-split-pill',
        labelKey: 'presets.pattern.iberiaSplitPill',
        defaultLabel: '地中海双色胶囊',
        category: 'interchange',
        specLabel: '分色胶囊 · 白心点',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.line1',
                defaultLabel: '线路色 1',
                defaultColor: '#E63946',
                targets: [{ childPath: [1], attr: 'fill' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.line2',
                defaultLabel: '线路色 2',
                defaultColor: '#1D3557',
                targets: [{ childPath: [2], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'rect',
                'halo',
                {
                    x: lit(-8.2),
                    y: lit(-4.7),
                    width: lit(16.4),
                    height: lit(9.4),
                    rx: lit(4.7),
                    ry: lit(4.7),
                    fill: lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'path',
                'leftHalf',
                {
                    d: lit('M 0.7 -3.7 L -3.5 -3.7 A 3.7 3.7 0 0 0 -3.5 3.7 L -0.7 3.7 Z'),
                    fill: colors.primary ?? lit('#E63946'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'path',
                'rightHalf',
                {
                    d: lit('M 0.7 -3.7 L 3.5 -3.7 A 3.7 3.7 0 0 1 3.5 3.7 L -0.7 3.7 Z'),
                    fill: colors.secondary ?? lit('#1D3557'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'path',
                'seam',
                {
                    d: lit('M 0.75 -3.9 L -0.75 3.9'),
                    fill: lit('none'),
                    stroke: lit('#FFFFFF'),
                    'stroke-width': lit(0.7),
                },
                components
            ),
            makeChild(
                'circle',
                'centerDot',
                { cx: lit(0), cy: lit(0), r: lit(1.55), fill: lit('#FFFFFF'), stroke: lit('none') },
                components
            ),
        ],
    },
    {
        id: 'rmp-hudson-transfer-bar',
        labelKey: 'presets.pattern.hudsonTransferBar',
        defaultLabel: '哈德逊双站连杆',
        category: 'interchange',
        specLabel: '胶囊连杆 · 双色点',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.leftStation',
                defaultLabel: '左站颜色',
                defaultColor: '#2850AD',
                targets: [{ childPath: [2], attr: 'fill' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.rightStation',
                defaultLabel: '右站颜色',
                defaultColor: '#FF6319',
                targets: [{ childPath: [3], attr: 'fill' }],
            },
            {
                id: 'tertiary',
                labelKey: 'presets.pattern.slots.frame',
                defaultLabel: '框线颜色',
                defaultColor: '#1A1A1A',
                targets: [{ childPath: [1], attr: 'stroke' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'rect',
                'halo',
                {
                    x: lit(-8.6),
                    y: lit(-4.4),
                    width: lit(17.2),
                    height: lit(8.8),
                    rx: lit(4.4),
                    ry: lit(4.4),
                    fill: lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'rect',
                'capsule',
                {
                    x: lit(-7.8),
                    y: lit(-3.6),
                    width: lit(15.6),
                    height: lit(7.2),
                    rx: lit(3.6),
                    ry: lit(3.6),
                    fill: lit('#FFFFFF'),
                    stroke: colors.tertiary ?? lit('#1A1A1A'),
                    'stroke-width': lit(1.3),
                },
                components
            ),
            makeChild(
                'circle',
                'leftDot',
                {
                    cx: lit(-4.1),
                    cy: lit(0),
                    r: lit(2),
                    fill: colors.primary ?? lit('#2850AD'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'circle',
                'rightDot',
                {
                    cx: lit(4.1),
                    cy: lit(0),
                    r: lit(2),
                    fill: colors.secondary ?? lit('#FF6319'),
                    stroke: lit('none'),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-capitol-bullseye',
        labelKey: 'presets.pattern.capitolBullseye',
        defaultLabel: '联邦靶心枢纽',
        category: 'interchange',
        specLabel: '三层同心靶心',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.outerRing',
                defaultLabel: '外环颜色',
                defaultColor: '#1D3557',
                targets: [{ childPath: [1], attr: 'fill' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.innerCore',
                defaultLabel: '内核颜色',
                defaultColor: '#E63946',
                targets: [{ childPath: [3], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'circle',
                'halo',
                { cx: lit(0), cy: lit(0), r: lit(6.7), fill: lit('#FFFFFF'), stroke: lit('none') },
                components
            ),
            makeChild(
                'circle',
                'outerRing',
                {
                    cx: lit(0),
                    cy: lit(0),
                    r: lit(5.9),
                    fill: colors.primary ?? lit('#1D3557'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'circle',
                'midWhite',
                { cx: lit(0), cy: lit(0), r: lit(4.1), fill: lit('#FFFFFF'), stroke: lit('none') },
                components
            ),
            makeChild(
                'circle',
                'innerCore',
                {
                    cx: lit(0),
                    cy: lit(0),
                    r: lit(2.2),
                    fill: colors.secondary ?? lit('#E63946'),
                    stroke: lit('none'),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-neva-trefoil',
        labelKey: 'presets.pattern.nevaTrefoil',
        defaultLabel: '涅瓦三线花簇',
        category: 'interchange',
        specLabel: '品字三环 · 枢纽',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.line1',
                defaultLabel: '线路色 1',
                defaultColor: '#D62828',
                targets: [{ childPath: [3], attr: 'stroke' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.line2',
                defaultLabel: '线路色 2',
                defaultColor: '#0077B6',
                targets: [{ childPath: [4], attr: 'stroke' }],
            },
            {
                id: 'tertiary',
                labelKey: 'presets.pattern.slots.line3',
                defaultLabel: '线路色 3',
                defaultColor: '#2A9D8F',
                targets: [{ childPath: [5], attr: 'stroke' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'circle',
                'halo1',
                { cx: lit(0), cy: lit(-2.7), r: lit(3.5), fill: lit('#FFFFFF'), stroke: lit('none') },
                components
            ),
            makeChild(
                'circle',
                'halo2',
                { cx: lit(-2.8), cy: lit(2.1), r: lit(3.5), fill: lit('#FFFFFF'), stroke: lit('none') },
                components
            ),
            makeChild(
                'circle',
                'halo3',
                { cx: lit(2.8), cy: lit(2.1), r: lit(3.5), fill: lit('#FFFFFF'), stroke: lit('none') },
                components
            ),
            makeChild(
                'circle',
                'ring1',
                {
                    cx: lit(0),
                    cy: lit(-2.7),
                    r: lit(2.2),
                    fill: lit('#FFFFFF'),
                    stroke: colors.primary ?? lit('#D62828'),
                    'stroke-width': lit(1.3),
                },
                components
            ),
            makeChild(
                'circle',
                'ring2',
                {
                    cx: lit(-2.8),
                    cy: lit(2.1),
                    r: lit(2.2),
                    fill: lit('#FFFFFF'),
                    stroke: colors.secondary ?? lit('#0077B6'),
                    'stroke-width': lit(1.3),
                },
                components
            ),
            makeChild(
                'circle',
                'ring3',
                {
                    cx: lit(2.8),
                    cy: lit(2.1),
                    r: lit(2.2),
                    fill: lit('#FFFFFF'),
                    stroke: colors.tertiary ?? lit('#2A9D8F'),
                    'stroke-width': lit(1.3),
                },
                components
            ),
        ],
    },
    {
        id: 'rmp-harbour-octagon',
        labelKey: 'presets.pattern.harbourOctagon',
        defaultLabel: '南十字八角徽',
        category: 'marker',
        specLabel: '八角框 · 菱形核',
        colorSlots: [
            {
                id: 'primary',
                labelKey: 'presets.pattern.slots.frame',
                defaultLabel: '外框颜色',
                defaultColor: '#008B8B',
                targets: [{ childPath: [1], attr: 'stroke' }],
            },
            {
                id: 'secondary',
                labelKey: 'presets.pattern.slots.innerCore',
                defaultLabel: '中心核色',
                defaultColor: '#F4A261',
                targets: [{ childPath: [2], attr: 'fill' }],
            },
        ],
        buildChildren: (colors, components) => [
            makeChild(
                'polygon',
                'halo',
                {
                    points: lit('-2.7,-6.5 2.7,-6.5 6.5,-2.7 6.5,2.7 2.7,6.5 -2.7,6.5 -6.5,2.7 -6.5,-2.7'),
                    fill: lit('#FFFFFF'),
                    stroke: lit('none'),
                },
                components
            ),
            makeChild(
                'polygon',
                'octagon',
                {
                    points: lit('-2.2,-5.3 2.2,-5.3 5.3,-2.2 5.3,2.2 2.2,5.3 -2.2,5.3 -5.3,2.2 -5.3,-2.2'),
                    fill: lit('#FFFFFF'),
                    stroke: colors.primary ?? lit('#008B8B'),
                    'stroke-width': lit(1.4),
                    'stroke-linejoin': lit('round'),
                },
                components
            ),
            makeChild(
                'polygon',
                'core',
                {
                    points: lit('0,-2.3 2.3,0 0,2.3 -2.3,0'),
                    fill: colors.secondary ?? lit('#F4A261'),
                    stroke: lit('none'),
                },
                components
            ),
        ],
    },
];

export const DEFAULT_PATTERN_PRESET_ID = PATTERN_PRESETS[0].id;

export const getPatternPresetById = (id?: string): PatternPreset | undefined =>
    PATTERN_PRESETS.find(preset => preset.id === id);

const getChildAtPath = (children: SvgsElem[] | undefined, childPath: number[]): SvgsElem | undefined => {
    let currentList = children;
    let currentElem: SvgsElem | undefined;
    for (const index of childPath) {
        currentElem = currentList?.[index];
        if (!currentElem) return undefined;
        currentList = currentElem.children;
    }
    return currentElem;
};

const updateChildAtPath = (
    children: SvgsElem[] | undefined,
    childPath: number[],
    updater: (elem: SvgsElem) => SvgsElem
): SvgsElem[] => {
    if (!children || childPath.length === 0) return children ?? [];
    const [head, ...rest] = childPath;
    return children.map((child, index) => {
        if (index !== head) return child;
        if (rest.length === 0) return updater(child);
        return { ...child, children: updateChildAtPath(child.children, rest, updater) };
    });
};

export const createPatternElemFromPreset = (
    presetId: string,
    x: number,
    y: number,
    components: Components[],
    options?: { id?: Id; label?: string; scale?: number }
): SvgsElem => {
    const preset = getPatternPresetById(presetId) ?? PATTERN_PRESETS[0];
    const defaultColors: Record<string, AttrBinding> = Object.fromEntries(
        preset.colorSlots.map(slot => [slot.id, lit(slot.defaultColor)])
    );
    const attrBindings: Record<string, AttrBinding> = {
        x: lit(x),
        y: lit(y),
        opacity: lit(1),
        ...(options?.scale && options.scale !== 1 ? { transform: lit(`scale(${options.scale})`) } : {}),
    };

    return {
        id: options?.id ?? (`id_${nanoid(10)}` as Id),
        type: 'g',
        label: options?.label ?? preset.defaultLabel,
        isPattern: true,
        patternPresetId: preset.id,
        attrs: compileAttrRecord({}, attrBindings, components),
        attrBindings,
        children: preset.buildChildren(defaultColors, components),
    };
};

export const applyPatternPresetToElem = (elem: SvgsElem, presetId: string, components: Components[]): SvgsElem => {
    const preset = getPatternPresetById(presetId);
    if (!preset) return elem;
    const prevPreset = getPatternPresetById(elem.patternPresetId);
    const shouldUpdateLabel = !elem.label || (prevPreset && elem.label === prevPreset.defaultLabel);
    const defaultColors: Record<string, AttrBinding> = Object.fromEntries(
        preset.colorSlots.map(slot => [slot.id, lit(slot.defaultColor)])
    );
    return {
        ...elem,
        type: 'g',
        label: shouldUpdateLabel ? preset.defaultLabel : elem.label,
        isPattern: true,
        patternPresetId: preset.id,
        children: preset.buildChildren(defaultColors, components),
    };
};

export const getPatternSlotBindings = (
    elem: SvgsElem,
    components: Components[]
): Array<{ slot: PatternColorSlot; binding: AttrBinding; evaluatedColor: string }> => {
    const preset = getPatternPresetById(elem.patternPresetId);
    if (!preset) return [];
    return preset.colorSlots.map(slot => {
        const firstTarget = slot.targets[0];
        const targetElem = firstTarget ? getChildAtPath(elem.children, firstTarget.childPath) : undefined;
        const binding = targetElem?.attrBindings?.[firstTarget.attr] ?? lit(slot.defaultColor);
        const evaluated = evaluateAttrBinding(binding, { components });
        const evaluatedColor =
            !evaluated.error && typeof evaluated.value === 'string' && evaluated.value
                ? evaluated.value
                : slot.defaultColor;
        return { slot, binding, evaluatedColor };
    });
};

export const updatePatternSlotBinding = (
    elem: SvgsElem,
    slotId: string,
    nextBinding: AttrBinding,
    components: Components[]
): SvgsElem => {
    const preset = getPatternPresetById(elem.patternPresetId);
    if (!preset) return elem;
    const slot = preset.colorSlots.find(s => s.id === slotId);
    if (!slot) return elem;

    let nextChildren = elem.children ?? [];
    for (const target of slot.targets) {
        nextChildren = updateChildAtPath(nextChildren, target.childPath, child => {
            const attrBindings = { ...(child.attrBindings ?? {}), [target.attr]: structuredClone(nextBinding) };
            return {
                ...child,
                attrBindings,
                attrs: compileAttrRecord(child.attrs, attrBindings, components),
            };
        });
    }

    return {
        ...elem,
        children: nextChildren,
    };
};
