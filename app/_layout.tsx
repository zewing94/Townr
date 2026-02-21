import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, usePathname, useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

// Auth
import { AuthProvider, useAuth } from '../contexts/AuthContext.js';

export const unstable_settings = {
  anchor: '(tabs)',
};

function AuthGate() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    // ✅ Your real auth routes are /auth/login and /auth/signup
    const isAuthRoute =
      pathname === '/auth/login' || pathname === '/auth/signup';

    // ✅ Logged out: only allow auth routes; otherwise force to /auth/login
    if (!user && !isAuthRoute) {
      router.replace('/auth/login' as Href);
      return;
    }

    // ✅ Logged in: keep them out of auth routes
    if (user && isAuthRoute) {
      router.replace('/(tabs)' as Href);
      return;
    }
  }, [user, loading, pathname, router]);

  // While session is resolving, render nothing (or replace with a loading screen later)
  if (loading) return null;

  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AuthGate />

        <Stack>
          {/* Tabs group */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

          {/* ✅ Auth routes must match folder structure: app/auth/login.js, app/auth/signup.js */}
          <Stack.Screen name="auth/login" options={{ headerShown: false }} />
          <Stack.Screen name="auth/signup" options={{ headerShown: false }} />

          {/* Modal */}
          <Stack.Screen
            name="modal"
            options={{ presentation: 'modal', title: 'Modal' }}
          />
        </Stack>

        <StatusBar style="auto" />
      </ThemeProvider>
    </AuthProvider>
  );
}
``
