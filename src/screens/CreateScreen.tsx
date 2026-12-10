import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore, shotsForProject } from '../lib/store';
import { buildShot, enhancePrompt } from '../lib/generate';
import { getStyle, STYLE_PRESETS, CAMERA_MOVES, ASPECTS, DURATIONS, PROMPT_CHIPS, PROMPT_IDEAS } from '../lib/presets';
import { AspectRatio } from '../lib/types';
import { titleFromPrompt } from '../lib/utils';
import { researchPrompt, ResearchResult } from '../lib/research';
import CineFrame from '../components/CineFrame';
import Button, { IconName } from '../components/Button';
import Chip, { ChipRow } from '../components/Chip';
import { colors, fonts, radius, space } from '../lib/theme';
const DEFAULT_IMAGE_PROMPT = 'Animate this frame with subtle cinematic motion';

function guessGenre(prompt: string) {
  const p = prompt.toLowerCase();
  if (/(space|planet|astronaut|ship|orbit|star)/.test(p)) return 'Sci-Fi';
  if (/(neon|city|detective|noir|street)/.test(p)) return 'Thriller';
  if (/(rider|desert|dune|western|gun)/.test(p)) return 'Western';
  if (/(field|girl|boy|home|summer|family)/.test(p)) return 'Drama';
  if (/(monster|dark|dread|forest|night)/.test(p)) return 'Horror';
  return 'Fantasy';
}

export default function CreateScreen() {
  const params = useLocalSearchParams<{ mode?: 'text' | 'image'; projectId?: string }>();
  const insets = useSafeAreaInsets();
  const { state, createProject, addShot } = useStore();

  const [mode, setMode] = useState<'text' | 'image'>(params.mode ?? 'text');
  const [projectId, setProjectId] = useState<string | undefined>(params.projectId);
  const [prompt, setPrompt] = useState('');
  const [styleId, setStyleId] = useState('scifi');
  const [camera, setCamera] = useState('Slow Push In');
  const [aspect, setAspect] = useState<AspectRatio>('16:9');
  const [duration, setDuration] = useState(8);
  const [heroImage, setHeroImage] = useState<string | null>(null);
  const [refs, setRefs] = useState<string[]>([]);
  const [enhancing, setEnhancing] = useState(false);
  const [research, setResearch] = useState<ResearchResult | null>(null);
  const [useResearch, setUseResearch] = useState(true);
  const [researching, setResearching] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [showIdeas, setShowIdeas] = useState(false);

  useEffect(() => {
    if (params.mode) setMode(params.mode);
    if (params.projectId !== undefined) setProjectId(params.projectId);
  }, [params.mode, params.projectId]);

  const style = getStyle(styleId);
  const previewSeed = useMemo(
    () => `${prompt || 'blank'}|${styleId}|${camera}|${aspect}`,
    [prompt, styleId, camera, aspect],
  );
  const activeProject = projectId ? state.projects.find((p) => p.id === projectId) : undefined;

  const onEnhance = useCallback(() => {
    if (!prompt.trim()) {
      Alert.alert('Nothing to expand', 'Write a line of action first, then let the studio expand it.');
      return;
    }
    setEnhancing(true);
    const snapshot = prompt;
    const stylePreset = getStyle(styleId);
    setTimeout(() => {
      setPrompt(enhancePrompt(snapshot, stylePreset, camera, aspect));
      setEnhancing(false);
    }, 650);
  }, [prompt, styleId, camera, aspect]);

  const pickHero = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]) {
      setHeroImage(result.assets[0].uri);
    }
  }, []);

  const pickRefs = useCallback(async () => {
    const remaining = Math.max(1, 3 - refs.length);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: remaining > 1,
      selectionLimit: remaining,
      quality: 0.8,
    });
    if (!result.canceled) {
      setRefs((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, 3));
    }
  }, [refs.length]);

  const addChip = useCallback(
    (chip: string) => {
      setPrompt((prev) => {
        if (!prev.trim()) return `${chip.charAt(0).toUpperCase()}${chip.slice(1)}`;
        if (prev.toLowerCase().includes(chip.toLowerCase())) return prev;
        return `${prev.replace(/[.\s]+$/, '')}, ${chip}`;
      });
    },
    [],
  );

  const onResearch = useCallback(async () => {
    if (!prompt.trim()) {
      Alert.alert('Nothing to research', 'Write a line of action first, then look it up.');
      return;
    }
    setResearching(true);
    setResearchError(null);
    try {
      const result = await researchPrompt(prompt);
      if (result) {
        setResearch(result);
        setUseResearch(true);
      } else {
        setResearchError('No reference found for this subject — the scene will be imagined from the prompt alone.');
      }
    } catch {
      setResearchError('Could not reach the web right now. The scene still renders without extra context.');
    } finally {
      setResearching(false);
    }
  }, [prompt]);

  const onGenerate = useCallback(() => {
    if (mode === 'text' && !prompt.trim()) {
      Alert.alert('Describe the scene', 'Tell the studio what happens in this shot.');
      return;
    }
    if (mode === 'image' && !heroImage) {
      Alert.alert('Add a still', 'Upload an image to animate, or switch to Text to Film.');
      return;
    }

    setGenerating(true);
    const finalPrompt = prompt.trim() || DEFAULT_IMAGE_PROMPT;
    const stylePreset = getStyle(styleId);
    const baseEnhanced = enhancePrompt(finalPrompt, stylePreset, camera, aspect);
    const note = research && useResearch ? research.note : null;
    const enhanced = note
      ? `${baseEnhanced} Grounded in real-world reference: ${note}`
      : baseEnhanced;

    let project = activeProject;
    if (!project) {
      project = createProject({
        title: titleFromPrompt(finalPrompt),
        logline: finalPrompt.slice(0, 150),
        genre: guessGenre(finalPrompt),
        styleId,
        aspect,
        coverSeed: `cover-${Date.now().toString(36)}`,
      });
    }

    const sceneNumber = shotsForProject(state, project.id).length + 1;
    const shot = buildShot({
      projectId: project.id,
      prompt: finalPrompt,
      enhancedPrompt: enhanced,
      styleId,
      camera,
      aspect,
      duration,
      sceneNumber,
      imageUri: mode === 'image' ? heroImage : null,
      references: refs,
      researchNote: note,
    });

    addShot(shot);
    setTimeout(() => {
      router.push({ pathname: '/render/[shotId]', params: { shotId: shot.id } });
      setGenerating(false);
    }, 450);
  }, [
    mode,
    prompt,
    heroImage,
    styleId,
    camera,
    aspect,
    duration,
    refs,
    research,
    useResearch,
    activeProject,
    createProject,
    addShot,
    state,
  ]);

  const generateLabel = mode === 'image' ? 'Animate Image' : 'Generate Scene';

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: 20 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.heading, { paddingTop: insets.top + 12 }]}>
            <Text style={styles.kicker}>COMPOSER</Text>
            <Text style={styles.title}>New Scene</Text>
            <Text style={styles.subtitle}>
              {activeProject
                ? `Adding to “${activeProject.title}”`
                : 'Describe the shot. The studio casts, lights, blocks and grades it.'}
            </Text>
          </View>

          <View style={styles.modeRow}>
            <ModeTab
              active={mode === 'text'}
              icon="document-text-outline"
              label="Text to Film"
              onPress={() => setMode('text')}
            />
            <ModeTab
              active={mode === 'image'}
              icon="image-outline"
              label="Image to Film"
              onPress={() => setMode('image')}
            />
          </View>

          <View style={styles.previewWrap}>
            <CineFrame
              seed={previewSeed}
              stylePreset={style}
              aspect={aspect}
              imageUri={mode === 'image' ? heroImage : null}
              letterbox
              radius={radius.lg}
              kicker="Live preview"
              title={prompt.trim() ? titleFromPrompt(prompt) : undefined}
            />
            <View style={styles.previewBadge}>
              <Ionicons name="eye-outline" size={11} color={colors.textDim} />
              <Text style={styles.previewBadgeText}>
                {mode === 'image' ? 'IMAGE → VIDEO' : 'TEXT → VIDEO'}
              </Text>
            </View>
          </View>

          {mode === 'image' ? (
            <View style={styles.section}>
              <FieldLabel
                title="Hero frame"
                hint="The still that will be brought to life"
              />
              {heroImage ? (
                <View style={styles.heroPreview}>
                  <Image source={{ uri: heroImage }} style={styles.heroImage} />
                  <View style={styles.heroOverlay}>
                    <Pressable style={styles.heroAction} onPress={pickHero}>
                      <Ionicons name="swap-horizontal" size={14} color={colors.text} />
                      <Text style={styles.heroActionText}>Replace</Text>
                    </Pressable>
                    <Pressable
                      style={styles.heroAction}
                      onPress={() => setHeroImage(null)}
                    >
                      <Ionicons name="trash-outline" size={14} color={colors.danger} />
                      <Text style={[styles.heroActionText, { color: colors.danger }]}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable style={styles.uploader} onPress={pickHero}>
                  <View style={styles.uploadIcon}>
                    <Ionicons name="cloud-upload-outline" size={24} color={colors.gold} />
                  </View>
                  <Text style={styles.uploadTitle}>Upload a frame</Text>
                  <Text style={styles.uploadSub}>
                    JPG or PNG • the studio animates camera, light and atmosphere
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}

          <View style={styles.section}>
            <FieldLabel
              title={mode === 'image' ? 'Motion prompt (optional)' : 'Scene description'}
              hint={`${prompt.length}/400`}
            />
            <TextInput
              value={prompt}
              onChangeText={setPrompt}
              placeholder={
                mode === 'image'
                  ? 'Slow push in as dust drifts through the light…'
                  : 'A derelict colony ship drifts into frame against a vast ringed planet…'
              }
              placeholderTextColor={colors.textFaint}
              multiline
              maxLength={400}
              style={styles.textInput}
              accessibilityLabel="Scene description"
            />
            <View style={styles.promptActions}>
              <Pressable
                onPress={() => setShowIdeas((v) => !v)}
                style={styles.ghostBtn}
              >
                <Ionicons name="bulb-outline" size={14} color={colors.textDim} />
                <Text style={styles.ghostBtnText}>Ideas</Text>
              </Pressable>
              <View style={{ flex: 1 }} />
              <Pressable
                onPress={onEnhance}
                disabled={enhancing}
                style={[styles.ghostBtn, styles.enhanceBtn]}
              >
                <Ionicons
                  name="sparkles"
                  size={14}
                  color={enhancing ? colors.textFaint : colors.gold}
                />
                <Text style={[styles.ghostBtnText, { color: enhancing ? colors.textFaint : colors.gold }]}>
                  {enhancing ? 'Expanding…' : 'Enhance with AI'}
                </Text>
              </Pressable>
            </View>

            {showIdeas ? (
              <View style={styles.ideas}>
                {PROMPT_IDEAS.map((idea) => (
                  <Pressable
                    key={idea.title}
                    style={styles.ideaRow}
                    onPress={() => {
                      setPrompt(idea.prompt);
                      setStyleId(idea.styleId);
                      setShowIdeas(false);
                    }}
                  >
                    <View style={styles.ideaDot} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.ideaTitle}>{idea.title}</Text>
                      <Text style={styles.ideaPrompt} numberOfLines={1}>
                        {idea.prompt}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={13} color={colors.textFaint} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            <ChipRow style={styles.chips}>
              {PROMPT_CHIPS.map((chip) => (
                <Chip key={chip} label={chip} compact onPress={() => addChip(chip)} />
              ))}
            </ChipRow>
          </View>

          <View style={styles.section}>
            <FieldLabel title="Web context" hint="Optional" optional="Grounding" />
            <Text style={styles.refHint}>
              Look the subject up online so the studio understands the prompt completely — real
              places, eras, technology and lore.
            </Text>
            {research ? (
              <View style={styles.researchCard}>
                {research.thumbnail ? (
                  <Image source={{ uri: research.thumbnail }} style={styles.researchThumb} />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={styles.researchTitle} numberOfLines={1}>
                    {research.title}
                  </Text>
                  <Text style={styles.researchExtract} numberOfLines={2}>
                    {research.extract}
                  </Text>
                  <View style={styles.researchActions}>
                    <Pressable
                      onPress={() => setUseResearch((v) => !v)}
                      style={[styles.researchToggle, useResearch && styles.researchToggleOn]}
                    >
                      <Ionicons
                        name={useResearch ? 'checkmark-circle' : 'ellipse-outline'}
                        size={13}
                        color={useResearch ? colors.gold : colors.textFaint}
                      />
                      <Text
                        style={[
                          styles.researchToggleText,
                          useResearch && { color: colors.gold },
                        ]}
                      >
                        {useResearch ? 'Used in prompt' : 'Use in prompt'}
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => setResearch(null)} hitSlop={8}>
                      <Text style={styles.researchClear}>Clear</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : null}

            <Pressable
              onPress={onResearch}
              disabled={researching}
              style={[styles.ghostBtn, styles.researchBtn]}
            >
              {researching ? (
                <ActivityIndicator size="small" color={colors.gold} />
              ) : (
                <Ionicons name="globe-outline" size={14} color={colors.gold} />
              )}
              <Text style={[styles.ghostBtnText, { color: colors.gold }]}>
                {researching
                  ? 'Researching…'
                  : research
                    ? 'Research again'
                    : 'Research this prompt'}
              </Text>
            </Pressable>
            {researchError ? <Text style={styles.researchError}>{researchError}</Text> : null}
          </View>

          <View style={styles.section}>
            <FieldLabel title="Look & feel" hint="Style preset" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.styleList}
            >
              {STYLE_PRESETS.map((preset) => {
                const selected = preset.id === styleId;
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => setStyleId(preset.id)}
                    style={[styles.styleCard, selected && styles.styleCardSelected]}
                  >
                    <View style={styles.styleThumb}>
                      <CineFrame
                        fill
                        seed={`preset-${preset.id}`}
                        stylePreset={preset}
                        motif={preset.motif}
                        aspect="1:1"
                        scrim={false}
                      />
                      {selected ? (
                        <View style={styles.styleCheck}>
                          <Ionicons name="checkmark" size={11} color="#1A1105" />
                        </View>
                      ) : null}
                    </View>
                    <Text style={[styles.styleName, selected && { color: colors.gold }]}>
                      {preset.name}
                    </Text>
                    <Text style={styles.styleTag} numberOfLines={1}>
                      {preset.tagline}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.section}>
            <FieldLabel title="Camera" hint="Movement" />
            <ChipRow>
              {CAMERA_MOVES.map((move) => (
                <Chip
                  key={move}
                  label={move}
                  selected={camera === move}
                  icon="videocam-outline"
                  onPress={() => setCamera(move)}
                />
              ))}
            </ChipRow>
          </View>

          <View style={styles.section}>
            <FieldLabel title="Format" hint="Aspect ratio" />
            <View style={styles.aspectRow}>
              {ASPECTS.map((a) => {
                const selected = aspect === a.id;
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => setAspect(a.id)}
                    style={[styles.aspectCard, selected && styles.aspectSelected]}
                  >
                    <View style={[styles.aspectShape, { aspectRatio: ratioOf(a.id) }]} />
                    <Text style={[styles.aspectLabel, selected && { color: colors.gold }]}>
                      {a.label}
                    </Text>
                    <Text style={styles.aspectSub}>{a.sub}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <FieldLabel title="Duration" hint={`${duration} seconds`} />
            <ChipRow>
              {DURATIONS.map((d) => (
                <Chip
                  key={d}
                  label={`${d}s`}
                  selected={duration === d}
                  onPress={() => setDuration(d)}
                />
              ))}
            </ChipRow>
          </View>

          <View style={styles.section}>
            <FieldLabel
              title="Reference images"
              hint={`${refs.length}/3`}
              optional="Optional"
            />
            <Text style={styles.refHint}>
              Feed the studio stills for character, palette or composition guidance. They shape the
              prompt, not the output frame.
            </Text>
            <View style={styles.refRow}>
              {refs.map((uri, index) => (
                <View key={`${uri}-${index}`} style={styles.refThumb}>
                  <Image source={{ uri }} style={styles.refImage} />
                  <Pressable
                    style={styles.refRemove}
                    onPress={() => setRefs((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <Ionicons name="close" size={10} color="#FFFFFF" />
                  </Pressable>
                </View>
              ))}
              {refs.length < 3 ? (
                <Pressable style={styles.refAdd} onPress={pickRefs}>
                  <Ionicons name="add" size={20} color={colors.gold} />
                </Pressable>
              ) : null}
            </View>
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <Button
            title={generateLabel}
            icon="sparkles"
            onPress={onGenerate}
            loading={generating}
            size="lg"
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function ratioOf(aspect: AspectRatio) {
  switch (aspect) {
    case '2.39:1':
      return 2.39;
    case '9:16':
      return 9 / 16;
    case '1:1':
      return 1;
    default:
      return 16 / 9;
  }
}

function FieldLabel({ title, hint, optional }: { title: string; hint?: string; optional?: string }) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldTitle}>{title.toUpperCase()}</Text>
      {optional ? <Text style={styles.fieldOptional}>{optional}</Text> : null}
      <View style={{ flex: 1 }} />
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

function ModeTab({
  active,
  icon,
  label,
  onPress,
}: {
  active: boolean;
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.modeTab, active && styles.modeTabActive]}
    >
      <Ionicons name={icon} size={15} color={active ? '#1A1105' : colors.textDim} />
      <Text style={[styles.modeTabText, active && { color: '#1A1105' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  heading: {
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
    fontSize: 30,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textDim,
    marginTop: 6,
  },
  modeRow: {
    flexDirection: 'row',
    marginHorizontal: space.lg,
    marginTop: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  modeTabActive: {
    backgroundColor: colors.gold,
  },
  modeTabText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.textDim,
    marginLeft: 6,
  },
  previewWrap: {
    marginHorizontal: space.lg,
    marginTop: 14,
  },
  previewBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  previewBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 1.2,
    color: colors.textDim,
    marginLeft: 4,
  },
  section: {
    paddingHorizontal: space.lg,
    marginTop: space.xxl,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  fieldTitle: {
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    letterSpacing: 2.2,
    color: colors.textFaint,
  },
  fieldOptional: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textFaint,
    marginLeft: 8,
    fontStyle: 'italic',
  },
  fieldHint: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textFaint,
  },
  textInput: {
    minHeight: 96,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 14,
    textAlignVertical: 'top',
  },
  promptActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  ghostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  enhanceBtn: {
    borderColor: 'rgba(233,180,76,0.3)',
    backgroundColor: 'rgba(233,180,76,0.08)',
  },
  ghostBtnText: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    color: colors.textDim,
    marginLeft: 5,
  },
  researchCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.28)',
    padding: 10,
    marginBottom: 10,
  },
  researchThumb: {
    width: 54,
    height: 54,
    borderRadius: radius.sm,
    backgroundColor: colors.surface2,
    marginRight: 10,
  },
  researchTitle: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.text,
  },
  researchExtract: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.textFaint,
    marginTop: 3,
  },
  researchActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  researchToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface2,
  },
  researchToggleOn: {
    backgroundColor: 'rgba(233,180,76,0.12)',
  },
  researchToggleText: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    color: colors.textFaint,
    marginLeft: 4,
  },
  researchClear: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    color: colors.textFaint,
    textDecorationLine: 'underline',
  },
  researchBtn: {
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  researchError: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.textFaint,
    marginTop: 8,
  },
  ideas: {
    marginTop: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    overflow: 'hidden',
  },
  ideaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  ideaDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold,
    marginRight: 10,
  },
  ideaTitle: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.text,
  },
  ideaPrompt: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textFaint,
    marginTop: 2,
  },
  chips: {
    marginTop: 8,
  },
  styleList: {
    paddingRight: space.lg,
  },
  styleCard: {
    width: 124,
    marginRight: 12,
    padding: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    backgroundColor: colors.surface,
  },
  styleCardSelected: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(233,180,76,0.07)',
  },
  styleThumb: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
  },
  styleCheck: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  styleName: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.text,
    marginTop: 8,
  },
  styleTag: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textFaint,
    marginTop: 2,
  },
  aspectRow: {
    flexDirection: 'row',
    gap: 10,
  },
  aspectCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  aspectSelected: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(233,180,76,0.08)',
  },
  aspectShape: {
    width: 34,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.textFaint,
    backgroundColor: 'transparent',
    marginBottom: 8,
  },
  aspectLabel: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    color: colors.text,
  },
  aspectSub: {
    fontFamily: fonts.body,
    fontSize: 9,
    color: colors.textFaint,
    marginTop: 2,
  },
  refHint: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 16,
    color: colors.textFaint,
    marginBottom: 12,
  },
  refRow: {
    flexDirection: 'row',
    gap: 10,
  },
  refThumb: {
    width: 62,
    height: 62,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
  },
  refImage: {
    width: '100%',
    height: '100%',
  },
  refRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refAdd: {
    width: 62,
    height: 62,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  uploader: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(233,180,76,0.4)',
    backgroundColor: 'rgba(233,180,76,0.05)',
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  uploadIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(233,180,76,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  uploadTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: colors.text,
  },
  uploadSub: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textFaint,
    marginTop: 4,
    textAlign: 'center',
  },
  heroPreview: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
  },
  heroImage: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  heroOverlay: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    padding: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  heroAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroActionText: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    color: colors.text,
    marginLeft: 4,
  },
  footer: {
    paddingHorizontal: space.lg,
    paddingTop: 12,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
});
