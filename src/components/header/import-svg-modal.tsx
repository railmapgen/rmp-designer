import {
    Alert,
    AlertDescription,
    AlertIcon,
    Badge,
    Box,
    Button,
    Flex,
    HStack,
    Input,
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalFooter,
    ModalHeader,
    ModalOverlay,
    Radio,
    RadioGroup,
    SimpleGrid,
    Stack,
    Text,
    Textarea,
    useColorModeValue,
    useToast,
    VStack,
} from '@chakra-ui/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdExtension, MdLock, MdUploadFile } from 'react-icons/md';
import { createLiteralAttrBinding, type AttrBinding } from '../../constants/attr-binding';
import { defaultTransform, SvgsElem } from '../../constants/constants';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setLabel, setSvgs, setTransform } from '../../redux/param/param-slice';
import { backupParam, clearGlobalAlerts, setSelected } from '../../redux/runtime/runtime-slice';
import { compileAttrRecord, legacyAttrToBinding } from '../../util/attr-binding';
import { nanoid, readFileAsText } from '../../util/helper';
import { parseSvgXml, type ParsedXmlNode } from '../../util/parse-svg-xml';
import { countRawSvgNodes, MAX_EDITABLE_SVG_NODE_COUNT } from '../../util/svg-node-count';

export type SvgImportMode = 'component' | 'pattern';
export type SvgImportPlacement = 'append' | 'replace';

export function isBase64Svg(svgString: string) {
    const imageTagRegex = /<image[\s>]/i;
    const match = svgString.match(imageTagRegex);
    return !!match;
}

export const loadSvgs = (svgString: string): SvgsElem[] => {
    function convertStyleStringToObject(style: any): Record<string, string> {
        if (typeof style === 'object') {
            return style;
        } else if (typeof style === 'string') {
            const styleObj: Record<string, string> = {};
            style.split(';').forEach(item => {
                const [property, value] = item.split(':');
                if (property && value) {
                    const trimmedProperty = property.trim();
                    const trimmedValue = value.trim();
                    const camelCaseProperty = trimmedProperty.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
                    if (
                        camelCaseProperty !== '__proto__' &&
                        camelCaseProperty !== 'constructor' &&
                        camelCaseProperty !== 'prototype'
                    ) {
                        styleObj[camelCaseProperty] = trimmedValue;
                    }
                }
            });
            return styleObj;
        }
        return {};
    }

    function isGarbageAttr(attrName: string, attrValue: string): boolean {
        const lowerName = attrName.toLowerCase();
        if (
            lowerName.startsWith('sodipodi:') ||
            lowerName.startsWith('inkscape:') ||
            lowerName.startsWith('xmlns:') ||
            lowerName.startsWith('xml:space') ||
            lowerName.startsWith('on') ||
            lowerName === '__proto__' ||
            lowerName === 'constructor' ||
            lowerName === 'prototype'
        ) {
            return true;
        }
        if ((lowerName === 'href' || lowerName === 'xlink:href') && /^\s*javascript:/i.test(attrValue)) {
            return true;
        }
        return false;
    }

    function isGarbageNode(tagName: string): boolean {
        const lowerTag = tagName.toLowerCase();
        return [
            'sodipodi:namedview',
            'metadata',
            'rdf:rdf',
            'cc:work',
            'dc:format',
            'dc:type',
            'dc:title',
            'script',
            'foreignobject',
            'iframe',
            'object',
            'embed',
        ].includes(lowerTag);
    }

    function dfs(element: ParsedXmlNode): SvgsElem | null {
        if (isGarbageNode(element.tagName)) {
            return null;
        }

        const attributes: Record<string, string> = {};
        const attrBindings: Record<string, AttrBinding> = {};
        let elementId: string | undefined;
        element.attributes.forEach(attr => {
            if (isGarbageAttr(attr.name, attr.value)) return;
            if (attr.name === 'id') elementId = attr.value;

            if (attr.name === 'style') {
                const styleObj = convertStyleStringToObject(attr.value);
                attributes[attr.name] = `3${JSON.stringify(styleObj)}`;
                attrBindings[attr.name] = createLiteralAttrBinding(styleObj);
            } else {
                const legacy = `1"${attr.value.trim()}"`;
                attributes[attr.name] = legacy;
                attrBindings[attr.name] = legacyAttrToBinding(legacy, []);
            }
        });

        if (element.tagName !== 'g' && element.children.length === 0 && element.textContent.trim()) {
            const textVal = element.textContent.trim();
            attributes['_rmp_children_text'] = `1"${textVal}"`;
            attrBindings['_rmp_children_text'] = createLiteralAttrBinding(textVal);
        }

        const children: SvgsElem[] = [];
        element.children.forEach(child => {
            const parsed = dfs(child);
            if (parsed) children.push(parsed);
        });

        return {
            id: `id_${nanoid(10)}`,
            type: element.tagName,
            label: elementId || nanoid(5),
            attrs: attributes,
            attrBindings,
            children: children.length ? children : undefined,
        };
    }

    const svgRoot = parseSvgXml(svgString);
    if (!svgRoot || svgRoot.tagName.toLowerCase() !== 'svg') {
        return [];
    }
    const svgElements = dfs(svgRoot);

    return svgElements?.children ?? [];
};

export const createPatternElemFromSvg = (svgString: string, label?: string): SvgsElem | undefined => {
    const children = loadSvgs(svgString);
    if (children.length === 0) return undefined;
    const attrBindings: Record<string, AttrBinding> = {
        x: createLiteralAttrBinding(0),
        y: createLiteralAttrBinding(0),
        opacity: createLiteralAttrBinding(1),
    };
    return {
        id: `id_${nanoid(10)}`,
        type: 'g',
        label: label?.trim() || `Pattern ${nanoid(4)}`,
        isPattern: true,
        attrs: compileAttrRecord({}, attrBindings, []),
        attrBindings,
        children,
    };
};

export interface ImportFromSvgProps {
    isOpen: boolean;
    onClose: () => void;
    initialSvgString?: string;
    initialFileName?: string;
}

export const ImportFromSvg = (props: ImportFromSvgProps) => {
    const { isOpen, onClose, initialSvgString = '', initialFileName = '' } = props;
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const param = useRootSelector(state => state.param);
    const toast = useToast();

    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const [svgString, setSvgString] = React.useState(initialSvgString);
    const [patternName, setPatternName] = React.useState(initialFileName);
    const [importMode, setImportMode] = React.useState<SvgImportMode>('component');
    const [placement, setPlacement] = React.useState<SvgImportPlacement>('append');

    React.useEffect(() => {
        if (isOpen) {
            setSvgString(initialSvgString);
            setPatternName(initialFileName.replace(/\.svg$/i, ''));
            setPlacement(param.svgs.length === 0 ? 'replace' : 'append');
        }
    }, [initialFileName, initialSvgString, isOpen, param.svgs.length]);

    const parsedInfo = React.useMemo(() => {
        const trimmed = svgString.trim();
        if (!trimmed) {
            return { empty: true, invalid: false, hasBase64: false, nodes: [] as SvgsElem[], nodeCount: 0 };
        }
        if (isBase64Svg(trimmed)) {
            return { empty: false, invalid: true, hasBase64: true, nodes: [] as SvgsElem[], nodeCount: 0 };
        }
        const nodes = loadSvgs(trimmed);
        if (nodes.length === 0) {
            return { empty: false, invalid: true, hasBase64: false, nodes: [] as SvgsElem[], nodeCount: 0 };
        }
        return {
            empty: false,
            invalid: false,
            hasBase64: false,
            nodes,
            nodeCount: countRawSvgNodes(nodes),
        };
    }, [svgString]);

    const exceedsComponentLimit = parsedInfo.nodeCount > MAX_EDITABLE_SVG_NODE_COUNT;

    React.useEffect(() => {
        if (exceedsComponentLimit && importMode === 'component') {
            setImportMode('pattern');
        }
    }, [exceedsComponentLimit, importMode]);

    const cardBg = useColorModeValue('white', 'gray.800');
    const selectedBg = useColorModeValue('blue.50', 'blue.900');
    const borderColor = useColorModeValue('gray.200', 'gray.600');
    const previewBg = useColorModeValue('gray.50', 'gray.900');
    const mutedColor = useColorModeValue('gray.600', 'gray.300');

    const handlePickFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            const text = await readFileAsText(file);
            setSvgString(text);
            setPatternName(file.name.replace(/\.svg$/i, ''));
        } catch (err) {
            console.error('Failed to read SVG file', err);
        }
        event.target.value = '';
    };

    const handleImport = () => {
        if (parsedInfo.hasBase64) {
            toast({
                title: t('SVG format not available'),
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
            return;
        }
        if (parsedInfo.empty || parsedInfo.invalid) {
            toast({
                title: t('importSvg.invalidSvg'),
                status: 'warning',
                duration: 4000,
                isClosable: true,
            });
            return;
        }
        if (importMode === 'component' && exceedsComponentLimit) {
            toast({
                title: t('importSvg.exceedLimitTitle'),
                status: 'warning',
                duration: 5000,
                isClosable: true,
            });
            return;
        }

        const importedElems: SvgsElem[] =
            importMode === 'pattern'
                ? (() => {
                      const pat = createPatternElemFromSvg(svgString, patternName);
                      return pat ? [pat] : [];
                  })()
                : parsedInfo.nodes;

        if (importedElems.length === 0) return;

        dispatch(backupParam(param));
        const nextSvgs = placement === 'replace' ? importedElems : [...param.svgs, ...importedElems];
        dispatch(setSvgs(nextSvgs));
        if (placement === 'replace') {
            dispatch(setLabel(patternName.trim() || `SVG ${nanoid(4)}`));
            dispatch(setTransform(defaultTransform));
        }
        dispatch(setSelected(new Set(importedElems.map(e => e.id))));
        dispatch(clearGlobalAlerts());
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="xl" scrollBehavior="inside">
            <ModalOverlay />
            <ModalContent>
                <ModalHeader>{t('importSvg.title')}</ModalHeader>
                <ModalCloseButton />

                <ModalBody>
                    <VStack align="stretch" spacing={4}>
                        <HStack justify="space-between">
                            <Text fontSize="sm" color={mutedColor}>
                                {t('importSvg.subtitle')}
                            </Text>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".svg,image/svg+xml"
                                hidden
                                onChange={handlePickFile}
                            />
                            <Button
                                size="sm"
                                leftIcon={<MdUploadFile />}
                                variant="outline"
                                colorScheme="blue"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                {t('importSvg.chooseFile')}
                            </Button>
                        </HStack>

                        <Textarea
                            value={svgString}
                            onChange={e => setSvgString(e.target.value)}
                            placeholder={t('importSvg.placeholder')}
                            rows={4}
                            fontSize="xs"
                            fontFamily="monospace"
                        />

                        {parsedInfo.hasBase64 && (
                            <Alert status="error" borderRadius="md">
                                <AlertIcon />
                                <AlertDescription fontSize="sm">{t('SVG format not available')}</AlertDescription>
                            </Alert>
                        )}

                        {!parsedInfo.empty && !parsedInfo.hasBase64 && parsedInfo.invalid && (
                            <Alert status="warning" borderRadius="md">
                                <AlertIcon />
                                <AlertDescription fontSize="sm">{t('importSvg.parseFailed')}</AlertDescription>
                            </Alert>
                        )}

                        {!parsedInfo.empty && !parsedInfo.invalid && (
                            <Box borderWidth="1px" borderRadius="md" p={3} bg={previewBg}>
                                <HStack justify="space-between" mb={2}>
                                    <Text fontSize="xs" fontWeight="semibold">
                                        {t('importSvg.detectedSummary', { count: parsedInfo.nodeCount })}
                                    </Text>
                                    <Badge colorScheme={exceedsComponentLimit ? 'orange' : 'green'}>
                                        {exceedsComponentLimit
                                            ? t('importSvg.overLimitBadge', { limit: MAX_EDITABLE_SVG_NODE_COUNT })
                                            : t('importSvg.withinLimitBadge', { limit: MAX_EDITABLE_SVG_NODE_COUNT })}
                                    </Badge>
                                </HStack>
                                <Input
                                    size="sm"
                                    bg={cardBg}
                                    value={patternName}
                                    onChange={e => setPatternName(e.target.value)}
                                    placeholder={t('importSvg.namePlaceholder')}
                                />
                            </Box>
                        )}

                        {/* Dual-mode choice cards */}
                        <Box>
                            <Text fontSize="sm" fontWeight="semibold" mb={2}>
                                {t('importSvg.modeTitle')}
                            </Text>
                            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                                <Box
                                    as="button"
                                    type="button"
                                    textAlign="left"
                                    p={3}
                                    borderWidth="2px"
                                    borderRadius="md"
                                    borderColor={importMode === 'component' ? 'blue.500' : borderColor}
                                    bg={importMode === 'component' ? selectedBg : cardBg}
                                    opacity={exceedsComponentLimit ? 0.55 : 1}
                                    cursor={exceedsComponentLimit ? 'not-allowed' : 'pointer'}
                                    onClick={() => {
                                        if (!exceedsComponentLimit) setImportMode('component');
                                    }}
                                    data-testid="import-mode-component"
                                >
                                    <HStack mb={1}>
                                        <MdExtension />
                                        <Text fontWeight="bold" fontSize="sm">
                                            {t('importSvg.modeComponentTitle')}
                                        </Text>
                                        <Badge colorScheme={exceedsComponentLimit ? 'red' : 'blue'} fontSize="2xs">
                                            {t('importSvg.modeComponentBadge', { limit: MAX_EDITABLE_SVG_NODE_COUNT })}
                                        </Badge>
                                    </HStack>
                                    <Text fontSize="xs" color={mutedColor}>
                                        {exceedsComponentLimit
                                            ? t('importSvg.modeComponentBlocked', {
                                                  count: parsedInfo.nodeCount,
                                                  limit: MAX_EDITABLE_SVG_NODE_COUNT,
                                              })
                                            : t('importSvg.modeComponentDesc')}
                                    </Text>
                                </Box>

                                <Box
                                    as="button"
                                    type="button"
                                    textAlign="left"
                                    p={3}
                                    borderWidth="2px"
                                    borderRadius="md"
                                    borderColor={importMode === 'pattern' ? 'purple.500' : borderColor}
                                    bg={importMode === 'pattern' ? selectedBg : cardBg}
                                    cursor="pointer"
                                    onClick={() => setImportMode('pattern')}
                                    data-testid="import-mode-pattern"
                                >
                                    <HStack mb={1}>
                                        <MdLock />
                                        <Text fontWeight="bold" fontSize="sm">
                                            {t('importSvg.modePatternTitle')}
                                        </Text>
                                        <Badge colorScheme="purple" fontSize="2xs">
                                            {t('importSvg.modePatternBadge')}
                                        </Badge>
                                    </HStack>
                                    <Text fontSize="xs" color={mutedColor}>
                                        {t('importSvg.modePatternDesc')}
                                    </Text>
                                </Box>
                            </SimpleGrid>
                        </Box>

                        {param.svgs.length > 0 && (
                            <Flex align="center" justify="space-between" pt={1}>
                                <Text fontSize="sm" fontWeight="medium">
                                    {t('importSvg.placementLabel')}
                                </Text>
                                <RadioGroup
                                    value={placement}
                                    onChange={val => setPlacement(val as SvgImportPlacement)}
                                    size="sm"
                                >
                                    <Stack direction="row" spacing={4}>
                                        <Radio value="append">{t('importSvg.placementAppend')}</Radio>
                                        <Radio value="replace">{t('importSvg.placementReplace')}</Radio>
                                    </Stack>
                                </RadioGroup>
                            </Flex>
                        )}
                    </VStack>
                </ModalBody>

                <ModalFooter>
                    <Button variant="outline" mr={2} onClick={onClose}>
                        {t('cancel')}
                    </Button>
                    <Button
                        colorScheme="blue"
                        onClick={handleImport}
                        isDisabled={
                            parsedInfo.empty ||
                            parsedInfo.invalid ||
                            (importMode === 'component' && exceedsComponentLimit)
                        }
                    >
                        {t('importSvg.confirm')}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};
