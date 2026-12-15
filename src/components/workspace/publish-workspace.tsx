import {
    Accordion,
    AccordionButton,
    AccordionIcon,
    AccordionItem,
    AccordionPanel,
    Alert,
    AlertDescription,
    AlertIcon,
    AlertTitle,
    Badge,
    Box,
    Button,
    ButtonGroup,
    Divider,
    Flex,
    Heading,
    HStack,
    Input,
    Select,
    SimpleGrid,
    Slider,
    SliderFilledTrack,
    SliderThumb,
    SliderTrack,
    Switch,
    Text,
    Textarea,
    useColorModeValue,
    useToast,
    VStack,
} from '@chakra-ui/react';
import type { LanguageCode } from '@railmapgen/rmg-translate';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    MdBrush,
    MdCenterFocusStrong,
    MdCheckCircle,
    MdCloudDownload,
    MdCloudUpload,
    MdCollections,
    MdContentCopy,
    MdDownload,
    MdOutput,
    MdRestartAlt,
    MdUpdate,
} from 'react-icons/md';
import { defaultTransform, type Id, type Param } from '../../constants/constants';
import { useRootDispatch, useRootSelector } from '../../redux';
import { setLabel, setParam, setTransform, setType } from '../../redux/param/param-slice';
import {
    backupParam,
    clearSelected,
    setActivePage,
    setGalleryDraft,
    setSelected,
} from '../../redux/runtime/runtime-slice';
import {
    fetchGalleryWorkDetail,
    serializeCleanPreviewSvg,
    submitGalleryWork,
    validateGalleryPublish,
} from '../../util/gallery-publish';
import { downloadAs, getErrorList } from '../../util/helper';
import { useWindowSize } from '../../util/hook';
import { stringifyParam, upgrade } from '../../util/save';
import { getElemWorldBox, unionSnapBoxes } from '../../util/smart-snap';
import { RmpGalleryReplacingAppClip } from '../header/rmp-gallery-app-clip';
import MultiLangEntryCard from '../marketplace/multi-lang-entry-card';
import { getMasterRequestIdFromLocation, postMasterParamToRmp } from '../panel/export';
import { CreateSvgs } from '../svgs/createSvgs';

const LINE_PATHS = [
    'M -1000 0 L 1000 0',
    'M 0 -1000 L 0 1000',
    'M -1000 -1000 L 1000 1000',
    'M 1000 -1000 L -1000 1000',
];

const RMP_MASTER_CHANNEL_NAME = 'RMP_MASTER_CHANNEL';
const RMP_MASTER_CHANNEL_POST = 'MASTER_POST';
const RMP_MASTER_CHANNEL_REPLACE_POST = 'MASTER_REPLACE_POST';

const createGalleryRequestId = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const PublishWorkspace = (props: { mode?: 'publish' | 'rmp-import' }) => {
    const isRmpImportMode = props.mode === 'rmp-import';
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const toast = useToast();
    const param = useRootSelector(store => store.param);
    const { login } = useRootSelector(store => store.app);
    const { globalAlerts, galleryDraft } = useRootSelector(state => state.runtime);
    const size = useWindowSize();
    const isMobile = (size.width ?? 1024) < 768;

    const svgRef = React.useRef<SVGSVGElement | null>(null);
    const [showLines, setShowLines] = React.useState(true);
    const [showBadges, setShowBadges] = React.useState(false);
    const [stageBgMode, setStageBgMode] = React.useState<'white' | 'grid' | 'dark'>('white');

    const [isSubmittingGallery, setIsSubmittingGallery] = React.useState(false);
    const [isFetchingExisting, setIsFetchingExisting] = React.useState(false);
    const [openGalleryPicker, setOpenGalleryPicker] = React.useState(false);
    const [galleryRequestId, setGalleryRequestId] = React.useState<string | null>(null);
    const [lastPublishedId, setLastPublishedId] = React.useState<number>();

    const errorList = React.useMemo(() => getErrorList(globalAlerts, param), [globalAlerts, param]);
    const exportedCode = React.useMemo(() => stringifyParam(param), [param]);
    const isUpdateMode = galleryDraft.id !== -1;

    const publishValidation = React.useMemo(
        () =>
            validateGalleryPublish({
                draft: galleryDraft,
                isLoggedIn: Boolean(login?.token),
                hasRenderErrors: errorList.length > 0,
                svgCount: param.svgs.length,
            }),
        [errorList.length, galleryDraft, login?.token, param.svgs.length]
    );

    const bg = useColorModeValue('white', 'gray.800');
    const panelBg = useColorModeValue('gray.50', 'gray.900');
    const borderColor = useColorModeValue('gray.200', 'gray.700');
    const mutedColor = useColorModeValue('gray.500', 'gray.400');

    const galleryDraftRef = React.useRef(galleryDraft);
    React.useEffect(() => {
        galleryDraftRef.current = galleryDraft;
    }, [galleryDraft]);

    // Listen to RMP Gallery picker in replace/update mode (MASTER_REPLACE_POST)
    React.useEffect(() => {
        if (!openGalleryPicker || typeof BroadcastChannel === 'undefined') return;
        const channel = new BroadcastChannel(RMP_MASTER_CHANNEL_NAME);
        const handleMessage = (e: MessageEvent) => {
            const { event, id, data, requestId } = (e.data ?? {}) as {
                event?: string;
                id?: unknown;
                data?: unknown;
                requestId?: string;
            };
            const isReplaceEvent =
                (event === RMP_MASTER_CHANNEL_REPLACE_POST && id !== undefined) ||
                (event === RMP_MASTER_CHANNEL_POST && data === undefined && id !== undefined);
            if (!isReplaceEvent) return;
            if (requestId && galleryRequestId && requestId !== galleryRequestId) return;

            const pickedId = Number(id);
            if (!Number.isFinite(pickedId) || pickedId <= 0) return;

            dispatch(setGalleryDraft({ id: pickedId }));
            setOpenGalleryPicker(false);
            setGalleryRequestId(null);

            // Smoothly pre-fill metadata if logged in and current title is empty
            if (login?.token) {
                void fetchGalleryWorkDetail(pickedId, login.token)
                    .then(detail => {
                        if (!detail) return;
                        const cur = galleryDraftRef.current;
                        const shouldFillName = !(cur.name.en ?? '').trim();
                        const shouldFillDesc = Object.values(cur.desc).every(v => !v?.trim());
                        if (shouldFillName || shouldFillDesc) {
                            dispatch(
                                setGalleryDraft({
                                    ...(shouldFillName ? { name: detail.name } : {}),
                                    ...(shouldFillDesc ? { desc: detail.desc } : {}),
                                })
                            );
                        }
                    })
                    .catch(() => undefined);
            }

            toast({
                title: t('publishWorkspace.pickedWorkToast', {
                    id: pickedId,
                    defaultValue: `已关联画廊作品 #${pickedId}，可直接提交更新或拉取原图形到画布修改`,
                }),
                status: 'info',
                duration: 4000,
                isClosable: true,
            });
        };
        channel.addEventListener('message', handleMessage);
        return () => {
            channel.removeEventListener('message', handleMessage);
            channel.close();
        };
    }, [dispatch, galleryRequestId, login?.token, openGalleryPicker, t, toast]);

    const handleLoadExistingIntoDesigner = async () => {
        if (!login?.token || galleryDraft.id <= 0) return;
        setIsFetchingExisting(true);
        try {
            const detail = await fetchGalleryWorkDetail(galleryDraft.id, login.token);
            if (!detail) {
                toast({
                    title: t('publishWorkspace.loadExistingFailed', {
                        defaultValue: '未能加载该画廊作品，请检查作品 ID 是否正确',
                    }),
                    status: 'error',
                    duration: 5000,
                    isClosable: true,
                });
                return;
            }
            const upgraded = JSON.parse(await upgrade(detail.data)) as Param;
            dispatch(backupParam(param));
            dispatch(clearSelected());
            dispatch(setParam({ ...upgraded, type: detail.type }));
            dispatch(
                setGalleryDraft({
                    id: detail.id,
                    name: detail.name,
                    desc: detail.desc,
                })
            );
            toast({
                title: t('publishWorkspace.loadExistingSuccess', {
                    id: detail.id,
                    defaultValue: `已拉取作品 #${detail.id} 到画布，可前往「编辑」或「交互」修改后再回来提交更新`,
                }),
                status: 'success',
                duration: 4500,
                isClosable: true,
            });
        } catch {
            toast({
                title: t('publishWorkspace.loadExistingFailed', {
                    defaultValue: '未能加载该画廊作品，请检查网络或登录状态',
                }),
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
        } finally {
            setIsFetchingExisting(false);
        }
    };

    const handleSubmitToGallery = async () => {
        if (!login?.token || !publishValidation.canSubmit) return;
        const cleanSvg = serializeCleanPreviewSvg(svgRef.current);
        if (!cleanSvg) return;

        setIsSubmittingGallery(true);
        try {
            const result = await submitGalleryWork({
                param,
                draft: galleryDraft,
                svgString: cleanSvg,
                token: login.token,
            });
            if (!result.ok) {
                toast({
                    title: t('ticket.failed', {
                        status: result.status,
                        statusText: result.statusText,
                        message: result.message ?? '',
                    }),
                    status: 'error',
                    duration: 9000,
                    isClosable: true,
                });
                return;
            }

            if (result.id && result.id > 0) {
                setLastPublishedId(result.id);
                if (galleryDraft.id === -1) {
                    dispatch(setGalleryDraft({ id: result.id }));
                }
            }
            toast({
                title: isUpdateMode
                    ? t('publishWorkspace.updateSuccess', {
                          id: galleryDraft.id,
                          defaultValue: `作品 #${galleryDraft.id} 更新成功！`,
                      })
                    : t('publishWorkspace.publishSuccess', {
                          defaultValue: '已成功发布到画廊！',
                      }),
                status: 'success',
                duration: 6000,
                isClosable: true,
            });
        } finally {
            setIsSubmittingGallery(false);
        }
    };

    const handleCopyCode = async () => {
        try {
            await navigator.clipboard.writeText(exportedCode);
            toast({
                title: t('publishWorkspace.copiedToast', {
                    defaultValue: '已复制作品导出代码，可直接粘贴到 RMP 中使用',
                }),
                status: 'success',
                duration: 3000,
                isClosable: true,
            });
        } catch {
            toast({
                title: t('publishWorkspace.copyFailedToast', { defaultValue: '复制失败，请展开下方代码框手动复制' }),
                status: 'warning',
                duration: 4000,
                isClosable: true,
            });
        }
    };

    const handleDownloadJson = () => {
        downloadAs(`RMP-Designer_${new Date().valueOf()}.json`, 'application/json', exportedCode);
    };

    const handleImportToRmp = () => {
        if (errorList.length > 0) return;
        postMasterParamToRmp(param, getMasterRequestIdFromLocation());
    };

    const handleJumpToError = (elemId: string) => {
        dispatch(setSelected(new Set([elemId as Id])));
        dispatch(setActivePage('edit'));
    };

    const handleAutoCenter = () => {
        if (param.svgs.length === 0) return;
        const boxes = param.svgs.map(elem => getElemWorldBox(elem, param.components));
        const union = unionSnapBoxes(boxes);
        if (!union) return;
        dispatch(
            setTransform({
                ...param.transform,
                translateX: Math.round(-union.centerX * param.transform.scale),
                translateY: Math.round(-union.centerY * param.transform.scale),
            })
        );
    };

    const updateNameLang = (lang: LanguageCode, value: string) => {
        dispatch(setGalleryDraft({ name: { ...galleryDraft.name, [lang]: value } }));
    };

    const switchNameLang = (prevLang: LanguageCode, nextLang: LanguageCode) => {
        const copy = { ...galleryDraft.name };
        copy[nextLang] = copy[prevLang];
        delete copy[prevLang];
        dispatch(setGalleryDraft({ name: copy }));
    };

    const removeNameLang = (lang: LanguageCode) => {
        const copy = { ...galleryDraft.name };
        delete copy[lang];
        dispatch(setGalleryDraft({ name: Object.keys(copy).length > 0 ? copy : { en: '' } }));
    };

    const updateDescLang = (lang: LanguageCode, value: string) => {
        dispatch(setGalleryDraft({ desc: { ...galleryDraft.desc, [lang]: value } }));
    };

    const switchDescLang = (prevLang: LanguageCode, nextLang: LanguageCode) => {
        const copy = { ...galleryDraft.desc };
        copy[nextLang] = copy[prevLang];
        delete copy[prevLang];
        dispatch(setGalleryDraft({ desc: copy }));
    };

    const removeDescLang = (lang: LanguageCode) => {
        const copy = { ...galleryDraft.desc };
        delete copy[lang];
        dispatch(setGalleryDraft({ desc: Object.keys(copy).length > 0 ? copy : { en: '' } }));
    };

    const validationHintText = (() => {
        switch (publishValidation.reason) {
            case 'notLoggedIn':
                return t('publishWorkspace.needLoginHint', {
                    defaultValue: '请先登录 Rail Map Toolkit 账号后再发布或更新画廊作品',
                });
            case 'hasErrors':
                return t('publishWorkspace.fixErrorsFirst', {
                    defaultValue: '请先修复上方配置问题后再发布到画廊',
                });
            case 'emptyCanvas':
                return t('publishWorkspace.emptyCanvasHint', {
                    defaultValue: '画布为空，请先返回「编辑」页面绘制或上传图形',
                });
            case 'missingEnName':
                return t('publishWorkspace.needEnNameHint', {
                    defaultValue: '请至少填写包含英文字母或数字的英文名称（English）',
                });
            case 'missingEnDesc':
                return t('publishWorkspace.needEnDescHint', {
                    defaultValue: '填写多语言描述时，需要同时提供英文描述（English）',
                });
            case 'invalidId':
                return t('publishWorkspace.needWorkIdHint', {
                    defaultValue: '请从画廊选择或输入有效的待更新作品 ID',
                });
            default:
                return undefined;
        }
    })();

    const stageStyle: React.CSSProperties =
        stageBgMode === 'dark'
            ? { backgroundColor: '#1A202C' }
            : stageBgMode === 'grid'
              ? {
                    backgroundColor: '#F7FAFC',
                    backgroundImage:
                        'linear-gradient(45deg, #E2E8F0 25%, transparent 25%), linear-gradient(-45deg, #E2E8F0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #E2E8F0 75%), linear-gradient(-45deg, transparent 75%, #E2E8F0 75%)',
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                }
              : { backgroundColor: '#FFFFFF' };

    return (
        <Flex
            direction={isMobile ? 'column' : 'row'}
            flex="1"
            minH={0}
            height="100%"
            overflow={isMobile ? 'auto' : 'hidden'}
            data-testid="publish-workspace"
        >
            {/* Left / Top Stage: Live Final Preview */}
            <Flex
                direction="column"
                flex={isMobile ? 'none' : '1'}
                minW={0}
                height={isMobile ? 'auto' : '100%'}
                borderRightWidth={isMobile ? '0px' : '1px'}
                borderRightColor={borderColor}
                borderBottomWidth={isMobile ? '1px' : '0px'}
                borderBottomColor={borderColor}
            >
                <Flex
                    px={4}
                    py={2.5}
                    bg={bg}
                    borderBottomWidth="1px"
                    borderBottomColor={borderColor}
                    align="center"
                    justify="space-between"
                    wrap="wrap"
                    gap={2}
                >
                    <HStack spacing={3} flexWrap="wrap">
                        {!isRmpImportMode && (
                            <Button
                                size="xs"
                                variant="outline"
                                colorScheme="blue"
                                leftIcon={<MdBrush />}
                                onClick={() => dispatch(setActivePage('edit'))}
                                data-testid="publish-back-to-edit-btn"
                            >
                                {t('publishWorkspace.backToEdit', { defaultValue: '返回编辑图形' })}
                            </Button>
                        )}
                        <HStack spacing={1.5}>
                            <Switch size="sm" isChecked={showLines} onChange={e => setShowLines(e.target.checked)} />
                            <Text fontSize="xs">{t('header.export.showLines')}</Text>
                        </HStack>
                        <HStack spacing={1.5}>
                            <Switch size="sm" isChecked={showBadges} onChange={e => setShowBadges(e.target.checked)} />
                            <Text fontSize="xs">{t('header.export.showBadges')}</Text>
                        </HStack>
                    </HStack>

                    <ButtonGroup size="xs" isAttached variant="outline">
                        {(
                            [
                                ['white', t('publishWorkspace.bgWhite', { defaultValue: '浅底' })],
                                ['grid', t('publishWorkspace.bgGrid', { defaultValue: '网格' })],
                                ['dark', t('publishWorkspace.bgDark', { defaultValue: '深底' })],
                            ] as const
                        ).map(([modeKey, label]) => (
                            <Button
                                key={modeKey}
                                variant={stageBgMode === modeKey ? 'solid' : 'outline'}
                                colorScheme={stageBgMode === modeKey ? 'blue' : undefined}
                                onClick={() => setStageBgMode(modeKey)}
                            >
                                {label}
                            </Button>
                        ))}
                    </ButtonGroup>
                </Flex>

                <Flex flex="1" align="center" justify="center" p={isMobile ? 3 : 6} bg={panelBg} overflow="hidden">
                    <Box
                        w="100%"
                        maxW={isMobile ? '240px' : '560px'}
                        aspectRatio="1 / 1"
                        maxH={isMobile ? '240px' : '100%'}
                        borderWidth="1px"
                        borderColor={borderColor}
                        borderRadius="xl"
                        boxShadow="sm"
                        overflow="hidden"
                        style={stageStyle}
                    >
                        <svg
                            id="rmp-publish-preview-svg"
                            ref={svgRef}
                            xmlns="http://www.w3.org/2000/svg"
                            xmlnsXlink="http://www.w3.org/1999/xlink"
                            colorInterpolationFilters="sRGB"
                            viewBox="-100 -100 200 200"
                            style={{ width: '100%', height: '100%', display: 'block', userSelect: 'none' }}
                        >
                            {showLines && (
                                <g data-preview-helper="true">
                                    {LINE_PATHS.map((linePath, i) => (
                                        <path
                                            key={i}
                                            d={linePath}
                                            fill="none"
                                            stroke="#C23A30"
                                            strokeWidth="5"
                                            strokeLinecap="round"
                                        />
                                    ))}
                                </g>
                            )}
                            {showBadges && (
                                <g data-preview-helper="true">
                                    <g transform="translate(-60, 70)">
                                        <rect fill="#E4002B" width="21" height="22.67" />
                                        <text
                                            className="rmp-name__zh"
                                            textAnchor="middle"
                                            x="10"
                                            y="19"
                                            fill="white"
                                            fontSize="21.33"
                                            letterSpacing="-1.75"
                                        >
                                            1
                                        </text>
                                        <text className="rmp-name__zh" x={23} y="12" fontSize="14.67">
                                            号线
                                        </text>
                                        <text className="rmp-name__en" x={25} y="21.5" fontSize="8">
                                            Line 1
                                        </text>
                                    </g>
                                    <g transform="translate(8, 72.5)">
                                        <rect fill="#c23a30" x="0" width={11.84375 + 21} height="16" rx="2" />
                                        <text
                                            className="rmp-name__zh"
                                            textAnchor="middle"
                                            x={11.84375 / 2 + 2}
                                            y="13.5"
                                            fill="white"
                                            fontSize="15"
                                            letterSpacing="-1.5"
                                        >
                                            1
                                        </text>
                                        <text
                                            className="rmp-name__zh"
                                            x={11.84375 + 3}
                                            y="8.5"
                                            fontSize="7"
                                            fill="white"
                                        >
                                            号线
                                        </text>
                                        <text
                                            className="rmp-name__en"
                                            x={11.84375 + 4.5}
                                            y="13.5"
                                            fontSize="4"
                                            fill="white"
                                        >
                                            Line 1
                                        </text>
                                    </g>
                                </g>
                            )}
                            <g
                                transform={`translate(${param.transform.translateX}, ${param.transform.translateY}) scale(${param.transform.scale}) rotate(${param.transform.rotate})`}
                            >
                                {param.svgs.map(s => (
                                    <CreateSvgs
                                        key={s.id}
                                        svgsElem={s}
                                        components={param.components}
                                        prefix={[s.id]}
                                        isEditable={false}
                                        handlePointerDown={() => {}}
                                        handlePointerMove={() => {}}
                                        handlePointerUp={() => {}}
                                    />
                                ))}
                            </g>
                        </svg>
                    </Box>
                </Flex>
            </Flex>

            {/* Right / Bottom Panel: Validation, Integrated Gallery Publish/Update, Transform & Export */}
            <Flex
                direction="column"
                width={isMobile ? '100%' : '440px'}
                maxW={isMobile ? '100%' : '48%'}
                flexShrink={0}
                height={isMobile ? 'auto' : '100%'}
                bg={bg}
                overflowY={isMobile ? 'visible' : 'auto'}
                p={isMobile ? 3 : 4}
            >
                <VStack align="stretch" spacing={4}>
                    {/* Validation card */}
                    {errorList.length === 0 ? (
                        <Alert status="success" borderRadius="md" variant="subtle" py={2.5}>
                            <AlertIcon as={MdCheckCircle} />
                            <Box>
                                <AlertTitle fontSize="sm">
                                    {isRmpImportMode
                                        ? t('publishWorkspace.rmpImportReadyTitle', {
                                              defaultValue: '检查通过，可以导入到 RMP',
                                          })
                                        : t('publishWorkspace.readyTitle', {
                                              defaultValue: '检查通过，可以导出或发布',
                                          })}
                                </AlertTitle>
                                <AlertDescription fontSize="xs">
                                    {isRmpImportMode
                                        ? t('publishWorkspace.rmpImportReadyDesc', {
                                              defaultValue: '调整名称或变换参数后，点击下方按钮即可直接导入到 RMP。',
                                          })
                                        : t('publishWorkspace.readyDesc', {
                                              defaultValue:
                                                  '所有图形与变量均可正常渲染，可直接发布到画廊或导出到 RMP。',
                                          })}
                                </AlertDescription>
                            </Box>
                        </Alert>
                    ) : (
                        <Alert status="error" borderRadius="md" alignItems="flex-start">
                            <AlertIcon mt={0.5} />
                            <VStack align="stretch" spacing={1} flex="1">
                                <AlertTitle fontSize="sm">
                                    {t('publishWorkspace.errorTitle', {
                                        count: errorList.length,
                                        defaultValue: `发现 ${errorList.length} 处配置问题，请先修复`,
                                    })}
                                </AlertTitle>
                                {errorList.map(([id, msg]) => (
                                    <HStack key={id} justify="space-between" fontSize="xs">
                                        <Text noOfLines={1}>{msg}</Text>
                                        {!isRmpImportMode && (
                                            <Button
                                                size="xs"
                                                variant="link"
                                                colorScheme="red"
                                                onClick={() => handleJumpToError(id)}
                                            >
                                                {t('publishWorkspace.fixNow', { defaultValue: '去修复' })}
                                            </Button>
                                        )}
                                    </HStack>
                                ))}
                            </VStack>
                        </Alert>
                    )}

                    {/* Integrated Publish / Update to Gallery Card */}
                    {!isRmpImportMode && (
                        <Box
                            p={3.5}
                            borderWidth="1.5px"
                            borderColor={isUpdateMode ? 'teal.400' : borderColor}
                            borderRadius="lg"
                            bg={panelBg}
                            data-testid="gallery-publish-card"
                        >
                            <HStack justify="space-between" mb={2.5} flexWrap="wrap" gap={1.5}>
                                <HStack spacing={1.5}>
                                    <Heading size="xs">
                                        {t('publishWorkspace.gallerySectionTitle', {
                                            defaultValue: '发布与更新画廊作品',
                                        })}
                                    </Heading>
                                    {isUpdateMode && galleryDraft.id > 0 && (
                                        <Badge colorScheme="teal" fontSize="2xs" borderRadius="full">
                                            #{galleryDraft.id}
                                        </Badge>
                                    )}
                                    {lastPublishedId && lastPublishedId === galleryDraft.id && (
                                        <Badge colorScheme="green" fontSize="2xs" borderRadius="full">
                                            {t('publishWorkspace.syncedBadge', { defaultValue: '已同步' })}
                                        </Badge>
                                    )}
                                </HStack>

                                {/* Seamless Mode Switcher: Publish New vs Update Existing */}
                                <ButtonGroup size="xs" isAttached variant="outline">
                                    <Button
                                        variant={!isUpdateMode ? 'solid' : 'outline'}
                                        colorScheme={!isUpdateMode ? 'teal' : undefined}
                                        onClick={() => dispatch(setGalleryDraft({ id: -1 }))}
                                        data-testid="gallery-mode-new"
                                    >
                                        {t('publishWorkspace.modeNew', { defaultValue: '发布新作品' })}
                                    </Button>
                                    <Button
                                        variant={isUpdateMode ? 'solid' : 'outline'}
                                        colorScheme={isUpdateMode ? 'teal' : undefined}
                                        onClick={() => {
                                            if (!isUpdateMode) {
                                                dispatch(setGalleryDraft({ id: lastPublishedId ?? 0 }));
                                            }
                                        }}
                                        data-testid="gallery-mode-update"
                                    >
                                        {t('publishWorkspace.modeUpdate', { defaultValue: '更新已有作品' })}
                                    </Button>
                                </ButtonGroup>
                            </HStack>

                            <VStack align="stretch" spacing={3}>
                                {/* Target Gallery Work Picker & Loader (Update Mode) */}
                                {isUpdateMode && (
                                    <Box
                                        p={2.5}
                                        borderWidth="1px"
                                        borderColor={borderColor}
                                        borderRadius="md"
                                        bg={bg}
                                        data-testid="gallery-update-controls"
                                    >
                                        <Text fontSize="2xs" fontWeight="bold" color={mutedColor} mb={1.5}>
                                            {t('ticket.replacingWorkId')}
                                        </Text>
                                        <HStack spacing={1.5} mb={2}>
                                            <Input
                                                size="xs"
                                                type="number"
                                                min={1}
                                                w="92px"
                                                value={galleryDraft.id > 0 ? String(galleryDraft.id) : ''}
                                                onChange={e => {
                                                    const nextId = Number(e.target.value);
                                                    dispatch(
                                                        setGalleryDraft({
                                                            id: Number.isFinite(nextId) && nextId > 0 ? nextId : 0,
                                                        })
                                                    );
                                                }}
                                                data-testid="gallery-target-id-input"
                                            />
                                            <Button
                                                size="xs"
                                                flex="1"
                                                variant="outline"
                                                colorScheme="teal"
                                                leftIcon={<MdCollections />}
                                                onClick={() => {
                                                    setGalleryRequestId(createGalleryRequestId());
                                                    setOpenGalleryPicker(true);
                                                }}
                                                data-testid="gallery-pick-existing-btn"
                                            >
                                                {t('publishWorkspace.pickFromGallery', { defaultValue: '从画廊选择' })}
                                            </Button>
                                        </HStack>
                                        <Button
                                            size="xs"
                                            w="100%"
                                            variant="ghost"
                                            colorScheme="blue"
                                            leftIcon={<MdCloudDownload />}
                                            isLoading={isFetchingExisting}
                                            isDisabled={!login?.token || galleryDraft.id <= 0}
                                            onClick={() => void handleLoadExistingIntoDesigner()}
                                            data-testid="gallery-load-existing-btn"
                                        >
                                            {t('publishWorkspace.loadExistingBtn', {
                                                defaultValue: '拉取该作品到画布编辑（保留关联以便提交更新）',
                                            })}
                                        </Button>
                                    </Box>
                                )}

                                {/* Multilingual Gallery Title */}
                                <Box>
                                    <HStack justify="space-between" mb={1}>
                                        <Text fontSize="xs" fontWeight="medium">
                                            {t('ticket.cityName')}
                                        </Text>
                                        {!(galleryDraft.name.en ?? '').trim() &&
                                            param.label.trim() !== '' &&
                                            param.label !== 'New SVG' && (
                                                <Button
                                                    size="xs"
                                                    h="18px"
                                                    px={1.5}
                                                    fontSize="2xs"
                                                    variant="link"
                                                    colorScheme="blue"
                                                    onClick={() => updateNameLang('en', param.label)}
                                                >
                                                    {t('publishWorkspace.useProjectName', {
                                                        defaultValue: '填入作品名',
                                                    })}
                                                </Button>
                                            )}
                                    </HStack>
                                    <MultiLangEntryCard
                                        inputType="input"
                                        testIdPrefix="gallery-name"
                                        placeholder={t('publishWorkspace.namePlaceholder', {
                                            defaultValue: '作品名称（英文必填）',
                                        })}
                                        translations={Object.entries(galleryDraft.name) as Array<[string, string]>}
                                        onUpdate={updateNameLang}
                                        onLangSwitch={switchNameLang}
                                        onRemove={removeNameLang}
                                    />
                                </Box>

                                {/* Multilingual Gallery Description */}
                                <Box>
                                    <Text fontSize="xs" fontWeight="medium" mb={1}>
                                        {t('ticket.description')}
                                    </Text>
                                    <MultiLangEntryCard
                                        inputType="textarea"
                                        testIdPrefix="gallery-desc"
                                        placeholder={t('publishWorkspace.descPlaceholder', {
                                            defaultValue: '简要介绍用途、适用线路或可调变量（可选）',
                                        })}
                                        translations={Object.entries(galleryDraft.desc) as Array<[string, string]>}
                                        onUpdate={updateDescLang}
                                        onLangSwitch={switchDescLang}
                                        onRemove={removeDescLang}
                                    />
                                </Box>

                                {/* Inline clear readiness guidance */}
                                {validationHintText && (
                                    <Text fontSize="2xs" color="orange.500" data-testid="gallery-validation-hint">
                                        {validationHintText}
                                    </Text>
                                )}

                                {/* Primary Publish / Update Button */}
                                <Button
                                    colorScheme="teal"
                                    size="sm"
                                    leftIcon={isUpdateMode ? <MdUpdate /> : <MdCloudUpload />}
                                    isLoading={isSubmittingGallery}
                                    isDisabled={!publishValidation.canSubmit}
                                    onClick={() => void handleSubmitToGallery()}
                                    data-testid="gallery-submit-btn"
                                >
                                    {isUpdateMode
                                        ? galleryDraft.id > 0
                                            ? t('publishWorkspace.submitUpdateBtn', {
                                                  id: galleryDraft.id,
                                                  defaultValue: `提交修改（更新画廊作品 #${galleryDraft.id}）`,
                                              })
                                            : t('publishWorkspace.modeUpdate', { defaultValue: '更新已有作品' })
                                        : t('publishWorkspace.submitNewBtn', {
                                              defaultValue: '发布新作品到画廊',
                                          })}
                                </Button>
                            </VStack>
                        </Box>
                    )}

                    {/* Basic info & Global transform tuning */}
                    <Box p={3} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={panelBg}>
                        <Heading size="xs" mb={2.5}>
                            {t('publishWorkspace.basicInfo', { defaultValue: '作品信息' })}
                        </Heading>
                        <VStack align="stretch" spacing={2.5}>
                            <Box>
                                <Text fontSize="xs" mb={1} fontWeight="medium">
                                    {t('inspector.project.name', { defaultValue: '作品名称' })}
                                </Text>
                                <Input
                                    size="sm"
                                    bg={bg}
                                    value={param.label}
                                    onChange={e => dispatch(setLabel(e.target.value))}
                                />
                            </Box>
                            <Box>
                                <Text fontSize="xs" mb={1} fontWeight="medium">
                                    {t('inspector.project.purpose', { defaultValue: '组件用途' })}
                                </Text>
                                <Select
                                    size="sm"
                                    bg={bg}
                                    value={param.type}
                                    onChange={e => dispatch(setType(e.target.value as 'MiscNode' | 'Station'))}
                                >
                                    <option value="Station">
                                        {t('inspector.project.typeStation', {
                                            defaultValue: '车站节点（可自动连接线路）',
                                        })}
                                    </option>
                                    <option value="MiscNode">
                                        {t('inspector.project.typeMisc', { defaultValue: '装饰 / 标识（自由摆放）' })}
                                    </option>
                                </Select>
                            </Box>
                        </VStack>
                    </Box>

                    {/* Global transform tuning */}
                    <Box p={3} borderWidth="1px" borderColor={borderColor} borderRadius="md" bg={panelBg}>
                        <HStack justify="space-between" mb={2.5}>
                            <Heading size="xs">
                                {t('publishWorkspace.transformTitle', { defaultValue: '成品位置与比例微调' })}
                            </Heading>
                            <HStack spacing={1}>
                                <Button
                                    size="xs"
                                    variant="ghost"
                                    leftIcon={<MdCenterFocusStrong />}
                                    isDisabled={param.svgs.length === 0}
                                    onClick={handleAutoCenter}
                                >
                                    {t('publishWorkspace.autoCenter', { defaultValue: '自动居中' })}
                                </Button>
                                <Button
                                    size="xs"
                                    variant="ghost"
                                    leftIcon={<MdRestartAlt />}
                                    onClick={() => dispatch(setTransform(defaultTransform))}
                                >
                                    {t('publishWorkspace.resetTransform', { defaultValue: '重置' })}
                                </Button>
                            </HStack>
                        </HStack>

                        <VStack align="stretch" spacing={3}>
                            <SimpleGrid columns={2} spacing={2}>
                                <Box>
                                    <Text fontSize="2xs" color={mutedColor} mb={0.5}>
                                        {t('header.export.offsetX')}
                                    </Text>
                                    <Input
                                        size="xs"
                                        bg={bg}
                                        type="number"
                                        value={String(param.transform.translateX)}
                                        onChange={e =>
                                            dispatch(
                                                setTransform({
                                                    ...param.transform,
                                                    translateX: Number(e.target.value) || 0,
                                                })
                                            )
                                        }
                                    />
                                </Box>
                                <Box>
                                    <Text fontSize="2xs" color={mutedColor} mb={0.5}>
                                        {t('header.export.offsetY')}
                                    </Text>
                                    <Input
                                        size="xs"
                                        bg={bg}
                                        type="number"
                                        value={String(param.transform.translateY)}
                                        onChange={e =>
                                            dispatch(
                                                setTransform({
                                                    ...param.transform,
                                                    translateY: Number(e.target.value) || 0,
                                                })
                                            )
                                        }
                                    />
                                </Box>
                            </SimpleGrid>

                            <Box>
                                <HStack justify="space-between" mb={0.5}>
                                    <Text fontSize="2xs" color={mutedColor}>
                                        {t('header.export.scale')}
                                    </Text>
                                    <Text fontSize="2xs" color={mutedColor}>
                                        {Math.round(param.transform.scale * 100)}%
                                    </Text>
                                </HStack>
                                <Slider
                                    size="sm"
                                    min={0.2}
                                    max={3}
                                    step={0.05}
                                    value={param.transform.scale}
                                    onChange={val =>
                                        dispatch(setTransform({ ...param.transform, scale: Number(val.toFixed(2)) }))
                                    }
                                >
                                    <SliderTrack>
                                        <SliderFilledTrack />
                                    </SliderTrack>
                                    <SliderThumb />
                                </Slider>
                            </Box>

                            <Box>
                                <HStack justify="space-between" mb={0.5}>
                                    <Text fontSize="2xs" color={mutedColor}>
                                        {t('header.export.rotate')}
                                    </Text>
                                    <Text fontSize="2xs" color={mutedColor}>
                                        {param.transform.rotate}°
                                    </Text>
                                </HStack>
                                <Slider
                                    size="sm"
                                    min={-180}
                                    max={180}
                                    step={1}
                                    value={param.transform.rotate}
                                    onChange={val => dispatch(setTransform({ ...param.transform, rotate: val }))}
                                >
                                    <SliderTrack>
                                        <SliderFilledTrack />
                                    </SliderTrack>
                                    <SliderThumb />
                                </Slider>
                            </Box>
                        </VStack>
                    </Box>

                    <Divider />

                    {isRmpImportMode ? (
                        <Button
                            colorScheme="blue"
                            size="md"
                            leftIcon={<MdOutput />}
                            isDisabled={errorList.length > 0}
                            onClick={handleImportToRmp}
                            data-testid="rmp-app-clip-import-btn"
                        >
                            {t('publishWorkspace.importToRmp', { defaultValue: '导入到 RMP' })}
                        </Button>
                    ) : (
                        <>
                            {/* Export to RMP & Local Backup */}
                            <VStack align="stretch" spacing={2}>
                                <Button
                                    colorScheme="blue"
                                    size="sm"
                                    leftIcon={<MdContentCopy />}
                                    isDisabled={errorList.length > 0}
                                    onClick={() => void handleCopyCode()}
                                >
                                    {t('publishWorkspace.copyExportCode', {
                                        defaultValue: '复制成品代码（导出到 RMP）',
                                    })}
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    leftIcon={<MdDownload />}
                                    onClick={handleDownloadJson}
                                >
                                    {t('publishWorkspace.downloadBackup', { defaultValue: '保存本地项目文件' })}
                                </Button>
                            </VStack>

                            {/* Optional collapsible raw export code */}
                            <Accordion allowToggle>
                                <AccordionItem borderWidth="1px" borderColor={borderColor} borderRadius="md">
                                    <AccordionButton py={2} px={3}>
                                        <Text flex="1" textAlign="left" fontSize="xs" color={mutedColor}>
                                            {t('publishWorkspace.viewRawCode', { defaultValue: '查看导出的成品代码' })}
                                        </Text>
                                        <AccordionIcon />
                                    </AccordionButton>
                                    <AccordionPanel px={3} pb={3}>
                                        <Textarea
                                            value={exportedCode}
                                            readOnly
                                            fontFamily="monospace"
                                            fontSize="2xs"
                                            rows={6}
                                        />
                                    </AccordionPanel>
                                </AccordionItem>
                            </Accordion>
                        </>
                    )}
                </VStack>
            </Flex>

            {!isRmpImportMode && (
                <RmpGalleryReplacingAppClip
                    isOpen={openGalleryPicker}
                    onClose={() => {
                        setOpenGalleryPicker(false);
                        setGalleryRequestId(null);
                    }}
                    requestId={galleryRequestId}
                />
            )}
        </Flex>
    );
};
