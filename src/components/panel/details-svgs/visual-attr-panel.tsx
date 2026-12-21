import {
    Accordion,
    AccordionButton,
    AccordionIcon,
    AccordionItem,
    AccordionPanel,
    Box,
    Button,
    Flex,
    Heading,
    HStack,
    Input,
    Switch,
    Text,
    Textarea,
    useColorModeValue,
    VStack,
} from '@chakra-ui/react';
import { RmgAutoComplete } from '@railmapgen/rmg-components';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdClose, MdLock } from 'react-icons/md';
import { createLiteralAttrBinding, type AttrBinding } from '../../../constants/attr-binding';
import type { Components } from '../../../constants/components';
import type { SvgsElem } from '../../../constants/constants';
import type { SvgPanelAttrOption, SvgPanelVariableOption } from '../../../constants/svg-panel-options';
import { ATTR_GROUP_LABELS, ATTR_GROUP_ORDER, AttrGroup, AttrVisualRole } from '../../../constants/svg-attr-presets';
import { evaluateAttrBinding } from '../../../util/attr-binding';
import {
    getAttrControl,
    getAttrUiMeta,
    getGroupedAttrKeys,
    getSvgAttrLabel,
    getSvgAttrMetadata,
} from '../../../util/svg-attr-metadata';
import { DynamicLockedTooltip } from '../../editor/dynamic-locked-tooltip';
import { PaletteColorButton } from '../palette-color-button';
import { coerceLiteralValue, ExpressionValueControl } from './expression-value-control';
import { attrTextKey, getBindingForAttr, stringifyValue, unique } from '../../../util/svg-panel';

const AttrAddControl = (props: { elem: SvgsElem; existingKeys: string[]; onAdd: (attr: string) => void }) => {
    const { elem, existingKeys, onAdd } = props;
    const { t } = useTranslation();
    const existingKeySignature = existingKeys.join('|');
    const options: SvgPanelAttrOption[] = React.useMemo(() => {
        const metadata = getSvgAttrMetadata(elem.type, existingKeys);
        const existing = new Set(existingKeys);
        return [
            ...metadata.recommendedAttrs.map(attr => ({
                id: attr,
                value: t(attrTextKey(attr, 'title'), { defaultValue: getSvgAttrLabel(elem.type, attr) }),
                recommended: true,
            })),
            ...metadata.advancedAttrs.map(attr => ({
                id: attr,
                value: t(attrTextKey(attr, 'title'), { defaultValue: getSvgAttrLabel(elem.type, attr) }),
                recommended: false,
            })),
        ].filter(option => !existing.has(option.id));
    }, [elem.type, existingKeySignature, t]);
    const [selected, setSelected] = React.useState<SvgPanelAttrOption | undefined>(options[0]);

    React.useEffect(() => {
        setSelected(options[0]);
    }, [elem.id, existingKeySignature, options]);

    if (options.length === 0) return null;

    return (
        <HStack width="100%" alignItems="stretch" spacing={1.5}>
            <Box flex="1" minW={0} fontSize="xs" sx={{ '& input': { h: '26px', fontSize: 'xs' } }}>
                <RmgAutoComplete
                    data={options}
                    value={selected?.value ?? ''}
                    displayHandler={item => `${item.value}${item.recommended ? ' *' : ''}`}
                    filter={(query, item) => `${item.id} ${item.value}`.toLowerCase().includes(query.toLowerCase())}
                    onChange={setSelected}
                />
            </Box>
            <Button
                size="xs"
                h="26px"
                minW="26px"
                px={2}
                onClick={() => {
                    if (selected) onAdd(selected.id);
                }}
            >
                +
            </Button>
        </HStack>
    );
};

const roleColor: Record<AttrVisualRole, string> = {
    x: 'blue.500',
    y: 'cyan.500',
    width: 'purple.500',
    height: 'pink.500',
    radius: 'orange.500',
    fill: 'green.500',
    stroke: 'red.500',
    text: 'gray.700',
    opacity: 'teal.500',
    transform: 'yellow.600',
};

const roleLabel: Record<AttrVisualRole, string> = {
    x: 'X',
    y: 'Y',
    width: 'W',
    height: 'H',
    radius: 'R',
    fill: 'F',
    stroke: 'S',
    text: 'T',
    opacity: '%',
    transform: '↗',
};

const VisualRoleMarker = (props: { role?: AttrVisualRole }) => {
    const { role } = props;
    const { t } = useTranslation();
    const color = role ? roleColor[role] : 'gray.400';
    const label = role ? t(`panel.svgs.attrRoles.${role}`, { defaultValue: roleLabel[role] }) : '?';
    return (
        <Flex
            minW="20px"
            h="20px"
            px={1.5}
            flexShrink={0}
            alignItems="center"
            justifyContent="center"
            borderRadius="sm"
            color="white"
            bg={color}
            fontWeight="bold"
            fontSize="2xs"
            lineHeight={1}
            whiteSpace="nowrap"
        >
            {label}
        </Flex>
    );
};

const LiteralAttrValueInput = (props: {
    elemType: string;
    attrKey: string;
    binding: AttrBinding;
    components: Components[];
    quickValues?: Array<string | number>;
    onChange: (binding: AttrBinding) => void;
}) => {
    const { elemType, attrKey, binding, components, quickValues, onChange } = props;
    const { t } = useTranslation();
    const control = getAttrControl(elemType, attrKey);
    const isDynamic = binding.kind !== 'literal';
    const evaluated = React.useMemo(() => evaluateAttrBinding(binding, { components }), [binding, components]);
    const literalText = binding.kind === 'literal' ? stringifyValue(binding.value) : '';
    const [draft, setDraft] = React.useState(literalText);
    const [isFocused, setIsFocused] = React.useState(false);

    React.useEffect(() => {
        if (!isFocused) {
            setDraft(literalText);
        }
    }, [isFocused, literalText]);

    const lockedBg = useColorModeValue('purple.50', 'rgba(128, 90, 213, 0.16)');
    const lockedBorder = useColorModeValue('purple.300', 'purple.500');
    const lockedColor = useColorModeValue('purple.700', 'purple.200');
    const captionColor = useColorModeValue('gray.500', 'gray.400');

    if (isDynamic) {
        const displayText = evaluated.error
            ? `${t('panel.svgs.attrPanel.error')}: ${evaluated.error}`
            : stringifyValue(evaluated.value) || '—';
        return (
            <DynamicLockedTooltip isDynamic>
                <HStack
                    px={2}
                    py={1}
                    minH="24px"
                    borderWidth="1px"
                    borderColor={evaluated.error ? 'red.300' : lockedBorder}
                    borderRadius="md"
                    bg={evaluated.error ? 'red.50' : lockedBg}
                    spacing={1.5}
                    data-testid={`visual-attr-locked-${attrKey}`}
                >
                    <MdLock size={11} color={evaluated.error ? '#E53E3E' : '#805AD5'} style={{ flexShrink: 0 }} />
                    <Text
                        fontSize="2xs"
                        color={evaluated.error ? 'red.600' : lockedColor}
                        fontWeight="medium"
                        noOfLines={2}
                        wordBreak="break-all"
                    >
                        {displayText}
                    </Text>
                </HStack>
            </DynamicLockedTooltip>
        );
    }

    const commitLiteral = (nextRaw: string) => {
        onChange(createLiteralAttrBinding(coerceLiteralValue(elemType, attrKey, nextRaw)));
    };

    const handleTextChange = (nextRaw: string) => {
        setDraft(nextRaw);
        if (control.type === 'number') {
            const trimmed = nextRaw.trim();
            if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') return;
            const parsed = Number(trimmed);
            if (!Number.isNaN(parsed)) {
                onChange(createLiteralAttrBinding(parsed));
            }
            return;
        }
        commitLiteral(nextRaw);
    };

    const handleBlur = () => {
        setIsFocused(false);
        if (control.type === 'number') {
            const trimmed = draft.trim();
            if (trimmed === '' || Number.isNaN(Number(trimmed))) {
                setDraft(literalText);
            }
        }
    };

    const isLargeInput =
        ['textarea', 'path', 'points', 'style'].includes(control.type) ||
        (control.type !== 'text-content' && draft.length > 60);
    const quickOptions = control.type === 'select' && control.options ? Object.entries(control.options) : undefined;

    return (
        <VStack align="stretch" spacing={1.5}>
            <HStack align="stretch" spacing={1.5}>
                <Box flex="1" minW={0}>
                    {control.type === 'switch' ? (
                        <Switch
                            size="sm"
                            isChecked={
                                typeof binding.value === 'boolean'
                                    ? binding.value
                                    : ['true', '1', 'yes', 'on'].includes(literalText.trim().toLowerCase())
                            }
                            onChange={e => onChange(createLiteralAttrBinding(e.target.checked))}
                            data-testid={`visual-attr-input-${attrKey}`}
                        />
                    ) : isLargeInput ? (
                        <Textarea
                            size="xs"
                            fontSize="xs"
                            rows={2}
                            value={draft}
                            placeholder={t('panel.svgs.attrPanel.placeholder')}
                            onFocus={() => setIsFocused(true)}
                            onBlur={handleBlur}
                            onChange={e => handleTextChange(e.target.value)}
                            data-testid={`visual-attr-input-${attrKey}`}
                        />
                    ) : (
                        <Input
                            size="xs"
                            fontSize="xs"
                            type="text"
                            inputMode={control.type === 'number' ? 'decimal' : undefined}
                            value={draft}
                            placeholder={t('panel.svgs.attrPanel.placeholder')}
                            onFocus={() => setIsFocused(true)}
                            onBlur={handleBlur}
                            onChange={e => handleTextChange(e.target.value)}
                            data-testid={`visual-attr-input-${attrKey}`}
                        />
                    )}
                </Box>
                {control.type === 'color' && (
                    <PaletteColorButton
                        w="28px"
                        h="24px"
                        color={literalText}
                        isNone={
                            !literalText.trim() || literalText.trim() === 'none' || literalText.trim() === 'transparent'
                        }
                        onSelectColor={hex => {
                            setDraft(hex);
                            commitLiteral(hex);
                        }}
                        data-testid={`literal-color-picker-${attrKey}`}
                    />
                )}
            </HStack>

            {quickOptions && (
                <Flex wrap="wrap" gap={1} alignItems="center">
                    <Text fontSize="2xs" color={captionColor} mr={0.5}>
                        {t('panel.svgs.attrPanel.common')}
                    </Text>
                    {quickOptions.map(([key, label]) => (
                        <Button
                            key={key}
                            size="xs"
                            h="18px"
                            px={1.5}
                            fontSize="2xs"
                            variant={literalText === key ? 'solid' : 'outline'}
                            onClick={() => {
                                setDraft(key);
                                commitLiteral(key);
                            }}
                        >
                            {label}
                        </Button>
                    ))}
                </Flex>
            )}

            {!quickOptions && quickValues && quickValues.length > 0 && (
                <Flex wrap="wrap" gap={1} alignItems="center">
                    <Text fontSize="2xs" color={captionColor} mr={0.5}>
                        {t('panel.svgs.attrPanel.quick')}
                    </Text>
                    {quickValues.map(option => {
                        const optionValue = String(option);
                        return (
                            <Button
                                key={optionValue}
                                size="xs"
                                h="18px"
                                px={1.5}
                                fontSize="2xs"
                                variant={literalText === optionValue ? 'solid' : 'outline'}
                                onClick={() => {
                                    setDraft(optionValue);
                                    commitLiteral(optionValue);
                                }}
                            >
                                {optionValue || t('panel.svgs.attrPanel.empty')}
                            </Button>
                        );
                    })}
                </Flex>
            )}
        </VStack>
    );
};

const AttrBindingRow = (props: {
    elem: SvgsElem;
    attrKey: string;
    binding: AttrBinding;
    components: Components[];
    variableOptions: SvgPanelVariableOption[];
    literalOnly?: boolean;
    isVirtual: boolean;
    onChange: (key: string, binding: AttrBinding) => void;
    onRemove: (key: string) => void;
}) => {
    const {
        elem,
        attrKey,
        binding,
        components,
        variableOptions,
        literalOnly = false,
        isVirtual,
        onChange,
        onRemove,
    } = props;
    const { t } = useTranslation();
    const result = React.useMemo(() => evaluateAttrBinding(binding, { components }), [binding, components]);
    const meta = React.useMemo(() => getAttrUiMeta(elem.type, attrKey), [attrKey, elem.type]);
    const isDynamic = binding.kind !== 'literal';
    const isRemoveLocked = literalOnly && isDynamic;
    const isMore = meta.group === 'more';
    const title = t(attrTextKey(attrKey, 'title'), { defaultValue: meta.title });
    const description = t(attrTextKey(attrKey, 'description'), { defaultValue: meta.description });
    const effectHint = t(attrTextKey(attrKey, 'effectHint'), { defaultValue: meta.effectHint ?? '' }) || undefined;
    const unitHint = meta.unitHint ? t(attrTextKey(attrKey, 'unitHint'), { defaultValue: meta.unitHint }) : undefined;
    const rowBg = useColorModeValue('white', 'gray.800');
    const descriptionColor = useColorModeValue('gray.600', 'gray.300');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');
    const subtleColor = useColorModeValue('gray.400', 'gray.500');

    return (
        <Box borderWidth="1px" borderRadius="md" p={2} mb={1.5} bg={rowBg} opacity={isVirtual ? 0.78 : 1}>
            <HStack alignItems="center" spacing={1.5} mb={1}>
                <VisualRoleMarker role={meta.visualRole} />
                <HStack flex="1" minW={0} spacing={1.5} align="baseline">
                    <Text fontSize="xs" fontWeight="semibold" noOfLines={1}>
                        {title}
                    </Text>
                    {isMore && (
                        <Text fontSize="2xs" color={subtleColor} noOfLines={1}>
                            {attrKey}
                        </Text>
                    )}
                </HStack>
                <DynamicLockedTooltip isDynamic={isRemoveLocked} display="inline-flex">
                    <Button
                        size="xs"
                        minW="20px"
                        h="20px"
                        p={0}
                        onClick={() => onRemove(attrKey)}
                        variant="ghost"
                        isDisabled={isVirtual || isRemoveLocked}
                        title={isRemoveLocked ? undefined : t('panel.svgs.attrPanel.removeAttr')}
                        data-testid={`visual-attr-remove-${attrKey}`}
                    >
                        <MdClose size={12} />
                    </Button>
                </DynamicLockedTooltip>
            </HStack>

            <Box mb={1.5}>
                <Text fontSize="2xs" color={descriptionColor} lineHeight="short">
                    {description}
                </Text>
                {(effectHint || unitHint) && (
                    <Text fontSize="2xs" color={mutedColor} lineHeight="short" mt={0.5}>
                        {[effectHint, unitHint ? `${t('panel.svgs.attrPanel.unit')}: ${unitHint}` : undefined]
                            .filter(Boolean)
                            .join(' · ')}
                    </Text>
                )}
            </Box>

            <Box>
                {literalOnly ? (
                    <LiteralAttrValueInput
                        elemType={elem.type}
                        attrKey={attrKey}
                        binding={binding}
                        components={components}
                        quickValues={meta.quickValues}
                        onChange={next => onChange(attrKey, next)}
                    />
                ) : (
                    <ExpressionValueControl
                        elemType={elem.type}
                        attrKey={attrKey}
                        binding={binding}
                        components={components}
                        variableOptions={variableOptions}
                        quickValues={meta.quickValues}
                        onChange={next => onChange(attrKey, next)}
                    />
                )}
            </Box>

            <Box mt={1}>
                <Text fontSize="2xs" color={result.error ? 'red.500' : mutedColor} noOfLines={2} wordBreak="break-all">
                    {result.error
                        ? `${t('panel.svgs.attrPanel.error')}: ${result.error}`
                        : `${t('panel.svgs.attrPanel.currentValue')}: ${stringifyValue(result.value)}`}
                </Text>
            </Box>
        </Box>
    );
};

const AttrGroupPanel = (props: {
    group: AttrGroup;
    keys: string[];
    elem: SvgsElem;
    components: Components[];
    variableOptions: SvgPanelVariableOption[];
    literalOnly?: boolean;
    onChange: (key: string, binding: AttrBinding) => void;
    onRemove: (key: string) => void;
}) => {
    const { group, keys, elem, components, variableOptions, literalOnly = false, onChange, onRemove } = props;
    const { t } = useTranslation();
    if (keys.length === 0) return null;

    return (
        <Box mb={2.5}>
            <Heading fontSize="xs" fontWeight="bold" color="gray.500" mb={1.5}>
                {t(`panel.svgs.attrGroups.${group}`, { defaultValue: ATTR_GROUP_LABELS[group] })}
            </Heading>
            {keys.map(key => (
                <AttrBindingRow
                    key={key}
                    elem={elem}
                    attrKey={key}
                    binding={getBindingForAttr(key, elem, components)}
                    components={components}
                    variableOptions={variableOptions}
                    literalOnly={literalOnly}
                    isVirtual={!(key in elem.attrs) && !(key in (elem.attrBindings ?? {}))}
                    onChange={onChange}
                    onRemove={onRemove}
                />
            ))}
        </Box>
    );
};

export const VisualAttrPanel = (props: {
    elem: SvgsElem;
    components: Components[];
    variableOptions?: SvgPanelVariableOption[];
    literalOnly?: boolean;
    onChange: (key: string, binding: AttrBinding) => void;
    onRemove: (key: string) => void;
    onAdd: (key: string) => void;
}) => {
    const { elem, components, variableOptions = [], literalOnly = false, onChange, onRemove, onAdd } = props;
    const { t } = useTranslation();
    const grouped = React.useMemo(
        () => getGroupedAttrKeys(elem.type, elem.attrs, elem.attrBindings),
        [elem.attrs, elem.attrBindings, elem.type]
    );
    const visualGroups = React.useMemo(
        () => ATTR_GROUP_ORDER.filter(group => group !== 'more' && grouped[group].length > 0),
        [grouped]
    );
    const visualKeys = React.useMemo(
        () => unique(visualGroups.flatMap(group => grouped[group])),
        [grouped, visualGroups]
    );
    const moreKeys = React.useMemo(() => grouped.more.filter(key => !visualKeys.includes(key)), [grouped, visualKeys]);
    const allVisibleKeys = React.useMemo(() => unique([...visualKeys, ...moreKeys]), [moreKeys, visualKeys]);
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    return (
        <VStack align="stretch" spacing={0}>
            {visualGroups.map(group => (
                <AttrGroupPanel
                    key={group}
                    group={group}
                    keys={grouped[group]}
                    elem={elem}
                    components={components}
                    variableOptions={variableOptions}
                    literalOnly={literalOnly}
                    onChange={onChange}
                    onRemove={onRemove}
                />
            ))}

            <Accordion allowToggle mb={2}>
                <AccordionItem borderWidth="1px" borderRadius="md">
                    {({ isExpanded }) => (
                        <>
                            <AccordionButton py={1.5} px={2}>
                                <Box flex="1" textAlign="left" fontSize="xs" fontWeight="semibold">
                                    {t('panel.svgs.attrGroups.more', { defaultValue: ATTR_GROUP_LABELS.more })}
                                </Box>
                                <Text fontSize="2xs" color={mutedColor} mr={1.5}>
                                    {t('panel.svgs.attrPanel.itemCount', { count: moreKeys.length })}
                                </Text>
                                <AccordionIcon />
                            </AccordionButton>
                            <AccordionPanel px={2} pb={2}>
                                {isExpanded &&
                                    (moreKeys.length > 0 ? (
                                        moreKeys.map(key => (
                                            <AttrBindingRow
                                                key={key}
                                                elem={elem}
                                                attrKey={key}
                                                binding={getBindingForAttr(key, elem, components)}
                                                components={components}
                                                variableOptions={variableOptions}
                                                literalOnly={literalOnly}
                                                isVirtual={!(key in elem.attrs) && !(key in (elem.attrBindings ?? {}))}
                                                onChange={onChange}
                                                onRemove={onRemove}
                                            />
                                        ))
                                    ) : (
                                        <Text fontSize="xs" color={mutedColor} mb={1.5}>
                                            {t('panel.svgs.attrPanel.emptyMore')}
                                        </Text>
                                    ))}
                                {isExpanded && (
                                    <AttrAddControl elem={elem} existingKeys={allVisibleKeys} onAdd={onAdd} />
                                )}
                            </AccordionPanel>
                        </>
                    )}
                </AccordionItem>
            </Accordion>
        </VStack>
    );
};
