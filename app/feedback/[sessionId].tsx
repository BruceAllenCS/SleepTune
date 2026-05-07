import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../src/components/AppButton';
import { AppCard } from '../../src/components/AppCard';
import { EmptyState } from '../../src/components/EmptyState';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { useAppStore } from '../../src/store/useAppStore';

const sleepEaseOptions = [
  { label: '很快睡着', value: 4 },
  { label: '还可以', value: 3 },
  { label: '有点困难', value: 2 },
  { label: '很难', value: 1 },
];
const recoveryOptions = [
  { label: '精力不错', value: 4 },
  { label: '一般', value: 3 },
  { label: '有点累', value: 2 },
  { label: '很疲惫', value: 1 },
];
const listenAgainOptions = [
  { label: '想', value: 3 },
  { label: '可以', value: 2 },
  { label: '不想', value: 1 },
];

export default function FeedbackScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const { sessions, contents, submitFeedback } = useAppStore();
  const session = sessions.find((item) => item.id === sessionId);
  const content = session ? contents.find((item) => item.id === session.contentId) : undefined;
  const [sleepEase, setSleepEase] = useState<number | null>(null);
  const [morningRecovery, setMorningRecovery] = useState<number | null>(null);
  const [listenAgain, setListenAgain] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!session || sleepEase == null || morningRecovery == null || listenAgain == null) return;
    setSubmitting(true);
    await submitFeedback(session.id, { sleepEase, morningRecovery, listenAgain });
    setSubmitting(false);
    router.replace('/(tabs)');
  };

  if (!session) {
    return (
      <View style={styles.center}>
        <EmptyState title="没有找到待反馈记录" />
        <AppButton title="返回首页" onPress={() => router.replace('/(tabs)')} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>昨晚反馈</Text>
      <Text style={styles.subtitle}>{content?.title ?? '助眠内容'} · 只需 3 个选择</Text>

      <Question title="昨晚入睡感觉如何？" options={sleepEaseOptions} value={sleepEase} onChange={setSleepEase} />
      <Question title="醒来感觉如何？" options={recoveryOptions} value={morningRecovery} onChange={setMorningRecovery} />
      <Question title="今晚还想听类似内容吗？" options={listenAgainOptions} value={listenAgain} onChange={setListenAgain} />

      <AppButton
        title={submitting ? '提交中...' : '提交反馈'}
        onPress={submit}
        disabled={submitting || sleepEase == null || morningRecovery == null || listenAgain == null}
      />
    </ScrollView>
  );
}

function Question({ title, options, value, onChange }: { title: string; options: { label: string; value: number }[]; value: number | null; onChange: (value: number) => void }) {
  return (
    <AppCard style={styles.question}>
      <Text style={styles.questionTitle}>{title}</Text>
      <View style={styles.options}>
        {options.map((option) => (
          <Pressable key={option.value} onPress={() => onChange(option.value)} style={[styles.option, value === option.value && styles.optionSelected]}>
            <Text style={[styles.optionText, value === option.value && styles.optionTextSelected]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingTop: 72, paddingBottom: 80, gap: spacing.lg },
  center: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: spacing.xl },
  title: { color: colors.text, fontSize: 30, fontWeight: '900' },
  subtitle: { color: colors.textMuted, lineHeight: 21 },
  question: { gap: spacing.md },
  questionTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  options: { gap: spacing.sm },
  option: { minHeight: 50, justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSoft, paddingHorizontal: spacing.lg },
  optionSelected: { borderColor: colors.primary },
  optionText: { color: colors.textMuted, fontWeight: '700' },
  optionTextSelected: { color: colors.text },
});
