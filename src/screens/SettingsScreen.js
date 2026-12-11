import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';

export default function SettingsScreen() {
  const { theme } = useTheme();

  // Estados para WooCommerce
  const [wcUrl, setWcUrl] = useState('');
  const [wcKey, setWcKey] = useState('');
  const [wcSecret, setWcSecret] = useState('');

  // Estados para IA y WordPress
  const [googleKey, setGoogleKey] = useState('');
  const [wpUser, setWpUser] = useState('');
  const [wpAppPassword, setWpAppPassword] = useState('');

  // Cargar configuraciones guardadas
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const url = await AsyncStorage.getItem('wc_url');
        const key = await AsyncStorage.getItem('wc_key');
        const secret = await AsyncStorage.getItem('wc_secret');
        const gKey = await AsyncStorage.getItem('google_ai_key');
        const user = await AsyncStorage.getItem('wp_user');
        const pass = await AsyncStorage.getItem('wp_app_pass');

        if (url) setWcUrl(url);
        if (key) setWcKey(key);
        if (secret) setWcSecret(secret);
        if (gKey) setGoogleKey(gKey);
        if (user) setWpUser(user);
        if (pass) setWpAppPassword(pass);
      } catch (e) {
        console.log('Error cargando ajustes:', e);
      }
    };
    loadSettings();
  }, []);

  // Guardar configuraciones
  const saveSettings = async () => {
    try {
      await AsyncStorage.setItem('wc_url', wcUrl.trim());
      await AsyncStorage.setItem('wc_key', wcKey.trim());
      await AsyncStorage.setItem('wc_secret', wcSecret.trim());
      await AsyncStorage.setItem('google_ai_key', googleKey.trim());
      await AsyncStorage.setItem('wp_user', wpUser.trim());
      await AsyncStorage.setItem('wp_app_pass', wpAppPassword.trim());

      Alert.alert('✅ Guardado', 'Tus credenciales se han guardado correctamente.');
    } catch (e) {
      Alert.alert('❌ Error', 'No se pudieron guardar los ajustes.');
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        🛒 Conexión WooCommerce
      </Text>
      
      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>URL de la Tienda</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="https://tu-tienda.com"
        placeholderTextColor="#94A3B8"
        value={wcUrl}
        onChangeText={setWcUrl}
        autoCapitalize="none"
      />

      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Consumer Key (ck_...)</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="ck_xxxxxxxxxxxxxxxx"
        placeholderTextColor="#94A3B8"
        value={wcKey}
        onChangeText={setWcKey}
        autoCapitalize="none"
      />

      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Consumer Secret (cs_...)</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="cs_xxxxxxxxxxxxxxxx"
        placeholderTextColor="#94A3B8"
        value={wcSecret}
        onChangeText={setWcSecret}
        secureTextEntry
        autoCapitalize="none"
      />

      <View style={styles.divider} />

      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        ✨ Inteligencia Artificial (Google Gemini)
      </Text>

      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Google AI Studio Key</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="AIzaSy..."
        placeholderTextColor="#94A3B8"
        value={googleKey}
        onChangeText={setGoogleKey}
        secureTextEntry
        autoCapitalize="none"
      />

      <View style={styles.divider} />

      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        🖼️ Subida de Imágenes (WordPress Media)
      </Text>

      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Usuario de WordPress</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="admin"
        placeholderTextColor="#94A3B8"
        value={wpUser}
        onChangeText={setWpUser}
        autoCapitalize="none"
      />

      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Contraseña de Aplicación de WP</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="xxxx xxxx xxxx xxxx"
        placeholderTextColor="#94A3B8"
        value={wpAppPassword}
        onChangeText={setWpAppPassword}
        secureTextEntry
        autoCapitalize="none"
      />

      <TouchableOpacity style={styles.saveBtn} onPress={saveSettings}>
        <Text style={styles.saveBtnText}>💾 Guardar Credenciales</Text>
      </TouchableOpacity>
      
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 12,
    marginTop: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  saveBtn: {
    backgroundColor: '#3B82F6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
