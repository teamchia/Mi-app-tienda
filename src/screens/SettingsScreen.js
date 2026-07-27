import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Button } from "../components/Button";
import {
  saveCredentials,
  getCredentials,
  fetchCategories,
} from "../api/woocommerce";

export default function SettingsScreen({ navigation }) {
  const [siteUrl, setSiteUrl] = useState("");
  const [consumerKey, setConsumerKey] = useState("");
  const [consumerSecret, setConsumerSecret] = useState("");
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    (async () => {
      const creds = await getCredentials();
      if (creds.siteUrl) setSiteUrl(creds.siteUrl);
      if (creds.consumerKey) setConsumerKey(creds.consumerKey);
      if (creds.consumerSecret) setConsumerSecret(creds.consumerSecret);
    })();
  }, []);

  const handleSave = async () => {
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

  const handleTest = async () => {
    setTesting(true);
    try {
      await saveCredentials({ siteUrl, consumerKey, consumerSecret });
      await fetchCategories();
      Alert.alert("Conexión exitosa", "Se conectó correctamente con tu tienda.");
    } catch (e) {
      Alert.alert(
        "No se pudo conectar",
        e?.response?.data?.message || e.message || "Revisa la URL y las claves."
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Conectar tu tienda</Text>
      <Text style={styles.subtitle}>
        Genera tus claves en WooCommerce › Ajustes › Avanzado › API REST,
        con permisos de Lectura/Escritura.
      </Text>

      <Text style={styles.label}>URL de tu sitio</Text>
      <TextInput
        style={styles.input}
        placeholder="https://mitienda.com"
        autoCapitalize="none"
        autoCorrect={false}
        value={siteUrl}
        onChangeText={setSiteUrl}
      />

      <Text style={styles.label}>Consumer Key</Text>
      <TextInput
        style={styles.input}
        placeholder="ck_xxxxxxxxxxxxxxxx"
        autoCapitalize="none"
        autoCorrect={false}
        value={consumerKey}
        onChangeText={setConsumerKey}
      />

      <Text style={styles.label}>Consumer Secret</Text>
      <TextInput
        style={styles.input}
        placeholder="cs_xxxxxxxxxxxxxxxx"
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
        value={consumerSecret}
        onChangeText={setConsumerSecret}
      />

      <Button
        title={testing ? "Probando..." : "Probar conexión"}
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
      {(loading || testing) && (
        <ActivityIndicator style={{ marginTop: 16 }} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: "#F6F7FB",
    flexGrow: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1F2A44",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: "#5B6472",
    marginBottom: 24,
    lineHeight: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1F2A44",
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
});
