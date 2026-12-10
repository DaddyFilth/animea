import React, { useMemo } from 'react';
import { StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient as ExpoGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { StylePreset } from '../lib/presets';
import { AspectRatio, Motif } from '../lib/types';
import { hashString } from '../lib/random';
import { colors, fonts } from '../lib/theme';

const GRAIN = require('../../assets/images/grain.png');

/**
 * Photorealistic scene plates. Every frame is a real photograph, selected
 * deterministically from the prompt seed and graded to the chosen look.
 */
const PHOTO_POOLS: Record<Motif, number[]> = {
  orbit: [
    require('../../assets/images/photos/orbit-1.jpg'),
    require('../../assets/images/photos/orbit-2.jpg'),
    require('../../assets/images/photos/orbit-3.jpg'),
    require('../../assets/images/photos/orbit-4.jpg'),
  ],
  city: [
    require('../../assets/images/photos/city-1.jpg'),
    require('../../assets/images/photos/city-2.jpg'),
    require('../../assets/images/photos/city-3.jpg'),
    require('../../assets/images/photos/city-4.jpg'),
  ],
  dunes: [
    require('../../assets/images/photos/dunes-1.jpg'),
    require('../../assets/images/photos/dunes-2.jpg'),
    require('../../assets/images/photos/dunes-3.jpg'),
    require('../../assets/images/photos/dunes-4.jpg'),
  ],
  forest: [
    require('../../assets/images/photos/forest-1.jpg'),
    require('../../assets/images/photos/forest-2.jpg'),
    require('../../assets/images/photos/forest-3.jpg'),
    require('../../assets/images/photos/forest-4.jpg'),
  ],
  ocean: [
    require('../../assets/images/photos/ocean-1.jpg'),
    require('../../assets/images/photos/ocean-2.jpg'),
    require('../../assets/images/photos/ocean-3.jpg'),
    require('../../assets/images/photos/ocean-4.jpg'),
  ],
  ridges: [
    require('../../assets/images/photos/ridges-1.jpg'),
    require('../../assets/images/photos/ridges-2.jpg'),
    require('../../assets/images/photos/ridges-3.jpg'),
    require('../../assets/images/photos/ridges-4.jpg'),
  ],
};

function dims(aspect: AspectRatio) {
  switch (aspect) {
    case '2.39:1':
      return { w: 400, h: 167 };
    case '9:16':
      return { w: 400, h: 711 };
    case '1:1':
      return { w: 400, h: 400 };
    default:
      return { w: 400, h: 225 };
  }
}

function rgba(hex: string, alpha: number) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface CineFrameProps {
  seed: string;
  stylePreset: StylePreset;
  aspect?: AspectRatio;
  motif?: Motif;
  imageUri?: string | null;
  title?: string;
  kicker?: string;
  grain?: boolean;
  letterbox?: boolean;
  fill?: boolean;
  scrim?: boolean;
  dim?: number;
  radius?: number;
  style?: ViewStyle | ViewStyle[];
  children?: React.ReactNode;
}

export default function CineFrame({
  seed,
  stylePreset,
  aspect = '16:9',
  motif,
  imageUri,
  title,
  kicker,
  grain = true,
  letterbox = false,
  fill = false,
  scrim = true,
  dim = 0,
  radius = 0,
  style,
  children,
}: CineFrameProps) {
  const { w, h } = dims(aspect);
  const instanceId = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = useMemo(
    () => `cf${instanceId}${hashString(seed + stylePreset.id).toString(36)}`,
    [instanceId, seed, stylePreset.id],
  );

  const pal = stylePreset.palette;
  const resolvedMotif = motif ?? stylePreset.motif;
  const photo = useMemo(() => {
    const pool = PHOTO_POOLS[resolvedMotif] ?? PHOTO_POOLS.orbit;
    return pool[hashString(seed + resolvedMotif) % pool.length];
  }, [seed, resolvedMotif]);

  const rootStyle: StyleProp<ViewStyle> = [
    styles.root,
    fill ? styles.fill : { aspectRatio: w / h },
    radius ? ({ borderRadius: radius, overflow: 'hidden' as const } as ViewStyle) : null,
    style,
  ];

  return (
    <View style={rootStyle}>
      <Image
        source={imageUri ? { uri: imageUri } : photo}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={220}
      />

      {/* Cinematic colour grade: cool top, deep shadow base, warm glow wash. */}
      <ExpoGradient
        colors={[rgba(pal.skyTop, 0.5), 'rgba(0,0,0,0)', rgba(pal.ink, scrim ? 0.82 : 0.35)]}
        locations={[0, 0.46, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View
        style={[StyleSheet.absoluteFill, { backgroundColor: pal.glow, opacity: 0.08 }]}
        pointerEvents="none"
      />
      <View
        style={[StyleSheet.absoluteFill, { backgroundColor: pal.skyBottom, opacity: 0.07 }]}
        pointerEvents="none"
      />

      {/* Anamorphic flare */}
      <ExpoGradient
        colors={['rgba(255,255,255,0)', rgba(pal.glow, 0.55), 'rgba(255,255,255,0)']}
        locations={[0, 0.5, 1]}
        style={[styles.flare, { top: '44%' }]}
        pointerEvents="none"
      />

      {/* Vignette */}
      <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id={`${id}-vig`} cx="50%" cy="46%" r="72%">
            <Stop offset="0.42" stopColor="#000000" stopOpacity="0" />
            <Stop offset="1" stopColor={pal.ink} stopOpacity="0.72" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={w} height={h} fill={`url(#${id}-vig)`} />
      </Svg>

      {dim > 0 ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: pal.ink, opacity: dim }]} pointerEvents="none" />
      ) : null}

      {grain ? (
        <Image
          source={GRAIN}
          style={[StyleSheet.absoluteFill, { opacity: 0.3 * stylePreset.grain + 0.08 }]}
          contentFit="fill"
          pointerEvents="none"
        />
      ) : null}

      {letterbox ? (
        <>
          <View style={[styles.bar, { top: 0 }]} pointerEvents="none" />
          <View style={[styles.bar, { bottom: 0 }]} pointerEvents="none" />
        </>
      ) : null}

      {(title || kicker) && (
        <View style={styles.titleWrap} pointerEvents="none">
          {kicker ? <Text style={styles.kicker}>{kicker.toUpperCase()}</Text> : null}
          {title ? (
            <Text style={[styles.title, { fontSize: Math.max(15, Math.min(28, w * 0.062)) }]} numberOfLines={2}>
              {title}
            </Text>
          ) : null}
        </View>
      )}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    aspectRatio: undefined,
  },
  flare: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1.5,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: '7%',
    backgroundColor: '#000000',
  },
  titleWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
  },
  kicker: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    letterSpacing: 3,
    color: colors.gold,
    marginBottom: 4,
    opacity: 0.95,
  },
  title: {
    fontFamily: fonts.display,
    color: colors.white,
    lineHeight: 30,
    letterSpacing: 0.2,
  },
});
