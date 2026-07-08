import { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase, isSupabaseConfigured } from '../../src/lib/supabase';
import { theme } from '../../src/chat/theme';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function signInWithApple() {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (credential.identityToken) {
        const { error } = await supabase.auth.signInWithIdToken({
          provider: 'apple',
          token: credential.identityToken,
        });
        if (error) throw error;
        router.replace('/(app)/chat');
      }
    } catch (e: any) {
      if (e?.code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Sign in failed', e?.message ?? 'Please try again.');
      }
    }
  }

  async function signInWithEmail() {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        // Fall back to sign-up for first-time users.
        const { error: signUpError } = await supabase.auth.signUp({ email, password });
        if (signUpError) throw signUpError;
      }
      router.replace('/(app)/chat');
    } catch (e: any) {
      Alert.alert('Sign in failed', e?.message ?? 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.inner}>
        <Text style={styles.logo}>Buena Coach</Text>
        <Text style={styles.tagline}>
          Your friendly fitness coach, one message at a time.
        </Text>

        {Platform.OS === 'ios' && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={theme.radius}
            style={styles.appleBtn}
            onPress={signInWithApple}
          />
        )}

        <Text style={styles.or}>or use email</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={theme.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={theme.muted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Pressable
          style={[styles.primaryBtn, busy && styles.disabled]}
          onPress={signInWithEmail}
          disabled={busy}
        >
          <Text style={styles.primaryText}>Continue</Text>
        </Pressable>

        {!isSupabaseConfigured && (
          <Pressable
            style={styles.previewBtn}
            onPress={() => router.replace('/(app)/chat')}
          >
            <Text style={styles.previewText}>
              Preview the coach without an account →
            </Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  inner: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  logo: { fontSize: 34, fontWeight: '800', color: theme.coachText, textAlign: 'center' },
  tagline: {
    fontSize: theme.bodySize,
    color: theme.muted,
    textAlign: 'center',
    marginBottom: 24,
  },
  appleBtn: { height: theme.minTap, width: '100%' },
  or: { textAlign: 'center', color: theme.muted, marginVertical: 8, fontSize: 15 },
  input: {
    minHeight: theme.minTap,
    backgroundColor: '#fff',
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: 16,
    fontSize: theme.bodySize,
    color: theme.coachText,
  },
  primaryBtn: {
    minHeight: theme.minTap,
    borderRadius: theme.radius,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  disabled: { opacity: 0.6 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: theme.optionSize },
  previewBtn: { marginTop: 20, alignItems: 'center' },
  previewText: { color: theme.accent, fontSize: 16, fontWeight: '600' },
});
