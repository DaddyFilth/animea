import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore, shotsForProject, activeTakeOf } from '../lib/store';
import { getStyle } from '../lib/presets';
import { Shot } from '../lib/types';
import { makeId } from '../lib/random';
import CineFrame from '../components/CineFrame';
import Player from '../components/Player';
import { IconName } from '../components/Button';
import { colors, fonts, radius, space } from '../lib/theme';
import { pad2 } from '../lib/utils';
const RATIO: Record<Shot['aspect'], number> = {
  '16:9': 16 / 9,
  '2.39:1': 2.39,
  '9:16': 9 / 16,
  '1:1': 1,
};

export default function ShotScreen() {
  const { shotId } = useLocalSearchParams<{ shotId?: string }>();
  const insets = useSafeAreaInsets();
  const { width: sw, height: sh } = useWindowDimensions();
  const { state, addShot, deleteShot, setActiveTake, toggleFavorite } = useStore();

  const shot = state.shots.find((s) => s.id === shotId);
  const stylePreset = getStyle(shot?.styleId ?? 'scifi');
  const [expanded, setExpanded] = useState(false);

  const playerHeight = useMemo(() => {
    const ratio = shot ? RATIO[shot.aspect] : 16 / 9;
    const maxH = sh * 0.42;
    let height = sw / ratio;
    if (height > maxH) height = maxH;
    return Math.round(height);
  }, [shot, sw, sh]);

  if (!shot) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 20 }]}>
        <Pressable onPress={() => router.back()} style={styles.backStandalone}>
          <Ionicons name="chevron-back" size={19} color={colors.text} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.missing}>This scene is no longer in the studio.</Text>
      </View>
    );
  }

  const activeTake = activeTakeOf(shot);
  const projectShots = shotsForProject(state, shot.projectId);

  const onDuplicate = () => {
    const nextScene = projectShots.reduce((max, s) => Math.max(max, s.sceneNumber), 0) + 1;
    const takes = shot.takes.map((t) => ({
      ...t,
      id: makeId('take'),
      seed: `${t.seed}::dupe`,
      favorite: false,
    }));
    const copy: Shot = {
      ...shot,
      id: makeId('shot'),
      sceneNumber: nextScene,
      status: 'complete',
      createdAt: Date.now(),
      takes,
      activeTakeId: takes[0]?.id ?? '',
    };
    addShot(copy);
    Alert.alert('Scene duplicated', `Scene ${pad2(nextScene)} was added to the storyboard.`);
  };

  const onDelete = () => {
    Alert.alert('Delete scene?', 'All takes for this scene will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteShot(shot.id);
          router.back();
        },
      },
    ]);
  };

  const onExport = () => {
    Alert.alert(
      'Export started',
      `${activeTake.label} is being rendered out as a 4K ProRes master with the ${stylePreset.name} grade.`,
      [{ text: 'Got it' }],
    );
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={19} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerKicker}>SCENE {pad2(shot.sceneNumber)}</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {projectShots.length > 0 ? 'Storyboard shot' : 'Scene'}
          </Text>
        </View>
        <Pressable
          onPress={() => toggleFavorite(shot.id, activeTake.id)}
          style={styles.iconBtn}
          hitSlop={10}
        >
          <Ionicons
            name={activeTake.favorite ? 'heart' : 'heart-outline'}
            size={18}
            color={activeTake.favorite ? colors.ember : colors.text}
          />
        </Pressable>
      </View>

      <Player
        shot={shot}
        stylePreset={stylePreset}
        autoplay={state.settings.autoplay}
        letterbox={state.settings.letterbox}
        grain={state.settings.grain}
        reduceMotion={state.settings.reduceMotion}
        height={playerHeight}
        radiusValue={0}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.label}>PROMPT</Text>
          <Text style={styles.prompt}>{shot.prompt}</Text>

          <Pressable onPress={() => setExpanded((v) => !v)} style={styles.expander}>
            <View style={styles.expanderHead}>
              <Ionicons name="sparkles" size={13} color={colors.gold} />
              <Text style={styles.expanderTitle}>AI expansion</Text>
              <View style={{ flex: 1 }} />
              <Ionicons
                name={expanded ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={colors.textFaint}
              />
            </View>
            <Text style={styles.expanderBody} numberOfLines={expanded ? undefined : 2}>
              {shot.enhancedPrompt}
            </Text>
          </Pressable>

          {shot.researchNote ? (
            <View style={styles.researchCard}>
              <Ionicons name="globe-outline" size={13} color={colors.gold} />
              <Text style={styles.researchText}>{shot.researchNote}</Text>
            </View>
          ) : null}

          <View style={styles.metaGrid}>
            <MetaTile icon="color-palette-outline" label="Style" value={stylePreset.name} />
            <MetaTile icon="videocam-outline" label="Camera" value={shot.camera} />
            <MetaTile icon="crop-outline" label="Aspect" value={shot.aspect} />
            <MetaTile icon="time-outline" label="Duration" value={`${shot.duration} seconds`} />
          </View>

          <View style={styles.takesHeader}>
            <Text style={styles.label}>TAKES</Text>
            <Text style={styles.takesCount}>{shot.takes.length} generated</Text>
          </View>
          <FlatList
            horizontal
            data={shot.takes}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingRight: 8 }}
            renderItem={({ item }) => {
              const selected = item.id === shot.activeTakeId;
              return (
                <Pressable
                  onPress={() => setActiveTake(shot.id, item.id)}
                  style={[styles.takeCard, selected && styles.takeSelected]}
                >
                  <View style={styles.takeThumb}>
                    <CineFrame
                      fill
                      seed={item.seed}
                      stylePreset={stylePreset}
                      aspect={shot.aspect}
                      imageUri={shot.imageUri}
                      radius={radius.sm}
                    />
                    <Pressable
                      style={styles.takeHeart}
                      onPress={() => toggleFavorite(shot.id, item.id)}
                      hitSlop={8}
                    >
                      <Ionicons
                        name={item.favorite ? 'heart' : 'heart-outline'}
                        size={12}
                        color={item.favorite ? colors.ember : '#FFFFFF'}
                      />
                    </Pressable>
                  </View>
                  <Text style={[styles.takeLabel, selected && { color: colors.gold }]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            }}
          />

          {shot.references.length > 0 ? (
            <View style={{ marginTop: 22 }}>
              <Text style={styles.label}>REFERENCE IMAGES</Text>
              <View style={styles.refRow}>
                {shot.references.map((uri, i) => (
                  <View key={`${uri}-${i}`} style={styles.refThumb}>
                    <Image source={{ uri }} style={styles.refImage} />
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.actionRow}>
            <ActionButton
              icon={activeTake.favorite ? 'heart' : 'heart-outline'}
              label="Favourite"
              active={activeTake.favorite}
              onPress={() => toggleFavorite(shot.id, activeTake.id)}
            />
            <ActionButton icon="copy-outline" label="Duplicate" onPress={onDuplicate} />
            <ActionButton icon="download-outline" label="Export" onPress={onExport} />
            <ActionButton icon="trash-outline" label="Delete" danger onPress={onDelete} />
          </View>

          <Text style={styles.footnote}>
            Rendered locally with the CineForge engine • {stylePreset.name} preset • 4K master
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function MetaTile({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.metaTile}>
      <Ionicons name={icon} size={15} color={colors.gold} />
      <Text style={styles.metaLabel}>{label.toUpperCase()}</Text>
      <Text style={styles.metaValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  active = false,
  danger = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={styles.actionBtn}>
      <View
        style={[
          styles.actionIcon,
          active && { backgroundColor: 'rgba(233,180,76,0.14)', borderColor: 'rgba(233,180,76,0.35)' },
          danger && { backgroundColor: 'rgba(217,99,79,0.1)', borderColor: 'rgba(217,99,79,0.3)' },
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={danger ? colors.danger : active ? colors.gold : colors.text}
        />
      </View>
      <Text style={[styles.actionLabel, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingBottom: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerKicker: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 2.2,
    color: colors.gold,
  },
  headerTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 16,
    color: colors.text,
    marginTop: 1,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backStandalone: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    marginBottom: 16,
  },
  backText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.text,
    marginLeft: 6,
  },
  missing: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textDim,
    textAlign: 'center',
    paddingHorizontal: space.lg,
  },
  content: {
    paddingHorizontal: space.lg,
    paddingTop: 18,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 2.2,
    color: colors.textFaint,
    marginBottom: 8,
  },
  prompt: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  expander: {
    marginTop: 14,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  expanderHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expanderTitle: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    color: colors.textDim,
    marginLeft: 6,
  },
  expanderBody: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textFaint,
    marginTop: 8,
  },
  researchCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 14,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.26)',
  },
  researchText: {
    flex: 1,
    marginLeft: 8,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textDim,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 20,
    gap: 10,
  },
  metaTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 12,
  },
  metaLabel: {
    fontFamily: fonts.bold,
    fontSize: 7.5,
    letterSpacing: 1.4,
    color: colors.textFaint,
    marginTop: 8,
    marginBottom: 3,
  },
  metaValue: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.text,
  },
  takesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  takesCount: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    color: colors.textFaint,
  },
  takeCard: {
    alignSelf: 'flex-start',
    width: 92,
    marginRight: 10,
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.surface,
  },
  takeSelected: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(233,180,76,0.08)',
  },
  takeThumb: {
    width: '100%',
    height: 54,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
  },
  takeHeart: {
    position: 'absolute',
    right: 4,
    top: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  takeLabel: {
    fontFamily: fonts.semibold,
    fontSize: 9.5,
    color: colors.textDim,
    marginTop: 6,
    marginBottom: 2,
    textAlign: 'center',
  },
  refRow: {
    flexDirection: 'row',
    gap: 10,
  },
  refThumb: {
    width: 74,
    height: 74,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
  },
  refImage: {
    width: '100%',
    height: '100%',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 28,
    paddingHorizontal: 6,
  },
  actionBtn: {
    alignItems: 'center',
    flex: 1,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.textDim,
    marginTop: 7,
  },
  footnote: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: 26,
    lineHeight: 15,
  },
});
