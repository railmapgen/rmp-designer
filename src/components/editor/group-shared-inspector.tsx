import { Badge, Box, Button, Flex, HStack, Input, SimpleGrid, Text, useColorModeValue, VStack } from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { createLiteralAttrBinding, type AttrBinding } from '../../constants/attr-binding';
import type { Components } from '../../constants/components';
import type { SvgsElem } from '../../constants/constants';
import { getSharedAttrSummary } from '../../util/group-ops';

const LINE_STYLE_PRESETS = [
    { id: 'solid', labelKey: 'inspector.lineStyles.solid', dasharray: '' },
    { id: 'dash', labelKey: 'inspector.lineStyles.dash', dasharray: '4 2' },
    { id: 'dot', labelKey: 'inspector.lineStyles.dot', dasharray: '1 2' },
    { id: 'dashdot', labelKey: 'inspector.lineStyles.dashdot', dasharray: '5 2 1 2' },
];

const SharedColorControl = (props: {
    attrKey: string;
    label: string;
    members: SvgsElem[];
    components: Components[];
    onApply: (attrKey: string, binding: AttrBinding) => void;
}) => {
    const { attrKey, label, members, components, onApply } = props;
    const { t } = useTranslation();
    const summary = React.useMemo(
        () => getSharedAttrSummary(members, attrKey, components),
        [attrKey, components, members]
    );
    const bg = useColorModeValue('white', 'gray.800');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    if (summary.applicableCount === 0) return null;

    const isMixed = summary.state === 'mixed';
    const isNone = !isMixed && (summary.value === 'none' || summary.value === 'transparent' || summary.value === '');
    const hexColor = !isMixed && /^#[0-9a-f]{6}$/i.test(summary.value) ? summary.value : '#000000';

    return (
        <Box data-testid={`shared-attr-${attrKey}`}>
            <HStack justify="space-between" mb={1}>
                <Text fontSize="xs" fontWeight="medium">
                    {label}
                </Text>
                {isMixed && (
                    <Badge fontSize="2xs" colorScheme="orange" variant="subtle">
                        ...
                    </Badge>
                )}
            </HStack>
            <HStack spacing={1.5}>
                <Box
                    position="relative"
                    w="32px"
                    h="28px"
                    borderRadius="md"
                    borderWidth="1px"
                    borderColor={borderColor}
                    overflow="hidden"
                    flexShrink={0}
                    bg={isMixed || isNone ? bg : hexColor}
                >
                    <Input
                        type="color"
                        value={hexColor}
                        onChange={e => onApply(attrKey, createLiteralAttrBinding(e.target.value.toUpperCase()))}
                        position="absolute"
                        inset={0}
                        opacity={0}
                        w="100%"
                        h="100%"
                        cursor="pointer"
                        p={0}
                        data-testid={`shared-color-picker-${attrKey}`}
                    />
                    {isMixed ? (
                        <Flex
                            w="100%"
                            h="100%"
                            align="center"
                            justify="center"
                            pointerEvents="none"
                            fontSize="xs"
                            fontWeight="bold"
                            color={mutedColor}
                        >
                            ...
                        </Flex>
                    ) : isNone ? (
                        <svg viewBox="0 0 32 28" width="100%" height="100%" style={{ pointerEvents: 'none' }}>
                            <line x1="4" y1="24" x2="28" y2="4" stroke="#E53E3E" strokeWidth="2" />
                        </svg>
                    ) : null}
                </Box>
                <Input
                    size="xs"
                    h="28px"
                    bg={bg}
                    value={isMixed ? '' : isNone ? '' : summary.value}
                    placeholder={isMixed ? '...' : t('inspector.transparentPlaceholder')}
                    onChange={e => onApply(attrKey, createLiteralAttrBinding(e.target.value.trim() || 'none'))}
                    data-testid={`shared-input-${attrKey}`}
                />
                <Button
                    size="xs"
                    h="28px"
                    variant="outline"
                    onClick={() => onApply(attrKey, createLiteralAttrBinding('none'))}
                >
                    {t('inspector.noColor')}
                </Button>
            </HStack>
        </Box>
    );
};

const SharedNumberControl = (props: {
    attrKey: string;
    label: string;
    step?: number;
    min?: number;
    max?: number;
    members: SvgsElem[];
    components: Components[];
    onApply: (attrKey: string, binding: AttrBinding) => void;
}) => {
    const { attrKey, label, step = 0.5, min, max, members, components, onApply } = props;
    const summary = React.useMemo(
        () => getSharedAttrSummary(members, attrKey, components),
        [attrKey, components, members]
    );
    const bg = useColorModeValue('white', 'gray.800');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    const [draft, setDraft] = React.useState(summary.state === 'same' ? summary.value : '');

    React.useEffect(() => {
        setDraft(summary.state === 'same' ? summary.value : '');
    }, [summary.state, summary.value]);

    if (summary.applicableCount === 0) return null;

    const isMixed = summary.state === 'mixed';

    const commitValue = (raw: string) => {
        if (raw.trim() === '') return;
        const num = Number(raw);
        if (Number.isNaN(num)) return;
        const clamped = min !== undefined && num < min ? min : max !== undefined && num > max ? max : num;
        onApply(attrKey, createLiteralAttrBinding(clamped));
    };

    return (
        <Box data-testid={`shared-attr-${attrKey}`}>
            <HStack justify="space-between" mb={0.5}>
                <Text fontSize="2xs" color={mutedColor} noOfLines={1}>
                    {label}
                </Text>
                {isMixed && (
                    <Text fontSize="2xs" fontWeight="bold" color="orange.500">
                        ...
                    </Text>
                )}
            </HStack>
            <Input
                size="xs"
                bg={bg}
                type="number"
                step={step}
                min={min}
                max={max}
                value={draft}
                placeholder={isMixed ? '...' : undefined}
                onChange={e => {
                    setDraft(e.target.value);
                    commitValue(e.target.value);
                }}
                data-testid={`shared-input-${attrKey}`}
            />
        </Box>
    );
};

export const GroupSharedInspector = (props: {
    members: SvgsElem[];
    components: Components[];
    onApplyAttr: (attrKey: string, binding: AttrBinding) => void;
}) => {
    const { members, components, onApplyAttr } = props;
    const { t } = useTranslation();

    const bg = useColorModeValue('white', 'gray.800');
    const sectionBg = useColorModeValue('gray.50', 'gray.900');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    const dashSummary = React.useMemo(
        () => getSharedAttrSummary(members, 'stroke-dasharray', components),
        [components, members]
    );

    const hasGeometryShared = ['r', 'width', 'height', 'rx', 'ry', 'font-size'].some(
        key => getSharedAttrSummary(members, key, components).applicableCount > 0
    );

    return (
        <VStack align="stretch" spacing={3} data-testid="group-shared-inspector">
            {/* Shared Appearance (loops over all applicable members, never modifies <g>) */}
            <Box p={2.5} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={sectionBg}>
                <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                    {t('inspector.sections.appearance')}
                </Text>
                <VStack align="stretch" spacing={2.5}>
                    <SharedColorControl
                        attrKey="fill"
                        label={t('inspector.fields.fill')}
                        members={members}
                        components={components}
                        onApply={onApplyAttr}
                    />
                    <SharedColorControl
                        attrKey="stroke"
                        label={t('inspector.fields.stroke')}
                        members={members}
                        components={components}
                        onApply={onApplyAttr}
                    />
                    <SimpleGrid columns={2} spacing={2}>
                        <SharedNumberControl
                            attrKey="stroke-width"
                            label={t('inspector.fields.strokeWidth')}
                            step={0.5}
                            min={0}
                            members={members}
                            components={components}
                            onApply={onApplyAttr}
                        />
                        <SharedNumberControl
                            attrKey="opacity"
                            label={t('inspector.fields.opacity')}
                            step={0.1}
                            min={0}
                            max={1}
                            members={members}
                            components={components}
                            onApply={onApplyAttr}
                        />
                    </SimpleGrid>

                    {dashSummary.applicableCount > 0 && (
                        <Box>
                            <HStack justify="space-between" mb={1}>
                                <Text fontSize="2xs" color={mutedColor}>
                                    {t('inspector.fields.lineStyle')}
                                </Text>
                                {dashSummary.state === 'mixed' && (
                                    <Badge fontSize="2xs" colorScheme="orange" variant="subtle">
                                        ...
                                    </Badge>
                                )}
                            </HStack>
                            <SimpleGrid columns={4} spacing={1}>
                                {LINE_STYLE_PRESETS.map(preset => {
                                    const active =
                                        dashSummary.state === 'same' && (dashSummary.value || '') === preset.dasharray;
                                    return (
                                        <Button
                                            key={preset.id}
                                            size="xs"
                                            h="26px"
                                            variant={active ? 'solid' : 'outline'}
                                            colorScheme={active ? 'blue' : undefined}
                                            bg={active ? undefined : bg}
                                            title={t(preset.labelKey)}
                                            onClick={() =>
                                                onApplyAttr(
                                                    'stroke-dasharray',
                                                    createLiteralAttrBinding(preset.dasharray)
                                                )
                                            }
                                        >
                                            <svg viewBox="0 0 28 8" width="24" height="8">
                                                <line
                                                    x1="1"
                                                    y1="4"
                                                    x2="27"
                                                    y2="4"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeDasharray={preset.dasharray || undefined}
                                                />
                                            </svg>
                                        </Button>
                                    );
                                })}
                            </SimpleGrid>
                        </Box>
                    )}
                </VStack>
            </Box>

            {/* Shared Shape Size / Typography (excluding x/y which are dragged together) */}
            {hasGeometryShared && (
                <Box p={2.5} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={sectionBg}>
                    <Text fontSize="xs" fontWeight="bold" color={mutedColor} mb={2}>
                        {t('inspector.sections.shapeSize')}
                    </Text>
                    <SimpleGrid columns={2} spacing={2}>
                        <SharedNumberControl
                            attrKey="r"
                            label={t('inspector.fields.radius')}
                            step={0.5}
                            min={0.5}
                            members={members}
                            components={components}
                            onApply={onApplyAttr}
                        />
                        <SharedNumberControl
                            attrKey="width"
                            label={t('inspector.fields.width')}
                            step={0.5}
                            min={0.5}
                            members={members}
                            components={components}
                            onApply={onApplyAttr}
                        />
                        <SharedNumberControl
                            attrKey="height"
                            label={t('inspector.fields.height')}
                            step={0.5}
                            min={0.5}
                            members={members}
                            components={components}
                            onApply={onApplyAttr}
                        />
                        <SharedNumberControl
                            attrKey="rx"
                            label={t('inspector.fields.rx')}
                            step={0.5}
                            min={0}
                            members={members}
                            components={components}
                            onApply={onApplyAttr}
                        />
                        <SharedNumberControl
                            attrKey="ry"
                            label={t('inspector.fields.ry')}
                            step={0.5}
                            min={0}
                            members={members}
                            components={components}
                            onApply={onApplyAttr}
                        />
                        <SharedNumberControl
                            attrKey="font-size"
                            label={t('inspector.fields.fontSize')}
                            step={0.5}
                            min={2}
                            members={members}
                            components={components}
                            onApply={onApplyAttr}
                        />
                    </SimpleGrid>
                </Box>
            )}
        </VStack>
    );
};
