import {
    Badge,
    Box,
    Button,
    Collapse,
    Divider,
    Flex,
    Heading,
    HStack,
    IconButton,
    Input,
    Select,
    Switch,
    Text,
    Textarea,
    Tooltip,
    useColorModeValue,
    VStack,
} from '@chakra-ui/react';
import { RmgFields, RmgFieldsField } from '@railmapgen/rmg-components';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    MdAdd,
    MdArrowDownward,
    MdArrowUpward,
    MdDeleteOutline,
    MdExpandLess,
    MdExpandMore,
    MdLink,
    MdRestartAlt,
    MdSettings,
} from 'react-icons/md';
import {
    Components,
    ComponentsType,
    ComponentsTypeOptions,
    getComponentOptionValues,
    normalizeComponentOptionValue,
    normalizeComponentOptions,
} from '../../constants/components';
import { defaultColorTheme, type Id, normalizeTheme, SvgsElem } from '../../constants/constants';
import { useRootDispatch, useRootSelector } from '../../redux';
import { addComponent, deleteComponent, setComponents, setComponentValue } from '../../redux/param/param-slice';
import { backupParam, openPaletteAppClip, setHoveredId, setSelected } from '../../redux/runtime/runtime-slice';
import { getComponentDisplayName } from '../../util/attr-binding';
import { nanoid } from '../../util/helper';
import { useWindowSize } from '../../util/hook';
import { ElemTypeIcon, getFriendlyElemTypeName } from '../editor/layer-tray';
import ThemeButton from '../panel/theme-button';
import SvgWrapper from '../svg-wrapper';
import { countBoundAttrsOnElem, ElementBindingPanel } from './element-binding-panel';

const normalizeDefaultValue = (type: ComponentsType, value: unknown, options?: string[]) => {
    if (type === 'switch') return Boolean(value);
    if (type === 'number') return Number.isNaN(Number(value)) ? 0 : Number(value);
    if (type === 'color') return normalizeTheme(value, defaultColorTheme);
    if (type === 'option') return normalizeComponentOptionValue(value, options ?? normalizeComponentOptions([], value));
    return value === undefined || value === null ? '' : String(value);
};

const createComponentLabel = (id: string) => `param_${id}`;

const parseOptionText = (text: string): string[] =>
    Array.from(
        new Set(
            text
                .split(/\r?\n/)
                .map(option => option.trim())
                .filter(option => option.length > 0)
        )
    );

const optionValuesToSelectOptions = (options: string[]): Record<string, string> =>
    Object.fromEntries(options.map(option => [option, option]));

const findVariableReferences = (svgs: SvgsElem[], comp: Components): Array<{ id: Id; label: string }> => {
    const refs: Array<{ id: Id; label: string }> = [];
    const tokens = new Set([comp.id, comp.label].filter(Boolean));
    const walk = (list: SvgsElem[], ownerPattern?: SvgsElem) => {
        for (const elem of list) {
            let matched = false;
            if (elem.attrBindings) {
                for (const binding of Object.values(elem.attrBindings)) {
                    if (binding.kind === 'variable' && tokens.has(binding.componentId)) {
                        matched = true;
                        break;
                    }
                    if (
                        (binding.kind === 'formula' || binding.kind === 'legacy') &&
                        Array.from(tokens).some(tok => binding.expression.includes(tok))
                    ) {
                        matched = true;
                        break;
                    }
                }
            }
            if (!matched && elem.attrs) {
                for (const raw of Object.values(elem.attrs)) {
                    if (typeof raw === 'string' && Array.from(tokens).some(tok => raw.includes(tok))) {
                        matched = true;
                        break;
                    }
                }
            }
            if (matched) {
                const target = ownerPattern ?? elem;
                if (!refs.some(r => r.id === target.id)) {
                    refs.push({ id: target.id, label: target.label || target.type });
                }
            }
            if (elem.children) walk(elem.children, elem.isPattern ? elem : ownerPattern);
        }
    };
    walk(svgs);
    return refs;
};

const TYPE_BADGE_COLORS: Record<ComponentsType, string> = {
    text: 'blue',
    textarea: 'cyan',
    number: 'orange',
    switch: 'green',
    color: 'pink',
    option: 'purple',
};

const OptionValuesEditor = (props: {
    defaultValue: unknown;
    options: string[];
    onChange: (options: string[]) => void;
}) => {
    const { defaultValue, options, onChange } = props;
    const optionText = options.join('\n');
    const [text, setText] = React.useState(optionText);

    React.useEffect(() => {
        setText(optionText);
    }, [optionText]);

    return (
        <Textarea
            size="sm"
            value={text}
            resize="vertical"
            onChange={event => {
                const nextText = event.target.value;
                setText(nextText);
                onChange(parseOptionText(nextText));
            }}
            onBlur={() => {
                setText(normalizeComponentOptions(parseOptionText(text), defaultValue).join('\n'));
            }}
        />
    );
};

export const InteractWorkspace = () => {
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const param = useRootSelector(store => store.param);
    const selected = useRootSelector(state => state.runtime.selected);
    const output = useRootSelector(state => state.runtime.paletteAppClip.output);

    const [expandedConfigIds, setExpandedConfigIds] = React.useState<Set<string>>(() => new Set());
    const [hoveredAttrKey, setHoveredAttrKey] = React.useState<string>();
    const [mobileTab, setMobileTab] = React.useState<'vars' | 'bindings'>('bindings');
    const size = useWindowSize();
    const isMobile = (size.width ?? 1024) < 768;
    const paletteRequestRef = React.useRef<{ index: number; target: 'default' | 'live' }>();
    const paramRef = React.useRef(param);

    React.useEffect(() => {
        paramRef.current = param;
    }, [param]);

    React.useEffect(() => {
        const req = paletteRequestRef.current;
        if (req && output) {
            paletteRequestRef.current = undefined;
            const currentParam = paramRef.current;
            const comp = currentParam.components[req.index];
            if (comp?.type === 'color') {
                dispatch(backupParam(currentParam));
                dispatch(
                    setComponentValue({
                        index: req.index,
                        value:
                            req.target === 'default' ? { ...comp, defaultValue: output } : { ...comp, value: output },
                    })
                );
            }
        }
    }, [dispatch, output?.toString()]);

    const bg = useColorModeValue('white', 'gray.800');
    const panelBg = useColorModeValue('gray.50', 'gray.900');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');
    const pillBg = useColorModeValue('rgba(255,255,255,0.94)', 'rgba(26,32,44,0.94)');

    const componentTypeOptions = React.useMemo(
        () =>
            Object.fromEntries(
                Object.keys(ComponentsTypeOptions).map(type => [type, t(`panel.components.types.${type}`)])
            ) as Record<ComponentsType, string>,
        [t]
    );

    const handleAddByType = (type: ComponentsType) => {
        const id = nanoid();
        const typeLabel = t(`panel.components.types.${type}`);
        const name = `${typeLabel} ${param.components.length + 1}`;
        const defaultVal =
            type === 'number'
                ? 5
                : type === 'switch'
                  ? true
                  : type === 'color'
                    ? defaultColorTheme
                    : type === 'option'
                      ? '选项 A'
                      : '示例文字';
        dispatch(backupParam(param));
        dispatch(
            addComponent({
                id,
                label: createComponentLabel(id),
                name,
                type,
                defaultValue: defaultVal,
                ...(type === 'number' ? { constraints: { step: 1 } } : {}),
                ...(type === 'option' ? { constraints: { options: ['选项 A', '选项 B'] } } : {}),
            })
        );
    };

    const handleResetLiveValues = () => {
        dispatch(backupParam(param));
        dispatch(
            setComponents(
                param.components.map(c => ({
                    ...c,
                    value: undefined,
                }))
            )
        );
    };

    const handleMoveComponent = (index: number, d: number) => {
        const dest = index + d;
        if (dest < 0 || dest >= param.components.length) return;
        const copy = [...param.components];
        const [item] = copy.splice(index, 1);
        copy.splice(dest, 0, item);
        dispatch(backupParam(param));
        dispatch(setComponents(copy));
    };

    const toggleConfig = (id: string) => {
        setExpandedConfigIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const hasLiveOverrides = param.components.some(c => c.value !== undefined);

    const variablePanelNode = (
        <Flex
            direction="column"
            width={isMobile ? '100%' : '330px'}
            flex={isMobile ? '1' : undefined}
            minH={isMobile ? 0 : undefined}
            flexShrink={isMobile ? 1 : 0}
            height="100%"
            bg={bg}
            borderRightWidth={isMobile ? '0px' : '1px'}
            borderRightColor={borderColor}
            overflow="hidden"
        >
            <Box p={3} borderBottomWidth="1px" borderBottomColor={borderColor}>
                <HStack justify="space-between" mb={1}>
                    <HStack spacing={1.5}>
                        <Heading size="xs">{t('panel.components.title')}</Heading>
                        <Badge colorScheme="blue" fontSize="2xs">
                            {param.components.length}
                        </Badge>
                    </HStack>
                    <Button
                        size="xs"
                        leftIcon={<MdRestartAlt />}
                        variant="ghost"
                        isDisabled={!hasLiveOverrides}
                        onClick={handleResetLiveValues}
                    >
                        {t('interactWorkspace.resetDefaults', { defaultValue: '恢复默认' })}
                    </Button>
                </HStack>
                <Text fontSize="2xs" color={mutedColor} mb={2}>
                    {t('interactWorkspace.managerHint', {
                        defaultValue: '新建变量并直接调节实时值试玩；在右侧将图形属性替换为变量',
                    })}
                </Text>

                <Flex wrap="wrap" gap={1}>
                    {(['text', 'color', 'number', 'switch', 'option', 'textarea'] as ComponentsType[]).map(type => (
                        <Button
                            key={type}
                            size="xs"
                            h="24px"
                            px={2}
                            fontSize="2xs"
                            leftIcon={<MdAdd />}
                            colorScheme={TYPE_BADGE_COLORS[type]}
                            variant="outline"
                            onClick={() => handleAddByType(type)}
                            data-testid={`add-var-${type}`}
                        >
                            {t(`panel.components.types.${type}`)}
                        </Button>
                    ))}
                </Flex>
            </Box>

            <Box flex="1" overflowY="auto" p={2.5} bg={panelBg}>
                {param.components.length === 0 ? (
                    <Flex h="100%" direction="column" align="center" justify="center" textAlign="center" p={5}>
                        <Text fontSize="sm" fontWeight="medium" mb={1}>
                            {t('interactWorkspace.emptyTitle', { defaultValue: '还没有创建变量' })}
                        </Text>
                        <Text fontSize="xs" color={mutedColor}>
                            {t('interactWorkspace.emptyDesc', {
                                defaultValue:
                                    '点击上方按钮新增变量后，即可在右侧把图形颜色、尺寸、文字替换成变量并支持简单计算。',
                            })}
                        </Text>
                    </Flex>
                ) : (
                    <VStack align="stretch" spacing={2.5}>
                        {param.components.map((c, index) => {
                            const { id, label, type, defaultValue, value, name, constraints } = c;
                            const displayName = getComponentDisplayName(c);
                            const currentVal = value !== undefined ? value : defaultValue;
                            const optionValues = type === 'option' ? getComponentOptionValues(c) : [];
                            const optionSelectOptions = optionValuesToSelectOptions(optionValues);
                            const refs = findVariableReferences(param.svgs, c);
                            const isConfigOpen = expandedConfigIds.has(id);

                            const configFields: RmgFieldsField[] = [
                                {
                                    label: t('panel.components.name'),
                                    type: 'input',
                                    value: name ?? label,
                                    onChange: v => {
                                        dispatch(backupParam(param));
                                        dispatch(setComponentValue({ index, value: { ...c, name: v } }));
                                    },
                                },
                                {
                                    label: t('panel.common.type'),
                                    type: 'select',
                                    options: componentTypeOptions,
                                    value: type,
                                    onChange: v => {
                                        const nextType = v as ComponentsType;
                                        const nextOptionValues =
                                            nextType === 'option'
                                                ? normalizeComponentOptions(constraints?.options, defaultValue)
                                                : [];
                                        dispatch(backupParam(param));
                                        dispatch(
                                            setComponentValue({
                                                index,
                                                value: {
                                                    ...c,
                                                    type: nextType,
                                                    defaultValue: normalizeDefaultValue(
                                                        nextType,
                                                        defaultValue,
                                                        nextOptionValues
                                                    ),
                                                    value:
                                                        c.value === undefined
                                                            ? undefined
                                                            : normalizeDefaultValue(
                                                                  nextType,
                                                                  c.value,
                                                                  nextOptionValues
                                                              ),
                                                    constraints:
                                                        nextType === 'number'
                                                            ? { step: 1, ...constraints }
                                                            : nextType === 'option'
                                                              ? { ...constraints, options: nextOptionValues }
                                                              : constraints,
                                                },
                                            })
                                        );
                                    },
                                },
                                {
                                    label: t('panel.components.defaultValue'),
                                    type: 'input',
                                    value: defaultValue,
                                    onChange: v => {
                                        dispatch(backupParam(param));
                                        dispatch(
                                            setComponentValue({
                                                index,
                                                value: { ...c, defaultValue: normalizeDefaultValue(type, v) },
                                            })
                                        );
                                    },
                                    hidden: type === 'switch' || type === 'color' || type === 'option',
                                },
                                {
                                    label: t('panel.components.defaultValue'),
                                    type: 'select',
                                    options: optionSelectOptions,
                                    value: normalizeComponentOptionValue(defaultValue, optionValues),
                                    onChange: v => {
                                        dispatch(backupParam(param));
                                        dispatch(
                                            setComponentValue({
                                                index,
                                                value: {
                                                    ...c,
                                                    defaultValue: normalizeComponentOptionValue(v, optionValues),
                                                },
                                            })
                                        );
                                    },
                                    hidden: type !== 'option',
                                },
                                {
                                    label: t('panel.components.defaultValue'),
                                    type: 'switch',
                                    isChecked: Boolean(defaultValue),
                                    onChange: v => {
                                        dispatch(backupParam(param));
                                        dispatch(setComponentValue({ index, value: { ...c, defaultValue: v } }));
                                    },
                                    hidden: type !== 'switch',
                                },
                                {
                                    label: t('panel.components.defaultValue'),
                                    type: 'custom',
                                    component: (
                                        <ThemeButton
                                            theme={normalizeTheme(defaultValue, defaultColorTheme)}
                                            onClick={() => {
                                                paletteRequestRef.current = { index, target: 'default' };
                                                dispatch(
                                                    openPaletteAppClip(normalizeTheme(defaultValue, defaultColorTheme))
                                                );
                                            }}
                                        />
                                    ),
                                    hidden: type !== 'color',
                                },
                                {
                                    label: t('panel.components.options'),
                                    type: 'custom',
                                    component: (
                                        <OptionValuesEditor
                                            defaultValue={defaultValue}
                                            options={optionValues}
                                            onChange={nextRawOptions => {
                                                const nextOptions = normalizeComponentOptions(
                                                    nextRawOptions,
                                                    defaultValue
                                                );
                                                dispatch(backupParam(param));
                                                dispatch(
                                                    setComponentValue({
                                                        index,
                                                        value: {
                                                            ...c,
                                                            defaultValue: normalizeComponentOptionValue(
                                                                defaultValue,
                                                                nextOptions
                                                            ),
                                                            value:
                                                                c.value === undefined
                                                                    ? undefined
                                                                    : normalizeComponentOptionValue(
                                                                          c.value,
                                                                          nextOptions
                                                                      ),
                                                            constraints: { ...constraints, options: nextOptions },
                                                        },
                                                    })
                                                );
                                            }}
                                        />
                                    ),
                                    helper: t('panel.components.optionsHelper'),
                                    hidden: type !== 'option',
                                },
                                {
                                    label: t('panel.components.minimum', { defaultValue: '最小值' }),
                                    type: 'input',
                                    value: constraints?.min?.toString() ?? '',
                                    onChange: v => {
                                        dispatch(backupParam(param));
                                        dispatch(
                                            setComponentValue({
                                                index,
                                                value: {
                                                    ...c,
                                                    constraints: {
                                                        ...constraints,
                                                        min: v === '' ? undefined : Number(v),
                                                    },
                                                },
                                            })
                                        );
                                    },
                                    hidden: type !== 'number',
                                },
                                {
                                    label: t('panel.components.maximum', { defaultValue: '最大值' }),
                                    type: 'input',
                                    value: constraints?.max?.toString() ?? '',
                                    onChange: v => {
                                        dispatch(backupParam(param));
                                        dispatch(
                                            setComponentValue({
                                                index,
                                                value: {
                                                    ...c,
                                                    constraints: {
                                                        ...constraints,
                                                        max: v === '' ? undefined : Number(v),
                                                    },
                                                },
                                            })
                                        );
                                    },
                                    hidden: type !== 'number',
                                },
                                {
                                    label: t('panel.components.step', { defaultValue: '步长' }),
                                    type: 'input',
                                    value: constraints?.step?.toString() ?? '1',
                                    onChange: v => {
                                        dispatch(backupParam(param));
                                        dispatch(
                                            setComponentValue({
                                                index,
                                                value: {
                                                    ...c,
                                                    constraints: {
                                                        ...constraints,
                                                        step: v === '' ? undefined : Number(v),
                                                    },
                                                },
                                            })
                                        );
                                    },
                                    hidden: type !== 'number',
                                },
                            ];

                            return (
                                <Box
                                    key={id}
                                    bg={bg}
                                    borderWidth="1px"
                                    borderColor={borderColor}
                                    borderRadius="md"
                                    p={2.5}
                                    data-testid={`var-card-${id}`}
                                >
                                    {/* Variable Card Header */}
                                    <HStack justify="space-between" mb={2} spacing={1.5}>
                                        <HStack spacing={1.5} minW={0}>
                                            <Badge colorScheme={TYPE_BADGE_COLORS[type]} fontSize="2xs" flexShrink={0}>
                                                {t(`panel.components.types.${type}`)}
                                            </Badge>
                                            <Text fontSize="xs" fontWeight="bold" noOfLines={1}>
                                                {displayName}
                                            </Text>
                                        </HStack>

                                        <HStack spacing={1} flexShrink={0}>
                                            <Tooltip
                                                label={
                                                    refs.length > 0
                                                        ? `${t('interactWorkspace.usedIn', { defaultValue: '已关联图形' })}: ${refs.map(r => r.label).join(', ')}`
                                                        : t('interactWorkspace.unusedHint', {
                                                              defaultValue: '暂未关联到任何图形',
                                                          })
                                                }
                                            >
                                                <Badge
                                                    as="button"
                                                    type="button"
                                                    variant="subtle"
                                                    colorScheme={refs.length > 0 ? 'purple' : 'gray'}
                                                    fontSize="2xs"
                                                    display="inline-flex"
                                                    alignItems="center"
                                                    gap={0.5}
                                                    cursor={refs.length > 0 ? 'pointer' : 'default'}
                                                    onMouseEnter={() => {
                                                        if (refs[0]) dispatch(setHoveredId(refs[0].id));
                                                    }}
                                                    onMouseLeave={() => dispatch(setHoveredId(undefined))}
                                                    onClick={() => {
                                                        if (refs[0]) dispatch(setSelected(new Set([refs[0].id])));
                                                    }}
                                                >
                                                    <MdLink size={10} />
                                                    {refs.length}
                                                </Badge>
                                            </Tooltip>

                                            <Button
                                                size="xs"
                                                h="22px"
                                                px={1.5}
                                                fontSize="2xs"
                                                variant="ghost"
                                                leftIcon={<MdSettings size={12} />}
                                                rightIcon={
                                                    isConfigOpen ? (
                                                        <MdExpandLess size={12} />
                                                    ) : (
                                                        <MdExpandMore size={12} />
                                                    )
                                                }
                                                onClick={() => toggleConfig(id)}
                                            >
                                                {t('interactWorkspace.varSettings', { defaultValue: '设置' })}
                                            </Button>
                                        </HStack>
                                    </HStack>

                                    {/* Always-visible Live Playground Control */}
                                    <HStack spacing={2} align="center">
                                        <Text fontSize="2xs" color={mutedColor} flexShrink={0}>
                                            {t('interactWorkspace.liveValueLabel', { defaultValue: '实时值' })}
                                        </Text>
                                        <Box flex="1">
                                            {(type === 'text' || type === 'number') && (
                                                <Input
                                                    size="xs"
                                                    type={type === 'number' ? 'number' : 'text'}
                                                    value={String(currentVal ?? '')}
                                                    min={constraints?.min}
                                                    max={constraints?.max}
                                                    step={constraints?.step}
                                                    onChange={e => {
                                                        const raw = e.target.value;
                                                        const next =
                                                            type === 'number' && raw !== '' ? Number(raw) : raw;
                                                        dispatch(backupParam(param));
                                                        dispatch(
                                                            setComponentValue({
                                                                index,
                                                                value: { ...c, value: next },
                                                            })
                                                        );
                                                    }}
                                                />
                                            )}
                                            {type === 'textarea' && (
                                                <Textarea
                                                    size="xs"
                                                    rows={2}
                                                    value={String(currentVal ?? '')}
                                                    onChange={e => {
                                                        dispatch(backupParam(param));
                                                        dispatch(
                                                            setComponentValue({
                                                                index,
                                                                value: { ...c, value: e.target.value },
                                                            })
                                                        );
                                                    }}
                                                />
                                            )}
                                            {type === 'switch' && (
                                                <Switch
                                                    size="sm"
                                                    isChecked={Boolean(currentVal)}
                                                    onChange={e => {
                                                        dispatch(backupParam(param));
                                                        dispatch(
                                                            setComponentValue({
                                                                index,
                                                                value: { ...c, value: e.target.checked },
                                                            })
                                                        );
                                                    }}
                                                />
                                            )}
                                            {type === 'option' && (
                                                <Select
                                                    size="xs"
                                                    value={normalizeComponentOptionValue(currentVal, optionValues)}
                                                    onChange={e => {
                                                        dispatch(backupParam(param));
                                                        dispatch(
                                                            setComponentValue({
                                                                index,
                                                                value: { ...c, value: e.target.value },
                                                            })
                                                        );
                                                    }}
                                                >
                                                    {optionValues.map(opt => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ))}
                                                </Select>
                                            )}
                                            {type === 'color' && (
                                                <ThemeButton
                                                    theme={normalizeTheme(currentVal, defaultColorTheme)}
                                                    onClick={() => {
                                                        paletteRequestRef.current = { index, target: 'live' };
                                                        dispatch(
                                                            openPaletteAppClip(
                                                                normalizeTheme(currentVal, defaultColorTheme)
                                                            )
                                                        );
                                                    }}
                                                />
                                            )}
                                        </Box>
                                    </HStack>

                                    {/* Collapsible Variable Definition Settings */}
                                    <Collapse in={isConfigOpen} animateOpacity>
                                        <Box mt={2.5} pt={2.5} borderTopWidth="1px" borderTopColor={borderColor}>
                                            <RmgFields fields={configFields} />
                                            <Divider my={2} />
                                            <HStack justify="flex-end" spacing={1}>
                                                <IconButton
                                                    aria-label="move-up"
                                                    icon={<MdArrowUpward />}
                                                    size="xs"
                                                    variant="outline"
                                                    isDisabled={index === 0}
                                                    onClick={() => handleMoveComponent(index, -1)}
                                                />
                                                <IconButton
                                                    aria-label="move-down"
                                                    icon={<MdArrowDownward />}
                                                    size="xs"
                                                    variant="outline"
                                                    isDisabled={index === param.components.length - 1}
                                                    onClick={() => handleMoveComponent(index, 1)}
                                                />
                                                <IconButton
                                                    aria-label="delete-var"
                                                    icon={<MdDeleteOutline />}
                                                    size="xs"
                                                    variant="outline"
                                                    colorScheme="red"
                                                    onClick={() => {
                                                        dispatch(backupParam(param));
                                                        dispatch(deleteComponent(index));
                                                    }}
                                                />
                                            </HStack>
                                        </Box>
                                    </Collapse>
                                </Box>
                            );
                        })}
                    </VStack>
                )}
            </Box>
        </Flex>
    );

    const previewCanvasNode = (
        <Flex
            direction="column"
            flex={isMobile ? 'none' : '1'}
            height={isMobile ? '34vh' : '100%'}
            minH={isMobile ? '180px' : undefined}
            maxH={isMobile ? '260px' : undefined}
            minW={0}
            position="relative"
            overflow="hidden"
            borderBottomWidth={isMobile ? '1px' : '0px'}
            borderBottomColor={borderColor}
        >
            {!isMobile && (
                <Flex
                    px={4}
                    py={2}
                    bg={bg}
                    borderBottomWidth="1px"
                    borderBottomColor={borderColor}
                    align="center"
                    justify="space-between"
                >
                    <Box>
                        <Heading size="xs">
                            {t('interactWorkspace.previewTitle', { defaultValue: '实时画布 · 点击图形绑定变量' })}
                        </Heading>
                        <Text fontSize="2xs" color={mutedColor}>
                            {t('interactWorkspace.previewSubtitle', {
                                defaultValue: '点击画布上的图形或下方列表选中，在右侧将具体值换成变量或简单计算',
                            })}
                        </Text>
                    </Box>
                </Flex>
            )}

            <Box flex="1" position="relative" overflow="hidden">
                <SvgWrapper selectOnly highlightAttr={hoveredAttrKey} />

                {/* Floating quick-select element strip at bottom of canvas */}
                {param.svgs.length > 0 && (
                    <Box
                        position="absolute"
                        bottom={isMobile ? 2 : 3}
                        left="50%"
                        transform="translateX(-50%)"
                        maxW="calc(100% - 16px)"
                        bg={pillBg}
                        backdropFilter="blur(8px)"
                        borderWidth="1px"
                        borderColor={borderColor}
                        borderRadius="full"
                        boxShadow="md"
                        px={2}
                        py={1}
                        overflowX="auto"
                        zIndex={10}
                    >
                        <HStack spacing={1.5} width="max-content">
                            {param.svgs.map(elem => {
                                const isSel = selected.has(elem.id);
                                const boundNum = countBoundAttrsOnElem(elem, param.components);
                                return (
                                    <Button
                                        key={elem.id}
                                        size="xs"
                                        borderRadius="full"
                                        variant={isSel ? 'solid' : 'ghost'}
                                        colorScheme={isSel ? 'purple' : undefined}
                                        leftIcon={<ElemTypeIcon elem={elem} />}
                                        onMouseEnter={() => dispatch(setHoveredId(elem.id))}
                                        onMouseLeave={() => dispatch(setHoveredId(undefined))}
                                        onClick={() => dispatch(setSelected(new Set([elem.id])))}
                                    >
                                        {elem.label || getFriendlyElemTypeName(elem, t)}
                                        {boundNum > 0 && (
                                            <Badge
                                                ml={1.5}
                                                fontSize="2xs"
                                                borderRadius="full"
                                                colorScheme={isSel ? 'whiteAlpha' : 'purple'}
                                            >
                                                {boundNum}
                                            </Badge>
                                        )}
                                    </Button>
                                );
                            })}
                        </HStack>
                    </Box>
                )}
            </Box>
        </Flex>
    );

    if (isMobile) {
        return (
            <Flex direction="column" flex="1" minH={0} height="100%" overflow="hidden" data-testid="interact-workspace">
                {previewCanvasNode}
                <HStack
                    p={1.5}
                    spacing={1.5}
                    bg={bg}
                    borderBottomWidth="1px"
                    borderBottomColor={borderColor}
                    flexShrink={0}
                >
                    <Button
                        flex="1"
                        size="xs"
                        h="28px"
                        variant={mobileTab === 'vars' ? 'solid' : 'outline'}
                        colorScheme={mobileTab === 'vars' ? 'blue' : undefined}
                        onClick={() => setMobileTab('vars')}
                        data-testid="mobile-interact-tab-vars"
                    >
                        {t('interactWorkspace.mobileTabVars', { defaultValue: '变量与试玩' })}
                        <Badge ml={1.5} fontSize="2xs" colorScheme={mobileTab === 'vars' ? 'whiteAlpha' : 'blue'}>
                            {param.components.length}
                        </Badge>
                    </Button>
                    <Button
                        flex="1"
                        size="xs"
                        h="28px"
                        variant={mobileTab === 'bindings' ? 'solid' : 'outline'}
                        colorScheme={mobileTab === 'bindings' ? 'purple' : undefined}
                        onClick={() => setMobileTab('bindings')}
                        data-testid="mobile-interact-tab-bindings"
                    >
                        {t('interactWorkspace.mobileTabBindings', { defaultValue: '图形属性绑定' })}
                    </Button>
                </HStack>
                <Flex direction="column" flex="1" minH={0} overflow="hidden">
                    {mobileTab === 'vars' ? (
                        variablePanelNode
                    ) : (
                        <ElementBindingPanel
                            isMobileFullWidth
                            hoveredAttrKey={hoveredAttrKey}
                            onHoverAttr={setHoveredAttrKey}
                        />
                    )}
                </Flex>
            </Flex>
        );
    }

    return (
        <Flex direction="row" flex="1" minH={0} height="100%" overflow="hidden" data-testid="interact-workspace">
            {/* Left Column: Unified Variable Definition + Live Playground */}
            {variablePanelNode}

            {/* Center Column: Interactive Selectable Live Preview Canvas */}
            {previewCanvasNode}

            {/* Right Column: Element Attribute Variable Binding & Simple Calculation Panel */}
            <ElementBindingPanel hoveredAttrKey={hoveredAttrKey} onHoverAttr={setHoveredAttrKey} />
        </Flex>
    );
};
