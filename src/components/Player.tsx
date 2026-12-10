import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import CineFrame from './CineFrame';
import { Shot } from '../lib/types';
import { StylePreset } from '../lib/presets';
import { activeTakeOf } from '../lib/store';
import { colors, fonts, radius } from '../lib/theme';
import { clamp } from '../lib/random';
import { formatClock } from '../lib/utils';

interface PlayerProps {
  shot: Shot;
  stylePreset: StylePreset;
  autoplay?: boolean;
  letterbox?: boolean;
  grain?: boolean;
  reduceMotion?: boolean;
  height?: number;
  radiusValue?: number;
}

const RATIO: Record<Shot['aspect'], number> = {
  '16:9': 16 / 9,
  '2.39:1': 2.39,
  '9:16': 9 / 16,
  '1:1': 1,
};

export default function Player({
  shot,
  stylePreset,
  autoplay = true,
  letterbox = true,
  grain = true,
  reduceMotion = false,
  height,
  radiusValue = radius.lg,
}: PlayerProps) {
  const take = activeTakeOf(shot);
  const duration = shot.duration;
  const [playing, setPlaying] = useState(autoplay);
  const [progress, setProgress] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  const progressRef = useRef(0);

  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const controls = useSharedValue(1);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    if (!playing) return;
    const startedAt = Date.now();
    const from = progressRef.current;
    const timer = setInterval(() => {
      const next = from + (Date.now() - startedAt) / (duration * 1000);
      if (next >= 1) {
        setProgress(1);
        setPlaying(false);
      } else {
        setProgress(next);
      }
    }, 50);
    return () => clearInterval(timer);
  }, [playing, duration]);

  useEffect(() => {
    const motion = reduceMotion ? 0 : 1;
    const config = { duration: 90, easing: Easing.linear };
    scale.value = withTiming(1 + progress * 0.1 * motion, config);
    translateX.value = withTiming((progress - 0.5) * 16 * motion, config);
    translateY.value = withTiming((0.5 - progress) * 10 * motion, config);
  }, [progress, reduceMotion, scale, translateX, translateY]);

  useEffect(() => {
    controls.value = withTiming(playing ? 0 : 1, { duration: 220 });
  }, [playing, controls]);

  const pause = useCallback(() => setPlaying(false), []);

  const seekTo = useCallback(
    (x: number) => {
      if (!trackWidth) return;
      const next = clamp(x / trackWidth, 0, 1);
      progressRef.current = next;
      setProgress(next);
    },
    [trackWidth],
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin((e) => {
          runOnJS(pause)();
          runOnJS(seekTo)(e.x);
        })
        .onUpdate((e) => {
          runOnJS(seekTo)(e.x);
        }),
    [pause, seekTo],
  );

  const frameStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

  const controlsStyle = useAnimatedStyle(() => ({ opacity: controls.value }));

  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p && progressRef.current >= 1) {
        progressRef.current = 0;
        setProgress(0);
      }
      return !p;
    });
  }, []);

  const replay = useCallback(() => {
    progressRef.current = 0;
    setProgress(0);
    setPlaying(true);
  }, []);

  const aspectStyle: ViewStyle = height
    ? { height, width: '100%' }
    : { width: '100%', aspectRatio: RATIO[shot.aspect] };

  return (
    <View style={[styles.wrap, aspectStyle, { borderRadius: radiusValue }]}>
      <Animated.View style={[StyleSheet.absoluteFill, frameStyle]}>
        <CineFrame
          fill
          seed={take.seed}
          stylePreset={stylePreset}
          aspect={shot.aspect}
          imageUri={shot.imageUri}
          letterbox={letterbox}
          grain={grain}
          scrim={false}
        />
      </Animated.View>

      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={toggle}
        accessibilityLabel={playing ? 'Pause preview' : 'Play preview'}
      />

      <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, controlsStyle]} pointerEvents="none">
        <View style={styles.topRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>4K • 24 FPS</Text>
          </View>
          {shot.status === 'rendering' ? (
            <View style={[styles.pill, styles.recPill]}>
              <View style={styles.recDot} />
              <Text style={styles.recText}>RENDERING</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.center}>
          <View style={styles.playBtn}>
            <Ionicons name={playing ? 'pause' : 'play'} size={26} color="#1A1105" />
          </View>
          {progress === 0 && !playing ? <Text style={styles.hint}>Tap to play</Text> : null}
        </View>

        <View style={styles.bottomControls}>
          <View style={styles.timeRow}>
            <Text style={styles.time}>{formatClock(progress * duration)}</Text>
            <Text style={styles.timeDim}>/ {formatClock(duration)}</Text>
            <View style={styles.spacer} />
            <Text style={styles.takeLabel}>{take.label.toUpperCase()}</Text>
          </View>

          <GestureDetector gesture={panGesture}>
            <View
              style={styles.track}
              onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              accessibilityRole="adjustable"
            >
              <View style={styles.trackFill} />
              <View style={[styles.trackProgress, { width: `${progress * 100}%` }]} />
              <View style={[styles.knob, { left: `${progress * 100}%` }]} />
            </View>
          </GestureDetector>

          <View style={styles.iconRow}>
            <Pressable onPress={replay} hitSlop={10}>
              <Ionicons name="play-back-outline" size={18} color={colors.text} />
            </Pressable>
            <Pressable onPress={toggle} hitSlop={10}>
              <Ionicons name={playing ? 'pause' : 'play'} size={18} color={colors.text} />
            </Pressable>
            <View style={styles.spacer} />
            <Ionicons name="volume-mute-outline" size={17} color={colors.textDim} />
            <Ionicons name="expand-outline" size={17} color={colors.textDim} style={{ marginLeft: 14 }} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  overlay: {
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
  },
  pill: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pillText: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.2,
    color: colors.textDim,
  },
  recPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  recDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.ember,
    marginRight: 5,
  },
  recText: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.2,
    color: colors.ember,
  },
  center: {
    alignItems: 'center',
  },
  playBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  hint: {
    marginTop: 10,
    fontFamily: fonts.medium,
    fontSize: 11,
    letterSpacing: 1.4,
    color: colors.textDim,
  },
  bottomControls: {
    padding: 12,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  time: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  timeDim: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textFaint,
    marginLeft: 4,
  },
  takeLabel: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 1.4,
    color: colors.textDim,
  },
  spacer: {
    flex: 1,
  },
  track: {
    height: 18,
    justifyContent: 'center',
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  trackProgress: {
    position: 'absolute',
    left: 0,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.gold,
  },
  knob: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    marginLeft: -5,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
});
