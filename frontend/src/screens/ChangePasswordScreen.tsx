import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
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
import { useAuth } from '../store/auth';
import { colors, radius, spacing } from '../theme';
import { validatePassword } from '../utils/format';
import type { MainStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<MainStackParamList, 'ChangePassword'>;

export default function ChangePasswordScreen({ navigation }: Props) {
  const { token } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async () => {
    setFormError(null);
    const nextErrors: typeof errors = {};
    if (!current) nextErrors.current = 'Current password is required';
    const pwError = validatePassword(next);
    if (pwError) nextErrors.next = pwError;
    if (confirm !== next) nextErrors.confirm = 'Passwords do not match';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (!token) return;
    setLoading(true);
    try {
      await api.changePassword(token, current, next);
      setDone(true);
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <View style={styles.doneWrap}>
        <Text style={{ fontSize: 56 }}>🔐</Text>
        <Text style={styles.doneTitle}>Password changed</Text>
        <Text style={styles.doneSub}>Use your new password the next time you log in.</Text>
        <Button title="Done" onPress={() => navigation.goBack()} style={{ alignSelf: 'stretch', marginTop: spacing.xl }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader title="Change Password" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Card>
          <TextField
            label="Current password"
            secureTextEntry={!show}
            autoCapitalize="none"
            value={current}
            onChangeText={(t) => {
              setCurrent(t);
              if (errors.current) setErrors((e) => ({ ...e, current: undefined }));
            }}
            error={errors.current}
          />
          <TextField
            label="New password"
            placeholder="At least 8 characters"
            secureTextEntry={!show}
            autoCapitalize="none"
            value={next}
            onChangeText={(t) => {
              setNext(t);
              if (errors.next) setErrors((e) => ({ ...e, next: undefined }));
            }}
            error={errors.next}
          />
          <TextField
            label="Confirm new password"
            secureTextEntry={!show}
            autoCapitalize="none"
            value={confirm}
            onChangeText={(t) => {
              setConfirm(t);
              if (errors.confirm) setErrors((e) => ({ ...e, confirm: undefined }));
            }}
            error={errors.confirm}
          />

          <Pressable onPress={() => setShow((s) => !s)} hitSlop={8}>
            <Text style={styles.showLink}>{show ? 'Hide passwords' : 'Show passwords'}</Text>
          </Pressable>

          {formError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          <Button title="Update password" onPress={() => void onSubmit()} loading={loading} style={{ marginTop: spacing.sm }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg },
  showLink: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    alignSelf: 'flex-end',
    marginBottom: spacing.sm,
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
  doneTitle: { fontSize: 24, fontWeight: '900', color: colors.ink, marginTop: spacing.md },
  doneSub: { fontSize: 14.5, color: colors.muted, textAlign: 'center', marginTop: spacing.sm },
});
