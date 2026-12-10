import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore, activeTakeOf } from '../lib/store';
import { getStyle } from '../lib/presets';
import { RENDER_STAGES } from '../lib/generate';
import { Shot } from '../lib/types';
import CineFrame from '../components/CineFrame';
import Player from '../components/Player';
import Button from '../components/Button';
import { colors, fonts, radius, space } from '../lib/theme';
import { pad2 } from '../lib/utils';
const RATIO: Record<Shot['aspect'], number> = {
  '16:9': 16 / 9,
  '2.39:1': 2.39,
  '9:16': 9 / 16,
  '1:1': 1,
};

export default function RenderScreen() {
  const { shotId } = useLocalSearchParams<{ shotId?: string }>();
  const insets = useSafeAreaInsets();
  const { width: sw, height: sh } = useWindowDimensions();
  const { state, updateShot, appendTake, setActiveTake, toggleFavorite } = useStore();

  const shot = state.shots.find((s) => s.id === shotId);
  const stylePreset = getStyle(shot?.styleId ?? 'scifi');

  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);
  const stageRef = useRef(0);

  const scan = useSharedValue(0);
  const frameHeight = useSharedValue(180);

  useEffect(() => {
    scan.value = withRepeat(
      withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [scan]);

  const scanStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scan.value * frameHeight.value }],
  }));

  useEffect(() => {
    if (!shotId) return;
    stageRef.current = 0;
    setStage(0);
    setProgress(0);
    setLogs([]);
    setDone(false);
    const total = 8400;
    const start = Date.now();
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / total);
      setProgress(p);
      const idx = Math.min(RENDER_STAGES.length - 1, Math.floor(p * RENDER_STAGES.length));
      if (idx !== stageRef.current) {
        stageRef.current = idx;
        setStage(idx);
        setLogs((prev) => [...prev, RENDER_STAGES[idx].log]);
      }
      if (p >= 1) {
        setDone(true);
        updateShot(shotId, { status: 'complete' });
        return;
      }
      timer = setTimeout(tick, 70);
    };

    timer = setTimeout(tick, 70);
    return () => clearTimeout(timer);
  }, [shotId, run, updateShot]);

  const frameBox = useMemo(() => {
    const ratio = shot ? RATIO[shot.aspect] : 16 / 9;
    const maxW = sw - 32;
    const maxH = sh * (done ? 0.46 : 0.4);
    let width = maxW;
    let height = width / ratio;
    if (height > maxH) {
      height = maxH;
      width = height * ratio;
    }
    return { width, height };
  }, [shot, sw, sh, done]);

  if (!shot) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.missingTitle}>This scene is no longer in the studio.</Text>
        <Button
          title="Back to studio"
          onPress={() => router.back()}
          style={{ marginTop: 16, marginHorizontal: space.lg }}
        />
      </View>
    );
  }

  const activeTake = activeTakeOf(shot);

  const openStoryboard = () => {
    router.replace({ pathname: '/project/[projectId]', params: { projectId: shot.projectId } });
  };

  const onDownload = () => {
    Alert.alert(
      'Export started',
      `${pad2(shot.sceneNumber)} • ${activeTake.label} is being packaged as a 4K ProRes master and will appear in your downloads.`,
      [{ text: 'Got it' }],
    );
  };

  const onAddTake = () => {
    appendTake(shot.id);
  };

  const onRegenerate = () => {
    updateShot(shot.id, { status: 'rendering' });
    setRun((r) => r + 1);
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn} hitSlop={10}>
          <Ionicons name="close" size={20} color={colors.text} />
        </Pressable>
        <View style={styles.topCenter}>
          <Text style={styles.topTitle}>{done ? 'SCENE READY' : 'RENDERING'}</Text>
          <Text style={styles.topSub}>
            Scene {pad2(shot.sceneNumber)} • {stylePreset.name}
          </Text>
        </View>
        <View style={styles.topRight}>
          <Text style={styles.topMeta}>4K • 24 FPS</Text>
        </View>
      </View>

      {!done ? (
        <View style={styles.renderBody}>
          <View
            style={[styles.frameWrap, { width: frameBox.width, height: frameBox.height }]}
            onLayout={(e) => {
              frameHeight.value = e.nativeEvent.layout.height;
            }}
          >
            <CineFrame
              fill
              seed={activeTake.seed}
              stylePreset={stylePreset}
              aspect={shot.aspect}
              imageUri={shot.imageUri}
              radius={radius.lg}
              scrim={false}
            />
            <Animated.View
              style={[styles.scanLine, scanStyle]}
              pointerEvents="none"
            />
            <View style={styles.frameBadge} pointerEvents="none">
              <Text style={styles.percent}>{Math.round(progress * 100)}%</Text>
            </View>
          </View>

          <View style={styles.stages}>
            {RENDER_STAGES.map((s, i) => (
              <View key={s.key} style={styles.stageRow}>
                <View
                  style={[
                    styles.stageDot,
                    i < stage && styles.stageDotDone,
                    i === stage && styles.stageDotActive,
                  ]}
                >
                  {i < stage ? (
                    <Ionicons name="checkmark" size={9} color="#1A1105" />
                  ) : (
                    <Text style={[styles.stageNum, i === stage && { color: '#1A1105' }]}>
                      {i + 1}
                    </Text>
                  )}
                </View>
                <Text style={[styles.stageLabel, i === stage && styles.stageLabelActive]}>
                  {s.label}
                </Text>
                {i === stage ? <ActivityIndicator size="small" color={colors.gold} /> : null}
              </View>
            ))}
          </View>

          <View style={styles.logBox}>
            <Ionicons name="terminal-outline" size={13} color={colors.textFaint} />
            <Text style={styles.logText} numberOfLines={2}>
              {logs.length ? logs[logs.length - 1] : 'Preparing render queue…'}
            </Text>
          </View>

          <View style={styles.progressWrap}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>

          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Text style={styles.cancelText}>Cancel render</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.doneBody}>
          <View style={styles.readyRow}>
            <View style={styles.readyCheck}>
              <Ionicons name="checkmark" size={16} color="#1A1105" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.readyTitle}>Scene {pad2(shot.sceneNumber)} is ready</Text>
              <Text style={styles.readySub} numberOfLines={1}>
                {shot.prompt}
              </Text>
            </View>
          </View>

          <Player
            shot={shot}
            stylePreset={stylePreset}
            autoplay
            letterbox={state.settings.letterbox}
            grain={state.settings.grain}
            reduceMotion={state.settings.reduceMotion}
            height={frameBox.height}
          />

          <View style={styles.takesHeader}>
            <Text style={styles.takesTitle}>TAKES</Text>
            <Text style={styles.takesHint}>Tap a take to preview</Text>
          </View>
          <FlatList
            horizontal
            data={shot.takes}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.takeList}
            renderItem={({ item }) => {
              const selected = item.id === shot.activeTakeId;
              return (
                <Pressable
                  onPress={() => setActiveTake(shot.id, item.id)}
                  style={[styles.takeCard, selected && styles.takeCardSelected]}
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
                        size={13}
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

          <View style={styles.actionsRow}>
            <Button
              title="Open storyboard"
              icon="albums-outline"
              onPress={openStoryboard}
              style={{ flex: 1 }}
            />
            <Button
              title="Add take"
              icon="add"
              variant="secondary"
              onPress={onAddTake}
              style={{ flex: 1 }}
            />
          </View>

          <View style={styles.secondaryRow}>
            <Pressable onPress={onRegenerate} style={styles.secondaryBtn}>
              <Ionicons name="refresh-outline" size={14} color={colors.textDim} />
              <Text style={styles.secondaryText}>Regenerate</Text>
            </Pressable>
            <Pressable onPress={onDownload} style={styles.secondaryBtn}>
              <Ionicons name="download-outline" size={14} color={colors.textDim} />
              <Text style={styles.secondaryText}>Export</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingBottom: 8,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    flex: 1,
    alignItems: 'center',
  },
  topTitle: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 2.6,
    color: colors.text,
  },
  topSub: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textFaint,
    marginTop: 2,
  },
  topRight: {
    minWidth: 38,
    alignItems: 'flex-end',
  },
  topMeta: {
    fontFamily: fonts.semibold,
    fontSize: 8.5,
    letterSpacing: 1,
    color: colors.textFaint,
  },
  renderBody: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingTop: 10,
  },
  frameWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 2,
    backgroundColor: colors.gold,
    opacity: 0.75,
  },
  frameBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  percent: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.gold,
    fontVariant: ['tabular-nums'],
  },
  stages: {
    width: '100%',
    marginTop: 20,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
  },
  stageDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stageDotDone: {
    backgroundColor: 'rgba(111,191,139,0.18)',
    borderColor: 'rgba(111,191,139,0.4)',
  },
  stageDotActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  stageNum: {
    fontFamily: fonts.bold,
    fontSize: 9,
    color: colors.textFaint,
  },
  stageLabel: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textFaint,
  },
  stageLabelActive: {
    color: colors.text,
    fontFamily: fonts.semibold,
  },
  logBox: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 16,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  logText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textDim,
    marginLeft: 8,
    flex: 1,
  },
  progressWrap: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surface3,
    marginTop: 14,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: colors.gold,
  },
  cancelText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textFaint,
    marginTop: 18,
    textDecorationLine: 'underline',
  },
  missingTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 20,
    color: colors.text,
    textAlign: 'center',
    paddingHorizontal: space.lg,
  },
  doneBody: {
    flex: 1,
    paddingHorizontal: space.lg,
    paddingTop: 6,
  },
  readyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  readyCheck: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  readyTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 18,
    color: colors.text,
  },
  readySub: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textFaint,
    marginTop: 2,
  },
  takesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 8,
  },
  takesTitle: {
    fontFamily: fonts.bold,
    fontSize: 9.5,
    letterSpacing: 2.2,
    color: colors.textFaint,
  },
  takesHint: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textFaint,
  },
  takeList: {
    paddingRight: 6,
  },
  takeCard: {
    alignSelf: 'flex-start',
    width: 96,
    marginRight: 10,
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.surface,
  },
  takeCardSelected: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(233,180,76,0.08)',
  },
  takeThumb: {
    width: '100%',
    height: 58,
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
    fontSize: 10,
    color: colors.textDim,
    marginTop: 6,
    marginBottom: 2,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  secondaryRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 26,
    marginTop: 14,
    paddingBottom: 20,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.textDim,
    marginLeft: 5,
  },
});
