import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api, friendlyError } from '../api/client';
import { Button } from '../components/ui';
import { useAuth } from '../store/auth';
import { colors, radius, spacing } from '../theme';
import type { MainStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function ScanScreen() {
  const nav = useNavigation<Nav>();
  const { token } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualPayload, setManualPayload] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const lockRef = useRef(false);

  const handlePayload = async (payload: string) => {
    if (lockRef.current) return;
    lockRef.current = true;
    setProcessing(true);
    setError(null);
    try {
      const res = await api.resolveQr(payload.trim());
      nav.navigate('QRPay', { payload: payload.trim() });
      void res;
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setProcessing(false);
      setTimeout(() => {
        lockRef.current = false;
      }, 1200);
    }
  };

  const onScanned = ({ data }: { data: string }) => {
    const text = (data || '').trim();
    if (!text.startsWith('gigaexchange://')) {
      setError("That doesn't look like a Taka Pathao QR code");
      return;
    }
    void handlePayload(text);
  };

  // Web / denied-permission fallback: manual payload entry.
  if (Platform.OS === 'web' || manualMode || (permission && !permission.granted && !permission.canAskAgain)) {
    return (
      <View style={styles.container}>
        <View style={styles.manualWrap}>
          <Text style={styles.manualEmoji}>🔍</Text>
          <Text style={styles.title}>Scan & Pay</Text>
          <Text style={styles.subtitle}>
            {Platform.OS === 'web'
              ? 'Camera scanning works in the Android app. On the web, paste the QR payload instead.'
              : 'Camera access is off. You can paste the QR payload manually.'}
          </Text>
          <TextInput
            style={styles.manualInput}
            placeholder="gigaexchange://pay?user=..."
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            value={manualPayload}
            onChangeText={setManualPayload}
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <Button
            title="Resolve QR code"
            disabled={!manualPayload.trim()}
            loading={processing}
            onPress={() => void handlePayload(manualPayload)}
            style={{ alignSelf: 'stretch', marginTop: spacing.md }}
          />
          {Platform.OS !== 'web' && !manualMode ? (
            <Button
              title="Try camera again"
              variant="ghost"
              onPress={() => {
                setManualMode(false);
                void requestPermission();
              }}
              style={{ alignSelf: 'stretch', marginTop: spacing.xs }}
            />
          ) : null}
          {Platform.OS !== 'web' && manualMode ? (
            <Button
              title="Use camera instead"
              variant="ghost"
              onPress={() => {
                setManualMode(false);
                setError(null);
              }}
              style={{ alignSelf: 'stretch' }}
            />
          ) : null}
        </View>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.white} size="large" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.manualWrap}>
          <Text style={styles.manualEmoji}>📷</Text>
          <Text style={styles.title}>Camera access needed</Text>
          <Text style={styles.subtitle}>
            Taka Pathao uses your camera only to scan payment QR codes.
          </Text>
          <Button
            title="Allow camera"
            onPress={() => void requestPermission()}
            style={{ alignSelf: 'stretch', marginTop: spacing.md }}
          />
          <Button
            title="Paste payload instead"
            variant="ghost"
            onPress={() => setManualMode(true)}
            style={{ alignSelf: 'stretch' }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={processing ? undefined : onScanned}
      />
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.frame}>
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
        </View>
        <Text style={styles.hint}>Point your camera at the payer's QR code</Text>
        {processing ? (
          <View style={styles.processingPill}>
            <ActivityIndicator color={colors.white} size="small" />
            <Text style={styles.processingText}>Resolving…</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorPill}>
            <Text style={styles.errorPillText}>{error}</Text>
          </View>
        ) : null}
      </View>
      <Pressable style={styles.manualLink} onPress={() => setManualMode(true)} hitSlop={8}>
        <Text style={styles.manualLinkText}>Paste payload instead</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0E0F14', alignItems: 'center', justifyContent: 'center' },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: 250,
    height: 250,
    borderRadius: radius.lg,
    borderWidth: 0,
  },
  corner: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderColor: colors.white,
  },
  tl: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: radius.lg },
  tr: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: radius.lg },
  bl: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: radius.lg },
  br: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: radius.lg },
  hint: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14.5,
    fontWeight: '600',
    marginTop: spacing.xl,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  processingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
  processingText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  errorPill: {
    backgroundColor: 'rgba(220,38,38,0.92)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    marginTop: spacing.md,
    maxWidth: '86%',
  },
  errorPillText: { color: colors.white, fontWeight: '700', fontSize: 13.5, textAlign: 'center' },
  manualLink: {
    position: 'absolute',
    bottom: 36,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  manualLinkText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  manualWrap: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginHorizontal: spacing.lg,
    alignItems: 'center',
  },
  manualEmoji: { fontSize: 44 },
  title: { fontSize: 21, fontWeight: '900', color: colors.ink, marginTop: spacing.sm },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  manualInput: {
    alignSelf: 'stretch',
    height: 50,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    fontSize: 14,
    color: colors.ink,
    marginTop: spacing.lg,
  },
  errorText: { color: colors.red, fontSize: 13, fontWeight: '600', marginTop: spacing.sm, textAlign: 'center' },
});
