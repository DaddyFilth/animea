import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore, shotsForProject, activeTakeOf } from '../lib/store';
import { getStyle } from '../lib/presets';
import CineFrame from '../components/CineFrame';
import Button from '../components/Button';
import { colors, fonts, radius, space } from '../lib/theme';
import { pad2 } from '../lib/utils';
const SCENE_SECONDS = 2400;

export default function EpisodeScreen() {
  const { projectId } = useLocalSearchParams<{ projectId?: string }>();
  const insets = useSafeAreaInsets();
  const { state, updateShot } = useStore();

  const project = state.projects.find((p) => p.id === projectId);
  const shots = useMemo(
    () => (projectId ? shotsForProject(state, projectId) : []),
    [state, projectId],
  );
  const stylePreset = getStyle(project?.styleId ?? 'analog');

  const [sceneProgress, setSceneProgress] = useState(0);
  const doneCount = shots.filter((s) => s.status === 'complete').length;
  const allDone = shots.length > 0 && doneCount === shots.length;
  const current = shots.find((s) => s.status === 'rendering');
  const currentIndex = current ? shots.findIndex((s) => s.id === current.id) : -1;

  const queueKey = shots.map((s) => `${s.id}:${s.status}`).join('|');

  useEffect(() => {
    if (!current) return;
    setSceneProgress(0);
    const start = Date.now();
    const timer = setInterval(() => {
      const p = (Date.now() - start) / SCENE_SECONDS;
      setSceneProgress(Math.min(1, p));
      if (p >= 1) {
        clearInterval(timer);
        updateShot(current.id, { status: 'complete' });
      }
    }, 60);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueKey]);

  const onOpenStoryboard = useCallback(() => {
    if (projectId) router.replace({ pathname: '/project/[projectId]', params: { projectId } });
  }, [projectId]);

  if (!project) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.missing}>This episode is no longer in the studio.</Text>
        <Button
          title="Back to studio"
          onPress={() => router.back()}
          style={{ marginTop: 16, marginHorizontal: space.lg }}
        />
      </View>
    );
  }

  const overall = shots.length ? Math.min(1, (doneCount + sceneProgress) / shots.length) : 0;
  const adaptation = project.adaptation;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={19} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>
            {allDone ? 'EPISODE COMPLETE' : 'EPISODE RENDER'}
          </Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {project.title}
          </Text>
        </View>
        <View style={styles.counterBadge}>
          <Text style={styles.counterText}>
            {doneCount}/{shots.length}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
          <View style={styles.hero}>
            <CineFrame
              fill
              seed={`${project.coverSeed}-episode`}
              stylePreset={stylePreset}
              aspect="16:9"
              radius={radius.lg}
              kicker={adaptation ? `Season ${adaptation.season} · Episode ${adaptation.episode}` : undefined}
              title={adaptation?.episodeTitle ?? project.title}
            />
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>
                {allDone ? 'COMPLETE' : 'RENDERING'}
              </Text>
            </View>
          </View>

          <View style={styles.progressCard}>
            <View style={styles.progressHead}>
              <Text style={styles.progressTitle}>
                {allDone ? 'Episode complete' : `Rendering scene ${pad2(currentIndex + 1)}`}
              </Text>
              <Text style={styles.progressPct}>{Math.round(overall * 100)}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${overall * 100}%` }]} />
            </View>
            <Text style={styles.progressHint}>
              {allDone
                ? `${shots.length} scenes generated · ${shots.reduce((a, s) => a + s.duration, 0)}s of screen time`
                : 'Each scene is generated in order until the episode is finished.'}
            </Text>
          </View>

          <Text style={styles.sectionLabel}>SCENES</Text>
          {shots.map((shot, index) => {
            const take = activeTakeOf(shot);
            const isCurrent = shot.status === 'rendering';
            const isDone = shot.status === 'complete';
            return (
              <View key={shot.id} style={[styles.sceneRow, isCurrent && styles.sceneRowActive]}>
                <View style={styles.sceneThumb}>
                  <CineFrame
                    fill
                    seed={take.seed}
                    stylePreset={getStyle(shot.styleId)}
                    aspect="16:9"
                    radius={radius.sm}
                  />
                  {isCurrent ? (
                    <View style={styles.thumbOverlay}>
                      <ActivityIndicator size="small" color={colors.gold} />
                    </View>
                  ) : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sceneTitle}>Scene {pad2(index + 1)}</Text>
                  <Text style={styles.scenePrompt} numberOfLines={2}>
                    {shot.prompt}
                  </Text>
                  {isCurrent ? (
                    <View style={styles.miniTrack}>
                      <View style={[styles.miniFill, { width: `${sceneProgress * 100}%` }]} />
                    </View>
                  ) : (
                    <Text style={[styles.sceneMeta, isDone && { color: colors.success }]}>
                      {isDone ? 'Generated' : 'Queued'}
                    </Text>
                  )}
                </View>
                <View
                  style={[
                    styles.statusDot,
                    isDone && { backgroundColor: colors.success },
                    isCurrent && { backgroundColor: colors.gold },
                  ]}
                />
              </View>
            );
          })}

          {allDone ? (
            <View style={styles.completeCard}>
              <View style={styles.completeIcon}>
                <Ionicons name="checkmark-done" size={22} color="#1A1105" />
              </View>
              <Text style={styles.completeTitle}>That's a wrap</Text>
              <Text style={styles.completeText}>
                {adaptation
                  ? `${adaptation.series} season ${adaptation.season} episode ${adaptation.episode} is fully generated — ${shots.length} scenes, ${adaptation.language.toLowerCase()}.`
                  : 'Every scene in this episode has been generated.'}
              </Text>
              <Button
                title="Open storyboard"
                icon="albums-outline"
                onPress={onOpenStoryboard}
                style={{ marginTop: 14 }}
              />
              <Button
                title="Adapt another episode"
                icon="swap-horizontal"
                variant="secondary"
                onPress={() => router.push('/adapt')}
                style={{ marginTop: 10 }}
              />
            </View>
          ) : (
            <Text style={styles.footnote}>
              You can leave this screen — the queue keeps your place and resumes when you return.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingBottom: 6,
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
  kicker: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 2.4,
    color: colors.gold,
  },
  headerTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 17,
    color: colors.text,
    marginTop: 1,
  },
  counterBadge: {
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  counterText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  missing: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textDim,
    textAlign: 'center',
    paddingHorizontal: space.lg,
  },
  body: { paddingHorizontal: space.lg, paddingTop: 12 },
  hero: { position: 'relative', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden' },
  heroBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  heroBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.4,
    color: colors.gold,
  },
  progressCard: {
    marginTop: 16,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  progressHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  progressPct: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.gold,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surface3,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: colors.gold },
  progressHint: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.textFaint,
    marginTop: 8,
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 2.2,
    color: colors.textFaint,
    marginTop: 22,
    marginBottom: 8,
  },
  sceneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 10,
    marginBottom: 8,
  },
  sceneRowActive: { borderColor: 'rgba(233,180,76,0.45)' },
  sceneThumb: {
    width: 84,
    height: 56,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
    marginRight: 10,
  },
  thumbOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sceneTitle: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.8,
    color: colors.gold,
    marginBottom: 3,
  },
  scenePrompt: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, color: colors.text },
  miniTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.surface3,
    marginTop: 6,
    overflow: 'hidden',
  },
  miniFill: { height: '100%', borderRadius: 2, backgroundColor: colors.gold },
  sceneMeta: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    color: colors.textFaint,
    marginTop: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.line,
    marginLeft: 8,
  },
  completeCard: {
    marginTop: 20,
    padding: 18,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(111,191,139,0.35)',
    alignItems: 'center',
  },
  completeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  completeTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.text },
  completeText: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textDim,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  footnote: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: 14,
  },
});
