import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { api, friendlyError } from '../api/client';
import { Button, Card, ScreenHeader, TextField } from '../components/ui';
import { CheckCircleIcon } from '../components/icons';
import { useAuth } from '../store/auth';
import { colors, radius, spacing } from '../theme';
import { PHONE_HINT, formatTaka, makeIdempotencyKey, normalizePhone, validateAmount } from '../utils/format';
import type { MainStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<MainStackParamList, 'SendMoney'>;

const QUICK_AMOUNTS = ['10', '50', '100', '500'];

export default function SendMoneyScreen({ navigation, route }: Props) {
  const { token, user, refresh } = useAuth();
  const presetRecipient = route.params?.recipient ?? '';

  const [recipient, setRecipient] = useState(presetRecipient);
  const [amount, setAmount] = useState(route.params?.presetAmount ?? '');
  const [description, setDescription] = useState('');
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<{ txId: string; to: string; amount: string } | null>(null);

  const balanceCents = user?.balance_cents ?? 0;

  const parsedAmountCents = useMemo(() => {
    const v = parseFloat(amount);
    return Number.isFinite(v) ? Math.round(v * 100) : 0;
  }, [amount]);

  const validateAndConfirm = () => {
    setFormError(null);
    const normalized = normalizePhone(recipient);
    if (!normalized) {
      setRecipientError(PHONE_HINT);
      return;
    }
    setRecipientError(null);

    const amountErr = validateAmount(amount);
    if (amountErr) {
      setAmountError(amountErr);
      return;
    }
    setAmountError(null);

    if (parsedAmountCents > balanceCents) {
      setAmountError(`Insufficient balance (you have ${formatTaka(balanceCents)})`);
      return;
    }

    setConfirming(true);
  };

  const submit = async () => {
    if (!token) return;
    const normalized = normalizePhone(recipient)!;
    setLoading(true);
    setFormError(null);
    try {
      const res = await api.transfer(token, {
        recipient: normalized,
        amount: parseFloat(amount).toFixed(2),
        description: description.trim(),
        idempotency_key: makeIdempotencyKey(),
      });
      await refresh().catch(() => undefined);
      setDone({
        txId: res.transaction.id,
        to: res.transaction.receiver_user_id,
        amount: formatTaka(res.transaction.amount_cents),
      });
      setConfirming(false);
    } catch (e) {
      setFormError(friendlyError(e));
      setConfirming(false);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <View style={styles.successWrap}>
        <CheckCircleIcon size={96} />
        <Text style={styles.successTitle}>Money sent!</Text>
        <Text style={styles.successAmount}>{done.amount}</Text>
        <Text style={styles.successTo}>to {done.to}</Text>
        <View style={styles.successTxBox}>
          <Text style={styles.successTxLabel}>Transaction ID</Text>
          <Text style={styles.successTxId}>{done.txId}</Text>
        </View>
        <Button
          title="Done"
          onPress={() => navigation.goBack()}
          style={{ alignSelf: 'stretch', marginTop: spacing.xl }}
        />
        <Button
          title="Send more money"
          variant="secondary"
          onPress={() => {
            setDone(null);
            setRecipient('');
            setAmount('');
            setDescription('');
          }}
          style={{ alignSelf: 'stretch', marginTop: spacing.sm }}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader
        title="Send Money"
        subtitle={`Balance: ${formatTaka(balanceCents)}`}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Card>
          <TextField
            label="Recipient phone number"
            placeholder="01XXXXXXXXX"
            keyboardType="phone-pad"
            autoCapitalize="none"
            value={recipient}
            onChangeText={(t) => {
              setRecipient(t);
              if (recipientError) setRecipientError(null);
            }}
            error={recipientError}
            hint="11 digits, starts with 01"
            editable={!confirming}
          />

          <TextField
            label="Amount (৳)"
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={(t) => {
              setAmount(t.replace(/[^\d.]/g, ''));
              if (amountError) setAmountError(null);
            }}
            error={amountError}
            editable={!confirming}
          />

          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((q) => (
              <Pressable
                key={q}
                disabled={confirming}
                onPress={() => {
                  setAmount(q);
                  setAmountError(null);
                }}
                style={styles.quickChip}
              >
                <Text style={styles.quickChipText}>৳{q}</Text>
              </Pressable>
            ))}
          </View>

          <TextField
            label="Description (optional)"
            placeholder="What's it for?"
            value={description}
            onChangeText={setDescription}
            maxLength={200}
            editable={!confirming}
          />

          {formError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          {confirming ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmTitle}>Confirm transfer</Text>
              <Text style={styles.confirmLine}>
                Send <Text style={styles.confirmAmount}>{formatTaka(parsedAmountCents)}</Text> to{' '}
                <Text style={styles.confirmPhone}>{normalizePhone(recipient)}</Text>?
              </Text>
              {description.trim() ? <Text style={styles.confirmDesc}>"{description.trim()}"</Text> : null}
              <View style={styles.confirmButtons}>
                <Button
                  title="Back"
                  variant="secondary"
                  onPress={() => setConfirming(false)}
                  style={{ flex: 1 }}
                />
                <Button title="Confirm & Send" onPress={() => void submit()} loading={loading} style={{ flex: 1.4 }} />
              </View>
            </View>
          ) : (
            <Button title="Review transfer" onPress={validateAndConfirm} />
          )}
        </Card>

        <Text style={styles.hint}>
          Transfers are final and instant. Double-check the phone number before confirming.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: -6, marginBottom: spacing.md },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primarySoft2,
  },
  quickChipText: { color: colors.primaryDark, fontWeight: '800', fontSize: 13.5 },
  errorBox: {
    backgroundColor: colors.redSoft,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  errorText: { color: colors.red, fontSize: 13.5, fontWeight: '600' },
  confirmBox: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: 6,
  },
  confirmTitle: { fontSize: 15, fontWeight: '800', color: colors.primaryDark },
  confirmLine: { fontSize: 15, color: colors.ink, lineHeight: 22 },
  confirmAmount: { fontWeight: '900', color: colors.primary },
  confirmPhone: { fontWeight: '800' },
  confirmDesc: { fontSize: 13, color: colors.muted, fontStyle: 'italic' },
  confirmButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  hint: {
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
  successWrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  successTitle: { fontSize: 24, fontWeight: '900', color: colors.ink, marginTop: spacing.lg },
  successAmount: { fontSize: 40, fontWeight: '900', color: colors.primary, marginTop: spacing.sm },
  successTo: { fontSize: 15, color: colors.muted, marginTop: 4 },
  successTxBox: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    minWidth: 220,
  },
  successTxLabel: { fontSize: 11.5, color: colors.muted, fontWeight: '700', textTransform: 'uppercase' },
  successTxId: { fontSize: 15, fontWeight: '800', color: colors.ink, marginTop: 4 },
});
