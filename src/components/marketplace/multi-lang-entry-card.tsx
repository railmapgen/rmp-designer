import { Box, HStack, IconButton, Input, Select, Textarea, useColorModeValue, VStack } from '@chakra-ui/react';
import { LANGUAGE_NAMES, LanguageCode } from '@railmapgen/rmg-translate';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdAdd, MdDelete } from 'react-icons/md';
import useTranslatedName from '../../util/hook';

interface MultiLangEntryCardProps {
    inputType: 'input' | 'textarea';
    translations: Array<[string, string]>;
    placeholder?: string;
    testIdPrefix?: string;
    onUpdate: (lang: LanguageCode, name: string) => void;
    onLangSwitch: (prevLang: LanguageCode, nextLang: LanguageCode) => void;
    onRemove: (lang: LanguageCode) => void;
}

export default function MultiLangEntryCard(props: MultiLangEntryCardProps) {
    const { inputType, translations, placeholder, testIdPrefix, onUpdate, onLangSwitch, onRemove } = props;
    const { t } = useTranslation();
    const translateName = useTranslatedName();

    const bg = useColorModeValue('white', 'gray.800');
    const borderColor = useColorModeValue('gray.200', 'gray.700');

    const allLanguages = React.useMemo(
        () =>
            Object.entries(LANGUAGE_NAMES).map(([code, nameMap]) => ({
                code: code as LanguageCode,
                label: translateName(nameMap),
            })),
        [translateName]
    );

    const usedLangs = React.useMemo(() => new Set(translations.map(([lang]) => lang)), [translations]);
    const canAddMore = allLanguages.some(item => !usedLangs.has(item.code));

    const handleAddEntry = () => {
        const next = allLanguages.find(item => !usedLangs.has(item.code));
        if (!next) return;
        onUpdate(next.code, '');
    };

    const safeEntries: Array<[string, string]> = translations.length > 0 ? translations : [['en', '']];

    return (
        <VStack align="stretch" spacing={2} p={2} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={bg}>
            {safeEntries.map(([lang, value], idx, arr) => (
                <HStack key={`${lang}-${idx}`} align={inputType === 'textarea' ? 'flex-start' : 'center'} spacing={1.5}>
                    <Select
                        size="xs"
                        w="108px"
                        flexShrink={0}
                        value={lang}
                        onChange={e => onLangSwitch(lang as LanguageCode, e.target.value as LanguageCode)}
                        aria-label={t('multiLangEntry.lang')}
                        data-testid={testIdPrefix ? `${testIdPrefix}-lang-${lang}` : undefined}
                    >
                        {allLanguages.map(item => (
                            <option
                                key={item.code}
                                value={item.code}
                                disabled={item.code !== lang && usedLangs.has(item.code)}
                            >
                                {item.label}
                            </option>
                        ))}
                    </Select>

                    {inputType === 'textarea' ? (
                        <Textarea
                            size="xs"
                            rows={2}
                            flex="1"
                            value={value ?? ''}
                            placeholder={placeholder}
                            onChange={e => onUpdate(lang as LanguageCode, e.target.value)}
                            data-testid={testIdPrefix ? `${testIdPrefix}-input-${lang}` : undefined}
                        />
                    ) : (
                        <Input
                            size="xs"
                            flex="1"
                            value={value ?? ''}
                            placeholder={placeholder}
                            onChange={e => onUpdate(lang as LanguageCode, e.target.value)}
                            data-testid={testIdPrefix ? `${testIdPrefix}-input-${lang}` : undefined}
                        />
                    )}

                    <HStack spacing={0.5} flexShrink={0}>
                        {idx === arr.length - 1 ? (
                            <IconButton
                                size="xs"
                                variant="ghost"
                                aria-label={t('multiLangEntry.add')}
                                title={t('multiLangEntry.add')}
                                isDisabled={!canAddMore}
                                onClick={handleAddEntry}
                                icon={<MdAdd />}
                            />
                        ) : (
                            <Box w="24px" />
                        )}
                        {arr.length > 1 && (
                            <IconButton
                                size="xs"
                                variant="ghost"
                                colorScheme="red"
                                aria-label={t('multiLangEntry.remove')}
                                title={t('multiLangEntry.remove')}
                                onClick={() => onRemove(lang as LanguageCode)}
                                icon={<MdDelete />}
                            />
                        )}
                    </HStack>
                </HStack>
            ))}
        </VStack>
    );
}
