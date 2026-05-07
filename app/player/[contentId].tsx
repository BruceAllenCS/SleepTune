import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton } from '../../src/components/AppButton';
import { AppCard } from '../../src/components/AppCard';
import { EmptyState } from '../../src/components/EmptyState';
import { audioService } from '../../src/services/audioService';
import { evaluateSmartStop } from '../../src/services/sleepStopEngine';
import { sensorService } from '../../src/services/sensorService';
import { watchConnectivityService } from '../../src/services/watchConnectivityService';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { useAppStore } from '../../src/store/useAppStore';
import { SleepSession, StopMode, soundTypeLabels } from '../../src/types';
import { nowIso, secondsToClock } from '../../src/utils/date';

const timerOptions = [15, 30, 45, 60];

export default function PlayerScreen() {
  const router = useRouter();
  const { contentId, autoplay } = useLocalSearchParams<{ contentId: string; autoplay?: string }>();
  const { contents, userProfile, startSession, completeSession, sessions, feedbacks } = useAppStore();
  const content = contents.find((item) => item.id === contentId);
  const [timerMinutes, setTimerMinutes] = useState(userProfile?.defaultTimerMinutes ?? 30);
  const [fadeOutEnabled, setFadeOutEnabled] = useState(userProfile?.defaultFadeOutEnabled ?? true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [volume, setVolume] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [smartStatus, setSmartStatus] = useState('等待播放');
  const sessionRef = useRef<SleepSession | null>(null);
  const startedAtMsRef = useRef<number | null>(null);
  const lastInteractionAtRef = useRef(nowIso());
  const completingRef = useRef(false);
  const fadingRef = useRef(false);
  const autoplayStartedRef = useRef(false);
  const pendingFeedbackSession = sessions.find(
    (session) => session.completed && !feedbacks.some((feedback) => feedback.sessionId === session.id),
  );

  const stopMode: StopMode = useMemo(() => {
    if (userProfile?.smartStopEnabled) return 'SMART_STOP';
    return fadeOutEnabled ? 'FADE_OUT' : 'TIMER';
  }, [fadeOutEnabled, userProfile?.smartStopEnabled]);

  useEffect(() => {
    if (!content) return;
    void audioService.load(content).catch((loadError) => {
      setError(loadError instanceof Error ? loadError.message : '音频加载失败');
    });
    sensorService.startMotionTracking();
    return () => {
      sensorService.stopMotionTracking();
      void audioService.unload();
    };
  }, [content]);

  useEffect(() => {
    if (!isPlaying || !userProfile) return;

    const interval = setInterval(() => {
      const startedAt = startedAtMsRef.current;
      if (!startedAt) return;
      const nextElapsed = Math.floor((Date.now() - startedAt) / 1000);
      setElapsedSeconds(nextElapsed);
      setVolume(audioService.getStatus().volume);

      const plannedSeconds = timerMinutes * 60;
      const remaining = plannedSeconds - nextElapsed;

      if (fadeOutEnabled && remaining <= 10 * 60 && remaining > 0 && !fadingRef.current) {
        fadingRef.current = true;
        void audioService.fadeOut(remaining).then(() => finishSession('FADE_OUT', false));
      }

      if (nextElapsed >= plannedSeconds && !completingRef.current) {
        void finishSession(fadeOutEnabled ? 'FADE_OUT' : 'TIMER', false);
        return;
      }

      const smart = evaluateSmartStop({
        sessionStartedAt: sessionRef.current?.startedAt ?? nowIso(),
        now: nowIso(),
        userProfile,
        lastUserInteractionAt: lastInteractionAtRef.current,
        motionScore: sensorService.getRecentMotionScore(),
        audioPlayedSeconds: nextElapsed,
        smartStopEnabled: userProfile.smartStopEnabled,
      });
      setSmartStatus(smart.reason);
      if (smart.shouldEnterSuspectedSleep && !fadingRef.current) {
        fadingRef.current = true;
        void audioService.fadeOut(5 * 60).then(() => finishSession('SMART_STOP', true));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [fadeOutEnabled, isPlaying, timerMinutes, userProfile]);

  const markInteraction = () => {
    lastInteractionAtRef.current = nowIso();
  };

  const play = async () => {
    markInteraction();
    if (!content) return;
    try {
      if (!sessionRef.current) {
        sessionRef.current = await startSession(content.id, {
          plannedDurationMinutes: timerMinutes,
          fadeOutEnabled,
          stopMode,
        });
        startedAtMsRef.current = Date.now();
      }
      audioService.play();
      setIsPlaying(true);
      setSmartStatus('播放中，正在观察疑似入睡条件');
    } catch (playError) {
      setError(playError instanceof Error ? playError.message : '播放失败');
    }
  };

  const pause = () => {
    markInteraction();
    audioService.pause();
    setIsPlaying(false);
    setSmartStatus('已暂停');
  };

  const finishSession = async (mode: StopMode, smartTriggered: boolean) => {
    if (completingRef.current) return;
    completingRef.current = true;
    setIsPlaying(false);
    await audioService.stop();
    const session = sessionRef.current;
    if (session) {
      await completeSession({
        id: session.id,
        actualDurationSeconds: elapsedSeconds || Math.max(1, Math.floor(((Date.now() - (startedAtMsRef.current ?? Date.now())) / 1000))),
        stopMode: mode,
        smartStopTriggered: smartTriggered,
        endedAt: nowIso(),
      });
    }
    setSmartStatus('已停止，首页会显示待反馈记录');
  };

  useEffect(() => {
    if (!content || autoplay !== '1' || autoplayStartedRef.current) return;
    autoplayStartedRef.current = true;
    void play();
  }, [autoplay, content]);

  useEffect(() => {
    if (!content) return;
    const playbackState = completingRef.current ? 'STOPPED' : isPlaying ? 'PLAYING' : sessionRef.current ? 'PAUSED' : 'IDLE';
    void watchConnectivityService.publishContext({
      recommendationTitle: content.title,
      playbackState,
      elapsedSeconds,
      pendingFeedbackSessionId: pendingFeedbackSession?.id ?? null,
    });
  }, [content, elapsedSeconds, isPlaying, pendingFeedbackSession?.id]);

  useEffect(() => {
    if (!content) return;
    const interval = setInterval(() => {
      void (async () => {
        const commands = await watchConnectivityService.getPendingCommands();
        for (const command of commands) {
          if (command.type === 'PAUSE_OR_RESUME') {
            if (isPlaying) {
              pause();
            } else {
              await play();
            }
            await watchConnectivityService.clearCommand(command.id);
          }

          if (command.type === 'STOP_SESSION') {
            await finishSession('MANUAL', false);
            await watchConnectivityService.clearCommand(command.id);
          }
        }
      })().catch(() => {
        // Watch command polling is optional on the phone app.
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [content, isPlaying]);

  if (!content) {
    return (
      <View style={styles.center}>
        <EmptyState title="没有找到内容" description="请从内容库重新选择。" />
        <AppButton title="返回" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} onTouchStart={markInteraction}>
      <Text style={styles.type}>{soundTypeLabels[content.type]}</Text>
      <Text style={styles.title}>{content.title}</Text>
      <Text style={styles.description}>{content.description}</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <AppCard style={styles.nowCard}>
        <Text style={styles.elapsed}>{secondsToClock(elapsedSeconds)}</Text>
        <Text style={styles.volume}>音量 {Math.round(volume * 100)}%</Text>
        <Text style={styles.smart}>{smartStatus}</Text>
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={styles.cardTitle}>定时停止</Text>
        <View style={styles.timerRow}>
          {timerOptions.map((minutes) => (
            <Pressable key={minutes} onPress={() => setTimerMinutes(minutes)} disabled={Boolean(sessionRef.current)} style={[styles.timerChip, timerMinutes === minutes && styles.timerChipSelected]}>
              <Text style={styles.timerText}>{minutes} 分钟</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchTitle}>最后 10 分钟音量渐弱</Text>
          <Switch value={fadeOutEnabled} onValueChange={setFadeOutEnabled} disabled={Boolean(sessionRef.current)} trackColor={{ true: colors.primaryDeep, false: colors.border }} thumbColor={colors.primary} />
        </View>
      </AppCard>

      <View style={styles.controls}>
        <AppButton title={isPlaying ? '暂停' : '播放'} onPress={isPlaying ? pause : play} style={styles.controlButton} />
        <AppButton title="停止" variant="secondary" onPress={() => void finishSession('MANUAL', false)} style={styles.controlButton} />
      </View>

      <AppButton title="返回首页" variant="ghost" onPress={() => router.replace('/(tabs)')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingTop: 72, paddingBottom: 80, gap: spacing.lg },
  center: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: spacing.xl },
  type: { color: colors.primary, fontWeight: '800' },
  title: { color: colors.text, fontSize: 32, fontWeight: '900' },
  description: { color: colors.textMuted, lineHeight: 21 },
  error: { color: colors.danger, backgroundColor: colors.surface, padding: spacing.md, borderRadius: 14 },
  nowCard: { alignItems: 'center', gap: spacing.sm },
  elapsed: { color: colors.text, fontSize: 54, fontWeight: '900' },
  volume: { color: colors.textMuted },
  smart: { color: colors.textSubtle, textAlign: 'center', lineHeight: 19 },
  card: { gap: spacing.md },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  timerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  timerChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSoft },
  timerChipSelected: { borderColor: colors.primary },
  timerText: { color: colors.text, fontWeight: '700' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  switchTitle: { color: colors.textMuted, flex: 1 },
  controls: { flexDirection: 'row', gap: spacing.md },
  controlButton: { flex: 1 },
});
