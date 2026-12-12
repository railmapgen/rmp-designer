import { IconButton, Menu, MenuButton, MenuItem, MenuList, useToast } from '@chakra-ui/react';
import React from 'react';
import { MdNoteAdd, MdOpenInBrowser, MdOpenInNew, MdOutlineImage, MdUpload } from 'react-icons/md';
import { useTranslation } from 'react-i18next';
import { useRootDispatch } from '../../redux';
import { clearGlobalAlerts, clearSelected } from '../../redux/runtime/runtime-slice';
import { setParam, setTransform } from '../../redux/param/param-slice';
import { defaultParam, defaultTransform, Param } from '../../constants/constants';
import { upgrade } from '../../util/save';
import { readFileAsText } from '../../util/helper';
import { ImportFromSvg } from './import-svg-modal';
import RmpGalleryAppClip from './rmp-gallery-app-clip';

export default function OpenActions() {
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const toast = useToast();
    const fileSvgInputRef = React.useRef<HTMLInputElement | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const [openImportSvg, setOpenImportSvg] = React.useState(false);
    const [pendingSvgString, setPendingSvgString] = React.useState('');
    const [pendingSvgFileName, setPendingSvgFileName] = React.useState('');
    const [isOpenGallery, setIsOpenGallery] = React.useState(false);

    const loadParam = async (paramStr: string) => {
        const updated = await upgrade(paramStr);
        const param = JSON.parse(updated);
        if (
            'id' in param &&
            'type' in param &&
            'label' in param &&
            'svgs' in param &&
            Array.isArray(param.svgs) &&
            'components' in param &&
            Array.isArray(param.components) &&
            'transform' in param
        ) {
            const p = await upgrade(paramStr);
            dispatch(clearSelected());
            dispatch(setParam(JSON.parse(p) as Param));
        } else {
            toast({
                title: t('Invalid param'),
                status: 'error' as const,
                duration: 9000,
                isClosable: true,
            });
            throw new Error('Invalid param');
        }
        dispatch(clearGlobalAlerts());
    };

    const handleUploadParam = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file?.type !== 'application/json' && !file?.name.endsWith('.json')) {
            toast({
                title: t('Invalid param'),
                status: 'error' as const,
                duration: 5000,
                isClosable: true,
            });
        } else if (file) {
            try {
                const paramStr = await readFileAsText(file);
                await loadParam(paramStr);
            } catch (err) {
                console.error('OpenActions.handleUpload():: Error parsing uploaded project', err);
            }
        }
        event.target.value = '';
        dispatch(clearGlobalAlerts());
    };

    const handleUploadSvg = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            try {
                const svgStr = await readFileAsText(file);
                setPendingSvgString(svgStr);
                setPendingSvgFileName(file.name);
                setOpenImportSvg(true);
            } catch (err) {
                console.error('OpenActions.handleUploadSvg():: Error reading SVG file', err);
            }
        }
        event.target.value = '';
    };

    return (
        <Menu id="upload">
            <MenuButton
                as={IconButton}
                size="sm"
                variant="ghost"
                aria-label={t('header.import.uploadSVG')}
                title={t('header.import.uploadSVG')}
                icon={<MdUpload />}
            />
            <MenuList>
                <MenuItem
                    icon={<MdNoteAdd />}
                    onClick={() => {
                        dispatch(clearSelected());
                        dispatch(setParam(defaultParam));
                        dispatch(setTransform(defaultTransform));
                        dispatch(clearGlobalAlerts());
                    }}
                >
                    {t('header.import.new')}
                </MenuItem>
                <input
                    id="upload_param"
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    hidden={true}
                    onChange={handleUploadParam}
                    data-testid="file-upload"
                />
                <MenuItem icon={<MdUpload />} onClick={() => fileInputRef?.current?.click()}>
                    {t('header.import.uploadParam')}
                </MenuItem>
                <input
                    id="upload_svg"
                    ref={fileSvgInputRef}
                    type="file"
                    accept=".svg,image/svg+xml"
                    hidden={true}
                    onChange={handleUploadSvg}
                    data-testid="svg-file-upload"
                />
                <MenuItem
                    icon={<MdOpenInBrowser />}
                    onClick={() => {
                        setPendingSvgString('');
                        setPendingSvgFileName('');
                        setOpenImportSvg(true);
                    }}
                >
                    {t('header.import.uploadSVG')}
                </MenuItem>
                <MenuItem
                    icon={<MdOutlineImage />}
                    onClick={() => {
                        setPendingSvgString('');
                        setPendingSvgFileName('');
                        setOpenImportSvg(true);
                    }}
                >
                    {t('header.import.pasteSVG')}
                </MenuItem>
                <MenuItem icon={<MdOpenInNew />} onClick={() => setIsOpenGallery(true)}>
                    {t('header.import.gallery')}
                </MenuItem>
            </MenuList>
            <ImportFromSvg
                isOpen={openImportSvg}
                onClose={() => setOpenImportSvg(false)}
                initialSvgString={pendingSvgString}
                initialFileName={pendingSvgFileName}
            />
            <RmpGalleryAppClip isOpen={isOpenGallery} onClose={() => setIsOpenGallery(false)} />
        </Menu>
    );
}
