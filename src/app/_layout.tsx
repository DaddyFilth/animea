import 'react-native-gesture-handler';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { ThemeProvider, DarkTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAppFonts } from '../lib/fonts';
import { StoreProvider, useStore } from '../lib/store';
import { colors, fonts } from '../lib/theme';

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.gold,
    background: colors.bg,
    card: colors.bg,
    text: colors.text,
    border: colors.line,
    notification: colors.gold,
  },
};

function Splash() {
  const line = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(line, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(line, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [line]);

  const width = line.interpolate({ inputRange: [0, 1], outputRange: ['12%', '72%'] });

  return (
    <View style={styles.splash}>
      <View style={styles.splashMark}>
        <Ionicons name="aperture" size={30} color="#1A1105" />
      </View>
      <Text style={styles.splashBrand}>CINEFORGE</Text>
      <Text style={styles.splashTag}>AI CINEMATIC STUDIO</Text>
      <View style={styles.splashTrack}>
        <Animated.View style={[styles.splashFill, { width }]} />
      </View>
      <ActivityIndicator size="small" color={colors.gold} style={{ marginTop: 22 }} />
    </View>
  );
}

function RootStack() {
  const { hydrated } = useStore();
  if (!hydrated) return <Splash />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="project/[projectId]" />
      <Stack.Screen name="adapt" />
      <Stack.Screen name="episode/[projectId]" />
      <Stack.Screen name="shot/[shotId]" />
      <Stack.Screen
        name="render/[shotId]"
        options={{ presentation: 'fullScreenModal', animation: 'fade' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useAppFonts();

  useEffect(() => {
    if (typeof document !== 'undefined') document.title = 'CineForge — AI Cinematic Studio';
  }, []);

  if (!fontsLoaded) {
    return <View style={styles.boot} />;
  }

  return (
    <GestureHandlerRootView style={styles.boot}>
      <SafeAreaProvider>
        <ThemeProvider value={navTheme}>
          <StoreProvider>
            <StatusBar style="light" />
            <RootStack />
          </StoreProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  splash: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashMark: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  splashBrand: {
    fontFamily: fonts.display,
    fontSize: 30,
    letterSpacing: 5,
    color: colors.text,
  },
  splashTag: {
    fontFamily: fonts.bold,
    fontSize: 8.5,
    letterSpacing: 3.4,
    color: colors.textFaint,
    marginTop: 8,
  },
  splashTrack: {
    width: 160,
    height: 2,
    backgroundColor: colors.surface3,
    marginTop: 26,
    borderRadius: 1,
    overflow: 'hidden',
  },
  splashFill: {
    height: 2,
    backgroundColor: colors.gold,
    borderRadius: 1,
  },
});
