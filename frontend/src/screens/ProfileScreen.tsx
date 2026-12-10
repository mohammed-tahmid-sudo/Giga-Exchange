import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import BackendSettings from '../components/BackendSettings';
import { Button, Card } from '../components/ui';
import { getApiUrl, hasApiOverride } from '../config';
import { useAuth } from '../store/auth';
import { colors, radius, spacing } from '../theme';
import { formatDate, formatTaka } from '../utils/format';
import type { MainStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

interface MenuRowProps {
  emoji: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  danger?: boolean;
}

function MenuRow({ emoji, title, subtitle, onPress, danger }: MenuRowProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.65 }]}>
      <View style={[styles.menuIcon, danger && { backgroundColor: colors.redSoft }]}>
        <Text style={{ fontSize: 18 }}>{emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuTitle, danger && { color: colors.red }]}>{title}</Text>
        {subtitle ? <Text style={styles.menuSubtitle}>{subtitle}</Text> : null}
      </View>
      <Text style={styles.menuChevron}>›</Text>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const nav = useNavigation<Nav>();
  const { user, logout } = useAuth();

  const [showBackend, setShowBackend] = useState(false);
  const [savedUrl, setSavedUrl] = useState(getApiUrl());

  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: spacing.xxl }}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(user?.phone_number ?? '?').slice(-2)}</Text>
        </View>
        <Text style={styles.phone}>{user?.phone_number ?? ''}</Text>
        <Text style={styles.memberSince}>
          Member since {user ? formatDate(user.created_at) : '—'}
        </Text>
        <View style={styles.balanceChip}>
          <Text style={styles.balanceChipText}>Balance: {formatTaka(user?.balance_cents ?? 0)}</Text>
        </View>
      </View>

      <Card style={{ marginHorizontal: spacing.lg }}>
        <MenuRow emoji="🔑" title="Change password" subtitle="Update your login password" onPress={() => nav.navigate('ChangePassword')} />
        <View style={styles.menuDivider} />
        <MenuRow emoji="🧾" title="My QR code" subtitle="Receive money with your QR" onPress={() => nav.navigate('MyQR')} />
        <View style={styles.menuDivider} />
        <MenuRow
          emoji="🛠"
          title="Backend settings"
          subtitle={`Current: ${savedUrl}${hasApiOverride() ? ' (session override)' : ''}`}
          onPress={() => setShowBackend((s) => !s)}
        />
        <View style={styles.menuDivider} />
        <MenuRow emoji="➕" title="Add money" subtitle="Top up your wallet (demo fund)" onPress={() => nav.navigate('DemoFund')} />
      </Card>

      {showBackend ? (
        <View style={{ marginHorizontal: spacing.lg, marginTop: spacing.md }}>
          <BackendSettings onChanged={() => setSavedUrl(getApiUrl())} />
        </View>
      ) : null}

      {confirmingLogout ? (
        <Card style={{ marginHorizontal: spacing.lg, marginTop: spacing.md }}>
          <Text style={styles.confirmTitle}>Log out of Taka Pathao?</Text>
          <Text style={styles.confirmSub}>You'll need your password to log back in.</Text>
          <View style={styles.confirmButtons}>
            <Button title="Cancel" variant="secondary" onPress={() => setConfirmingLogout(false)} style={{ flex: 1 }} />
            <Button title="Yes, log out" variant="danger" loading={loggingOut} onPress={() => void doLogout()} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : (
        <Card style={{ marginHorizontal: spacing.lg, marginTop: spacing.md }}>
          <MenuRow emoji="🚪" title="Log out" onPress={() => setConfirmingLogout(true)} danger />
        </Card>
      )}

      <Text style={styles.footer}>Taka Pathao · Science Fest Demo · v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { alignItems: 'center', paddingTop: spacing.xl, paddingBottom: spacing.lg },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: 30, fontWeight: '900' },
  phone: { fontSize: 21, fontWeight: '900', color: colors.ink, marginTop: spacing.md },
  memberSince: { fontSize: 13, color: colors.muted, marginTop: 3 },
  balanceChip: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    marginTop: spacing.sm,
  },
  balanceChipText: { color: colors.primaryDark, fontWeight: '800', fontSize: 14 },

  menuRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 4 },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { fontSize: 15.5, fontWeight: '700', color: colors.ink },
  menuSubtitle: { fontSize: 12.5, color: colors.muted, marginTop: 1 },
  menuChevron: { fontSize: 24, color: colors.muted, fontWeight: '600' },
  menuDivider: { height: 1, backgroundColor: colors.line, marginVertical: 10 },

  confirmTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  confirmSub: { fontSize: 13, color: colors.muted, marginTop: 4 },
  confirmButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },

  footer: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
