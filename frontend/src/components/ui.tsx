import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../theme';
import { ArrowDownLeftIcon, ArrowUpRightIcon } from './icons';
import type { Transaction } from '../api/types';
import { formatDateTime, formatTaka } from '../utils/format';

/* ---------------------------------- Button --------------------------------- */

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, style }: ButtonProps) {
  const isDisabled = disabled || loading;
  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.red
        : variant === 'secondary'
          ? colors.primarySoft
          : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' ? colors.white : colors.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1 },
        variant === 'primary' && !isDisabled ? shadow.float : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
      )}
    </Pressable>
  );
}

/* -------------------------------- TextField ------------------------------- */

interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string;
}

export function TextField({ label, error, hint, style, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginBottom: spacing.lg }}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          { borderColor: error ? colors.red : focused ? colors.primary : colors.line },
          style,
        ]}
      />
      {error ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : hint ? (
        <Text style={styles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  );
}

/* ----------------------------------- Card ---------------------------------- */

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/* ------------------------------ ScreenHeader ------------------------------- */

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}

export function ScreenHeader({ title, subtitle, onBack, right }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        {onBack ? (
          <Pressable onPress={onBack} style={styles.backButton} hitSlop={10}>
            <Text style={styles.backChevron}>‹</Text>
          </Pressable>
        ) : (
          <View style={{ width: 8 }} />
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{title}</Text>
          {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
        </View>
        {right ?? <View style={{ width: 8 }} />}
      </View>
    </View>
  );
}

/* ------------------------------ TransactionRow ----------------------------- */

export function TransactionRow({
  tx,
  myId,
  onPress,
}: {
  tx: Transaction;
  myId: string;
  onPress?: () => void;
}) {
  const isSent = tx.direction === 'sent';
  const counterparty = isSent ? tx.receiver.id : tx.sender.id;
  const initials = isSent ? '↑' : '↓';

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.txRow, pressed && { opacity: 0.7 }]}>
      <View
        style={[
          styles.txAvatar,
          { backgroundColor: isSent ? colors.primarySoft : colors.greenSoft },
        ]}
      >
        {isSent ? (
          <ArrowUpRightIcon color={colors.primary} size={20} />
        ) : (
          <ArrowDownLeftIcon color={colors.green} size={20} />
        )}
        <Text style={{ fontSize: 0 }}>{initials}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.txTitle} numberOfLines={1}>
          {isSent ? 'Sent to' : 'Received from'} {counterparty}
        </Text>
        <Text style={styles.txMeta} numberOfLines={1}>
          {tx.description ? `${tx.description} · ` : ''}
          {formatDateTime(tx.created_at)}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.txAmount, { color: isSent ? colors.ink : colors.green }]}>
          {isSent ? '-' : '+'}
          {formatTaka(tx.amount_cents)}
        </Text>
        <Text style={styles.txStatus}>{tx.status}</Text>
      </View>
    </Pressable>
  );
}

/* --------------------------------- EmptyState ------------------------------ */

export function EmptyState({ icon, title, subtitle }: { icon: string; title: string; subtitle?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={{ fontSize: 40 }}>{icon}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

/* --------------------------------- StatusDot ------------------------------- */

export function StatusDot({ status }: { status: 'checking' | 'online' | 'offline' }) {
  const color =
    status === 'online' ? colors.green : status === 'offline' ? colors.red : colors.amber;
  return (
    <View style={[styles.dot, { backgroundColor: color }]} />
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },

  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSoft,
    marginBottom: 6,
  },
  input: {
    height: 52,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.card,
  },
  fieldError: { fontSize: 12.5, color: colors.red, marginTop: 5 },
  fieldHint: { fontSize: 12.5, color: colors.muted, marginTop: 5 },

  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },

  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  backChevron: { fontSize: 28, color: colors.ink, marginTop: -4 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: colors.ink },
  headerSubtitle: { fontSize: 13, color: colors.muted, marginTop: 2 },

  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 12,
  },
  txAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  txMeta: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  txAmount: { fontSize: 15.5, fontWeight: '800' },
  txStatus: { fontSize: 11, color: colors.muted, marginTop: 2, textTransform: 'capitalize' },

  empty: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.inkSoft },
  emptySubtitle: { fontSize: 13.5, color: colors.muted, textAlign: 'center', paddingHorizontal: 32 },

  dot: { width: 9, height: 9, borderRadius: 5 },
});
