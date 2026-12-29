import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { MAX_PLAYERS } from '@shared/constants';
import { TILE_SETS, TILE_SET_IDS, isTileSetId, type TileSetId } from '@shared/tileSets';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { makeStyles, useTheme } from '@/context/ThemeContext';
import { alpha } from '@/theme';
import { FlagIcon } from './FlagIcon';
import { Logo } from './Logo';
import { ProBanner } from './ProBanner';


export function PlayerSetup({ onOpenPro }: { onOpenPro?: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useGame();
  const { isPro, settings, updateSettings } = usePro();
  const { t, language } = useLanguage();
  const [name, setName] = useState('');
  // Until the player picks one, default to the edition matching the interface language
  const [chosen, setChosen] = useState<TileSetId | null>(null);
  const tileSet: TileSetId = chosen ?? state.tileSet ?? (isTileSetId(language) ? language : 'en');

  const players = state.players;
  const full = players.length >= MAX_PLAYERS;
  const savedPlayers = settings.savedPlayers || [];
  const availableSaved = savedPlayers.filter((n) => !players.some((p) => p.name === n));
  const canAdd = !!name.trim() && !full;

  const addPlayer = () => {
    const trimmed = name.trim();
    if (!trimmed || full) return;
    dispatch({ type: 'ADD_PLAYER', name: trimmed });
    setName('');
    // Auto-save new names to Pro settings
    if (isPro && !savedPlayers.includes(trimmed)) {
      void updateSettings({ savedPlayers: [...savedPlayers, trimmed] });
    }
  };

  const move = (from: number, to: number) => dispatch({ type: 'REORDER_PLAYERS', fromIndex: from, toIndex: to });

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 8 + insets.bottom }]} keyboardShouldPersistTaps="handled">
      <View style={styles.logo}>
        <Logo width={200} />
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>{t.playerSetup.addPlayer}</Text>

        {isPro && availableSaved.length > 0 && !full && (
          <View style={styles.block}>
            <Text style={styles.hint}>{t.playerSetup.savedPlayers}</Text>
            <View style={styles.wrap}>
              {availableSaved.map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  style={styles.savedChip}
                  onPress={() => dispatch({ type: 'ADD_PLAYER', name: n })}
                >
                  <Ionicons name="add" size={12} color={theme.colors.primary} />
                  <Text style={styles.savedChipText}>{n}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={styles.block}>
          <View style={styles.addRow}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t.playerSetup.enterName}
              placeholderTextColor={theme.colors.accent}
              maxLength={20}
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={addPlayer}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !canAdd }}
              disabled={!canAdd}
              onPress={addPlayer}
              style={[styles.addBtn, !canAdd && styles.disabled]}
            >
              <Text style={styles.addBtnText}>{t.common.add}</Text>
            </Pressable>
          </View>
          <Text style={styles.count}>
            {players.length}/{MAX_PLAYERS} {t.playerSetup.title.toLowerCase()}
          </Text>
        </View>

        {players.length > 0 && (
          <View style={[styles.block, { gap: 8 }]}>
            <Text style={styles.hint}>
              {t.playerSetup.turnOrder}:
            </Text>
            {players.map((p, i) => (
              <View key={p.id} style={[styles.playerRow, i === 0 && styles.playerFirst]}>
                <View style={styles.playerLeft}>
                  <View style={[styles.badge, i === 0 && styles.badgeFirst]}>
                    <Text style={[styles.badgeText, i === 0 && { color: theme.colors.onPrimary }]}>{i + 1}</Text>
                  </View>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {p.name}
                    {i === 0 && <Text style={styles.goesFirst}> {t.playerSetup.goesFirst}</Text>}
                  </Text>
                </View>
                <View style={styles.playerRight}>
                  {players.length > 1 && (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Move ${p.name} up`}
                        disabled={i === 0}
                        onPress={() => move(i, i - 1)}
                        style={[styles.iconBtn, i === 0 && styles.dim]}
                        hitSlop={4}
                      >
                        <Ionicons name="chevron-up" size={20} color={theme.colors.primary} />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Move ${p.name} down`}
                        disabled={i === players.length - 1}
                        onPress={() => move(i, i + 1)}
                        style={[styles.iconBtn, i === players.length - 1 && styles.dim]}
                        hitSlop={4}
                      >
                        <Ionicons name="chevron-down" size={20} color={theme.colors.primary} />
                      </Pressable>
                    </>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${p.name}`}
                    onPress={() => dispatch({ type: 'REMOVE_PLAYER', playerId: p.id })}
                    style={styles.iconBtn}
                    hitSlop={4}
                  >
                    <Ionicons name="close" size={22} color={theme.colors.primary} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.block}>
          <Text style={styles.label}>{t.playerSetup.tileSet}</Text>
          <View style={[styles.wrap, { marginTop: 6 }]} accessibilityRole="radiogroup">
            {TILE_SET_IDS.map((id) => {
              const active = tileSet === id;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="radio"
                  accessibilityLabel={TILE_SETS[id].nativeName}
                  accessibilityState={{ checked: active }}
                  onPress={() => setChosen(id)}
                  style={[styles.editionChip, active && styles.editionChipActive]}
                >
                  <FlagIcon code={id} />
                  <Text style={[styles.editionText, active && { color: theme.colors.onPrimary }]}>
                    {TILE_SETS[id].nativeName}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.hint, { marginTop: 6 }]}>
            {tileSet === 'es' ? t.playerSetup.spanishDigraphNote : t.playerSetup.tileSetHint}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={players.length < 1}
          onPress={() => dispatch({ type: 'START_GAME', tileSet })}
          style={[styles.startBtn, players.length < 1 && styles.disabled]}
        >
          <Text style={styles.startText}>
            {players.length < 1 ? t.playerSetup.minPlayers : t.playerSetup.startGame}
          </Text>
        </Pressable>

        {!isPro && onOpenPro && <ProBanner onPress={onOpenPro} />}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((theme) => ({
  scroll: { padding: 16, paddingBottom: 8 },
  logo: { alignItems: 'center', marginBottom: 8 },
  card: { backgroundColor: theme.colors.background, borderRadius: 8, padding: 20, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  heading: { fontFamily: theme.fontFamily.bold, fontSize: 20, color: theme.colors.primary, textAlign: 'center', marginBottom: 16 },
  block: { marginBottom: 16 },
  hint: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.6) },
  label: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  savedChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.colors.surface, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, marginTop: 8 },
  savedChipText: { fontFamily: theme.fontFamily.medium, fontSize: 14, color: theme.colors.primary },
  addRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: theme.colors.white, color: theme.colors.primary, fontFamily: theme.fontFamily.regular, fontSize: 16 },
  addBtn: { backgroundColor: theme.colors.primary, borderRadius: 6, paddingHorizontal: 16, justifyContent: 'center' },
  addBtnText: { fontFamily: theme.fontFamily.medium, fontSize: 16, color: theme.colors.onPrimary },
  disabled: { opacity: 0.4 },
  count: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: theme.colors.primary, opacity: 0.7, marginTop: 8 },
  playerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 6, backgroundColor: theme.colors.surface },
  playerFirst: { backgroundColor: alpha(theme.colors.primary, 0.1), borderWidth: 1, borderColor: alpha(theme.colors.primary, 0.3) },
  playerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  playerRight: { flexDirection: 'row', alignItems: 'center' },
  badge: { width: 24, height: 24, borderRadius: 12, backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center' },
  badgeFirst: { backgroundColor: theme.colors.primary },
  badgeText: { fontFamily: theme.fontFamily.bold, fontSize: 12, color: theme.colors.primary },
  playerName: { flexShrink: 1, fontFamily: theme.fontFamily.medium, fontSize: 16, color: theme.colors.primary },
  goesFirst: { fontFamily: theme.fontFamily.regular, fontSize: 12, color: alpha(theme.colors.primary, 0.6) },
  iconBtn: { padding: 6 },
  dim: { opacity: 0.3 },
  editionChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.white },
  editionChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  editionText: { fontFamily: theme.fontFamily.regular, fontSize: 14, color: theme.colors.primary },
  startBtn: { backgroundColor: theme.colors.primary, borderRadius: 6, paddingVertical: 14, alignItems: 'center' },
  startText: { fontFamily: theme.fontFamily.bold, fontSize: 16, color: theme.colors.onPrimary },
}));
