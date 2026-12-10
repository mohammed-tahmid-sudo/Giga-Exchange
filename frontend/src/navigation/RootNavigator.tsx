import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { HistoryIcon, HomeIcon, ProfileIcon, ScanIcon } from '../components/icons';
import { useAuth } from '../store/auth';
import { colors } from '../theme';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import DemoFundScreen from '../screens/DemoFundScreen';
import HistoryScreen from '../screens/HistoryScreen';
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import MyQRScreen from '../screens/MyQRScreen';
import ProfileScreen from '../screens/ProfileScreen';
import QRPayScreen from '../screens/QRPayScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ScanScreen from '../screens/ScanScreen';
import SendMoneyScreen from '../screens/SendMoneyScreen';
import BackendSettingsScreen from '../screens/BackendSettingsScreen';
import type { AuthStackParamList, MainStackParamList, TabParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.bg,
    card: colors.card,
    text: colors.ink,
    border: colors.line,
  },
};


function TabIcon({ name, focused }: { name: keyof TabParamList; focused: boolean }) {
  const color = focused ? colors.primary : colors.muted;
  const size = 25;
  switch (name) {
    case 'Home':
      return <HomeIcon size={size} color={color} strokeWidth={focused ? 2.3 : 2} />;
    case 'History':
      return <HistoryIcon size={size} color={color} strokeWidth={focused ? 2.3 : 2} />;
    case 'Scan':
      return <ScanIcon size={size} color={color} strokeWidth={focused ? 2.3 : 2} />;
    case 'Profile':
      return <ProfileIcon size={size} color={color} strokeWidth={focused ? 2.3 : 2} />;
    default:
      return null;
  }
}

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          height: 64,
          paddingBottom: 10,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: colors.line,
          backgroundColor: colors.card,
        },
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '700' },
        tabBarIcon: ({ focused }) => <TabIcon name={route.name as keyof TabParamList} focused={focused} />,
      })}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="History" component={HistoryScreen} />
      <Tabs.Screen
        name="Scan"
        component={ScanScreen}
        options={{ tabBarLabel: 'Scan & Pay' }}
      />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

function Splash() {
  return (
    <View style={styles.splash}>
      <Text style={styles.splashLogo}>৳</Text>
      <Text style={styles.splashName}>Taka Pathao</Text>
      <ActivityIndicator color={colors.white} style={{ marginTop: 18 }} />
    </View>
  );
}

export default function RootNavigator() {
  const { status } = useAuth();

  if (status === 'restoring') return <Splash />;

  return (
    <NavigationContainer theme={navTheme}>
      {status === 'guest' ? (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
          <AuthStack.Screen name="BackendSettings" component={BackendSettingsScreen} />
        </AuthStack.Navigator>
      ) : (
        <MainStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
          <MainStack.Screen name="Tabs" component={MainTabs} />
          <MainStack.Screen name="SendMoney" component={SendMoneyScreen} />
          <MainStack.Screen name="QRPay" component={QRPayScreen} />
          <MainStack.Screen name="MyQR" component={MyQRScreen} />
          <MainStack.Screen name="ChangePassword" component={ChangePasswordScreen} />
          <MainStack.Screen name="DemoFund" component={DemoFundScreen} />
        </MainStack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    fontSize: 72,
    color: colors.white,
    fontWeight: '900',
    backgroundColor: 'rgba(255,255,255,0.18)',
    width: 130,
    height: 130,
    borderRadius: 65,
    textAlign: 'center',
    lineHeight: 130,
    overflow: 'hidden',
  },
  splashName: {
    color: colors.white,
    fontSize: 30,
    fontWeight: '900',
    marginTop: 14,
    letterSpacing: -0.5,
  },
});
