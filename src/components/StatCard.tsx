import { StyleSheet, Text } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { AppCard } from './AppCard';

type Props = {
  label: string;
  value: string;
  note?: string;
};

export function StatCard({ label, value, note }: Props) {
  return (
    <AppCard style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
    gap: spacing.xs,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
  },
  value: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
  },
  note: {
    color: colors.textSubtle,
    fontSize: 12,
  },
});
