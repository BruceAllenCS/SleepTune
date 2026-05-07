import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../src/components/AppButton';
import { AppCard } from '../../src/components/AppCard';
import { EmptyState } from '../../src/components/EmptyState';
import { RecommendationCard } from '../../src/components/RecommendationCard';
import { SessionRow } from '../../src/components/SessionRow';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { useAppStore } from '../../src/store/useAppStore';
import { isLastNight } from '../../src/utils/date';
import { summarizeHealthSleep } from '../../src/services/healthKitDataService';

export default function HomeScreen() {
  const router = useRouter();
  const {
    contents,
    sessions,
    currentRecommendation,
    refreshRecommendation,
    toast,
    clearToast,
    userProfile,
    healthSleepSamples,
  } = useAppStore();

  useEffect(() => {
    refreshRecommendation();
  }, [refreshRecommendation]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(clearToast, 2800);
    return () => clearTimeout(timer);
  }, [clearToast, toast]);

  const recentSessions = sessions.slice(0, 3);
  const pendingFeedback = sessions.find((session) => session.completed && !session.feedbackId);
  const lastNight = sessions.find((session) => session.completed && isLastNight(session.startedAt));
  const healthSummary = userProfile?.appleHealthEnabled && healthSleepSamples.length
    ? summarizeHealthSleep(healthSleepSamples)
    : null;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View>
        <Text style={styles.greeting}>晚上好</Text>
        <Text style={styles.title}>准备一段安静的睡前时间</Text>
      </View>

      {toast ? <Text style={styles.toast}>{toast}</Text> : null}

      {currentRecommendation ? (
        <RecommendationCard
          recommendation={currentRecommendation}
          onStart={() => router.push(`/player/${currentRecommendation.content.id}`)}
        />
      ) : (
        <EmptyState title="还没有推荐" description="完成首次设置后会生成今晚推荐。" />
      )}

      {pendingFeedback ? (
        <AppCard style={styles.feedbackCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>补充昨晚反馈</Text>
            <Text style={styles.cardText}>3 个选择会帮助下一次推荐更贴近你。</Text>
          </View>
          <AppButton title="去反馈" onPress={() => router.push(`/feedback/${pendingFeedback.id}`)} style={styles.smallButton} />
        </AppCard>
      ) : null}

      <AppCard>
        <Text style={styles.cardTitle}>昨晚小结</Text>
        {lastNight ? (
          <View style={styles.summaryStack}>
            <Text style={styles.cardText}>
              播放 {contents.find((item) => item.id === lastNight.contentId)?.title ?? '助眠内容'}，约 {Math.round(lastNight.actualDurationSeconds / 60)} 分钟。
            </Text>
            {healthSummary ? (
              <Text style={styles.cardText}>
                Apple Health 睡眠记录约 {Math.round(healthSummary.totalAsleepMinutes / 60)} 小时 {healthSummary.totalAsleepMinutes % 60} 分钟，醒来片段 {healthSummary.awakeEpisodeCount} 次。
              </Text>
            ) : null}
          </View>
        ) : (
          <EmptyState title="暂无昨晚记录" description="今晚完成一次播放后，这里会显示小结。" />
        )}
      </AppCard>

      <AppCard>
        <Text style={styles.cardTitle}>最近播放</Text>
        {recentSessions.length ? (
          recentSessions.map((session) => (
            <SessionRow key={session.id} session={session} content={contents.find((item) => item.id === session.contentId)} />
          ))
        ) : (
          <EmptyState title="还没有播放记录" />
        )}
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
    paddingTop: 64,
    paddingBottom: 120,
    gap: spacing.lg,
  },
  greeting: {
    color: colors.primary,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
    marginTop: spacing.xs,
  },
  toast: {
    color: colors.success,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
  },
  feedbackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
  cardText: {
    color: colors.textMuted,
    lineHeight: 21,
  },
  smallButton: {
    minWidth: 96,
  },
  summaryStack: {
    gap: spacing.sm,
  },
});
