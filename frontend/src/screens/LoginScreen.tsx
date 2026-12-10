import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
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
import { getApiUrl } from '../config';
import { Button, StatusDot, TextField } from '../components/ui';
import { LogoMark } from '../components/icons';
import { useAuth } from '../store/auth';
import { colors, radius, spacing } from '../theme';
import { PHONE_HINT, normalizePhone } from '../utils/format';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState<'checking' | 'online' | 'offline'>('checking');

  const checkHealth = useCallback(() => {
    let alive = true;
    setHealth('checking');
    api
      .health()
      .then(() => alive && setHealth('online'))
      .catch(() => alive && setHealth('offline'));
    return () => {
      alive = false;
    };
  }, []);

  useFocusEffect(checkHealth);

  const onSubmit = async () => {
    setFormError(null);
    const normalized = normalizePhone(phone);
    if (!normalized) {
      setPhoneError(PHONE_HINT);
      return;
    }
    setPhoneError(null);
    if (!password) {
      setFormError('Password is required');
      return;
    }
    setLoading(true);
    try {
      await login(normalized, password);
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
          <LogoMark size={84} />
          <Text style={styles.brandName}>Taka Pathao</Text>
          <Text style={styles.brandTagline}>টাকা পাঠান, সহজেই</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.welcome}>Welcome back</Text>
          <Text style={styles.welcomeSub}>Log in to your wallet</Text>

          <TextField
            label="Phone number"
            placeholder="01XXXXXXXXX"
            keyboardType="phone-pad"
            autoCapitalize="none"
            value={phone}
            onChangeText={(t) => {
              setPhone(t);
              if (phoneError) setPhoneError(null);
            }}
            error={phoneError}
            hint="11 digits, starts with 01"
          />
          <TextField
            label="Password"
            placeholder="Your password"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            value={password}
            onChangeText={setPassword}
            error={formError && formError.toLowerCase().includes('password') ? formError : null}
          />
          <Pressable onPress={() => setShowPassword((s) => !s)} hitSlop={8}>
            <Text style={styles.showPassword}>{showPassword ? 'Hide password' : 'Show password'}</Text>
          </Pressable>

          {formError && !formError.toLowerCase().includes('password') ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          <Button title="Log in" onPress={onSubmit} loading={loading} style={{ marginTop: spacing.md }} />

          <View style={styles.registerRow}>
            <Text style={styles.registerText}>New to Taka Pathao? </Text>
            <Pressable onPress={() => navigation.navigate('Register')} hitSlop={8}>
              <Text style={styles.registerLink}>Create account</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.footer}>
          <StatusDot status={health} />
          <Text style={styles.footerText} numberOfLines={1}>
            {health === 'online'
              ? 'Server connected'
              : health === 'offline'
                ? 'Server unreachable'
                : 'Checking server…'}{' '}
            · {getApiUrl()}
          </Text>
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
  brandName: { fontSize: 30, fontWeight: '900', color: colors.ink, letterSpacing: -0.5 },
  brandTagline: { fontSize: 15, color: colors.primary, fontWeight: '600' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.line,
  },
  welcome: { fontSize: 22, fontWeight: '800', color: colors.ink },
  welcomeSub: { fontSize: 14, color: colors.muted, marginTop: 2, marginBottom: spacing.lg },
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
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.lg,
    flexWrap: 'wrap',
  },
  registerText: { fontSize: 14, color: colors.muted },
  registerLink: { fontSize: 14, color: colors.primary, fontWeight: '800' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.sm,
  },
  footerText: { fontSize: 12, color: colors.muted, flexShrink: 1 },
  settingsLink: { alignSelf: 'center', marginTop: spacing.md, paddingVertical: 6, paddingHorizontal: 12 },
  settingsText: { fontSize: 13, color: colors.primary, fontWeight: '700' },
});
