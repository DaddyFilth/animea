import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import CineFrame from './CineFrame';
import { Shot } from '../lib/types';
import { StylePreset } from '../lib/presets';
import { activeTakeOf } from '../lib/store';
import { colors, fonts, radius, shadow } from '../lib/theme';
import { pad2 } from '../lib/utils';

interface ShotCardProps {
  shot: Shot;
  stylePreset: StylePreset;
  onPress: () => void;
}

export default function ShotCard({ shot, stylePreset, onPress }: ShotCardProps) {
  const take = activeTakeOf(shot);
  const favorite = shot.takes.some((t) => t.favorite);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cover}>
        <CineFrame fill seed={take.seed} stylePreset={stylePreset} aspect={shot.aspect} />
        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>{shot.duration}s</Text>
        </View>
        {shot.status === 'rendering' ? (
          <View style={styles.renderBadge}>
            <Ionicons name="ellipse" size={6} color={colors.ember} />
            <Text style={styles.renderText}>RENDERING</Text>
          </View>
        ) : null}
        {favorite ? (
          <View style={styles.heart}>
            <Ionicons name="heart" size={11} color="#FFFFFF" />
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text style={styles.scene}>SCENE {pad2(shot.sceneNumber)}</Text>
        <Text style={styles.prompt} numberOfLines={2}>
          {shot.prompt}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.meta} numberOfLines={1}>
            {stylePreset.name}
          </Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.meta}>{shot.takes.length} takes</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    overflow: 'hidden',
    marginBottom: 12,
    ...shadow.soft,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  cover: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.surface2,
  },
  durationBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  durationText: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  renderBadge: {
    position: 'absolute',
    left: 8,
    top: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  renderText: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.1,
    color: colors.ember,
    marginLeft: 4,
  },
  heart: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  body: {
    padding: 10,
  },
  scene: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    letterSpacing: 1.8,
    color: colors.gold,
    marginBottom: 5,
  },
  prompt: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.text,
    height: 34,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  meta: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.textFaint,
  },
  metaDot: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    color: colors.textFaint,
    marginHorizontal: 5,
  },
});
