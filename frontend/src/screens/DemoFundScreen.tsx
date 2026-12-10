import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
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
import { formatTaka, validateAmount } from '../utils/format';
import type { MainStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<MainStackParamList, 'DemoFund'>;

const DEFAULT_ADMIN_TOKEN = 'change-me-admin-token';
const QUICK = ['50', '100', '500', '1000'];

export default function DemoFundScreen({ navigation }: Props) {
  const { user, refresh } = useAuth();
  const [amount, setAmount] = useState('100');
  const [amountError, setAmountError] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState(DEFAULT_ADMIN_TOKEN);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [doneCents, setDoneCents] = useState<number | null>(null);

  const onSubmit = async () => {
    setFormError(null);
    const err = validateAmount(amount);
    if (err) {
      setAmountError(err);
      return;
    }
    setAmountError(null);
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.demoFund(adminToken.trim(), user.id, parseFloat(amount).toFixed(2));
      await refresh().catch(() => undefined);
      setDoneCents(res.wallet.balance_cents);
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  if (doneCents !== null) {
    return (
      <View style={styles.doneWrap}>
        <CheckCircleIcon size={96} />
        <Text style={styles.doneTitle}>Money added!</Text>
        <Text style={styles.doneAmount}>{formatTaka(doneCents)}</Text>
        <Text style={styles.doneSub}>is now your wallet balance</Text>
        <Button
          title="Done"
          onPress={() => navigation.goBack()}
          style={{ alignSelf: 'stretch', marginTop: spacing.xl }}
        />
        <Button
          title="Add more"
          variant="secondary"
          onPress={() => setDoneCents(null)}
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
        title="Add Money"
        subtitle={`Demo top-up · Balance ${formatTaka(user?.balance_cents ?? 0)}`}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>🧪 Science-fest demo mode</Text>
          <Text style={styles.noticeBody}>
            This top-up uses the backend's demo-fund endpoint (disabled in production). It needs the
            admin token configured on the server.
          </Text>
        </View>

        <Card>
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
          />
          <View style={styles.quickRow}>
            {QUICK.map((q) => (
              <Text
                key={q}
                onPress={() => {
                  setAmount(q);
                  setAmountError(null);
                }}
                style={styles.quickChip}
              >
                ৳{q}
              </Text>
            ))}
          </View>

          <TextField
            label="Admin token"
            placeholder="X-Admin-Token value"
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            value={adminToken}
            onChangeText={setAdminToken}
            hint="Default: change-me-admin-token"
          />

          {formError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          <Button title="Add money" onPress={() => void onSubmit()} loading={loading} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  notice: {
    backgroundColor: colors.amberSoft,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  noticeTitle: { fontSize: 14.5, fontWeight: '800', color: colors.amber },
  noticeBody: { fontSize: 13, color: colors.inkSoft, marginTop: 5, lineHeight: 19 },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: -6, marginBottom: spacing.md, flexWrap: 'wrap' },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    color: colors.primaryDark,
    fontWeight: '800',
    fontSize: 13.5,
    overflow: 'hidden',
  },
  errorBox: {
    backgroundColor: colors.redSoft,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  errorText: { color: colors.red, fontSize: 13.5, fontWeight: '600' },
  doneWrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  doneTitle: { fontSize: 24, fontWeight: '900', color: colors.ink, marginTop: spacing.lg },
  doneAmount: { fontSize: 40, fontWeight: '900', color: colors.primary, marginTop: spacing.sm },
  doneSub: { fontSize: 14.5, color: colors.muted, marginTop: 4 },
});
