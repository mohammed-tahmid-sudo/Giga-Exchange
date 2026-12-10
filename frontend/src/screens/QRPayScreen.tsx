import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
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
import { formatTaka, makeIdempotencyKey, validateAmount } from '../utils/format';
import type { MainStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<MainStackParamList, 'QRPay'>;

/** Step 1: resolve the scanned payload -> show who it is. Step 2: enter amount & send. */
export default function QRPayScreen({ navigation, route }: Props) {
  const { token, refresh } = useAuth();
  const [payee, setPayee] = useState<string | null>(null);
  const [resolving, setResolving] = useState(true);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const [amount, setAmount] = useState('');
  const [amountError, setAmountError] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ txId: string; amount: string } | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await api.resolveQr(route.params.payload);
        if (alive) setPayee(res.user.phone_number);
      } catch (e) {
        if (alive) setResolveError(friendlyError(e));
      } finally {
        if (alive) setResolving(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [route.params.payload]);

  const onReview = () => {
    setFormError(null);
    const err = validateAmount(amount);
    if (err) {
      setAmountError(err);
      return;
    }
    setAmountError(null);
    setConfirming(true);
  };

  const submit = async () => {
    if (!token || !payee) return;
    setLoading(true);
    setFormError(null);
    try {
      const res = await api.transfer(token, {
        recipient: payee,
        amount: parseFloat(amount).toFixed(2),
        description: description.trim(),
        idempotency_key: makeIdempotencyKey(),
      });
      await refresh().catch(() => undefined);
      setDone({ txId: res.transaction.id, amount: formatTaka(res.transaction.amount_cents) });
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
        <Text style={styles.successTitle}>Payment sent!</Text>
        <Text style={styles.successAmount}>{done.amount}</Text>
        <Text style={styles.successTo}>to {payee}</Text>
        <View style={styles.successTxBox}>
          <Text style={styles.successTxLabel}>Transaction ID</Text>
          <Text style={styles.successTxId}>{done.txId}</Text>
        </View>
        <Button
          title="Done"
          onPress={() => navigation.popToTop()}
          style={{ alignSelf: 'stretch', marginTop: spacing.xl }}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader title="Scan & Pay" subtitle="Pay to a Taka Pathao QR" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>QR</Text>
          </View>
          {resolving ? (
            <View style={{ alignItems: 'center', gap: 10, marginTop: spacing.md }}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.payeeLabel}>Resolving QR code…</Text>
            </View>
          ) : resolveError ? (
            <View style={{ alignItems: 'center', gap: 8, marginTop: spacing.md }}>
              <Text style={styles.errorEmoji}>⚠️</Text>
              <Text style={styles.errorText}>{resolveError}</Text>
              <Button title="Go back" variant="secondary" onPress={() => navigation.goBack()} />
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 4, marginTop: spacing.md }}>
              <Text style={styles.payeeLabel}>Paying</Text>
              <Text style={styles.payeePhone}>{payee}</Text>
              <View style={styles.verifiedChip}>
                <Text style={styles.verifiedText}>✓ Verified Taka Pathao user</Text>
              </View>
            </View>
          )}
        </Card>

        {!resolving && !resolveError && payee ? (
          <Card style={{ marginTop: spacing.lg }}>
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
            <TextField
              label="Description (optional)"
              placeholder="e.g. Lunch, Ticket…"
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
                <Text style={styles.confirmTitle}>Confirm payment</Text>
                <Text style={styles.confirmLine}>
                  Pay <Text style={styles.confirmAmount}>{formatTaka(Math.round(parseFloat(amount || '0') * 100))}</Text>{' '}
                  to <Text style={styles.confirmPhone}>{payee}</Text>?
                </Text>
                <View style={styles.confirmButtons}>
                  <Button title="Back" variant="secondary" onPress={() => setConfirming(false)} style={{ flex: 1 }} />
                  <Button title="Confirm & Pay" onPress={() => void submit()} loading={loading} style={{ flex: 1.4 }} />
                </View>
              </View>
            ) : (
              <Button title="Review payment" onPress={onReview} />
            )}
          </Card>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primarySoft2,
  },
  avatarText: { fontSize: 22, fontWeight: '900', color: colors.primary },
  payeeLabel: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  payeePhone: { fontSize: 22, fontWeight: '900', color: colors.ink },
  verifiedChip: {
    backgroundColor: colors.greenSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    marginTop: 6,
  },
  verifiedText: { color: colors.green, fontSize: 12.5, fontWeight: '800' },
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
  confirmButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  errorBox: {
    backgroundColor: colors.redSoft,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  errorText: { color: colors.red, fontSize: 13.5, fontWeight: '600', textAlign: 'center' },
  errorEmoji: { fontSize: 34 },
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
