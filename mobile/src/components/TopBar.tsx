import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles } from '@/context/ThemeContext';
import { MenuButton } from './MenuButton';

/** Fixed row with the menu button, shown before a game starts. During a game it's in GamePanel. */
export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 8, paddingRight: 12 + insets.right }]}>
      <MenuButton onPress={onOpenMenu} />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  bar: { flexDirection: 'row', justifyContent: 'flex-end', paddingBottom: 8, backgroundColor: theme.colors.background },
}));
