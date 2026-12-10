import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../lib/store';
import { getStyle, STYLE_PRESETS } from '../lib/presets';
import ShotCard from '../components/ShotCard';
import Chip from '../components/Chip';
import { EmptyState } from '../components/SectionLabel';
import { colors, fonts, radius, space } from '../lib/theme';
import { formatRuntime } from '../lib/utils';
const FILTERS = [
  { id: 'all', label: 'All scenes' },
  { id: 'favorites', label: 'Favourites' },
  ...STYLE_PRESETS.map((s) => ({ id: s.id, label: s.name })),
];

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const shots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...state.shots]
      .filter((s) => {
        if (filter === 'favorites' && !s.takes.some((t) => t.favorite)) return false;
        if (filter !== 'all' && filter !== 'favorites' && s.styleId !== filter) return false;
        if (q && !`${s.prompt} ${s.enhancedPrompt} ${s.camera}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [state.shots, query, filter]);

  const runtime = shots.reduce((acc, s) => acc + s.duration, 0);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View>
          <Text style={styles.kicker}>ARCHIVE</Text>
          <Text style={styles.title}>Library</Text>
        </View>
        <View style={styles.countPill}>
          <Text style={styles.countText}>
            {shots.length} {shots.length === 1 ? 'scene' : 'scenes'}
          </Text>
          <Text style={styles.countSub}>{formatRuntime(runtime)}</Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={16} color={colors.textFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search prompts, cameras, styles"
          placeholderTextColor={colors.textFaint}
          style={styles.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {query ? (
          <Ionicons
            name="close-circle"
            size={16}
            color={colors.textFaint}
            onPress={() => setQuery('')}
          />
        ) : null}
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => (
            <Chip
              key={f.id}
              label={f.label}
              selected={filter === f.id}
              compact
              onPress={() => setFilter(f.id)}
            />
          ))}
        </ScrollView>
      </View>

      <FlatList
        numColumns={2}
        data={shots}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={{ paddingBottom: 28 }}
        renderItem={({ item }) => (
          <ShotCard
            shot={item}
            stylePreset={getStyle(item.styleId)}
            onPress={() => router.push({ pathname: '/shot/[shotId]', params: { shotId: item.id } })}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="images-outline"
            title="Nothing matches"
            message={
              query
                ? `No scenes mention “${query}”. Try another search or clear the filter.`
                : 'Scenes you render will be archived here.'
            }
            actionLabel="Clear filters"
            onAction={() => {
              setQuery('');
              setFilter('all');
            }}
          />
        }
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
  countPill: {
    alignItems: 'flex-end',
    paddingBottom: 6,
  },
  countText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.text,
  },
  countSub: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textFaint,
    marginTop: 2,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: space.lg,
    marginTop: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 13.5,
    height: 44,
  },
  filterRow: {
    paddingHorizontal: space.lg,
    paddingTop: 12,
    paddingBottom: 2,
  },
  gridRow: {
    paddingHorizontal: space.lg,
    gap: 12,
    paddingTop: 6,
  },
});
