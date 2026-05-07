import { StyleSheet, Text, View } from 'react-native';
import { ContentItem, SleepSession, stopModeLabels } from '../types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { formatDateLabel } from '../utils/date';

type Props = {
  session: SleepSession;
  content?: ContentItem;
};

export function SessionRow({ session, content }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Text style={styles.title}>{content?.title ?? '未知内容'}</Text>
        <Text style={styles.meta}>{formatDateLabel(session.startedAt)} · {Math.round(session.actualDurationSeconds / 60)} 分钟 · {stopModeLabels[session.stopMode]}</Text>
      </View>
      <Text style={[styles.status, session.feedbackId && styles.done]}>{session.feedbackId ? '已反馈' : '待反馈'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  left: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontWeight: '700',
  },
  meta: {
    color: colors.textMuted,
    marginTop: spacing.xs,
    fontSize: 12,
  },
  status: {
    color: colors.warning,
    fontSize: 12,
    fontWeight: '700',
  },
  done: {
    color: colors.success,
  },
});
