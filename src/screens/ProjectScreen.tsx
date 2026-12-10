import React, { useMemo } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore, shotsForProject, activeTakeOf } from '../lib/store';
import { getStyle } from '../lib/presets';
import CineFrame from '../components/CineFrame';
import { EmptyState, SectionLabel } from '../components/SectionLabel';
import Button from '../components/Button';
import { colors, fonts, radius, shadow, space } from '../lib/theme';
import { formatRuntime, pad2, timeAgo } from '../lib/utils';
export default function ProjectScreen() {
  const { projectId } = useLocalSearchParams<{ projectId?: string }>();
  const insets = useSafeAreaInsets();
  const { state, deleteProject, deleteShot } = useStore();
  const project = state.projects.find((p) => p.id === projectId);
  const shots = useMemo(
    () => (projectId ? shotsForProject(state, projectId) : []),
    [state, projectId],
  );
  const stylePreset = getStyle(project?.styleId ?? 'scifi');
  const runtime = shots.reduce((acc, s) => acc + s.duration, 0);

  if (!project) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 20 }]}>
        <EmptyState
          icon="film-outline"
          title="Production not found"
          message="This storyboard was removed from the studio."
          actionLabel="Back to studio"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const confirmDelete = () => {
    Alert.alert(
      'Delete production?',
      `“${project.title}” and its ${shots.length} scenes will be removed from the studio.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteProject(project.id);
            router.back();
          },
        },
      ],
    );
  };

  const confirmDeleteShot = (shotId: string) => {
    Alert.alert('Remove scene?', 'This scene and all of its takes will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteShot(shotId) },
    ]);
  };

  const exportBoard = () => {
    Alert.alert(
      'Storyboard exported',
      `${project.title} — ${shots.length} scenes, ${formatRuntime(runtime)} total runtime. A PDF storyboard has been queued.`,
      [{ text: 'Done' }],
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={shots}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View>
            <View style={styles.cover}>
              <CineFrame
                fill
                seed={`${project.coverSeed}-board`}
                stylePreset={stylePreset}
                aspect={project.aspect}
                dim={0.12}
              />
              <View style={[styles.coverTop, { paddingTop: insets.top + 10 }]}>
                <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={10}>
                  <Ionicons name="chevron-back" size={19} color={colors.text} />
                </Pressable>
                <View style={{ flex: 1 }} />
                <Pressable onPress={exportBoard} style={styles.iconBtn} hitSlop={10}>
                  <Ionicons name="share-outline" size={17} color={colors.text} />
                </Pressable>
                <Pressable onPress={confirmDelete} style={[styles.iconBtn, { marginLeft: 8 }]} hitSlop={10}>
                  <Ionicons name="trash-outline" size={17} color={colors.text} />
                </Pressable>
              </View>
              <View style={styles.coverBottom}>
                <Text style={styles.genre}>{project.genre.toUpperCase()}</Text>
                <Text style={styles.title}>{project.title}</Text>
                <Text style={styles.logline} numberOfLines={2}>
                  {project.logline}
                </Text>
                <Text style={styles.updated}>Updated {timeAgo(project.updatedAt)}</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <StatTile label="Scenes" value={String(shots.length)} />
              <StatTile label="Runtime" value={formatRuntime(runtime)} />
              <StatTile label="Look" value={stylePreset.name} />
              <StatTile label="Format" value={project.aspect} />
            </View>

            {shots.some((s) => s.status === 'rendering') ? (
              <Pressable
                onPress={() => router.push({ pathname: '/episode/[projectId]', params: { projectId: project.id } })}
                style={styles.renderBanner}
              >
                <ActivityIndicator size="small" color={colors.gold} />
                <Text style={styles.renderBannerText}>
                  Rendering episode · {shots.filter((s) => s.status === 'complete').length}/
                  {shots.length} scenes
                </Text>
                <Ionicons name="chevron-forward" size={14} color={colors.gold} />
              </Pressable>
            ) : null}

            {project.adaptation ? (
              <View style={styles.adaptBlock}>
                <Text style={styles.adaptLabel}>
                  {project.adaptation.mode === 'Dub only' ? 'ENGLISH VOICE CAST' : 'LIVE-ACTION CAST'}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {project.adaptation.cast.map((member) => (
                    <View key={member.actor} style={styles.castCard}>
                      <View style={styles.castAvatar}>
                        <Text style={styles.castInitials}>
                          {member.actor
                            .split(' ')
                            .map((w) => w[0])
                            .join('')
                            .slice(0, 2)}
                        </Text>
                      </View>
                      <Text style={styles.castActor} numberOfLines={1}>
                        {member.actor}
                      </Text>
                      <Text style={styles.castRole} numberOfLines={1}>
                        {member.role}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
                {project.adaptation.dubbing.length > 0 ? (
                  <View style={styles.dubRow}>
                    <Ionicons name="mic" size={13} color={colors.gold} />
                    <Text style={styles.dubText} numberOfLines={2}>
                      {project.adaptation.mode === 'Dub only' ? 'Japanese audio dubbed to English' : 'English dub'} · {project.adaptation.dubbing[0].voice}: “
                      {project.adaptation.dubbing[0].line}”
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.sectionHead}>
              <SectionLabel
                title="Scene list"
                action="Add scene"
                onAction={() =>
                  router.navigate({ pathname: '/create', params: { projectId: project.id } })
                }
              />
            </View>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 110 }}
        renderItem={({ item }) => {
          const take = activeTakeOf(item);
          const itemStyle = getStyle(item.styleId);
          const favorite = item.takes.some((t) => t.favorite);
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/shot/[shotId]', params: { shotId: item.id } })}
              onLongPress={() => confirmDeleteShot(item.id)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.rowThumb}>
                <CineFrame
                  fill
                  seed={take.seed}
                  stylePreset={itemStyle}
                  aspect={item.aspect}
                  radius={radius.sm}
                />
                {item.status === 'rendering' ? (
                  <View style={styles.rowRender}>
                    <Text style={styles.rowRenderText}>RENDER</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.rowBody}>
                <View style={styles.rowHead}>
                  <Text style={styles.sceneLabel}>SCENE {pad2(item.sceneNumber)}</Text>
                  {favorite ? (
                    <Ionicons name="heart" size={11} color={colors.ember} />
                  ) : null}
                </View>
                <Text style={styles.rowPrompt} numberOfLines={2}>
                  {item.prompt}
                </Text>
                <View style={styles.rowMeta}>
                  <Text style={styles.metaText}>{item.duration}s</Text>
                  <Text style={styles.metaDot}>•</Text>
                  <Text style={styles.metaText}>{item.takes.length} takes</Text>
                  <Text style={styles.metaDot}>•</Text>
                  <Text style={styles.metaText} numberOfLines={1}>
                    {item.camera}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={15} color={colors.textFaint} />
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="videocam-outline"
            title="No scenes yet"
            message="Write your first scene and the studio will storyboard, light and render it."
            actionLabel="Create a scene"
            onAction={() =>
              router.navigate({ pathname: '/create', params: { projectId: project.id } })
            }
          />
        }
      />

      <Pressable
        onPress={() =>
          router.navigate({ pathname: '/create', params: { projectId: project.id } })
        }
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}
      >
        <Ionicons name="add" size={26} color="#1A1105" />
      </Pressable>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button
          title="Export storyboard"
          icon="download-outline"
          variant="secondary"
          onPress={exportBoard}
        />
      </View>
    </View>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statLabel}>{label.toUpperCase()}</Text>
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  cover: {
    height: 258,
    backgroundColor: colors.surface2,
    justifyContent: 'flex-end',
  },
  coverTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    paddingHorizontal: space.lg,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBottom: {
    padding: 16,
    paddingBottom: 18,
  },
  genre: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 2.4,
    color: colors.gold,
    marginBottom: 6,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: '#FFFFFF',
    marginBottom: 5,
  },
  logline: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: 'rgba(247,243,234,0.78)',
    maxWidth: 320,
  },
  updated: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: 'rgba(247,243,234,0.5)',
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: space.lg,
    marginTop: 14,
    gap: 8,
  },
  statTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  statLabel: {
    fontFamily: fonts.bold,
    fontSize: 7.5,
    letterSpacing: 1.4,
    color: colors.textFaint,
    marginBottom: 4,
  },
  statValue: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    color: colors.text,
  },
  renderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: space.lg,
    marginTop: 14,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: 'rgba(233,180,76,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.32)',
  },
  renderBannerText: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    color: colors.text,
    marginLeft: 8,
  },
  adaptBlock: { marginTop: 18, paddingLeft: space.lg },
  adaptLabel: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 2.2,
    color: colors.textFaint,
    marginBottom: 8,
  },
  castCard: {
    width: 104,
    marginRight: 10,
    padding: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    alignItems: 'center',
  },
  castAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(233,180,76,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  castInitials: { fontFamily: fonts.displayBold, fontSize: 13, color: colors.gold },
  castActor: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.text },
  castRole: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, marginTop: 2 },
  dubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginRight: space.lg,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.24)',
  },
  dubText: { fontFamily: fonts.body, fontSize: 10.5, lineHeight: 15, color: colors.textDim, marginLeft: 6, flex: 1 },
  sectionHead: {
    paddingHorizontal: space.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: space.lg,
    padding: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    marginBottom: 10,
  },
  rowThumb: {
    width: 92,
    height: 62,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
  },
  rowRender: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  rowRenderText: {
    fontFamily: fonts.bold,
    fontSize: 8,
    letterSpacing: 1.2,
    color: colors.ember,
  },
  rowBody: {
    flex: 1,
    marginLeft: 12,
    marginRight: 6,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sceneLabel: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.8,
    color: colors.gold,
  },
  rowPrompt: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: colors.text,
  },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  metaText: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: colors.textFaint,
  },
  metaDot: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textFaint,
    marginHorizontal: 4,
  },
  fab: {
    position: 'absolute',
    right: space.lg,
    bottom: 96,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    paddingTop: 10,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
});
