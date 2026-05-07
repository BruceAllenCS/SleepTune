import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ContentItem, externalPlatformLabels, soundTypeLabels } from '../types';
import { AppCard } from './AppCard';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

type Props = {
  content: ContentItem;
  onPress: () => void;
};

export function ContentCard({ content, onPress }: Props) {
  return (
    <Pressable onPress={onPress}>
      <AppCard style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.type}>
            {content.delivery === 'EXTERNAL_VIDEO' && content.externalPlatform
              ? externalPlatformLabels[content.externalPlatform]
              : soundTypeLabels[content.type]}
          </Text>
        </View>
        <Text style={styles.description}>{content.description}</Text>
        <View style={styles.tags}>
          {content.tags.slice(0, 4).map((tag) => (
            <Text key={tag} style={styles.tag}>{tag}</Text>
          ))}
        </View>
        <Text style={styles.meta}>
          推荐场景：{content.recommendedFor.length} 个目标 · {content.durationMinutes} 分钟 · {content.delivery === 'EXTERNAL_VIDEO' ? '跳转播放' : '音频播放'}
        </Text>
      </AppCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  type: {
    color: colors.primary,
    fontWeight: '700',
  },
  description: {
    color: colors.textMuted,
    lineHeight: 20,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tag: {
    color: colors.textMuted,
    backgroundColor: colors.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    fontSize: 12,
  },
  meta: {
    color: colors.textSubtle,
    fontSize: 12,
  },
});
