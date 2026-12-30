import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { copy, Language } from '@/constants/i18n';

export default function StaffSignIn() {
  const [language, setLanguage] = useState<Language>('he');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async () => {
    setLoading(true);
    setError(null);
    try {
      const apiBase = process.env.EXPO_PUBLIC_SMS_API_URL?.replace(/\/$/, '');
      const response = await fetch(apiBase ? `${apiBase}/staff-login` : '/staff-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password }),
      });
      if (response.status === 503) {
        setError(copy[language].staffLoginUnavailable);
      } else if (response.status === 401) {
        setError(copy[language].wrongPassword);
      } else if (!response.ok) {
        setError(copy[language].staffLoginFailed);
      } else {
        router.replace('/?staff=1');
      }
    } catch {
      setError(copy[language].staffLoginFailed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { direction: language === 'en' ? 'ltr' : 'rtl' }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.languageRow}>
          {(['ar', 'he', 'en'] as Language[]).map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: language === item }}
              onPress={() => setLanguage(item)}
              style={[styles.languageButton, language === item && styles.languageButtonActive]}>
              <Text style={[styles.languageText, language === item && styles.languageTextActive]}>
                {item === 'ar' ? 'العربية' : item === 'he' ? 'עברית' : 'English'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.brandIcon}><Feather name="briefcase" size={25} color="#3A2F40" /></View>
        <Text style={styles.title}>{copy[language].staffSignIn}</Text>

        <View style={styles.card}>
          <Pressable accessibilityRole="button" hitSlop={6} style={styles.backButton} onPress={() => router.back()}>
            <Feather name={language === 'en' ? 'arrow-left' : 'arrow-right'} size={18} color="#61566A" />
            <Text style={styles.backText}>{copy[language].back}</Text>
          </Pressable>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder={copy[language].staffPassword}
            placeholderTextColor="#AAA2AD"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={login}
            style={styles.input}
          />
          {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <Pressable
            accessibilityRole="button"
            disabled={loading || password.length === 0}
            onPress={login}
            style={[styles.primaryButton, (loading || password.length === 0) && styles.disabled]}>
            <Text style={styles.primaryText}>{loading ? '…' : copy[language].staffLogin}</Text>
            <Feather name="arrow-left" size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9F8FA' },
  content: { minHeight: '100%', width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 24, alignItems: 'center' },
  languageRow: { width: '100%', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  languageButton: { height: 42, minWidth: 88, borderRadius: 21, borderWidth: 1, borderColor: '#EEEAF0', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  languageButtonActive: { backgroundColor: '#E5D3AE', borderColor: '#E5D3AE' },
  languageText: { color: '#746D78', fontSize: 13, fontWeight: '700' },
  languageTextActive: { color: '#3A323E' },
  brandIcon: { width: 54, height: 54, borderRadius: 27, marginTop: 28, backgroundColor: '#E5D3AE', alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 12, marginBottom: 18, fontSize: 20, fontWeight: '800', color: '#403746' },
  card: { width: '100%', borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEAF0', padding: 18, alignItems: 'center' },
  backButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7 },
  backText: { color: '#61566A', fontSize: 13, fontWeight: '700' },
  input: { width: '100%', height: 52, borderRadius: 14, borderWidth: 1, borderColor: '#EAE5EC', backgroundColor: '#FCFBFD', paddingHorizontal: 14, marginTop: 18, textAlign: 'center', color: '#423747', fontSize: 16 },
  error: { width: '100%', marginTop: 10, color: '#B54747', fontSize: 12, textAlign: 'center' },
  primaryButton: { height: 50, width: '100%', marginTop: 16, borderRadius: 15, backgroundColor: '#3A2F40', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  disabled: { opacity: 0.55 },
});
