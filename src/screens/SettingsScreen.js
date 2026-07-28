import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  Switch,
} from "react-native";
import { Button } from "../components/Button";
import {
  saveCredentials,
  getCredentials,
  fetchCategories,
} from "../api/woocommerce";
import { useTheme } from "../context/ThemeContext";

export default function SettingsScreen({ navigation }) {
  var themeCtx = useTheme();
  var theme = themeCtx.theme;
  var isDark = themeCtx.isDark;
  var toggleTheme = themeCtx.toggleTheme;
  var setThemeMode = themeCtx.setThemeMode;
  var themeMode = themeCtx.themeMode;
  var c = theme.colors;

  var siteUrl_state = useState("");
  var siteUrl = siteUrl_state[0];
  var setSiteUrl = siteUrl_state[1];

  var consumerKey_state = useState("");
  var consumerKey = consumerKey_state[0];
  var setConsumerKey = consumerKey_state[1];

  var consumerSecret_state = useState("");
  var consumerSecret = consumerSecret_state[0];
  var setConsumerSecret = consumerSecret_state[1];

  var loading_state = useState(false);
  var loading = loading_state[0];
  var setLoading = loading_state[1];

  var testing_state = useState(false);
  var testing = testing_state[0];
  var setTesting = testing_state[1];

  useEffect(function() {
    getCredentials().then(function(creds) {
      if (creds.siteUrl) setSiteUrl(creds.siteUrl);
      if (creds.consumerKey) setConsumerKey(creds.consumerKey);
      if (creds.consumerSecret) setConsumerSecret(creds.consumerSecret);
    });
  }, []);

  var handleSave = async function() {
    if (!siteUrl || !consumerKey || !consumerSecret) {
      Alert.alert("Faltan datos", "Completa la URL y las dos claves.");
      return;
    }
    setLoading(true);
    try {
      await saveCredentials({ siteUrl, consumerKey, consumerSecret });
      Alert.alert("Guardado", "Credenciales guardadas correctamente.");
      navigation.replace("Tabs");
    } catch (e) {
      Alert.alert("Error", "No se pudieron guardar las credenciales.");
    } finally {
      setLoading(false);
    }
  };

  var handleTest = async function() {
    setTesting(true);
    try {
      await saveCredentials({ siteUrl, consumerKey, consumerSecret });
      await fetchCategories();
      Alert.alert("Conexion exitosa", "Se conecto correctamente con tu tienda.");
    } catch (e) {
      var msg = "Revisa la URL y las claves.";
      if (e.response && e.response.data && e.response.data.message) {
        msg = e.response.data.message;
      } else if (e.message) {
        msg = e.message;
      }
      Alert.alert("No se pudo conectar", msg);
    } finally {
      setTesting(false);
    }
  };

  var MODES = [
    { key: "light", label: "Claro", icon: "☀️" },
    { key: "dark", label: "Oscuro", icon: "🌙" },
    { key: "system", label: "Sistema", icon: "📱" },
  ];

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { backgroundColor: c.background },
      ]}
    >
      <Text style={[styles.title, { color: c.text }]}>Ajustes</Text>

      <View
        style={[
          styles.section,
          { backgroundColor: c.card, borderColor: c.borderLight },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: c.text }]}>
          Apariencia
        </Text>

        <View style={styles.themeRow}>
          <Text style={[styles.themeLabel, { color: c.text }]}>
            Modo oscuro
          </Text>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: c.border, true: c.primary }}
            thumbColor="#fff"
          />
        </View>

        <Text style={[styles.themeModeLabel, { color: c.textSecondary }]}>
          Tema actual
        </Text>

        <View style={styles.themeModeRow}>
          {MODES.map(function(item) {
            var isActive = themeMode === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.themeModeBtn,
                  {
                    backgroundColor: isActive ? c.primary : c.surface,
                    borderColor: isActive ? c.primary : c.border,
                  },
                ]}
                onPress={function() {
                  setThemeMode(item.key);
                }}
              >
                <Text style={styles.themeModeBtnIcon}>{item.icon}</Text>
                <Text
                  style={[
                    styles.themeModeBtnText,
                    { color: isActive ? "#fff" : c.text },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: c.card, borderColor: c.borderLight },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: c.text }]}>
          Conexion WooCommerce
        </Text>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          Genera tus claves en WooCommerce › Ajustes › Avanzado › API REST
        </Text>

        <Text style={[styles.label, { color: c.text }]}>URL de tu sitio</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: c.inputBg,
              borderColor: c.border,
              color: c.text,
            },
          ]}
          placeholder="https://mitienda.com"
          placeholderTextColor={c.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          value={siteUrl}
          onChangeText={setSiteUrl}
        />

        <Text style={[styles.label, { color: c.text }]}>Consumer Key</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: c.inputBg,
              borderColor: c.border,
              color: c.text,
            },
          ]}
          placeholder="ck_xxxxxxxxxxxxxxxx"
          placeholderTextColor={c.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          value={consumerKey}
          onChangeText={setConsumerKey}
        />

        <Text style={[styles.label, { color: c.text }]}>Consumer Secret</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: c.inputBg,
              borderColor: c.border,
              color: c.text,
            },
          ]}
          placeholder="cs_xxxxxxxxxxxxxxxx"
          placeholderTextColor={c.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          value={consumerSecret}
          onChangeText={setConsumerSecret}
        />

        <Button
          title={testing ? "Probando..." : "Probar conexion"}
          onPress={handleTest}
          variant="secondary"
          disabled={testing}
        />
        <View style={{ height: 12 }} />
        <Button
          title={loading ? "Guardando..." : "Guardar y continuar"}
          onPress={handleSave}
          disabled={loading}
        />
        {loading || testing ? (
          <ActivityIndicator style={{ marginTop: 16 }} />
        ) : null}
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: c.card, borderColor: c.borderLight },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: c.text }]}>Acerca de</Text>
        <Text style={[styles.aboutText, { color: c.textSecondary }]}>
          Mi Tienda App v1.0.0
        </Text>
        <Text style={[styles.aboutText, { color: c.textSecondary }]}>
          Gestiona tu tienda WooCommerce con SEO inteligente
        </Text>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

var styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    flexGrow: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 20,
  },
  section: {
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 4,
  },
  themeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  themeLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
  themeModeLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
    textTransform: "uppercase",
  },
  themeModeRow: {
    flexDirection: "row",
    gap: 8,
  },
  themeModeBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center",
    gap: 4,
  },
  themeModeBtnIcon: {
    fontSize: 18,
  },
  themeModeBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  aboutText: {
    fontSize: 13,
    marginBottom: 4,
  },
});
