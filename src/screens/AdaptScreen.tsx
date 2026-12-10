import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../lib/store';
import { buildShot } from '../lib/generate';
import { buildAdaptation } from '../lib/adapt';
import { researchTopic } from '../lib/research';
import { getStyle, STYLE_PRESETS } from '../lib/presets';
import { AdaptationMeta } from '../lib/types';
import CineFrame from '../components/CineFrame';
import Button from '../components/Button';
import Chip from '../components/Chip';
import { colors, fonts, radius, space } from '../lib/theme';
const SERIES_IDEAS = ['Attack on Titan', 'Demon Slayer', 'Jujutsu Kaisen', 'One Piece'];
const LOOKS = [
  { id: 'analog', label: 'Prestige TV' },
  { id: 'noir', label: 'Neo-Noir' },
  { id: 'golden', label: 'Golden Hour' },
  { id: 'scifi', label: 'Anamorphic' },
];

export default function AdaptScreen() {
  const insets = useSafeAreaInsets();
  const { createProject, addShot } = useStore();

  const [series, setSeries] = useState('');
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [mode, setMode] = useState<'Dub only' | 'Live action'>('Dub only');
  const [language, setLanguage] = useState<'English dub' | 'Subtitled'>('English dub');
  const [lookId, setLookId] = useState('analog');
  const [adapting, setAdapting] = useState(false);
  const [stage, setStage] = useState('');
  const [result, setResult] = useState<AdaptationMeta | null>(null);
  const [rendering, setRendering] = useState(false);

  const look = getStyle(lookId);

  const canAdapt = series.trim().length > 1 && season > 0 && episode > 0;

  const onAdapt = useCallback(async () => {
    if (!canAdapt) {
      Alert.alert('Name the episode', 'Add a series title, season and episode number first.');
      return;
    }
    setAdapting(true);
    setResult(null);
    setStage('Breaking down the episode…');
    const stages = [
      'Breaking down the episode…',
      'Casting live-action actors…',
      'Rebuilding sets practically…',
      'Writing the English dub script…',
    ];
    let i = 0;
    const ticker = setInterval(() => {
      i = (i + 1) % stages.length;
      setStage(stages[i]);
    }, 700);

    try {
      const research = await researchTopic(`${series.trim()} (anime)`);
      const meta = buildAdaptation({
        mode,
        series,
        season,
        episode,
        language,
        styleName: look.name,
        synopsis: research?.extract ?? null,
        source: research?.title ?? null,
        thumbnail: research?.thumbnail ?? null,
      });
      setResult(meta);
    } finally {
      clearInterval(ticker);
      setAdapting(false);
    }
  }, [canAdapt, series, season, episode, language, look.name, mode]);

  const onRenderEpisode = useCallback(() => {
    if (!result) return;
    setRendering(true);
    const project = createProject({
      title: `${result.series} — S${result.season}E${result.episode}`,
      logline: result.logline,
      genre: 'Adaptation',
      styleId: lookId,
      aspect: '16:9',
      coverSeed: `adapt-${result.series}-${result.season}-${result.episode}`,
      adaptation: result,
    });

    const shots = result.scenes.map((scene, index) =>
      buildShot({
        projectId: project.id,
        prompt: scene.prompt,
        enhancedPrompt:
          result.mode === 'Dub only'
            ? `${scene.prompt} Video remains animated; the Japanese audio track is replaced with an English dub.`
            : `${scene.prompt} ${result.language === 'English dub' ? 'English-language dub, dialogue-led performance.' : 'Original language audio with subtitles.'}`,
        styleId: lookId,
        camera: index === 0 ? 'Slow Push In' : index % 2 === 0 ? 'Handheld' : 'Static',
        aspect: '16:9',
        duration: scene.duration,
        sceneNumber: index + 1,
        references: [],
        researchNote: result.synopsis ? `${result.series}: ${result.synopsis.slice(0, 180)}` : null,
      }),
    );

    shots.forEach((shot) => addShot(shot));

    setTimeout(() => {
      setRendering(false);
      router.replace({ pathname: '/episode/[projectId]', params: { projectId: project.id } });
    }, 500);
  }, [result, createProject, addShot, lookId]);

  const cast = useMemo(() => result?.cast ?? [], [result]);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={19} color={colors.text} />
        </Pressable>
        <View>
          <Text style={styles.kicker}>ADAPTATION ENGINE</Text>
          <Text style={styles.headerTitle}>
            {mode === 'Dub only' ? 'Anime Dub Studio' : 'Anime → Live Action'}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
          <Text style={styles.lede}>
            {mode === 'Dub only'
              ? 'Name a season and episode. The animation stays exactly as it is — only the Japanese audio is replaced with a timed English dub.'
              : 'Name a season and episode. The studio breaks it into scenes, casts it with live-action actors, rebuilds the sets practically and dubs it in English.'}
          </Text>

          <View style={styles.card}>
            <Text style={styles.fieldLabel}>ADAPTATION MODE</Text>
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => {
                  setMode('Dub only');
                  setLanguage('English dub');
                }}
                style={[styles.modeCard, mode === 'Dub only' && styles.modeCardOn]}
              >
                <Ionicons
                  name="mic-outline"
                  size={17}
                  color={mode === 'Dub only' ? colors.gold : colors.textDim}
                />
                <Text style={[styles.modeTitle, mode === 'Dub only' && { color: colors.gold }]}>
                  Dub only
                </Text>
                <Text style={styles.modeSub}>Keep the anime, replace Japanese audio with English</Text>
              </Pressable>
              <Pressable
                onPress={() => setMode('Live action')}
                style={[styles.modeCard, mode === 'Live action' && styles.modeCardOn]}
              >
                <Ionicons
                  name="videocam-outline"
                  size={17}
                  color={mode === 'Live action' ? colors.gold : colors.textDim}
                />
                <Text style={[styles.modeTitle, mode === 'Live action' && { color: colors.gold }]}>
                  Live action
                </Text>
                <Text style={styles.modeSub}>Rebuild the episode with real actors and sets</Text>
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>SERIES</Text>
            <TextInput
              value={series}
              onChangeText={setSeries}
              placeholder="e.g. Attack on Titan"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              autoCorrect={false}
              autoCapitalize="words"
            />
            <View style={styles.ideaRow}>
              {SERIES_IDEAS.map((idea) => (
                <Chip
                  key={idea}
                  label={idea}
                  compact
                  selected={series === idea}
                  onPress={() => setSeries(idea)}
                />
              ))}
            </View>

            <View style={styles.rowSplit}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>SEASON</Text>
                <View style={styles.stepperRow}>
                  {[1, 2, 3, 4].map((n) => (
                    <Pressable
                      key={n}
                      onPress={() => setSeason(n)}
                      style={[styles.seasonBtn, season === n && styles.seasonBtnOn]}
                    >
                      <Text style={[styles.seasonText, season === n && { color: '#1A1105' }]}>
                        {n}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>EPISODE</Text>
                <View style={styles.episodeRow}>
                  <Pressable
                    onPress={() => setEpisode((e) => Math.max(1, e - 1))}
                    style={styles.stepBtn}
                  >
                    <Ionicons name="remove" size={15} color={colors.text} />
                  </Pressable>
                  <TextInput
                    value={String(episode)}
                    onChangeText={(t) => setEpisode(Math.max(1, Number(t.replace(/[^0-9]/g, '')) || 1))}
                    keyboardType="number-pad"
                    style={styles.episodeInput}
                  />
                  <Pressable
                    onPress={() => setEpisode((e) => Math.min(99, e + 1))}
                    style={styles.stepBtn}
                  >
                    <Ionicons name="add" size={15} color={colors.text} />
                  </Pressable>
                </View>
              </View>
            </View>

            <Text style={styles.fieldLabel}>{mode === 'Dub only' ? 'AUDIO TRACK' : 'AUDIO'}</Text>
            {mode === 'Dub only' ? (
              <View style={styles.dubOnlyRow}>
                <Ionicons name="globe-outline" size={14} color={colors.gold} />
                <Text style={styles.dubOnlyText}>
                  Japanese audio → English dub. The animation is untouched.
                </Text>
              </View>
            ) : (
            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => setLanguage('English dub')}
                style={[styles.toggle, language === 'English dub' && styles.toggleOn]}
              >
                <Ionicons
                  name="mic-outline"
                  size={14}
                  color={language === 'English dub' ? '#1A1105' : colors.textDim}
                />
                <Text style={[styles.toggleText, language === 'English dub' && { color: '#1A1105' }]}>
                  English dub
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setLanguage('Subtitled')}
                style={[styles.toggle, language === 'Subtitled' && styles.toggleOn]}
              >
                <Ionicons
                  name="document-text-outline"
                  size={14}
                  color={language === 'Subtitled' ? '#1A1105' : colors.textDim}
                />
                <Text style={[styles.toggleText, language === 'Subtitled' && { color: '#1A1105' }]}>
                  Subtitled
                </Text>
              </Pressable>
            </View>
            )}

            <Text style={styles.fieldLabel}>{mode === 'Dub only' ? 'ANIME LOOK' : 'LIVE-ACTION LOOK'}</Text>
            <View style={styles.ideaRow}>
              {LOOKS.map((l) => (
                <Chip
                  key={l.id}
                  label={l.label}
                  compact
                  selected={lookId === l.id}
                  onPress={() => setLookId(l.id)}
                />
              ))}
            </View>
          </View>

          <Button
            title={adapting ? 'Adapting episode…' : 'Adapt episode'}
            icon="sparkles"
            size="lg"
            loading={adapting}
            onPress={onAdapt}
          />
          {adapting ? (
            <View style={styles.stageRow}>
              <ActivityIndicator size="small" color={colors.gold} />
              <Text style={styles.stageText}>{stage}</Text>
            </View>
          ) : null}

          {result ? (
            <View style={styles.result}>
              <View style={styles.resultHero}>
                <CineFrame
                  fill
                  seed={`adapt-${result.series}-${result.season}-${result.episode}`}
                  stylePreset={look}
                  aspect="16:9"
                  radius={radius.lg}
                  kicker={result.mode === 'Dub only' ? 'Anime dub' : 'Live-action adaptation'}
                  title={`${result.series}`}
                />
                <View style={styles.badgeRow}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      S{result.season} · E{result.episode}
                    </Text>
                  </View>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{result.language.toUpperCase()}</Text>
                  </View>
                </View>
              </View>

              <Text style={styles.episodeTitle}>{result.episodeTitle}</Text>
              <Text style={styles.logline}>{result.logline}</Text>

              {result.thumbnail || result.source ? (
                <View style={styles.sourceRow}>
                  {result.thumbnail ? (
                    <Image source={{ uri: result.thumbnail }} style={styles.sourceThumb} />
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sourceLabel}>SOURCED FROM THE WEB</Text>
                    <Text style={styles.sourceText} numberOfLines={2}>
                      {result.synopsis ?? result.source}
                    </Text>
                  </View>
                </View>
              ) : null}

              <Text style={styles.sectionLabel}>
                {result.mode === 'Dub only' ? 'ENGLISH VOICE CAST' : 'LIVE-ACTION CAST'}
              </Text>
              {cast.map((member) => (
                <View key={member.actor} style={styles.castRow}>
                  <View style={styles.castAvatar}>
                    <Text style={styles.castInitials}>
                      {member.actor
                        .split(' ')
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.castActor}>{member.actor}</Text>
                    <Text style={styles.castRole}>
                      as {member.character}
                    </Text>
                  </View>
                </View>
              ))}

              {result.dubbing.length > 0 ? (
                <View style={styles.dubCard}>
                  <View style={styles.dubHead}>
                    <Ionicons name="mic" size={14} color={colors.gold} />
                    <Text style={styles.dubTitle}>
                      {result.mode === 'Dub only' ? 'ENGLISH DUB · JAPANESE ANIMATION' : 'ENGLISH DUB SCRIPT'}
                    </Text>
                  </View>
                  {result.mode === 'Dub only' ? (
                    <Text style={styles.dubNote}>
                      Video stays animated. Only the Japanese audio is replaced, timed to the
                      existing lip movement.
                    </Text>
                  ) : null}
                  {result.dubbing.map((line, i) => (
                    <View key={i} style={styles.dubLine}>
                      <Text style={styles.dubVoice}>{line.voice}</Text>
                      <Text style={styles.dubText} numberOfLines={2}>
                        “{line.line}”
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.dubCard}>
                  <View style={styles.dubHead}>
                    <Ionicons name="document-text-outline" size={14} color={colors.gold} />
                    <Text style={styles.dubTitle}>ORIGINAL AUDIO · ENGLISH SUBTITLES</Text>
                  </View>
                  <Text style={styles.dubText}>
                    Dialogue stays in the original language with burned-in English subtitles.
                  </Text>
                </View>
              )}

              <Text style={styles.sectionLabel}>SCENE BREAKDOWN</Text>
              {result.scenes.map((scene, i) => (
                <View key={i} style={styles.sceneRow}>
                  <Text style={styles.sceneNum}>{String(i + 1).padStart(2, '0')}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sceneBeat}>{scene.beat}</Text>
                    <Text style={styles.sceneMeta}>
                      {scene.duration}s · {result.mode === 'Dub only' ? 'anime (dub only)' : 'live-action'} · {look.name}
                    </Text>
                  </View>
                </View>
              ))}

              <Button
                title={
                  rendering
                    ? 'Queuing scenes…'
                    : result.mode === 'Dub only'
                      ? 'Render dubbed episode'
                      : 'Render entire episode'
                }
                icon="film-outline"
                size="lg"
                loading={rendering}
                onPress={onRenderEpisode}
                style={{ marginTop: 18 }}
              />
            </View>
          ) : null}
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
    fontSize: 18,
    color: colors.text,
    marginTop: 1,
  },
  body: { paddingHorizontal: space.lg, paddingTop: 14 },
  lede: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textDim,
    marginBottom: 16,
  },
  modeRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  modeCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    backgroundColor: colors.surface2,
    padding: 12,
  },
  modeCardOn: {
    borderColor: 'rgba(233,180,76,0.55)',
    backgroundColor: 'rgba(233,180,76,0.09)',
  },
  modeTitle: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.textDim,
    marginTop: 7,
  },
  modeSub: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 13,
    color: colors.textFaint,
    marginTop: 3,
  },
  dubOnlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.28)',
    borderRadius: radius.md,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  dubOnlyText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 15,
    color: colors.textDim,
    marginLeft: 8,
  },
  dubNote: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.textFaint,
    marginBottom: 10,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 16,
    marginBottom: 16,
  },
  fieldLabel: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 2,
    color: colors.textFaint,
    marginTop: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 14,
    paddingHorizontal: 12,
    height: 46,
  },
  ideaRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  rowSplit: { flexDirection: 'row', gap: 14 },
  stepperRow: { flexDirection: 'row', gap: 8 },
  seasonBtn: {
    flex: 1,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
  },
  seasonBtnOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  seasonText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textDim },
  episodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    height: 38,
  },
  stepBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  episodeInput: {
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 14,
    height: 38,
  },
  toggleRow: { flexDirection: 'row', gap: 10 },
  toggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
  },
  toggleOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  toggleText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.textDim,
    marginLeft: 6,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  stageText: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    color: colors.textFaint,
    marginLeft: 8,
  },
  result: { marginTop: 22 },
  resultHero: { position: 'relative', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden' },
  badgeRow: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', gap: 6 },
  badge: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.2,
    color: colors.gold,
  },
  episodeTitle: {
    fontFamily: fonts.display,
    fontSize: 24,
    color: colors.text,
    marginTop: 14,
  },
  logline: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.textDim,
    marginTop: 6,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.26)',
  },
  sourceThumb: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.surface2,
    marginRight: 10,
  },
  sourceLabel: {
    fontFamily: fonts.bold,
    fontSize: 7.5,
    letterSpacing: 1.6,
    color: colors.gold,
    marginBottom: 3,
  },
  sourceText: { fontFamily: fonts.body, fontSize: 10.5, lineHeight: 15, color: colors.textFaint },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 2.2,
    color: colors.textFaint,
    marginTop: 22,
    marginBottom: 8,
  },
  castRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    padding: 10,
    marginBottom: 8,
  },
  castAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(233,180,76,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  castInitials: { fontFamily: fonts.displayBold, fontSize: 13, color: colors.gold },
  castActor: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  castRole: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, marginTop: 2 },
  dubCard: {
    marginTop: 16,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  dubHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  dubTitle: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 1.8,
    color: colors.textDim,
    marginLeft: 6,
  },
  dubLine: { marginBottom: 10 },
  dubVoice: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.gold },
  dubText: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: colors.text,
    marginTop: 2,
  },
  sceneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  sceneNum: {
    width: 30,
    fontFamily: fonts.displayBold,
    fontSize: 15,
    color: colors.gold,
  },
  sceneBeat: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.text },
  sceneMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, marginTop: 3 },
});
