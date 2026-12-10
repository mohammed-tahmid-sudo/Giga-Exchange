import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { api, friendlyError } from '../api/client';
import type { Transaction } from '../api/types';
import { Card, EmptyState, StatusDot, TransactionRow } from '../components/ui';
import { getApiUrl } from '../config';
import { useAuth } from '../store/auth';
import { colors, radius, spacing } from '../theme';
import { formatTaka } from '../utils/format';
import type { MainStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

interface QuickAction {
  key: string;
  emoji: string;
  label: string;
  tint: string;
  run: (nav: Nav) => void;
}

const ACTIONS: QuickAction[] = [
  {
    key: 'send',
    emoji: '💸',
    label: 'Send Money',
    tint: colors.primarySoft,
    run: (nav) => nav.navigate('SendMoney', {}),
  },
  {
    key: 'scan',
    emoji: '📷',
    label: 'Scan & Pay',
    tint: '#EAF3FF',
    run: (nav) => nav.navigate('Tabs', { screen: 'Scan' } as never),
  },
  {
    key: 'myqr',
    emoji: '🧾',
    label: 'My QR',
    tint: colors.greenSoft,
    run: (nav) => nav.navigate('MyQR'),
  },
];

export default function HomeScreen() {
  const nav = useNavigation<Nav>();
  const { user, refresh, offline } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [health, setHealth] = useState<'checking' | 'online' | 'offline'>(offline ? 'offline' : 'checking');
  const [lastError, setLastError] = useState<string | null>(null);

  const { token } = useAuth();
  const fetchAll = useCallback(async () => {
    if (!token) return;
    try {
      const txRes = await api.transactions(token);
      setTransactions(txRes.data);
      setLastError(null);
      setHealth('online');
    } catch (e) {
      const msg = friendlyError(e);
      setLastError(msg);
      setHealth('offline');
    }
    try {
      await api.health();
      setHealth('online');
    } catch {
      setHealth((h) => (h === 'online' ? h : 'offline'));
    }
  }, [token]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh().catch(() => undefined);
      await fetchAll();
    } finally {
      setRefreshing(false);
    }
  }, [refresh, fetchAll]);

  useEffect(() => {
    void fetchAll();
    const unsub = nav.addListener('focus', () => {
      void fetchAll();
    });
    return unsub;
  }, [fetchAll, nav]);

  const recent = transactions.slice(0, 5);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>Hello 👋</Text>
          <Text style={styles.phone}>{user?.phone_number ?? ''}</Text>
        </View>
        <View style={styles.healthChip}>
          <StatusDot status={health} />
          <Text style={styles.healthText}>
            {health === 'online' ? 'Live' : health === 'offline' ? 'Offline' : '…'}
          </Text>
        </View>
      </View>

      {/* Balance card */}
      <LinearGradient
        colors={['#10B981', '#047857']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}
      >
        <View style={styles.balanceDecor1} />
        <View style={styles.balanceDecor2} />
        <Text style={styles.balanceLabel}>Available Balance</Text>
        <Text style={styles.balanceValue}>{formatTaka(user?.balance_cents ?? 0)}</Text>
        <View style={styles.balanceFooter}>
          <View style={styles.phoneChip}>
            <Text style={styles.phoneChipText}>{user?.phone_number ?? ''}</Text>
          </View>
          <Text style={styles.brandMini}>Taka Pathao</Text>
        </View>
      </LinearGradient>

      {health === 'offline' ? (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>
            ⚠️ Can't reach the server{lastError ? ` — ${lastError}` : ''}.{'\n'}Current URL: {getApiUrl()}
          </Text>
        </View>
      ) : null}

      {/* Quick actions */}
      <View style={styles.actionsGrid}>
        {ACTIONS.map((action) => (
          <Pressable
            key={action.key}
            onPress={() => action.run(nav)}
            style={({ pressed }) => [styles.actionTile, pressed && { opacity: 0.75, transform: [{ scale: 0.97 }] }]}
          >
            <View style={[styles.actionIcon, { backgroundColor: action.tint }]}>
              <Text style={{ fontSize: 24 }}>{action.emoji}</Text>
            </View>
            <Text style={styles.actionLabel}>{action.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Recent activity */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Recent activity</Text>
        <Pressable onPress={() => nav.navigate('Tabs', { screen: 'History' } as never)} hitSlop={8}>
          <Text style={styles.sectionLink}>See all</Text>
        </Pressable>
      </View>

      <Card style={{ marginHorizontal: spacing.lg }}>
        {recent.length === 0 ? (
          <EmptyState
            icon="📭"
            title="No transactions yet"
            subtitle="Send money to get started"
          />
        ) : (
          recent.map((tx) => <TransactionRow key={tx.id} tx={tx} myId={user?.id ?? ''} />)
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  hello: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  phone: { fontSize: 20, fontWeight: '800', color: colors.ink, marginTop: 1 },
  healthChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  healthText: { fontSize: 12, fontWeight: '700', color: colors.inkSoft },

  balanceCard: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.xl,
    padding: spacing.xl,
    overflow: 'hidden',
  },
  balanceDecor1: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -70,
    right: -40,
  },
  balanceDecor2: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -50,
    left: -30,
  },
  balanceLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, fontWeight: '600' },
  balanceValue: {
    color: colors.white,
    fontSize: 40,
    fontWeight: '900',
    marginTop: 6,
    letterSpacing: -1,
  },
  balanceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  phoneChip: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  phoneChipText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  brandMini: { color: 'rgba(255,255,255,0.75)', fontWeight: '800', fontSize: 12.5 },

  offlineBanner: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    backgroundColor: colors.amberSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  offlineBannerText: { color: colors.amber, fontSize: 12.5, fontWeight: '600', lineHeight: 18 },

  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg - spacing.xs,
    marginTop: spacing.lg,
    rowGap: spacing.sm,
  },
  actionTile: {
    width: '33.333%',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.inkSoft,
    marginTop: 7,
    textAlign: 'center',
  },

  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  sectionLink: { fontSize: 13.5, fontWeight: '700', color: colors.primary },
});
