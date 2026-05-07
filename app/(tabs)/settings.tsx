import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { AppButton } from '../../src/components/AppButton';
import { AppCard } from '../../src/components/AppCard';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { useAppStore } from '../../src/store/useAppStore';
import { SleepGoal, sleepGoalLabels } from '../../src/types';

const goals: SleepGoal[] = ['FALL_ASLEEP_FASTER', 'REDUCE_NIGHT_AWAKENING', 'RELAX_ANXIETY', 'AVOID_ALL_NIGHT_AUDIO', 'BUILD_SLEEP_ROUTINE'];
const timerOptions = [15, 30, 45, 60];

export default function SettingsScreen() {
  const router = useRouter();
  const {
    userProfile,
    updateUserProfile,
    clearAllData,
    healthSyncStatus,
    requestAppleHealthAuthorization,
    syncAppleHealthSleepSamples,
  } = useAppStore();
  const [saving, setSaving] = useState(false);

  if (!userProfile) return null;

  const toggleGoal = async (goal: SleepGoal) => {
    const next = userProfile.sleepGoal.includes(goal)
      ? userProfile.sleepGoal.filter((item) => item !== goal)
      : [...userProfile.sleepGoal, goal];
    await updateUserProfile({ sleepGoal: next.length ? next : [goal] });
  };

  const clearData = () => {
    Alert.alert('清空本地数据', '这会删除偏好、播放记录和反馈，内容库 mock 数据会保留。', [
      { text: '取消', style: 'cancel' },
      {
        text: '清空',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          await clearAllData();
          setSaving(false);
          router.replace('/onboarding');
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>设置</Text>
      <AppCard style={styles.card}>
        <Text style={styles.cardTitle}>睡眠目标</Text>
        {goals.map((goal) => (
          <Pressable key={goal} onPress={() => void toggleGoal(goal)} style={[styles.choice, userProfile.sleepGoal.includes(goal) && styles.choiceSelected]}>
            <Text style={styles.choiceText}>{sleepGoalLabels[goal]}</Text>
          </Pressable>
        ))}
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={styles.cardTitle}>常见作息</Text>
        <Text style={styles.label}>上床时间</Text>
        <TextInput value={userProfile.usualBedTime} onChangeText={(value) => void updateUserProfile({ usualBedTime: value })} style={styles.input} />
        <Text style={styles.label}>起床时间</Text>
        <TextInput value={userProfile.usualWakeTime} onChangeText={(value) => void updateUserProfile({ usualWakeTime: value })} style={styles.input} />
      </AppCard>

      <AppCard style={styles.card}>
        <SwitchRow title="智能停止" value={userProfile.smartStopEnabled} onValueChange={(value) => void updateUserProfile({ smartStopEnabled: value })} />
        <SwitchRow title="默认音量渐弱" value={userProfile.defaultFadeOutEnabled} onValueChange={(value) => void updateUserProfile({ defaultFadeOutEnabled: value })} />
        <Text style={styles.label}>默认定时时长</Text>
        <View style={styles.timerRow}>
          {timerOptions.map((minutes) => (
            <Pressable key={minutes} onPress={() => void updateUserProfile({ defaultTimerMinutes: minutes })} style={[styles.timerChip, userProfile.defaultTimerMinutes === minutes && styles.timerChipSelected]}>
              <Text style={styles.choiceText}>{minutes} 分钟</Text>
            </Pressable>
          ))}
        </View>
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={styles.cardTitle}>Apple Health</Text>
        <Text style={styles.note}>读取 Apple Health 睡眠记录用于趋势和推荐解释；播放结束后可写入睡前放松分钟。SleepTune 不写入睡眠记录。</Text>
        <Text style={styles.healthStatus}>
          状态：{healthSyncStatus?.permissionState ?? 'NOT_DETERMINED'}
        </Text>
        {healthSyncStatus?.lastError ? <Text style={styles.errorText}>{healthSyncStatus.lastError}</Text> : null}
        <View style={styles.healthActions}>
          <AppButton title="连接" onPress={() => void requestAppleHealthAuthorization()} style={styles.healthButton} />
          <AppButton title="同步睡眠" variant="secondary" onPress={() => void syncAppleHealthSleepSamples()} style={styles.healthButton} />
        </View>
        <SwitchRow
          title="写入放松分钟"
          value={userProfile.healthWriteRelaxationEnabled}
          onValueChange={(value) => void updateUserProfile({ healthWriteRelaxationEnabled: value })}
          disabled={!userProfile.appleHealthEnabled}
        />
      </AppCard>

      <AppCard>
        <Text style={styles.cardTitle}>说明</Text>
        <Text style={styles.note}>SleepTune 仅用于助眠内容推荐和睡前放松辅助，不提供医学诊断或治疗建议。</Text>
      </AppCard>

      <AppButton title={saving ? '清空中...' : '清空本地数据'} variant="danger" onPress={clearData} disabled={saving} />
    </ScrollView>
  );
}

function SwitchRow({ title, value, onValueChange, disabled }: { title: string; value: boolean; onValueChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <View style={styles.switchRow}>
      <Text style={styles.switchTitle}>{title}</Text>
      <Switch value={value} onValueChange={onValueChange} disabled={disabled} trackColor={{ true: colors.primaryDeep, false: colors.border }} thumbColor={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingTop: 64, paddingBottom: 120, gap: spacing.lg },
  title: { color: colors.text, fontSize: 28, fontWeight: '900' },
  card: { gap: spacing.md },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  choice: { padding: spacing.md, borderRadius: 14, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.border },
  choiceSelected: { borderColor: colors.primary },
  choiceText: { color: colors.text, fontWeight: '700' },
  label: { color: colors.textMuted, fontWeight: '700', marginTop: spacing.sm },
  input: { backgroundColor: colors.surfaceSoft, color: colors.text, padding: spacing.md, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  switchTitle: { color: colors.text, fontWeight: '800' },
  timerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  timerChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 999, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.border },
  timerChipSelected: { borderColor: colors.primary },
  note: { color: colors.textMuted, lineHeight: 21 },
  healthStatus: { color: colors.primary, fontWeight: '800' },
  errorText: { color: colors.danger, lineHeight: 20 },
  healthActions: { flexDirection: 'row', gap: spacing.md },
  healthButton: { flex: 1 },
});
