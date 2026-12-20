import { IconButton, Menu, MenuButton, MenuItem, MenuList } from '@chakra-ui/react';
import React from 'react';
import { MdDownload, MdOutput, MdSave } from 'react-icons/md';
import { useTranslation } from 'react-i18next';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setActivePage } from '../../redux/runtime/runtime-slice';
import { downloadAs } from '../../util/helper';
import { stringifyParam } from '../../util/save';

export default function ExportActions() {
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const param = useRootSelector(state => state.param);

    return (
        <Menu id="download">
            <MenuButton
                as={IconButton}
                size="sm"
                variant="ghost"
                aria-label={t('header.export.export')}
                title={t('header.export.export')}
                icon={<MdDownload />}
            />
            <MenuList>
                <MenuItem
                    icon={<MdSave />}
                    onClick={() => {
                        downloadAs(
                            `RMP-Designer_${new Date().valueOf()}.json`,
                            'application/json',
                            stringifyParam(param)
                        );
                    }}
                >
                    {t('header.export.download')}
                </MenuItem>
                <MenuItem icon={<MdOutput />} onClick={() => dispatch(setActivePage('publish'))}>
                    {t('header.export.export')} / {t('header.export.gallery')}
                </MenuItem>
            </MenuList>
        </Menu>
    );
}
