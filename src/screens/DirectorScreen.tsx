import React, { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../lib/store';
import { STYLE_PRESETS } from '../lib/presets';
import Button from '../components/Button';
import { colors, fonts, radius, space } from '../lib/theme';
import { formatRuntime } from '../lib/utils';

export default function DirectorScreen() {
  const insets = useSafeAreaInsets();
  const { state, setSettings, resetStudio } = useStore();
  const { settings } = state;

  const stats = useMemo(() => {
    const runtime = state.shots.reduce((acc, s) => acc + s.duration, 0);
    const favorites = state.shots.filter((s) => s.takes.some((t) => t.favorite)).length;
    const takes = state.shots.reduce((acc, s) => acc + s.takes.length, 0);
    return {
      projects: state.projects.length,
      shots: state.shots.length,
      takes,
      favorites,
      runtime,
    };
  }, [state]);

  const styleUsage = useMemo(() => {
    return STYLE_PRESETS.map((preset) => ({
      preset,
      count: state.shots.filter((s) => s.styleId === preset.id).length,
    })).sort((a, b) => b.count - a.count);
  }, [state.shots]);

  const maxUsage = Math.max(1, ...styleUsage.map((s) => s.count));
  const topStyle = styleUsage[0];

  const onReset = () => {
    Alert.alert(
      'Reset the studio?',
      'All productions and scenes will be replaced with the demo storyboard. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset studio', style: 'destructive', onPress: () => resetStudio() },
      ],
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View>
          <Text style={styles.kicker}>DIRECTOR</Text>
          <Text style={styles.title}>Studio Deck</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>AV</Text>
        </View>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.profileTop}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarLargeText}>AV</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.directorName}>Alex Vega</Text>
            <Text style={styles.directorRole}>Writer • Director • Editor</Text>
          </View>
          <View style={styles.levelBadge}>
            <Text style={styles.levelText}>STUDIO</Text>
          </View>
        </View>
        <Text style={styles.quote}>
          “Every film starts as a sentence. The rest is light, patience and a good lens.”
        </Text>
      </View>

      <View style={styles.statsGrid}>
        <StatCard label="Productions" value={String(stats.projects)} />
        <StatCard label="Scenes" value={String(stats.shots)} />
        <StatCard label="Screen time" value={formatRuntime(stats.runtime)} />
        <StatCard label="Favourites" value={String(stats.favorites)} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>STYLE DNA</Text>
        <Text style={styles.sectionHint}>
          Your studio leans {topStyle.preset.name.toLowerCase()} — {stats.takes} takes across{' '}
          {STYLE_PRESETS.length} looks.
        </Text>
        <View style={{ marginTop: 12 }}>
          {styleUsage.slice(0, 5).map((row) => (
            <View key={row.preset.id} style={styles.dnaRow}>
              <Text style={styles.dnaName} numberOfLines={1}>
                {row.preset.name}
              </Text>
              <View style={styles.dnaTrack}>
                <View
                  style={[styles.dnaFill, { width: `${(row.count / maxUsage) * 100}%` }]}
                />
              </View>
              <Text style={styles.dnaCount}>{row.count}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>PLAYBACK</Text>
        <ToggleRow
          icon="play-circle-outline"
          title="Autoplay previews"
          subtitle="Start scenes as soon as they open"
          value={settings.autoplay}
          onChange={(v) => setSettings({ autoplay: v })}
        />
        <ToggleRow
          icon="contrast-outline"
          title="Film grain"
          subtitle="Add texture to every frame"
          value={settings.grain}
          onChange={(v) => setSettings({ grain: v })}
        />
        <ToggleRow
          icon="crop-outline"
          title="Letterbox bars"
          subtitle="Frame previews in 2.39:1 cinema black"
          value={settings.letterbox}
          onChange={(v) => setSettings({ letterbox: v })}
        />
        <ToggleRow
          icon="walk-outline"
          title="Reduce motion"
          subtitle="Disable camera drift in previews"
          value={settings.reduceMotion}
          onChange={(v) => setSettings({ reduceMotion: v })}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>STUDIO</Text>
        <View style={styles.rowCard}>
          <View style={styles.rowIcon}>
            <Ionicons name="server-outline" size={16} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Render engine</Text>
            <Text style={styles.rowSub}>CineForge local model • 4K • 24 fps</Text>
          </View>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Ready</Text>
        </View>

        <View style={styles.rowCard}>
          <View style={styles.rowIcon}>
            <Ionicons name="hardware-chip-outline" size={16} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Storage</Text>
            <Text style={styles.rowSub}>
              {stats.shots} scenes • {stats.takes} takes on device
            </Text>
          </View>
        </View>

        <Button
          title="Reset studio"
          icon="refresh-outline"
          variant="danger"
          onPress={onReset}
          style={{ marginTop: 14 }}
        />
      </View>

      <Text style={styles.footer}>CINEFORGE • BUILD 1.0.0 • MADE FOR DIRECTORS</Text>
    </ScrollView>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label.toUpperCase()}</Text>
    </View>
  );
}

function ToggleRow({
  icon,
  title,
  subtitle,
  value,
  onChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleIcon}>
        <Ionicons name={icon} size={16} color={colors.textDim} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleTitle}>{title}</Text>
        <Text style={styles.toggleSub}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.surface3, true: 'rgba(233,180,76,0.55)' }}
        thumbColor={value ? colors.gold : '#8A8794'}
        ios_backgroundColor={colors.surface3}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingBottom: 4,
  },
  kicker: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 2.8,
    color: colors.gold,
    marginBottom: 4,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.text,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface3,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.gold,
  },
  profileCard: {
    marginHorizontal: space.lg,
    marginTop: 16,
    padding: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarLarge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(233,180,76,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarLargeText: {
    fontFamily: fonts.displayBold,
    fontSize: 18,
    color: colors.gold,
  },
  directorName: {
    fontFamily: fonts.displayBold,
    fontSize: 19,
    color: colors.text,
  },
  directorRole: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textFaint,
    marginTop: 2,
  },
  levelBadge: {
    backgroundColor: 'rgba(233,180,76,0.12)',
    borderRadius: radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  levelText: {
    fontFamily: fonts.bold,
    fontSize: 8,
    letterSpacing: 1.4,
    color: colors.gold,
  },
  quote: {
    fontFamily: fonts.displayItalic,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textDim,
    marginTop: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    marginHorizontal: space.lg,
    marginTop: 14,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: fonts.displayBold,
    fontSize: 18,
    color: colors.text,
  },
  statLabel: {
    fontFamily: fonts.bold,
    fontSize: 7,
    letterSpacing: 1.2,
    color: colors.textFaint,
    marginTop: 4,
  },
  section: {
    marginTop: 26,
    paddingHorizontal: space.lg,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 9.5,
    letterSpacing: 2.4,
    color: colors.textFaint,
    marginBottom: 6,
  },
  sectionHint: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.textFaint,
  },
  dnaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  dnaName: {
    width: 92,
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textDim,
  },
  dnaTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surface3,
    overflow: 'hidden',
  },
  dnaFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.gold,
  },
  dnaCount: {
    width: 22,
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 10,
    color: colors.textFaint,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 12,
    marginBottom: 8,
  },
  toggleIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  toggleTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.text,
  },
  toggleSub: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    color: colors.textFaint,
    marginTop: 2,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 13,
    marginBottom: 8,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(233,180,76,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  rowTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.text,
  },
  rowSub: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    color: colors.textFaint,
    marginTop: 2,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
    marginRight: 5,
  },
  statusText: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    color: colors.success,
  },
  footer: {
    fontFamily: fonts.bold,
    fontSize: 8,
    letterSpacing: 2,
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: 28,
  },
});
