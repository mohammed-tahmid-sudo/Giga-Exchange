import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { api, friendlyError } from '../api/client';
import { Button, Card, ScreenHeader } from '../components/ui';
import { useAuth } from '../store/auth';
import { colors, radius, spacing } from '../theme';
import type { MainStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<MainStackParamList, 'MyQR'>;

export default function MyQRScreen({ navigation }: Props) {
  const { user, token } = useAuth();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [payload, setPayload] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.myQr(token);
      setQrDataUrl(res.data.qr_data_url);
      setPayload(res.data.payload);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const copyPayload = async () => {
    if (!payload) return;
    await Clipboard.setStringAsync(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const sharePayload = async () => {
    if (!payload) return;
    try {
      await Share.share({
        message: `Pay me on Taka Pathao!\n\n${payload}`,
        title: 'My Taka Pathao QR',
      });
    } catch {
      // user dismissed
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader
        title="My QR Code"
        subtitle="Show this to get paid instantly"
        onBack={() => navigation.goBack()}
        right={
          <Pressable onPress={() => void load()} hitSlop={8} style={styles.refreshBtn}>
            <Text style={styles.refreshText}>↻</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.qrCard}>
          {loading ? (
            <View style={styles.qrPlaceholder}>
              <ActivityIndicator color={colors.primary} size="large" />
            </View>
          ) : error ? (
            <View style={styles.qrPlaceholder}>
              <Text style={styles.errorEmoji}>⚠️</Text>
              <Text style={styles.errorText}>{error}</Text>
              <Button title="Retry" variant="secondary" onPress={() => void load()} />
            </View>
          ) : qrDataUrl ? (
            <View style={{ alignItems: 'center' }}>
              <View style={styles.qrFrame}>
                <Image source={{ uri: qrDataUrl }} style={styles.qrImage} resizeMode="contain" />
              </View>
              <Text style={styles.scanMe}>Scan to pay {user?.phone_number}</Text>
            </View>
          ) : null}
        </Card>

        <View style={styles.actions}>
          <Button title={copied ? '✓ Payload copied' : 'Copy payload'} variant="secondary" onPress={() => void copyPayload()} />
          <Button title="Share" onPress={() => void sharePayload()} style={{ marginTop: spacing.sm }} />
        </View>

        <Text style={styles.note}>
          This QR proves who you are and lets others send you money. A fresh signed code is generated
          every time you open this screen.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  qrCard: { alignItems: 'center', paddingVertical: spacing.xl },
  qrFrame: {
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
  },
  qrImage: { width: 240, height: 240 },
  qrPlaceholder: { minHeight: 260, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  scanMe: { fontSize: 15, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.md },
  actions: { marginTop: spacing.lg },
  note: {
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 18,
    paddingHorizontal: spacing.sm,
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  refreshText: { fontSize: 20, color: colors.primary, fontWeight: '700' },
  errorEmoji: { fontSize: 34 },
  errorText: { color: colors.red, fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
