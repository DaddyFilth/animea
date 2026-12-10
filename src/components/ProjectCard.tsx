import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import CineFrame from './CineFrame';
import { Project } from '../lib/types';
import { StylePreset } from '../lib/presets';
import { colors, fonts, radius, shadow } from '../lib/theme';
import { formatRuntime, timeAgo } from '../lib/utils';

interface ProjectCardProps {
  project: Project;
  stylePreset: StylePreset;
  shotCount: number;
  runtime: number;
  onPress: () => void;
  width?: number;
}

export default function ProjectCard({
  project,
  stylePreset,
  shotCount,
  runtime,
  onPress,
  width = 236,
}: ProjectCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 },
      ]}
    >
      <View style={styles.cover}>
        <CineFrame fill seed={project.coverSeed} stylePreset={stylePreset} aspect="16:9" scrim={false} />
        <View style={styles.genreBadge}>
          <Text style={styles.genreText}>{project.genre.toUpperCase()}</Text>
        </View>
        <View style={styles.bottom}>
          <Text style={styles.title} numberOfLines={1}>
            {project.title}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="videocam-outline" size={11} color={colors.textDim} />
            <Text style={styles.meta}>
              {shotCount} {shotCount === 1 ? 'scene' : 'scenes'}
            </Text>
            <Text style={styles.metaDot}>•</Text>
            <Text style={styles.meta}>{formatRuntime(runtime)}</Text>
          </View>
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.updated}>Updated {timeAgo(project.updatedAt)}</Text>
        <Ionicons name="chevron-forward" size={13} color={colors.textFaint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    overflow: 'hidden',
    marginRight: 14,
    ...shadow.soft,
  },
  cover: {
    width: '100%',
    aspectRatio: 16 / 10,
    backgroundColor: colors.surface2,
    justifyContent: 'flex-end',
  },
  genreBadge: {
    position: 'absolute',
    left: 10,
    top: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  genreText: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.4,
    color: colors.gold,
  },
  bottom: {
    padding: 12,
  },
  title: {
    fontFamily: fonts.displayBold,
    fontSize: 18,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  meta: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.textDim,
    marginLeft: 4,
  },
  metaDot: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    color: colors.textFaint,
    marginHorizontal: 5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  updated: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    color: colors.textFaint,
  },
});
