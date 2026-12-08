// ============================================================
//  App.js — Fori Móvil (Florería UTFlower)
//  Navigation: Auth Stack + Bottom Tab Navigator (3 tabs)
// ============================================================
import React, { useState, useEffect } from 'react';
import {
  View, Text, ActivityIndicator, StyleSheet, StatusBar,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import CatalogScreen from './src/screens/CatalogScreen';
import FlowerDetailScreen from './src/screens/FlowerDetailScreen';
import CartScreen from './src/screens/CartScreen';
import AddressFormScreen from './src/screens/AddressFormScreen';
import Colors from './src/theme/colors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// ── Bottom Tab Navigator (authenticated users) ───────────────
const MainTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarStyle: {
        backgroundColor: '#FFFFFF',
        borderTopColor: Colors.borderLight,
        borderTopWidth: 1,
        paddingBottom: 6,
        paddingTop: 4,
        height: 60,
      },
      tabBarLabelStyle: {
        fontSize: 11,
        fontWeight: '700',
      },
    }}
  >
    <Tab.Screen
      name="Catálogo"
      options={{
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🌺</Text>,
      }}
    >
      {() => (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="CatalogList" component={CatalogScreen} />
          <Stack.Screen name="FlowerDetail" component={FlowerDetailScreen} />
        </Stack.Navigator>
      )}
    </Tab.Screen>

    <Tab.Screen
      name="Cart"
      options={{
        tabBarLabel: 'Carrito',
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🛍️</Text>,
      }}
      component={CartScreen}
    />

    <Tab.Screen
      name="Addresses"
      options={{
        tabBarLabel: 'Direcciones',
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📦</Text>,
      }}
      component={AddressFormScreen}
    />
  </Tab.Navigator>
);

// ── Auth flow (no-stack, simple state machine) ───────────────
const AuthNavigator = () => {
  const [screen, setScreen] = useState('login');
  const [prefillEmail, setPrefillEmail] = useState('');

  if (screen === 'register') {
    return (
      <RegisterScreen
        onNavigateToLogin={(email) => {
          if (email) setPrefillEmail(email);
          setScreen('login');
        }}
      />
    );
  }
  return (
    <LoginScreen
      initialEmail={prefillEmail}
      onNavigateToRegister={() => setScreen('register')}
    />
  );
};

// ── Root navigator ────────────────────────────────────────────
const RootNavigator = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingEmoji}>🌸</Text>
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 12 }} />
        <Text style={styles.loadingText}>Iniciando Fori Móvil...</Text>
      </View>
    );
  }

  return isAuthenticated ? <MainTabs /> : <AuthNavigator />;
};

// ── App Root ─────────────────────────────────────────────────
export default function App() {
  return (
    <NavigationContainer>
      <AuthProvider>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
        <RootNavigator />
      </AuthProvider>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingEmoji: { fontSize: 48 },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
