import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppCard } from '../../src/components/AppCard';
import { EmptyState } from '../../src/components/EmptyState';
import { StatCard } from '../../src/components/StatCard';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { useAppStore } from '../../src/store/useAppStore';
import { soundTypeLabels } from '../../src/types';
import { summarizeHealthSleep } from '../../src/services/healthKitDataService';

export default function ReportScreen() {
  const { sessions, feedbacks, contents, effectScores, userProfile, healthSleepSamples, healthSyncStatus } = useAppStore();

  const report = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentUsage = sessions.filter((session) => new Date(session.startedAt).getTime() >= sevenDaysAgo && session.completed).length;
    const avgSleepEase = feedbacks.length ? feedbacks.reduce((sum, item) => sum + item.sleepEase, 0) / feedbacks.length : 0;
    const avgMorning = feedbacks.length ? feedbacks.reduce((sum, item) => sum + item.morningRecovery, 0) / feedbacks.length : 0;
    const topScores = [...effectScores].sort((a, b) => b.effectScore - a.effectScore);
    const topContent = topScores.slice(0, 3);
    const weakContent = topScores.filter((score) => score.totalSessions >= 2 && score.effectScore < 65);
    const topSoundType = topContent[0] ? contents.find((item) => item.id === topContent[0].contentId)?.type : undefined;
    const healthSummary = healthSleepSamples.length ? summarizeHealthSleep(healthSleepSamples) : null;

    return { recentUsage, avgSleepEase, avgMorning, topContent, weakContent, topSoundType, healthSummary };
  }, [contents, effectScores, feedbacks, healthSleepSamples, sessions]);

  const insufficient = feedbacks.length < 2;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>睡眠报告</Text>
      <AppCard>
        <Text style={styles.cardTitle}>Apple Health 睡眠</Text>
        {userProfile?.appleHealthEnabled && report.healthSummary ? (
          <>
            <Text style={styles.row}>睡眠记录：{Math.floor(report.healthSummary.totalAsleepMinutes / 60)} 小时 {report.healthSummary.totalAsleepMinutes % 60} 分钟</Text>
            <Text style={styles.row}>醒来片段：{report.healthSummary.awakeEpisodeCount} 次</Text>
            <Text style={styles.row}>最近同步：{healthSyncStatus?.lastSyncedAt ? new Date(healthSyncStatus.lastSyncedAt).toLocaleString() : '待同步'}</Text>
          </>
        ) : (
          <Text style={styles.muted}>连接 Apple Health 后，这里会显示最近睡眠趋势。SleepTune 不写入睡眠记录。</Text>
        )}
      </AppCard>
      {insufficient ? (
        <EmptyState title="继续使用几晚后生成报告" description="至少 2 次反馈后，会显示内容效果和适合的声音类型。" />
      ) : (
        <>
          <View style={styles.stats}>
            <StatCard label="近 7 天使用" value={`${report.recentUsage} 次`} />
            <StatCard label="平均入睡感受" value={report.avgSleepEase.toFixed(1)} note="4 分为最高" />
            <StatCard label="醒来恢复" value={report.avgMorning.toFixed(1)} note="4 分为最高" />
            <StatCard label="适合声音" value={report.topSoundType ? soundTypeLabels[report.topSoundType] : '积累中'} />
          </View>

          <AppCard>
            <Text style={styles.cardTitle}>效果最好的内容 Top 3</Text>
            {report.topContent.map((score, index) => {
              const content = contents.find((item) => item.id === score.contentId);
              return (
                <Text key={score.contentId} style={styles.row}>
                  {index + 1}. {content?.title ?? score.contentId} · {score.effectScore.toFixed(0)} 分 · {score.totalSessions} 次
                </Text>
              );
            })}
          </AppCard>

          <AppCard>
            <Text style={styles.cardTitle}>效果较差的内容</Text>
            {report.weakContent.length ? report.weakContent.map((score) => (
              <Text key={score.contentId} style={styles.row}>{contents.find((item) => item.id === score.contentId)?.title ?? score.contentId} · {score.effectScore.toFixed(0)} 分</Text>
            )) : <Text style={styles.muted}>暂时没有明显较差内容。</Text>}
          </AppCard>

          <AppCard>
            <Text style={styles.cardTitle}>效果趋势</Text>
            <Text style={styles.muted}>趋势图将在积累更多夜间反馈后显示。</Text>
          </AppCard>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingTop: 64, paddingBottom: 120, gap: spacing.lg },
  title: { color: colors.text, fontSize: 28, fontWeight: '900' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: spacing.md },
  row: { color: colors.textMuted, paddingVertical: spacing.sm, lineHeight: 21 },
  muted: { color: colors.textMuted, lineHeight: 21 },
});
