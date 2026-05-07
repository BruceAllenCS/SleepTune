import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../src/theme/colors';
import { useAppStore } from '../src/store/useAppStore';
import { watchConnectivityService } from '../src/services/watchConnectivityService';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const {
    initializeApp,
    isInitialized,
    isLoading,
    userProfile,
    currentRecommendation,
    sessions,
    feedbacks,
    error,
  } = useAppStore();
  const pendingFeedbackSession = sessions.find(
    (session) => session.completed && !feedbacks.some((feedback) => feedback.sessionId === session.id),
  );

  useEffect(() => {
    void initializeApp();
  }, [initializeApp]);

  useEffect(() => {
    if (!isInitialized) return;
    const firstSegment = segments[0];
    const inOnboarding = firstSegment === 'onboarding';
    const completed = Boolean(userProfile?.onboardingCompleted);

    if (!completed && !inOnboarding) {
      router.replace('/onboarding');
    } else if (completed && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [isInitialized, router, segments, userProfile]);

  useEffect(() => {
    if (!isInitialized || !userProfile?.onboardingCompleted || segments[0] === 'player') return;
    void watchConnectivityService.publishContext({
      recommendationTitle: currentRecommendation?.content.title ?? '打开 iPhone 同步',
      playbackState: 'IDLE',
      elapsedSeconds: 0,
      pendingFeedbackSessionId: pendingFeedbackSession?.id ?? null,
    });
  }, [currentRecommendation?.content.title, feedbacks, isInitialized, pendingFeedbackSession?.id, segments, sessions, userProfile?.onboardingCompleted]);

  useEffect(() => {
    if (!isInitialized || !userProfile?.onboardingCompleted) return;

    const interval = setInterval(() => {
      void (async () => {
        const commands = await watchConnectivityService.getPendingCommands();
        for (const command of commands) {
          if (command.type === 'START_RECOMMENDED_SESSION') {
            const recommendation = useAppStore.getState().currentRecommendation;
            if (recommendation) {
              router.push({
                pathname: '/player/[contentId]',
                params: { contentId: recommendation.content.id, autoplay: '1' },
              });
              await watchConnectivityService.clearCommand(command.id);
            }
          }

          if (command.type === 'SUBMIT_FEEDBACK') {
            await useAppStore.getState().submitFeedback(command.sessionId, command.feedback);
            await watchConnectivityService.clearCommand(command.id);
          }
        }
      })().catch(() => {
        // Watch support must never block the phone app.
      });
    }, 2500);

    return () => clearInterval(interval);
  }, [isInitialized, router, userProfile?.onboardingCompleted]);

  if (!isInitialized || isLoading) {
    return (
      <View style={styles.center}>
        <StatusBar style="light" />
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>正在准备 SleepTune</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <StatusBar style="light" />
        <Text style={styles.errorTitle}>启动失败</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="player/[contentId]" />
        <Stack.Screen name="feedback/[sessionId]" />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },
  loadingText: {
    color: colors.textMuted,
    marginTop: 12,
  },
  errorTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  errorText: {
    color: colors.danger,
    textAlign: 'center',
  },
});
