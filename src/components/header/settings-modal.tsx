import {
    Box,
    Button,
    Kbd,
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalFooter,
    ModalHeader,
    ModalOverlay,
    SystemStyleObject,
    Table,
    Tbody,
    Td,
    Text,
    Th,
    Thead,
    Tr,
} from '@chakra-ui/react';
import { RmgFields, RmgFieldsField } from '@railmapgen/rmg-components';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdArrowBack, MdArrowDownward, MdArrowForward, MdArrowUpward } from 'react-icons/md';
import { CanvasColor } from '../../constants/constants';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setCanvas } from '../../redux/app/app-slice';
import { isMacClient } from '../../util/helper';

const macKeyStyle: SystemStyleObject = {
    fontFamily: '-apple-system',
};

const SettingsModal = (props: { isOpen: boolean; onClose: () => void; isMac?: boolean }) => {
    const { isOpen, onClose, isMac = isMacClient } = props;
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const { canvasColor } = useRootSelector(store => store.app);

    const field: RmgFieldsField[] = [
        {
            label: t('header.settings.canvasBackground.label'),
            type: 'select',
            options: {
                auto: t('header.settings.canvasBackground.auto'),
                white: t('header.settings.canvasBackground.white'),
                dark: t('header.settings.canvasBackground.dark'),
            },
            value: canvasColor,
            onChange: value => {
                dispatch(setCanvas(value as CanvasColor));
            },
        },
    ];

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="xl" scrollBehavior="inside" trapFocus={false}>
            <ModalOverlay />
            <ModalContent>
                <ModalHeader>{t('header.settings.title')}</ModalHeader>
                <ModalCloseButton />

                <ModalBody>
                    <RmgFields fields={field} />

                    <Box width="100%" mt="4" mb="3">
                        <Text as="b" fontSize="xl">
                            {t('header.settings.shortcuts.title')}
                        </Text>
                        <Box mt="3">
                            <Table size="sm">
                                <Thead>
                                    <Tr>
                                        <Th>{t('header.settings.shortcuts.keys')}</Th>
                                        <Th>{t('header.settings.shortcuts.description')}</Th>
                                    </Tr>
                                </Thead>
                                <Tbody>
                                    <Tr>
                                        <Td>
                                            <Kbd>v</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.v')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>
                                            <Kbd>r</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.r')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>
                                            <Kbd>c</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.c')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>
                                            <Kbd>t</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.t')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>
                                            <Kbd>p</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.p')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>
                                            <Kbd>esc</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.esc')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>
                                            <Box display="flex" flexDirection="row">
                                                <MdArrowUpward />
                                                <MdArrowBack />
                                                <MdArrowForward />
                                                <MdArrowDownward />
                                            </Box>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.arrows')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>{isMac ? <Kbd sx={macKeyStyle}>&#8679;</Kbd> : <Kbd>shift</Kbd>}</Td>
                                        <Td>{t('header.settings.shortcuts.shift')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>{isMac ? <Kbd sx={macKeyStyle}>&#8997;</Kbd> : <Kbd>alt</Kbd>}</Td>
                                        <Td>{t('header.settings.shortcuts.alt')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td>{isMac ? <Kbd sx={macKeyStyle}>&#9003;</Kbd> : <Kbd>delete</Kbd>}</Td>
                                        <Td>{t('header.settings.shortcuts.delete')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td whiteSpace="nowrap">
                                            {isMac ? <Kbd sx={macKeyStyle}>&#8984;</Kbd> : <Kbd>ctrl</Kbd>}
                                            {' + '}
                                            <Kbd>g</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.group')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td whiteSpace="nowrap">
                                            {isMac ? (
                                                <>
                                                    <Kbd sx={macKeyStyle}>&#8679;</Kbd>
                                                    {' + '}
                                                    <Kbd sx={macKeyStyle}>&#8984;</Kbd>
                                                    {' + '}
                                                    <Kbd>g</Kbd>
                                                </>
                                            ) : (
                                                <>
                                                    <Kbd>ctrl</Kbd> + <Kbd>shift</Kbd> + <Kbd>g</Kbd>
                                                </>
                                            )}
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.ungroup')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td whiteSpace="nowrap">
                                            {isMac ? <Kbd sx={macKeyStyle}>&#8984;</Kbd> : <Kbd>ctrl</Kbd>}
                                            {' + '}
                                            <Kbd>c</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.copy')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td whiteSpace="nowrap">
                                            {isMac ? <Kbd sx={macKeyStyle}>&#8984;</Kbd> : <Kbd>ctrl</Kbd>}
                                            {' + '}
                                            <Kbd>v</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.paste')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td whiteSpace="nowrap">
                                            {isMac ? <Kbd sx={macKeyStyle}>&#8984;</Kbd> : <Kbd>ctrl</Kbd>}
                                            {' + '}
                                            <Kbd>z</Kbd>
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.undo')}</Td>
                                    </Tr>
                                    <Tr>
                                        <Td whiteSpace="nowrap">
                                            {isMac ? (
                                                <>
                                                    <Kbd sx={macKeyStyle}>&#8679;</Kbd>
                                                    {' + '}
                                                    <Kbd sx={macKeyStyle}>&#8984;</Kbd>
                                                    {' + '}
                                                    <Kbd>z</Kbd>
                                                </>
                                            ) : (
                                                <>
                                                    <Kbd>ctrl</Kbd> + <Kbd>y</Kbd>
                                                </>
                                            )}
                                        </Td>
                                        <Td>{t('header.settings.shortcuts.redo')}</Td>
                                    </Tr>
                                </Tbody>
                            </Table>
                        </Box>
                    </Box>
                </ModalBody>

                <ModalFooter>
                    <Button colorScheme="blue" variant="outline" mr="1" onClick={onClose}>
                        {t('close')}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};

export default SettingsModal;
