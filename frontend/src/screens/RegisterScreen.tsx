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
import { friendlyError } from '../api/client';
import { Button, TextField } from '../components/ui';
import { LogoMark } from '../components/icons';
import { useAuth } from '../store/auth';
import { colors, radius, spacing } from '../theme';
import { PHONE_HINT, normalizePhone, validatePassword } from '../utils/format';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setFormError(null);
    const nextErrors: typeof errors = {};

    const normalized = normalizePhone(phone);
    if (!normalized) nextErrors.phone = PHONE_HINT;

    const pwError = validatePassword(password);
    if (pwError) nextErrors.password = pwError;

    if (!confirm) nextErrors.confirm = 'Please confirm your password';
    else if (confirm !== password) nextErrors.confirm = 'Passwords do not match';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      await register(normalized!, password, confirm);
      // AuthProvider flips the root navigator automatically.
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <LogoMark size={64} />
          <Text style={styles.brandName}>Create your wallet</Text>
          <Text style={styles.brandSub}>It only takes a minute</Text>
        </View>

        <View style={styles.card}>
          <TextField
            label="Phone number"
            placeholder="01XXXXXXXXX"
            keyboardType="phone-pad"
            autoCapitalize="none"
            value={phone}
            onChangeText={(t) => {
              setPhone(t);
              if (errors.phone) setErrors((e) => ({ ...e, phone: undefined }));
            }}
            error={errors.phone}
            hint="Exactly 11 digits, starts with 01"
          />
          <TextField
            label="Password"
            placeholder="At least 8 characters"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
            }}
            error={errors.password}
          />
          <TextField
            label="Confirm password"
            placeholder="Repeat your password"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            value={confirm}
            onChangeText={(t) => {
              setConfirm(t);
              if (errors.confirm) setErrors((e) => ({ ...e, confirm: undefined }));
            }}
            error={errors.confirm}
          />

          <Pressable onPress={() => setShowPassword((s) => !s)} hitSlop={8}>
            <Text style={styles.showPassword}>{showPassword ? 'Hide passwords' : 'Show passwords'}</Text>
          </Pressable>

          {formError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          <Button
            title="Create account"
            onPress={onSubmit}
            loading={loading}
            style={{ marginTop: spacing.sm }}
          />

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
              <Text style={styles.loginLink}>Log in</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={styles.settingsLink}
          onPress={() => navigation.navigate('BackendSettings')}
          hitSlop={8}
        >
          <Text style={styles.settingsText}>⚙ Backend settings</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  brand: { alignItems: 'center', marginBottom: spacing.xl, gap: 6 },
  brandName: { fontSize: 24, fontWeight: '900', color: colors.ink },
  brandSub: { fontSize: 14, color: colors.muted },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.line,
  },
  showPassword: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    marginTop: -8,
    marginBottom: spacing.sm,
    alignSelf: 'flex-end',
  },
  errorBox: {
    backgroundColor: colors.redSoft,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  errorText: { color: colors.red, fontSize: 13.5, fontWeight: '600' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  loginText: { fontSize: 14, color: colors.muted },
  loginLink: { fontSize: 14, color: colors.primary, fontWeight: '800' },
  settingsLink: { alignSelf: 'center', marginTop: spacing.lg, paddingVertical: 6, paddingHorizontal: 12 },
  settingsText: { fontSize: 13, color: colors.primary, fontWeight: '700' },
});
