import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts, radius, space } from '../lib/theme';

interface SectionLabelProps {
  title: string;
  action?: string;
  onAction?: () => void;
  style?: object;
}

export function SectionLabel({ title, action, onAction, style }: SectionLabelProps) {
  return (
    <View style={[styles.row, style]}>
      <Text style={styles.title}>{title.toUpperCase()}</Text>
      <View style={styles.line} />
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.action}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ScreenHeaderProps {
  title?: string;
  kicker?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  light?: boolean;
}

export function ScreenHeader({ title, kicker, onBack, right, light = false }: ScreenHeaderProps) {
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerLeft}>
        {onBack ? (
          <Pressable onPress={onBack} style={styles.backBtn} hitSlop={10}>
            <Ionicons name="chevron-back" size={19} color={colors.text} />
          </Pressable>
        ) : null}
        <View>
          {kicker ? <Text style={styles.kicker}>{kicker.toUpperCase()}</Text> : null}
          {title ? (
            <Text style={[styles.headerTitle, light && { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
        </View>
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon = 'film-outline', title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={26} color={colors.gold} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} style={styles.emptyAction}>
          <Text style={styles.emptyActionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.xxl,
    marginBottom: space.md,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    letterSpacing: 2.6,
    color: colors.textFaint,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.line,
    marginLeft: 12,
  },
  action: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.gold,
    marginLeft: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: 10,
    minHeight: 52,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerRight: {
    marginLeft: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    marginRight: 10,
  },
  kicker: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    letterSpacing: 2.4,
    color: colors.gold,
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 18,
    color: colors.text,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(233,180,76,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(233,180,76,0.25)',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 20,
    color: colors.text,
    marginBottom: 6,
  },
  emptyMessage: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.textDim,
    textAlign: 'center',
  },
  emptyAction: {
    marginTop: 18,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    backgroundColor: colors.gold,
  },
  emptyActionText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: '#1A1105',
  },
});
