import {
    Accordion,
    AccordionButton,
    AccordionIcon,
    AccordionItem,
    AccordionPanel,
    Badge,
    Box,
    Button,
    Divider,
    Flex,
    Heading,
    HStack,
    Input,
    Select,
    Text,
    Tooltip,
    useColorModeValue,
    VStack,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdCalculate, MdLink, MdLinkOff } from 'react-icons/md';
import { createLiteralAttrBinding, type AttrBinding } from '../../constants/attr-binding';
import type { Components } from '../../constants/components';
import { getCompositePresetById, isLockedContainerElem } from '../../constants/composite-presets';
import type { Id, SvgsElem } from '../../constants/constants';
import {
    getPatternSlotBindings,
    updatePatternSlotBinding,
    type PatternColorSlot,
} from '../../constants/pattern-presets';
import type { SvgPanelVariableOption } from '../../constants/svg-panel-options';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setComponents, setSvgs } from '../../redux/param/param-slice';
import { backupParam, removeGlobalAlert, setSelected } from '../../redux/runtime/runtime-slice';
import { conditionalBindingToFormulaText, evaluateAttrBinding } from '../../util/attr-binding';
import { getDefaultAttrBinding } from '../../util/svg-attr-metadata';
import {
    createVariableOptions,
    getBindingForAttr,
    removeAttrBinding,
    stringifyValue,
    updateAttrBinding,
    updateSvgAtPath,
} from '../../util/svg-panel';
import { locateSvgElemById } from '../canvas-manipulator/shape-manipulator-controller';
import { countBoundAttrsOnElem, ElemTypeIcon, getFriendlyElemTypeName } from '../editor/layer-tray';
import {
    ExpressionBlockInput,
    ExpressionBlockInputHandle,
    setPaletteDragText,
} from '../panel/details-svgs/expression-block-input';
import { editorTextToBinding } from '../panel/details-svgs/expression-value-control';
import { VisualAttrPanel } from '../panel/details-svgs/visual-attr-panel';
import { AttrPictogram, ShapeAnatomyDiagram } from './shape-anatomy-diagram';

type AttrKind = 'color' | 'number' | 'text';
type SectionGroup = 'appearance' | 'geometry' | 'typography' | 'position';

interface EditableAttrDef {
    key: string;
    labelKey: string;
    defaultLabel: string;
    kind: AttrKind;
    group: SectionGroup;
    step?: number;
}

const getGroupedAttrsForElem = (elem: SvgsElem): EditableAttrDef[] => {
    if (elem.isPattern) {
        return [
            {
                key: 'opacity',
                labelKey: 'inspector.fields.opacity',
                defaultLabel: '不透明度',
                kind: 'number',
                group: 'appearance',
                step: 0.1,
            },
            {
                key: 'x',
                labelKey: 'inspector.fields.x',
                defaultLabel: '水平位置 X',
                kind: 'number',
                group: 'position',
                step: 0.5,
            },
            {
                key: 'y',
                labelKey: 'inspector.fields.y',
                defaultLabel: '垂直位置 Y',
                kind: 'number',
                group: 'position',
                step: 0.5,
            },
        ];
    }

    const pos: EditableAttrDef[] = [
        {
            key: 'x',
            labelKey: 'inspector.fields.x',
            defaultLabel: '水平位置 X',
            kind: 'number',
            group: 'position',
            step: 0.5,
        },
        {
            key: 'y',
            labelKey: 'inspector.fields.y',
            defaultLabel: '垂直位置 Y',
            kind: 'number',
            group: 'position',
            step: 0.5,
        },
    ];

    const appearance: EditableAttrDef[] = [
        {
            key: 'fill',
            labelKey: 'inspector.fields.fill',
            defaultLabel: '填充颜色',
            kind: 'color',
            group: 'appearance',
        },
        {
            key: 'stroke',
            labelKey: 'inspector.fields.stroke',
            defaultLabel: '边框颜色',
            kind: 'color',
            group: 'appearance',
        },
        {
            key: 'stroke-width',
            labelKey: 'inspector.fields.strokeWidth',
            defaultLabel: '边框粗细',
            kind: 'number',
            group: 'appearance',
            step: 0.5,
        },
        {
            key: 'opacity',
            labelKey: 'inspector.fields.opacity',
            defaultLabel: '不透明度',
            kind: 'number',
            group: 'appearance',
            step: 0.1,
        },
    ];

    switch (elem.type) {
        case 'circle':
            return [
                ...appearance,
                {
                    key: 'r',
                    labelKey: 'inspector.fields.radius',
                    defaultLabel: '半径大小',
                    kind: 'number',
                    group: 'geometry',
                    step: 0.5,
                },
                ...pos,
            ];
        case 'rect':
            return [
                ...appearance,
                {
                    key: 'width',
                    labelKey: 'inspector.fields.width',
                    defaultLabel: '宽度',
                    kind: 'number',
                    group: 'geometry',
                    step: 0.5,
                },
                {
                    key: 'height',
                    labelKey: 'inspector.fields.height',
                    defaultLabel: '高度',
                    kind: 'number',
                    group: 'geometry',
                    step: 0.5,
                },
                {
                    key: 'rx',
                    labelKey: 'inspector.fields.rx',
                    defaultLabel: '水平圆角',
                    kind: 'number',
                    group: 'geometry',
                    step: 0.5,
                },
                {
                    key: 'ry',
                    labelKey: 'inspector.fields.ry',
                    defaultLabel: '垂直圆角',
                    kind: 'number',
                    group: 'geometry',
                    step: 0.5,
                },
                ...pos,
            ];
        case 'ellipse':
            return [
                ...appearance,
                {
                    key: 'rx',
                    labelKey: 'inspector.fields.rx',
                    defaultLabel: '横向半径',
                    kind: 'number',
                    group: 'geometry',
                    step: 0.5,
                },
                {
                    key: 'ry',
                    labelKey: 'inspector.fields.ry',
                    defaultLabel: '纵向半径',
                    kind: 'number',
                    group: 'geometry',
                    step: 0.5,
                },
                ...pos,
            ];
        case 'text':
        case 'tspan':
            return [
                {
                    key: '_rmp_children_text',
                    labelKey: 'inspector.fields.textContent',
                    defaultLabel: '显示文字',
                    kind: 'text',
                    group: 'typography',
                },
                {
                    key: 'font-size',
                    labelKey: 'inspector.fields.fontSize',
                    defaultLabel: '字号',
                    kind: 'number',
                    group: 'typography',
                    step: 0.5,
                },
                {
                    key: 'fill',
                    labelKey: 'inspector.fields.fill',
                    defaultLabel: '文字颜色',
                    kind: 'color',
                    group: 'appearance',
                },
                {
                    key: 'opacity',
                    labelKey: 'inspector.fields.opacity',
                    defaultLabel: '不透明度',
                    kind: 'number',
                    group: 'appearance',
                    step: 0.1,
                },
                ...pos,
            ];
        default:
            return [...appearance, ...pos];
    }
};

const getBindingToken = (binding: { componentId: string; path?: string }, components: Components[]) => {
    const component = components.find(c => c.id === binding.componentId || c.label === binding.componentId);
    if (!component) return binding.componentId;
    if (component.type === 'color' && (!binding.path || binding.path === 'hex')) return `${component.label}.hex`;
    if (component.type === 'color' && binding.path === 'text') return `${component.label}.text`;
    return component.label;
};

const bindingToEditorText = (binding: AttrBinding, components: Components[]): string => {
    if (binding.kind === 'literal') return stringifyValue(binding.value);
    if (binding.kind === 'variable') return `{${getBindingToken(binding, components)}}`;
    if (binding.kind === 'formula' || binding.kind === 'legacy') return binding.expression;
    return conditionalBindingToFormulaText(binding, components);
};

const SIMPLE_CALC_OPS = [
    { id: 'add', label: '+', text: ' + ' },
    { id: 'sub', label: '-', text: ' - ' },
    { id: 'mul', label: '×', text: ' * ' },
    { id: 'div', label: '÷', text: ' / ' },
    { id: 'add2', label: '+2', text: ' + 2' },
    { id: 'mul2', label: '×2', text: ' * 2' },
    { id: 'div2', label: '÷2', text: ' / 2' },
    { id: 'round', label: '取整', text: 'Math.round()' },
    { id: 'if', label: '如果 ? :', text: ' ?  : ' },
];

const isRecommendedVariableForKind = (
    option: SvgPanelVariableOption,
    kind: AttrKind,
    components: Components[]
): boolean => {
    const comp = components.find(c => c.id === option.componentId);
    if (!comp) return false;
    if (kind === 'color') return comp.type === 'color' || comp.type === 'switch';
    if (kind === 'number') return comp.type === 'number' || comp.type === 'switch';
    return comp.type === 'text' || comp.type === 'textarea' || comp.type === 'option' || comp.type === 'number';
};

export { countBoundAttrsOnElem };

const BindingAttrCard = (props: {
    elemType: string;
    attrKey: string;
    label: string;
    kind: AttrKind;
    step?: number;
    binding: AttrBinding;
    components: Components[];
    variableOptions: SvgPanelVariableOption[];
    isFocused: boolean;
    isHighlighted: boolean;
    onHoverChange: (hovered: boolean) => void;
    onChange: (nextBinding: AttrBinding) => void;
}) => {
    const {
        elemType,
        attrKey,
        label,
        kind,
        step = 0.5,
        binding,
        components,
        variableOptions,
        isFocused,
        isHighlighted,
        onHoverChange,
        onChange,
    } = props;
    const { t } = useTranslation();
    const blockInputRef = React.useRef<ExpressionBlockInputHandle | null>(null);
    const cardRef = React.useRef<HTMLDivElement | null>(null);

    const isDynamic = binding.kind !== 'literal';
    const [showCalc, setShowCalc] = React.useState(isDynamic);
    const [isBlockEditing, setIsBlockEditing] = React.useState(false);

    React.useEffect(() => {
        if (isDynamic) setShowCalc(true);
    }, [isDynamic]);

    React.useEffect(() => {
        if (isFocused) {
            setShowCalc(true);
            cardRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
        }
    }, [isFocused]);

    const evaluated = React.useMemo(() => evaluateAttrBinding(binding, { components }), [binding, components]);
    const editorText = React.useMemo(() => bindingToEditorText(binding, components), [binding, components]);
    const previewStr = evaluated.error ? '' : stringifyValue(evaluated.value);

    const cardBg = useColorModeValue('white', 'gray.800');
    const calcBg = useColorModeValue('purple.50', 'rgba(128, 90, 213, 0.14)');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const dynamicBorder = useColorModeValue('purple.400', 'purple.400');
    const focusBorder = useColorModeValue('orange.400', 'orange.300');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    const recommendedVars = React.useMemo(
        () => variableOptions.filter(opt => isRecommendedVariableForKind(opt, kind, components)),
        [components, kind, variableOptions]
    );
    const otherVars = React.useMemo(
        () => variableOptions.filter(opt => !isRecommendedVariableForKind(opt, kind, components)),
        [components, kind, variableOptions]
    );

    const handleExprTextChange = (nextText: string) => {
        onChange(editorTextToBinding(elemType, attrKey, nextText, components));
    };

    const handleQuickBindVariable = (option: SvgPanelVariableOption) => {
        if (isBlockEditing && blockInputRef.current) {
            blockInputRef.current.insertText(`{${option.token}}`);
            return;
        }
        onChange({
            kind: 'variable',
            componentId: option.componentId,
            ...(option.path ? { path: option.path } : {}),
        });
        setShowCalc(true);
    };

    const handleInsertOp = (opText: string) => {
        setShowCalc(true);
        if (isBlockEditing && blockInputRef.current) {
            blockInputRef.current.insertText(opText);
        } else {
            const base = editorText.trim();
            const nextText =
                opText === 'Math.round()' && base ? `Math.round(${base})` : base ? `${base}${opText}` : opText.trim();
            handleExprTextChange(nextText);
        }
    };

    const handleRevertToLiteral = () => {
        const fallback = evaluated.error
            ? kind === 'number'
                ? 0
                : kind === 'color'
                  ? '#000000'
                  : ''
            : evaluated.value;
        const literalVal =
            kind === 'number' && !Number.isNaN(Number(fallback))
                ? Number(fallback)
                : fallback === undefined || fallback === null
                  ? ''
                  : (fallback as string | number | boolean);
        onChange(createLiteralAttrBinding(literalVal));
        setShowCalc(false);
    };

    const hexPreview = /^#[0-9a-f]{6}$/i.test(previewStr) ? previewStr : '#000000';

    return (
        <Box
            ref={cardRef}
            p={2}
            borderWidth={isHighlighted || isDynamic ? '1.5px' : '1px'}
            borderColor={isHighlighted ? focusBorder : isDynamic ? dynamicBorder : borderColor}
            borderRadius="md"
            bg={cardBg}
            transition="border-color 0.12s, box-shadow 0.12s"
            boxShadow={isHighlighted ? '0 0 0 2px rgba(221, 107, 32, 0.18)' : undefined}
            onMouseEnter={() => onHoverChange(true)}
            onMouseLeave={() => onHoverChange(false)}
            data-testid={`binding-attr-card-${attrKey}`}
        >
            {/* Row 1: Visual 28x28 Pictogram + Compact Name + Live Preview + Calc Toggle */}
            <HStack justify="space-between" mb={1.5} spacing={2}>
                <HStack spacing={2} minW={0}>
                    <AttrPictogram
                        attrKey={attrKey}
                        liveColor={kind === 'color' ? previewStr : undefined}
                        isBound={isDynamic}
                        isHighlighted={isHighlighted}
                    />
                    <Box minW={0}>
                        <HStack spacing={1}>
                            <Text fontSize="xs" fontWeight="bold" noOfLines={1}>
                                {label}
                            </Text>
                            {isDynamic && (
                                <Badge colorScheme="purple" fontSize="2xs" borderRadius="full" px={1.5}>
                                    {t('interactWorkspace.boundBadge', { defaultValue: '变量' })}
                                </Badge>
                            )}
                        </HStack>
                        <Text fontSize="2xs" color={evaluated.error ? 'red.500' : mutedColor} noOfLines={1}>
                            {evaluated.error ? t('panel.svgs.attrPanel.error') : `= ${previewStr || '—'}`}
                        </Text>
                    </Box>
                </HStack>

                <HStack spacing={1} flexShrink={0}>
                    {!isDynamic && !showCalc && kind === 'color' && (
                        <Input
                            type="color"
                            size="xs"
                            w="28px"
                            h="24px"
                            p={0.5}
                            borderRadius="md"
                            value={hexPreview}
                            onChange={e => onChange(createLiteralAttrBinding(e.target.value.toUpperCase()))}
                        />
                    )}
                    {!isDynamic && !showCalc && kind === 'number' && (
                        <Input
                            size="xs"
                            type="number"
                            w="60px"
                            h="24px"
                            borderRadius="md"
                            step={step}
                            value={previewStr}
                            onChange={e => {
                                const raw = e.target.value;
                                if (raw === '') return;
                                const n = Number(raw);
                                if (!Number.isNaN(n)) onChange(createLiteralAttrBinding(n));
                            }}
                        />
                    )}
                    {!isDynamic && !showCalc && kind === 'text' && (
                        <Input
                            size="xs"
                            w="88px"
                            h="24px"
                            borderRadius="md"
                            value={previewStr}
                            onChange={e => onChange(createLiteralAttrBinding(e.target.value))}
                        />
                    )}

                    <Tooltip label={t('interactWorkspace.toggleCalc', { defaultValue: '展开变量与简单计算编辑' })}>
                        <Button
                            size="xs"
                            h="24px"
                            px={1.5}
                            fontSize="2xs"
                            leftIcon={<MdCalculate size={12} />}
                            variant={showCalc ? 'solid' : 'outline'}
                            colorScheme={showCalc ? 'purple' : undefined}
                            onClick={() => setShowCalc(prev => !prev)}
                            data-testid={`toggle-calc-${attrKey}`}
                        >
                            {t('interactWorkspace.calcBtn', { defaultValue: '变量/计算' })}
                        </Button>
                    </Tooltip>

                    {isDynamic && (
                        <Tooltip label={t('interactWorkspace.revertFixed', { defaultValue: '还原为固定值' })}>
                            <Button
                                size="xs"
                                h="24px"
                                px={1.5}
                                fontSize="2xs"
                                variant="ghost"
                                colorScheme="gray"
                                leftIcon={<MdLinkOff size={12} />}
                                onClick={handleRevertToLiteral}
                            >
                                {t('interactWorkspace.revertBtn', { defaultValue: '解绑' })}
                            </Button>
                        </Tooltip>
                    )}
                </HStack>
            </HStack>

            {/* Row 2: One-click matching variable chips */}
            {recommendedVars.length > 0 && (
                <Flex wrap="wrap" gap={1} align="center" pl="36px" mb={showCalc ? 2 : 0}>
                    {recommendedVars.map(opt => {
                        const isActiveVar =
                            binding.kind === 'variable' &&
                            binding.componentId === opt.componentId &&
                            (binding.path ?? undefined) === (opt.path ?? undefined);
                        return (
                            <Button
                                key={opt.id}
                                size="xs"
                                h="20px"
                                px={2}
                                fontSize="2xs"
                                borderRadius="full"
                                leftIcon={<MdLink size={11} />}
                                colorScheme="purple"
                                variant={isActiveVar ? 'solid' : 'outline'}
                                draggable
                                onDragStart={e => setPaletteDragText(e, `{${opt.token}}`)}
                                onClick={() => handleQuickBindVariable(opt)}
                                data-testid={`quick-bind-${attrKey}-${opt.id}`}
                            >
                                {opt.value}
                            </Button>
                        );
                    })}
                </Flex>
            )}

            {/* Row 3: Simple Calculation & Visual Block Builder */}
            {showCalc && (
                <Box mt={1.5} p={2} borderRadius="md" bg={calcBg} borderWidth="1px" borderColor={dynamicBorder}>
                    <VStack align="stretch" spacing={2}>
                        <ExpressionBlockInput
                            ref={blockInputRef}
                            value={editorText}
                            placeholder={t('interactWorkspace.calcPlaceholder', {
                                defaultValue: '点选下方变量与运算符，例如：{半径} + 2 或 {宽度} * 2',
                            })}
                            components={components}
                            onChange={handleExprTextChange}
                            onEditModeChange={setIsBlockEditing}
                        />

                        {evaluated.error && (
                            <Text fontSize="2xs" color="red.500">
                                {t('panel.svgs.attrPanel.error')}: {evaluated.error}
                            </Text>
                        )}

                        <Flex wrap="wrap" gap={1}>
                            {SIMPLE_CALC_OPS.map(op => (
                                <Button
                                    key={op.id}
                                    size="xs"
                                    h="22px"
                                    px={2}
                                    fontSize="2xs"
                                    variant="outline"
                                    bg={cardBg}
                                    draggable
                                    onDragStart={e => setPaletteDragText(e, op.text)}
                                    onClick={() => handleInsertOp(op.text)}
                                    data-testid={`calc-op-${attrKey}-${op.id}`}
                                >
                                    {op.label}
                                </Button>
                            ))}
                        </Flex>

                        {otherVars.length > 0 && (
                            <Flex wrap="wrap" gap={1}>
                                {otherVars.map(opt => (
                                    <Button
                                        key={opt.id}
                                        size="xs"
                                        h="20px"
                                        px={1.5}
                                        fontSize="2xs"
                                        variant="ghost"
                                        colorScheme="purple"
                                        draggable
                                        onDragStart={e => setPaletteDragText(e, `{${opt.token}}`)}
                                        onClick={() => handleInsertOp(`{${opt.token}}`)}
                                    >
                                        + {opt.value}
                                    </Button>
                                ))}
                            </Flex>
                        )}
                    </VStack>
                </Box>
            )}
        </Box>
    );
};

export const ElementBindingPanel = (props: {
    hoveredAttrKey?: string;
    onHoverAttr?: (attrKey: string | undefined) => void;
    isMobileFullWidth?: boolean;
}) => {
    const { hoveredAttrKey, onHoverAttr, isMobileFullWidth = false } = props;
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const param = useRootSelector(store => store.param);
    const selected = useRootSelector(state => state.runtime.selected);
    const [focusedAttrKey, setFocusedAttrKey] = React.useState<string>();

    const components = param.components;
    const variableOptions = React.useMemo(() => createVariableOptions(components, t), [components, t]);

    const bg = useColorModeValue('white', 'gray.800');
    const sectionBg = useColorModeValue('gray.50', 'gray.900');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    const flatElements = React.useMemo(() => {
        const list: Array<{ elem: SvgsElem; depth: number }> = [];
        const walk = (nodes: SvgsElem[], depth: number) => {
            for (const node of nodes) {
                list.push({ elem: node, depth });
                if (!isLockedContainerElem(node) && node.children && node.children.length > 0) {
                    walk(node.children, depth + 1);
                }
            }
        };
        walk(param.svgs, 0);
        return list;
    }, [param.svgs]);

    const selectedId = Array.from(selected)[0];
    const effectiveId: Id | undefined =
        selectedId && locateSvgElemById(param.svgs, selectedId, components) ? selectedId : flatElements[0]?.elem.id;

    const located = React.useMemo(
        () => (effectiveId ? locateSvgElemById(param.svgs, effectiveId, components) : undefined),
        [components, effectiveId, param.svgs]
    );

    if (flatElements.length === 0) {
        return (
            <Flex
                direction="column"
                width={isMobileFullWidth ? '100%' : '360px'}
                flex={isMobileFullWidth ? '1' : undefined}
                minH={isMobileFullWidth ? 0 : undefined}
                flexShrink={isMobileFullWidth ? 1 : 0}
                height="100%"
                bg={bg}
                borderLeftWidth={isMobileFullWidth ? '0px' : '1px'}
                borderLeftColor={borderColor}
                align="center"
                justify="center"
                p={6}
                textAlign="center"
                data-testid="element-binding-panel"
            >
                <Heading size="xs" mb={1}>
                    {t('interactWorkspace.noElementsTitle', { defaultValue: '画布还没有图形' })}
                </Heading>
                <Text fontSize="xs" color={mutedColor}>
                    {t('interactWorkspace.noElementsDesc', {
                        defaultValue: '请先在「编辑」页面绘制或上传图形，再回到这里把具体值绑定成变量。',
                    })}
                </Text>
            </Flex>
        );
    }

    if (!located) return null;
    const { elem, path } = located;
    const compositePreset = getCompositePresetById(elem.compositePresetId);
    const typeName = getFriendlyElemTypeName(elem, t);
    const accentScheme = elem.isPattern ? 'purple' : compositePreset?.badgeColorScheme ?? 'blue';
    const boundCount = countBoundAttrsOnElem(elem, components);
    const allAttrs = getGroupedAttrsForElem(elem);
    const patternSlots: Array<{ slot: PatternColorSlot; binding: AttrBinding }> =
        elem.isPattern && elem.patternPresetId ? getPatternSlotBindings(elem, components) : [];

    const boundKeys = new Set<string>();
    allAttrs.forEach(a => {
        if (getBindingForAttr(a.key, elem, components).kind !== 'literal') boundKeys.add(a.key);
    });
    patternSlots.forEach(s => {
        if (s.binding.kind !== 'literal') boundKeys.add(`pattern-slot-${s.slot.id}`);
    });

    const commitElem = (updater: (prev: SvgsElem) => SvgsElem) => {
        dispatch(backupParam(param));
        dispatch(setSvgs(updateSvgAtPath(param.svgs, path, updater)));
        dispatch(removeGlobalAlert(elem.id));
    };

    const handleChangeAttr = (attrKey: string, nextBinding: AttrBinding) => {
        commitElem(prev => {
            const next = updateAttrBinding(prev, attrKey, nextBinding, components);
            return { ...prev, attrs: next.attrs, attrBindings: next.attrBindings };
        });
    };

    const handleRemoveAttr = (attrKey: string) => {
        commitElem(prev => {
            const next = removeAttrBinding(prev, attrKey);
            return { ...prev, attrs: next.attrs, attrBindings: next.attrBindings };
        });
    };

    const handleAddAttr = (attrKey: string) => {
        commitElem(prev => {
            const next = updateAttrBinding(prev, attrKey, getDefaultAttrBinding(prev.type, attrKey), components);
            return { ...prev, attrs: next.attrs, attrBindings: next.attrBindings };
        });
    };

    const sections: Array<{ id: SectionGroup; title: string; items: EditableAttrDef[] }> = (
        [
            {
                id: 'typography' as SectionGroup,
                title: t('inspector.sections.typography', { defaultValue: '文字内容与排版' }),
            },
            {
                id: 'appearance' as SectionGroup,
                title: t('inspector.sections.appearance', { defaultValue: '颜色与外观' }),
            },
            {
                id: 'geometry' as SectionGroup,
                title: t('inspector.sections.shapeSize', { defaultValue: '形状与尺寸' }),
            },
            {
                id: 'position' as SectionGroup,
                title: t('inspector.sections.position', { defaultValue: '位置' }),
            },
        ] as Array<{ id: SectionGroup; title: string }>
    )
        .map(s => ({ ...s, items: allAttrs.filter(a => a.group === s.id) }))
        .filter(s => s.items.length > 0);

    return (
        <Flex
            direction="column"
            width={isMobileFullWidth ? '100%' : '360px'}
            maxW={isMobileFullWidth ? '100%' : '42%'}
            flex={isMobileFullWidth ? '1' : undefined}
            minH={isMobileFullWidth ? 0 : undefined}
            flexShrink={isMobileFullWidth ? 1 : 0}
            height="100%"
            bg={bg}
            borderLeftWidth={isMobileFullWidth ? '0px' : '1px'}
            borderLeftColor={borderColor}
            overflow="hidden"
            data-testid="element-binding-panel"
        >
            {/* Header + Element Selector (mirrors Edit Page Inspector header) */}
            <Box p={3} pb={2} borderBottomWidth="1px" borderBottomColor={borderColor}>
                <HStack justify="space-between" mb={2}>
                    <Heading size="xs">
                        {t('interactWorkspace.bindingPanelTitle', { defaultValue: '属性绑定' })}
                    </Heading>
                    <Badge colorScheme={boundCount > 0 ? 'purple' : 'gray'} fontSize="2xs" borderRadius="full" px={2}>
                        {t('interactWorkspace.boundCountBadge', {
                            count: boundCount,
                            defaultValue: `已绑定 ${boundCount} 项`,
                        })}
                    </Badge>
                </HStack>

                <HStack spacing={2}>
                    <Flex
                        w="28px"
                        h="28px"
                        borderRadius="md"
                        bg={`${accentScheme}.500`}
                        color="white"
                        align="center"
                        justify="center"
                        flexShrink={0}
                    >
                        <ElemTypeIcon elem={elem} />
                    </Flex>
                    <Select
                        size="sm"
                        flex="1"
                        value={elem.id}
                        onChange={e => {
                            setFocusedAttrKey(undefined);
                            dispatch(setSelected(new Set([e.target.value as Id])));
                        }}
                        data-testid="interact-element-selector"
                    >
                        {flatElements.map(({ elem: item, depth }) => {
                            const itemBound = countBoundAttrsOnElem(item, components);
                            return (
                                <option key={item.id} value={item.id}>
                                    {`${'　'.repeat(depth)}${item.label || getFriendlyElemTypeName(item, t)}（${getFriendlyElemTypeName(item, t)}${itemBound > 0 ? ` · ${itemBound}变量` : ''}）`}
                                </option>
                            );
                        })}
                    </Select>
                </HStack>
            </Box>

            {/* Scrollable Body: Interactive Visual Anatomy Diagram + Edit-style Grouped Sections */}
            <Box flex="1" overflowY="auto" p={3}>
                {compositePreset?.InteractComponent ? (
                    <compositePreset.InteractComponent
                        elem={elem}
                        components={components}
                        onReplaceElem={nextElem => commitElem(() => nextElem)}
                        onUpdateComponents={nextComponents => {
                            dispatch(backupParam(param));
                            dispatch(setComponents(nextComponents));
                        }}
                    />
                ) : (
                    <>
                        {/* Interactive Visual Blueprint — click any part of the shape to jump to its binding! */}
                        <ShapeAnatomyDiagram
                            elem={elem}
                            components={components}
                            boundKeys={boundKeys}
                            activeAttrKey={focusedAttrKey}
                            hoveredAttrKey={hoveredAttrKey}
                            onSelectAttr={key => setFocusedAttrKey(key)}
                            onHoverAttr={key => onHoverAttr?.(key)}
                        />

                        <VStack align="stretch" spacing={3}>
                            {/* Pattern Color Slots Section */}
                            {patternSlots.length > 0 && (
                                <Box
                                    p={2.5}
                                    borderWidth="1px"
                                    borderColor={borderColor}
                                    borderRadius="md"
                                    bg={sectionBg}
                                >
                                    <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                                        {t('inspector.sections.patternColors', { defaultValue: '图案配色' })}
                                    </Text>
                                    <VStack align="stretch" spacing={2}>
                                        {patternSlots.map(({ slot, binding }) => {
                                            const key = `pattern-slot-${slot.id}`;
                                            return (
                                                <BindingAttrCard
                                                    key={key}
                                                    elemType="path"
                                                    attrKey={key}
                                                    label={t(slot.labelKey, { defaultValue: slot.defaultLabel })}
                                                    kind="color"
                                                    binding={binding}
                                                    components={components}
                                                    variableOptions={variableOptions}
                                                    isFocused={focusedAttrKey === key}
                                                    isHighlighted={hoveredAttrKey === key || focusedAttrKey === key}
                                                    onHoverChange={h => onHoverAttr?.(h ? key : undefined)}
                                                    onChange={nextBinding =>
                                                        commitElem(prev =>
                                                            updatePatternSlotBinding(
                                                                prev,
                                                                slot.id,
                                                                nextBinding,
                                                                components
                                                            )
                                                        )
                                                    }
                                                />
                                            );
                                        })}
                                    </VStack>
                                </Box>
                            )}

                            {/* Grouped Sections Matching Edit Page Inspector */}
                            {sections.map(section => (
                                <Box
                                    key={section.id}
                                    p={2.5}
                                    borderWidth="1px"
                                    borderColor={borderColor}
                                    borderRadius="md"
                                    bg={sectionBg}
                                >
                                    <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                                        {section.title}
                                    </Text>
                                    <VStack align="stretch" spacing={2}>
                                        {section.items.map(attr => (
                                            <BindingAttrCard
                                                key={attr.key}
                                                elemType={elem.type}
                                                attrKey={attr.key}
                                                label={t(attr.labelKey, { defaultValue: attr.defaultLabel })}
                                                kind={attr.kind}
                                                step={attr.step}
                                                binding={getBindingForAttr(attr.key, elem, components)}
                                                components={components}
                                                variableOptions={variableOptions}
                                                isFocused={focusedAttrKey === attr.key}
                                                isHighlighted={
                                                    hoveredAttrKey === attr.key || focusedAttrKey === attr.key
                                                }
                                                onHoverChange={h => onHoverAttr?.(h ? attr.key : undefined)}
                                                onChange={nextBinding => handleChangeAttr(attr.key, nextBinding)}
                                            />
                                        ))}
                                    </VStack>
                                </Box>
                            ))}

                            {!elem.isPattern && (
                                <>
                                    <Divider />
                                    <Accordion allowToggle>
                                        <AccordionItem borderWidth="1px" borderColor={borderColor} borderRadius="md">
                                            <AccordionButton py={2} px={2.5}>
                                                <Text flex="1" textAlign="left" fontSize="xs" color={mutedColor}>
                                                    {t('interactWorkspace.moreBindableAttrs', {
                                                        defaultValue: `更多 ${typeName} 高级属性`,
                                                    })}
                                                </Text>
                                                <AccordionIcon />
                                            </AccordionButton>
                                            <AccordionPanel px={2} pb={2}>
                                                <VisualAttrPanel
                                                    elem={elem}
                                                    components={components}
                                                    variableOptions={variableOptions}
                                                    onChange={handleChangeAttr}
                                                    onRemove={handleRemoveAttr}
                                                    onAdd={handleAddAttr}
                                                />
                                            </AccordionPanel>
                                        </AccordionItem>
                                    </Accordion>
                                </>
                            )}
                        </VStack>
                    </>
                )}
            </Box>
        </Flex>
    );
};
