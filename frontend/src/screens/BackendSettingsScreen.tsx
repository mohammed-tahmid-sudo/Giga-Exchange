import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import BackendSettings from '../components/BackendSettings';
import { ScreenHeader } from '../components/ui';
import { colors, spacing } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'BackendSettings'>;

/**
 * Backend settings without logging in — reachable from the small button at the
 * bottom of the Login/Register screens.
 */
export default function BackendSettingsScreen({ navigation }: Props) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Backend settings"
        subtitle="Set the server URL for this session"
        onBack={() => navigation.goBack()}
      />
      <View style={styles.body}>
        <BackendSettings />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: spacing.xxl },
  body: { paddingHorizontal: spacing.lg },
});
