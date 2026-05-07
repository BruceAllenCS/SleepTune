import { StyleSheet, Text, View } from 'react-native';
import { Recommendation, externalPlatformLabels, soundTypeLabels, stopModeLabels } from '../types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { AppCard } from './AppCard';
import { AppButton } from './AppButton';

type Props = {
  recommendation: Recommendation;
  onStart: () => void;
};

export function RecommendationCard({ recommendation, onStart }: Props) {
  return (
    <AppCard style={styles.card}>
      <Text style={styles.label}>今晚推荐</Text>
      <Text style={styles.title}>{recommendation.content.title}</Text>
      <Text style={styles.type}>
        {recommendation.content.delivery === 'EXTERNAL_VIDEO' && recommendation.content.externalPlatform
          ? `${externalPlatformLabels[recommendation.content.externalPlatform]}外部视频`
          : soundTypeLabels[recommendation.content.type]}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{recommendation.timerMinutes} 分钟</Text>
        {recommendation.content.delivery === 'EXTERNAL_VIDEO' ? (
          <Text style={styles.meta}>跳转播放</Text>
        ) : (
          <>
            <Text style={styles.meta}>{stopModeLabels[recommendation.stopMode]}</Text>
            <Text style={styles.meta}>{recommendation.fadeOutEnabled ? '渐弱开启' : '不渐弱'}</Text>
          </>
        )}
      </View>
      <Text style={styles.reason}>{recommendation.reason}</Text>
      <AppButton title={recommendation.content.delivery === 'EXTERNAL_VIDEO' ? '打开推荐' : '开始助眠'} onPress={onStart} />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    borderColor: colors.primaryDeep,
  },
  label: {
    color: colors.primary,
    fontWeight: '700',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  type: {
    color: colors.textMuted,
    fontSize: 16,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  meta: {
    color: colors.text,
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    overflow: 'hidden',
  },
  reason: {
    color: colors.textMuted,
    lineHeight: 21,
  },
});
