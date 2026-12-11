import React, { useEffect, useRef, useState } from "react";
import { ScrollView, Text, TextInput, Image, Alert, ActivityIndicator, StyleSheet } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as SecureStore from "expo-secure-store";
import { Button } from "../components/Button";
import { createAutoProduct } from "../api/autoProduct";

const KEYS = [
  ["gemini_key", "Clave de Google AI Studio", true],
  ["wp_user", "Usuario de WordPress", false],
  ["wp_app_password", "Contraseña de aplicación de WordPress", true],
];

export default function QuickCreateScreen() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [photo, setPhoto] = useState(null);
  const [step, setStep] = useState("");
  const [config, setConfig] = useState({});
  const [showConfig, setShowConfig] = useState(false);
  const cache = useRef({});

  useEffect(() => {
    (async () => {
      const values = {};
      for (const [key] of KEYS) values[key] = (await SecureStore.getItemAsync(key)) || "";
      setConfig(values);
      setShowConfig(KEYS.some(([key]) => !values[key]));
    })();
  }, []);

  const saveConfig = async () => {
    for (const [key] of KEYS) await SecureStore.setItemAsync(key, (config[key] || "").trim());
    setShowConfig(false);
  };

  const pick = async (camera) => {
    const perm = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permiso denegado");
    const launch = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await launch({ quality: 0.9 });
    if (!result.canceled) {
      cache.current = {};
      setPhoto(result.assets[0].uri);
    }
  };

  const create = async () => {
    if (!name.trim() || !photo) return Alert.alert("Falta el nombre o la foto");
    try {
      const product = await createAutoProduct({
        name: name.trim(),
        price: price.trim().replace(",", "."),
        photoUri: photo,
        cache: cache.current,
        onStep: setStep,
      });
      Alert.alert(product.status === "publish" ? "Publicado" : "Guardado como borrador", product.name);
      cache.current = {};
      setName("");
      setPrice("");
      setPhoto(null);
    } catch (e) {
      Alert.alert("No se pudo crear", e.response?.data?.message || e.message);
    } finally {
      setStep("");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Crear con IA</Text>
      {showConfig ? (
        <>
          {KEYS.map(([key, label, secret]) => (
            <TextInput key={key} style={styles.input} placeholder={label} secureTextEntry={secret} autoCapitalize="none"
              value={config[key] || ""} onChangeText={(v) => setConfig((c) => ({ ...c, [key]: v }))} />
          ))}
          <Button title="Guardar claves" onPress={saveConfig} />
        </>
      ) : (
        <Text style={styles.link} onPress={() => setShowConfig(true)}>Cambiar claves</Text>
      )}
      <TextInput style={styles.input} placeholder="Nombre del producto" value={name}
        onChangeText={(v) => { cache.current = {}; setName(v); }} />
      <TextInput style={styles.input} placeholder="Precio (vacío = borrador)" keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
      {photo ? <Image source={{ uri: photo }} style={styles.photo} /> : null}
      <Text style={styles.link} onPress={() => !step && pick(true)}>📸 Tomar foto</Text>
      <Text style={styles.link} onPress={() => !step && pick(false)}>🖼 Elegir de la galería</Text>
      {step ? <><ActivityIndicator /><Text style={styles.link}>{step}</Text></> : null}
      <Button title="Crear producto" onPress={create} disabled={Boolean(step)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 60, gap: 12, flexGrow: 1, backgroundColor: "#F6F7FB" },
  title: { fontSize: 22, fontWeight: "800", color: "#1F2A44" },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#E1E4EB", borderRadius: 10, padding: 12 },
  photo: { width: "100%", aspectRatio: 1, borderRadius: 12 },
  link: { color: "#1F2A44", fontWeight: "700", paddingVertical: 8, textAlign: "center" },
});
