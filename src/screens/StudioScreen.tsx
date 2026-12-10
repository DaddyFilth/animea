import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore, shotsForProject } from '../lib/store';
import { getStyle } from '../lib/presets';
import { activeTakeOf } from '../lib/store';
import CineFrame from '../components/CineFrame';
import ProjectCard from '../components/ProjectCard';
import ShotCard from '../components/ShotCard';
import { EmptyState, SectionLabel } from '../components/SectionLabel';
import { IconName } from '../components/Button';
import { colors, fonts, radius, shadow, space } from '../lib/theme';
import { formatRuntime } from '../lib/utils';
export default function StudioScreen() {
  const insets = useSafeAreaInsets();
  const { state, refresh } = useStore();
  const [refreshing, setRefreshing] = useState(false);

  const projects = useMemo(
    () => [...state.projects].sort((a, b) => b.updatedAt - a.updatedAt),
    [state.projects],
  );

  const recentShots = useMemo(
    () => [...state.shots].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6),
    [state.shots],
  );

  const hero = projects[0];
  const heroShots = hero ? shotsForProject(state, hero.id) : [];
  const heroRuntime = heroShots.reduce((acc, s) => acc + s.duration, 0);

  const goCreate = useCallback((mode: 'text' | 'image') => {
    router.navigate({ pathname: '/create', params: { mode } });
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setTimeout(() => setRefreshing(false), 500);
  }, [refresh]);

  return (
    <View style={styles.screen}>
      <FlatList
        numColumns={2}
        data={recentShots}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.gold}
            colors={[colors.gold]}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
              <View style={styles.brandRow}>
                <View style={styles.logoMark}>
                  <Ionicons name="aperture" size={17} color="#1A1105" />
                </View>
                <Text style={styles.brand}>CINEFORGE</Text>
              </View>
              <Pressable style={styles.avatar}>
                <Text style={styles.avatarText}>AV</Text>
              </Pressable>
            </View>

            <Text style={styles.headline}>
              Direct entire films{'\n'}
              <Text style={styles.headlineItalic}>with a sentence.</Text>
            </Text>
            <Text style={styles.subline}>
              Text-to-video, image-to-video and image-prompted scenes — storyboarding, takes and
              colour grade in one studio.
            </Text>

            <Pressable
              onPress={() => router.push('/adapt')}
              style={({ pressed }) => [styles.adaptBanner, pressed && { opacity: 0.9 }]}
            >
              <View style={styles.adaptIcon}>
                <Ionicons name="swap-horizontal" size={17} color="#1A1105" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.adaptTitle}>Anime → Live Action</Text>
                <Text style={styles.adaptSub}>
                  Name a season and episode. AI casts, adapts and dubs it in English.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.gold} />
            </Pressable>

            {hero ? (
              <Pressable
                onPress={() => router.push({ pathname: '/project/[projectId]', params: { projectId: hero.id } })}
                style={({ pressed }) => [styles.hero, pressed && { opacity: 0.94 }]}
              >
                <CineFrame
                  fill
                  seed={`${hero.coverSeed}-hero`}
                  stylePreset={getStyle(hero.styleId)}
                  aspect="16:9"
                />
                <View style={styles.heroScrim} />
                <View style={styles.heroContent}>
                  <Text style={styles.heroKicker}>NOW DIRECTING</Text>
                  <Text style={styles.heroTitle}>{hero.title}</Text>
                  <Text style={styles.heroLogline} numberOfLines={2}>
                    {hero.logline}
                  </Text>
                  <View style={styles.heroFooter}>
                    <Text style={styles.heroMeta}>
                      {heroShots.length} scenes • {formatRuntime(heroRuntime)} • {hero.aspect}
                    </Text>
                    <View style={styles.heroBtn}>
                      <Text style={styles.heroBtnText}>Continue</Text>
                      <Ionicons name="arrow-forward" size={12} color="#1A1105" />
                    </View>
                  </View>
                </View>
              </Pressable>
            ) : null}

            <View style={styles.quickRow}>
              <QuickAction
                icon="document-text-outline"
                title="Text to Film"
                sub="Write a scene"
                onPress={() => goCreate('text')}
              />
              <QuickAction
                icon="image-outline"
                title="Image to Film"
                sub="Animate a still"
                onPress={() => goCreate('image')}
              />
            </View>

            <SectionLabel
              title="Your productions"
              action="Storyboards"
              onAction={() => router.navigate('/library')}
            />
            <FlatList
              horizontal
              data={projects}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hList}
              renderItem={({ item }) => (
                <ProjectCard
                  project={item}
                  stylePreset={getStyle(item.styleId)}
                  shotCount={shotsForProject(state, item.id).length}
                  runtime={shotsForProject(state, item.id).reduce((acc, s) => acc + s.duration, 0)}
                  onPress={() => router.push({ pathname: '/project/[projectId]', params: { projectId: item.id } })}
                />
              )}
            />

            <SectionLabel
              title="Recent renders"
              action="Open library"
              onAction={() => router.navigate('/library')}
            />
          </View>
        }
        renderItem={({ item }) => (
          <ShotCard
            shot={item}
            stylePreset={getStyle(item.styleId)}
            onPress={() => router.push({ pathname: '/shot/[shotId]', params: { shotId: item.id } })}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="film-outline"
            title="No scenes yet"
            message="Your first text-to-video scene will land here."
            actionLabel="Create a scene"
            onAction={() => goCreate('text')}
          />
        }
      />
    </View>
  );
}

function QuickAction({
  icon,
  title,
  sub,
  onPress,
}: {
  icon: IconName;
  title: string;
  sub: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.quickCard, pressed && styles.quickPressed]}
    >
      <View style={styles.quickIcon}>
        <Ionicons name={icon} size={19} color={colors.gold} />
      </View>
      <Text style={styles.quickTitle}>{title}</Text>
      <Text style={styles.quickSub}>{sub}</Text>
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
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingBottom: 6,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoMark: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  brand: {
    fontFamily: fonts.bold,
    fontSize: 13,
    letterSpacing: 4,
    color: colors.text,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
    letterSpacing: 0.5,
  },
  headline: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 40,
    color: colors.text,
    paddingHorizontal: space.lg,
    marginTop: space.lg,
    letterSpacing: -0.3,
  },
  headlineItalic: {
    fontFamily: fonts.displayItalic,
    color: colors.gold,
  },
  subline: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.textDim,
    paddingHorizontal: space.lg,
    marginTop: 10,
    marginBottom: space.xl,
  },
  adaptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: space.lg,
    marginTop: space.xl,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(233,180,76,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.32)',
  },
  adaptIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  adaptTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: colors.text,
  },
  adaptSub: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 15,
    color: colors.textDim,
    marginTop: 2,
  },
  hero: {
    marginHorizontal: space.lg,
    height: 218,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
    justifyContent: 'flex-end',
    ...shadow.card,
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(5,4,6,0.42)',
  },
  heroContent: {
    padding: 16,
  },
  heroKicker: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 2.6,
    color: colors.gold,
    marginBottom: 6,
  },
  heroTitle: {
    fontFamily: fonts.display,
    fontSize: 27,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  heroLogline: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(247,243,234,0.82)',
    maxWidth: 290,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  heroMeta: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    letterSpacing: 0.3,
    color: 'rgba(247,243,234,0.66)',
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gold,
    borderRadius: radius.pill,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  heroBtnText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: '#1A1105',
    marginRight: 5,
  },
  quickRow: {
    flexDirection: 'row',
    paddingHorizontal: space.lg,
    marginTop: space.lg,
    gap: 12,
  },
  quickCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 14,
  },
  quickPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(233,180,76,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  quickTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: colors.text,
    marginBottom: 3,
  },
  quickSub: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    color: colors.textFaint,
  },
  hList: {
    paddingHorizontal: space.lg,
    paddingBottom: 4,
  },
  gridRow: {
    paddingHorizontal: space.lg,
    gap: 12,
  },
});
