import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { AppButton } from '../src/components/AppButton';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { SleepGoal, SoundType, sleepGoalLabels, soundTypeLabels } from '../src/types';
import { useAppStore } from '../src/store/useAppStore';

const goals: SleepGoal[] = ['FALL_ASLEEP_FASTER', 'REDUCE_NIGHT_AWAKENING', 'RELAX_ANXIETY', 'AVOID_ALL_NIGHT_AUDIO', 'BUILD_SLEEP_ROUTINE'];
const soundTypes: SoundType[] = ['RAIN', 'WHITE_NOISE', 'PINK_NOISE', 'BROWN_NOISE', 'OCEAN', 'FOREST', 'LIGHT_MUSIC', 'BREATHING'];

export default function OnboardingScreen() {
  const router = useRouter();
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const [step, setStep] = useState(0);
  const [sleepGoal, setSleepGoal] = useState<SleepGoal[]>(['FALL_ASLEEP_FASTER']);
  const [usualBedTime, setUsualBedTime] = useState('23:00');
  const [usualWakeTime, setUsualWakeTime] = useState('07:00');
  const [preferredSoundTypes, setPreferredSoundTypes] = useState<SoundType[]>(['RAIN']);
  const [smartStopEnabled, setSmartStopEnabled] = useState(true);

  const toggleGoal = (goal: SleepGoal) => {
    setSleepGoal((current) => current.includes(goal) ? current.filter((item) => item !== goal) : [...current, goal]);
  };

  const toggleSound = (type: SoundType) => {
    setPreferredSoundTypes((current) => current.includes(type) ? current.filter((item) => item !== type) : [...current, type]);
  };

  const finish = async () => {
    await completeOnboarding({
      sleepGoal,
      usualBedTime,
      usualWakeTime,
      preferredSoundTypes,
      smartStopEnabled,
      defaultTimerMinutes: 30,
      defaultFadeOutEnabled: sleepGoal.includes('AVOID_ALL_NIGHT_AUDIO'),
    });
    router.replace('/(tabs)');
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>SleepTune</Text>
      <Text style={styles.title}>设置今晚的助眠偏好</Text>
      <Text style={styles.subtitle}>用几个选择建立本地推荐，不需要账号。</Text>

      {step === 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>你的睡眠目标</Text>
          {goals.map((goal) => (
            <Choice key={goal} label={sleepGoalLabels[goal]} selected={sleepGoal.includes(goal)} onPress={() => toggleGoal(goal)} />
          ))}
        </View>
      ) : null}

      {step === 1 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>常见作息</Text>
          <Text style={styles.label}>上床时间</Text>
          <TextInput value={usualBedTime} onChangeText={setUsualBedTime} style={styles.input} placeholder="23:00" placeholderTextColor={colors.textSubtle} />
          <Text style={styles.label}>起床时间</Text>
          <TextInput value={usualWakeTime} onChangeText={setUsualWakeTime} style={styles.input} placeholder="07:00" placeholderTextColor={colors.textSubtle} />
        </View>
      ) : null}

      {step === 2 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>喜欢的声音</Text>
          <View style={styles.grid}>
            {soundTypes.map((type) => (
              <Choice key={type} label={soundTypeLabels[type]} selected={preferredSoundTypes.includes(type)} onPress={() => toggleSound(type)} compact />
            ))}
          </View>
        </View>
      ) : null}

      {step === 3 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>智能停止</Text>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>开启疑似入睡后渐弱</Text>
              <Text style={styles.subtitle}>结合时间、手机静止和无操作状态，触发后先降低音量再停止。</Text>
            </View>
            <Switch value={smartStopEnabled} onValueChange={setSmartStopEnabled} trackColor={{ true: colors.primaryDeep, false: colors.border }} thumbColor={colors.primary} />
          </View>
        </View>
      ) : null}

      <View style={styles.footer}>
        {step > 0 ? <AppButton title="上一步" variant="secondary" onPress={() => setStep((value) => value - 1)} style={styles.footerButton} /> : null}
        <AppButton
          title={step === 3 ? '完成设置' : '下一步'}
          onPress={step === 3 ? finish : () => setStep((value) => value + 1)}
          disabled={sleepGoal.length === 0 || preferredSoundTypes.length === 0}
          style={styles.footerButton}
        />
      </View>
    </ScrollView>
  );
}

function Choice({ label, selected, onPress, compact }: { label: string; selected: boolean; onPress: () => void; compact?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.choice, compact && styles.choiceCompact, selected && styles.choiceSelected]}>
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
    paddingTop: 72,
    gap: spacing.lg,
  },
  kicker: {
    color: colors.primary,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '900',
  },
  subtitle: {
    color: colors.textMuted,
    lineHeight: 21,
  },
  section: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  choice: {
    minHeight: 52,
    borderRadius: 18,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  choiceCompact: {
    width: '48%',
  },
  choiceSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceSoft,
  },
  choiceText: {
    color: colors.textMuted,
    fontWeight: '700',
  },
  choiceTextSelected: {
    color: colors.text,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontWeight: '700',
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    color: colors.text,
    fontSize: 18,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  switchTitle: {
    color: colors.text,
    fontWeight: '800',
    marginBottom: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  footerButton: {
    flex: 1,
  },
});
