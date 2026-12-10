import React, { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../api/client';
import {
  clearApiOverride,
  getApiUrl,
  getDefaultApiUrl,
  hasApiOverride,
  normalizeUrl,
  saveApiOverride,
} from '../config';
import { colors, radius, spacing } from '../theme';
import { Button, Card, StatusDot } from './ui';

/**
 * Backend URL panel. Shared by Profile -> Backend settings and the
 * login/register screens (via BackendSettingsScreen).
 *
 * `.env` is authoritative; anything saved here is a session-only override that
 * is forgotten when the app reloads.
 */
export default function BackendSettings({ onChanged }: { onChanged?: () => void }) {
  const [input, setInput] = useState(getDefaultApiUrl());
  const [active, setActive] = useState(getApiUrl());
  const [health, setHealth] = useState<'checking' | 'online' | 'offline'>('checking');
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const sync = useCallback(() => {
    setInput(hasApiOverride() ? getApiUrl() : getDefaultApiUrl());
    setActive(getApiUrl());
  }, []);

  const testConnection = useCallback(async () => {
    setTesting(true);
    setHealth('checking');
    try {
      await api.health();
      setHealth('online');
    } catch {
      setHealth('offline');
    } finally {
      setTesting(false);
    }
  }, []);

  useEffect(() => {
    sync();
    void testConnection();
  }, [sync, testConnection]);

  const onSave = async () => {
    const raw = input.trim();
    if (!raw) {
      setMessage('Enter a URL first');
      return;
    }
    const normalized = normalizeUrl(raw);
    if (/\s/.test(normalized)) {
      setMessage('That URL contains spaces — try host:port or https://host');
      return;
    }
    if (normalized !== raw) setInput(normalized);
    if (normalized === getDefaultApiUrl()) {
      await clearApiOverride();
      setMessage('Matches .env — using the .env default.');
    } else {
      await saveApiOverride(normalized);
      setMessage(`Using ${normalized} until the app reloads (.env wins on restart).`);
    }
    sync();
    onChanged?.();
    await testConnection();
  };

  const onReset = async () => {
    await clearApiOverride();
    sync();
    setMessage('Reset — back to the .env URL.');
    onChanged?.();
    await testConnection();
  };

  return (
    <Card>
      <View style={styles.header}>
        <Text style={styles.title}>Backend server</Text>
        <View style={styles.healthRow}>
          <StatusDot status={health} />
          <Text style={styles.healthText}>
            {health === 'online' ? 'Connected' : health === 'offline' ? 'Unreachable' : 'Checking…'}
          </Text>
        </View>
      </View>

      <Text style={styles.hint}>
        The app always starts with <Text style={styles.code}>EXPO_PUBLIC_API_URL</Text> from{' '}
        <Text style={styles.code}>.env</Text>. A URL saved here is temporary — it is forgotten
        when the app reloads.
        {Platform.OS === 'web' ? ' On web, npm run web proxies /api to the .env URL.' : ''}
      </Text>

      <Text style={styles.label}>Server URL</Text>
      <TextInput
        style={styles.input}
        value={input}
        onChangeText={(t) => {
          setInput(t);
          setMessage(null);
        }}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="https://Alhumdulillah.tail8ec982.ts.net"
        placeholderTextColor={colors.muted}
      />
      {message ? <Text style={styles.saveMsg}>{message}</Text> : null}

      <View style={styles.buttons}>
        <Button
          title={testing ? 'Testing…' : 'Test'}
          variant="secondary"
          loading={testing}
          onPress={() => void testConnection()}
          style={{ flex: 1 }}
        />
        <Button title="Use this URL" onPress={() => void onSave()} style={{ flex: 1 }} />
      </View>
      <Button
        title="Reset to .env"
        variant="ghost"
        onPress={() => void onReset()}
        style={{ marginTop: spacing.xs }}
      />

      <Text style={styles.meta}>.env default: {getDefaultApiUrl()}</Text>
      <Text style={styles.meta}>
        Requests go to: {active}
        {Platform.OS === 'web' && !hasApiOverride() ? ' (same-origin /api proxy)' : ''}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '800', color: colors.ink },
  healthRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  healthText: { fontSize: 12.5, fontWeight: '700', color: colors.inkSoft },
  hint: { fontSize: 12.5, color: colors.muted, marginTop: 6, lineHeight: 18 },
  code: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  label: { fontSize: 13, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.md, marginBottom: 6 },
  input: {
    height: 48,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    fontSize: 14.5,
    color: colors.ink,
  },
  saveMsg: { fontSize: 12.5, color: colors.green, fontWeight: '700', marginTop: 6 },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  meta: { fontSize: 11.5, color: colors.muted, marginTop: spacing.sm, textAlign: 'center' },
});
