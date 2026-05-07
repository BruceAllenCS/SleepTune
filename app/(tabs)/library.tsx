import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ContentCard } from '../../src/components/ContentCard';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { useAppStore } from '../../src/store/useAppStore';
import { ContentDelivery, SoundType, soundTypeLabels } from '../../src/types';

type LibraryFilter = SoundType | ContentDelivery | 'ALL';

const filters: LibraryFilter[] = ['ALL', 'RAIN', 'WHITE_NOISE', 'PINK_NOISE', 'BROWN_NOISE', 'OCEAN', 'FOREST', 'LIGHT_MUSIC', 'BREATHING', 'EXTERNAL_VIDEO'];

const filterLabel = (filter: LibraryFilter) => {
  if (filter === 'ALL') return '全部';
  if (filter === 'EXTERNAL_VIDEO') return 'B站视频';
  if (filter === 'AUDIO') return '音频';
  return soundTypeLabels[filter];
};

export default function LibraryScreen() {
  const router = useRouter();
  const contents = useAppStore((state) => state.contents);
  const [selected, setSelected] = useState<LibraryFilter>('ALL');

  const filtered = useMemo(
    () => {
      if (selected === 'ALL') return contents;
      if (selected === 'AUDIO' || selected === 'EXTERNAL_VIDEO') {
        return contents.filter((item) => item.delivery === selected);
      }
      return contents.filter((item) => item.type === selected);
    },
    [contents, selected],
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>内容库</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filters.map((filter) => (
          <Pressable key={filter} onPress={() => setSelected(filter)} style={[styles.chip, selected === filter && styles.chipSelected]}>
            <Text style={[styles.chipText, selected === filter && styles.chipTextSelected]}>
              {filterLabel(filter)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.list}>
        {filtered.map((content) => (
          <ContentCard key={content.id} content={content} onPress={() => router.push(`/player/${content.id}`)} />
        ))}
      </View>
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
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
  },
  filters: {
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceSoft,
  },
  chipText: {
    color: colors.textMuted,
    fontWeight: '700',
  },
  chipTextSelected: {
    color: colors.text,
  },
  list: {
    gap: spacing.md,
  },
});
