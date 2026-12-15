import { Badge, Button, ButtonGroup, Heading, HStack, IconButton, Tooltip, useColorModeValue } from '@chakra-ui/react';
import { RmgEnvBadge, RmgWindowHeader } from '@railmapgen/rmg-components';
import rmgRuntime from '@railmapgen/rmg-runtime';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdBrush, MdErrorOutline, MdHelp, MdPublish, MdRedo, MdSettings, MdTune, MdUndo } from 'react-icons/md';
import type { DesignerPage } from '../../constants/constants';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setParam } from '../../redux/param/param-slice';
import { backupParam, backupRedo, backupRemove, backupUndo, setActivePage } from '../../redux/runtime/runtime-slice';
import { getErrorList } from '../../util/helper';
import { useWindowSize } from '../../util/hook';
import { ErrorDisplay } from '../panel/error-display';
import AboutModal from './about-modal';
import ExportActions from './export-actions';
import OpenActions from './open-actions';
import SettingsModal from './settings-modal';
import { ZoomPopover } from './zoom-popover';

export default function WindowHeader() {
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const history = useRootSelector(store => store.runtime.history);
    const undo_history = useRootSelector(store => store.runtime.undo_history);
    const activePage = useRootSelector(store => store.runtime.activePage);
    const globalAlerts = useRootSelector(store => store.runtime.globalAlerts);
    const galleryDraft = useRootSelector(store => store.runtime.galleryDraft);
    const param = useRootSelector(store => store.param);
    const isUpdatingGalleryWork = galleryDraft.id > 0;

    const environment = rmgRuntime.getEnv();
    const appVersion = rmgRuntime.getAppVersion();

    const [openAbout, setOpenAbout] = React.useState(false);
    const [openSettings, setOpenSettings] = React.useState(false);
    const [openErrorDisplay, setOpenErrorDisplay] = React.useState(false);

    const errorList = React.useMemo(() => getErrorList(globalAlerts, param), [globalAlerts, param]);
    const switcherBg = useColorModeValue('gray.100', 'gray.700');
    const size = useWindowSize();
    const isMobile = (size.width ?? 1024) < 768;

    const pages: Array<{ id: DesignerPage; label: string; icon: JSX.Element }> = [
        { id: 'edit', label: t('nav.edit', { defaultValue: '编辑' }), icon: <MdBrush /> },
        { id: 'interact', label: t('nav.interact', { defaultValue: '交互' }), icon: <MdTune /> },
        { id: 'publish', label: t('nav.publish', { defaultValue: '发布' }), icon: <MdPublish /> },
    ];

    return (
        <RmgWindowHeader>
            <Heading as="h4" size={isMobile ? 'sm' : 'md'} whiteSpace="nowrap" flexShrink={0}>
                {t('RMP Designer')}
            </Heading>
            <HStack flexShrink={0}>
                <RmgEnvBadge environment={environment} version={appVersion} />
            </HStack>

            {/* Single-row three-page workspace switcher (icons only on small screens, icon + text on desktop) */}
            <HStack
                ml={isMobile ? 1.5 : 4}
                bg={switcherBg}
                p={0.5}
                borderRadius="md"
                flexShrink={0}
                data-testid="workspace-switcher"
            >
                <ButtonGroup size="xs" spacing={0.5}>
                    {pages.map(page => {
                        const isActive = activePage === page.id;
                        if (isMobile) {
                            return (
                                <Tooltip
                                    key={page.id}
                                    label={
                                        page.id === 'publish' && isUpdatingGalleryWork
                                            ? `${page.label} (#${galleryDraft.id})`
                                            : page.label
                                    }
                                >
                                    <IconButton
                                        position="relative"
                                        aria-label={page.label}
                                        title={page.label}
                                        icon={page.icon}
                                        variant={isActive ? 'solid' : 'ghost'}
                                        colorScheme={isActive ? 'blue' : undefined}
                                        onClick={() => dispatch(setActivePage(page.id))}
                                        minW="26px"
                                        w="26px"
                                        h="24px"
                                        data-testid={`nav-tab-${page.id}`}
                                    />
                                </Tooltip>
                            );
                        }
                        return (
                            <Button
                                key={page.id}
                                leftIcon={page.icon}
                                variant={isActive ? 'solid' : 'ghost'}
                                colorScheme={isActive ? 'blue' : undefined}
                                onClick={() => dispatch(setActivePage(page.id))}
                                px={3}
                                data-testid={`nav-tab-${page.id}`}
                            >
                                {page.label}
                                {page.id === 'publish' && isUpdatingGalleryWork && (
                                    <Badge
                                        ml={1.5}
                                        fontSize="2xs"
                                        borderRadius="full"
                                        colorScheme={isActive ? 'whiteAlpha' : 'teal'}
                                        data-testid="nav-publish-update-badge"
                                    >
                                        #{galleryDraft.id}
                                    </Badge>
                                )}
                            </Button>
                        );
                    })}
                </ButtonGroup>
            </HStack>

            {/* Horizontally scrollable right icon bar when space is tight (no Copy/Paste buttons) */}
            <HStack
                ml="auto"
                pl={1}
                spacing={isMobile ? 0.5 : 1}
                minW={0}
                flexShrink={1}
                overflowX="auto"
                overflowY="hidden"
                flexWrap="nowrap"
                css={{
                    '&::-webkit-scrollbar': { display: 'none' },
                    scrollbarWidth: 'none',
                }}
                data-testid="header-right-actions"
            >
                {errorList.length > 0 && (
                    <Button
                        size="xs"
                        flexShrink={0}
                        colorScheme="red"
                        variant="outline"
                        leftIcon={<MdErrorOutline />}
                        onClick={() => setOpenErrorDisplay(true)}
                    >
                        <Badge colorScheme="red">{errorList.length}</Badge>
                    </Button>
                )}
                <IconButton
                    size={isMobile ? 'xs' : 'sm'}
                    flexShrink={0}
                    variant="ghost"
                    aria-label={t('Undo')}
                    title={t('Undo')}
                    icon={<MdUndo />}
                    isDisabled={history.length === 0}
                    onClick={() => {
                        dispatch(backupUndo(param));
                        dispatch(setParam(history[history.length - 1]));
                        dispatch(backupRemove());
                    }}
                />
                <IconButton
                    size={isMobile ? 'xs' : 'sm'}
                    flexShrink={0}
                    variant="ghost"
                    aria-label={t('Redo')}
                    title={t('Redo')}
                    icon={<MdRedo />}
                    isDisabled={undo_history.length === 0}
                    onClick={() => {
                        dispatch(backupParam(param));
                        dispatch(setParam(undo_history[undo_history.length - 1]));
                        dispatch(backupRedo());
                    }}
                />
                <HStack spacing={isMobile ? 0.5 : 1} flexShrink={0}>
                    <ZoomPopover />
                    <OpenActions />
                    <ExportActions />
                </HStack>
                <IconButton
                    size={isMobile ? 'xs' : 'sm'}
                    flexShrink={0}
                    variant="ghost"
                    aria-label={t('header.settings.title')}
                    title={t('header.settings.title')}
                    icon={<MdSettings />}
                    onClick={() => setOpenSettings(true)}
                />
                <IconButton
                    size={isMobile ? 'xs' : 'sm'}
                    flexShrink={0}
                    variant="ghost"
                    aria-label={t('Help')}
                    title={t('Help')}
                    icon={<MdHelp />}
                    onClick={() => setOpenAbout(true)}
                />
            </HStack>
            <AboutModal isOpen={openAbout} onClose={() => setOpenAbout(false)} />
            <SettingsModal isOpen={openSettings} onClose={() => setOpenSettings(false)} />
            <ErrorDisplay isOpen={openErrorDisplay} onClose={() => setOpenErrorDisplay(false)} errorList={errorList} />
        </RmgWindowHeader>
    );
}
