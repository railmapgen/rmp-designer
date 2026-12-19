import { IconButton, type IconButtonProps } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { MdCircle } from 'react-icons/md';
import { Theme } from '../../constants/constants';
import ColourUtil from './colour-util';

interface ThemeButtonProps {
    theme: Theme;
    size?: IconButtonProps['size'];
    onClick?: () => void;
}

export default function ThemeButton(props: ThemeButtonProps) {
    const { theme, size = 'md', onClick } = props;
    const { t } = useTranslation();

    return (
        <IconButton
            aria-label={t('color')}
            color={theme[3]}
            bg={theme[2]}
            size={size}
            _hover={{ bg: ColourUtil.fade(theme[2], 0.7) }}
            icon={<MdCircle />}
            onClick={onClick}
        />
    );
}
