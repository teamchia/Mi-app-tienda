import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Image,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import {
  fetchProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  fetchCategories,
  uploadImage,
} from "../api/woocommerce";
import {
  analyzeSeo,
  FOCUS_KEYWORD_META_KEY,
  getFocusKeyword,
} from "../seo/seoChecker";
import { Button } from "../components/Button";
import { SeoBadge } from "../components/SeoBadge";

const STATUS_COLOR = {
  ok: "#1E8A4C",
  warning: "#B5790A",
  error: "#C0392B",
};
const STATUS_ICON = { ok: "✓", warning: "!", error: "✕" };

export default function ProductFormScreen({ route, navigation }) {
  const { productId } = route.params || {};
  const isEditing = Boolean(productId);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState([]);
  const [imageUrl, setImageUrl] = useState("");
const [imageAlt, setImageAlt] = useState("");
const [imageUploading, setImageUploading] = useState(false);
const [imageLocal, setImageLocal] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const cats = await fetchCategories();
        setCategories(cats);

        if (isEditing) {
          const p = await fetchProduct(productId);
          setName(p.name || "");
          setPrice(p.regular_price || p.price || "");
          setShortDescription(stripHtml(p.short_description || ""));
          setDescription(stripHtml(p.description || ""));
          setFocusKeyword(getFocusKeyword(p));
          setSelectedCategoryIds((p.categories || []).map((c) => c.id));
          setImageUrl(p.images?.[0]?.src || "");
          setImageAlt(p.images?.[0]?.alt || "");
        }
      } catch (e) {
        Alert.alert("Error", "No se pudo cargar el producto.");
      } finally {
        setLoading(false);
      }
    })();
  }, [productId]);

  const draftProduct = useMemo(
    () => ({
      name,
      short_description: shortDescription,
      description,
      slug: slugify(name),
      images: imageUrl ? [{ src: imageUrl, alt: imageAlt }] : [],
      meta_data: [{ key: FOCUS_KEYWORD_META_KEY, value: focusKeyword }],
    }),
    [name, shortDescription, description, focusKeyword, imageUrl, imageAlt]
  );

  const seo = analyzeSeo(draftProduct);
  const handlePickImage = async () => {
    try {
      // Pedir permisos
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permiso denegado",
          "Necesitamos acceso a tu galería para subir imágenes."
        );
        return;
      }

      // Abrir galería
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (result.canceled) return;

      const localUri = result.assets[0].uri;
      setImageLocal(localUri);

      // Subir a WordPress
      setImageUploading(true);
      Alert.alert("Subiendo", "Subiendo imagen a tu tienda...");

      const uploaded = await uploadImage(localUri);
      setImageUrl(uploaded.src);
      if (!imageAlt) setImageAlt(uploaded.alt || "");

      Alert.alert("✅ Imagen subida", "La imagen se subió correctamente.");
    } catch (e) {
      Alert.alert(
        "Error al subir imagen",
        e?.response?.data?.message || e.message || "Intenta de nuevo."
      );
    } finally {
      setImageUploading(false);
    }
  };

  const handleTakePhoto = async () => {
    try {
      // Pedir permisos de cámara
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permiso denegado",
          "Necesitamos acceso a tu cámara para tomar fotos."
        );
        return;
      }

      // Abrir cámara
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
      });

      if (result.canceled) return;

      const localUri = result.assets[0].uri;
      setImageLocal(localUri);

      // Subir a WordPress
      setImageUploading(true);
      Alert.alert("Subiendo", "Subiendo foto a tu tienda...");

      const uploaded = await uploadImage(localUri);
      setImageUrl(uploaded.src);
      if (!imageAlt) setImageAlt(uploaded.alt || "");

      Alert.alert("✅ Foto subida", "La foto se subió correctamente.");
    } catch (e) {
      Alert.alert(
        "Error al subir foto",
        e?.response?.data?.message || e.message || "Intenta de nuevo."
      );
    } finally {
      setImageUploading(false);
    }
  };

  const toggleCategory = (id) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Falta el nombre", "El producto necesita un nombre.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name,
        regular_price: price ? String(price) : undefined,
        short_description: shortDescription,
        description,
        categories: selectedCategoryIds.map((id) => ({ id })),
        images: imageUrl ? [{ src: imageUrl, alt: imageAlt }] : undefined,
        meta_data: [{ key: FOCUS_KEYWORD_META_KEY, value: focusKeyword }],
      };

      if (isEditing) {
        await updateProduct(productId, payload);
      } else {
        await createProduct(payload);
      }
      Alert.alert("Guardado", "El producto se sincronizó con tu tienda.");
      navigation.goBack();
    } catch (e) {
      Alert.alert(
        "Error al guardar",
        e?.response?.data?.message || e.message || "Intenta de nuevo."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Eliminar producto",
      "¿Seguro que quieres eliminarlo de tu tienda?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteProduct(productId);
              navigation.goBack();
            } catch (e) {
              Alert.alert("Error", "No se pudo eliminar el producto.");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1F2A44" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        {isEditing ? "Editar producto" : "Nuevo producto"}
      </Text>

      <Field label="Nombre del producto">
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ej. Camiseta básica"
        />
      </Field>

      <Field label="Precio">
        <TextInput
          style={styles.input}
          value={String(price)}
          onChangeText={setPrice}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />
      </Field>

      <Field label="Categorías">
        <View style={styles.chipsRow}>
          {categories.map((cat) => {
            const selected = selectedCategoryIds.includes(cat.id);
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => toggleCategory(cat.id)}
              >
                <Text
                  style={[
                    styles.chipText,
                    selected && styles.chipTextSelected,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Field>

      <Field label="Imagen del producto">
  {/* Preview de imagen */}
  {(imageLocal || imageUrl) ? (
    <Image
      source={{ uri: imageLocal || imageUrl }}
      style={styles.imagePreview}
      resizeMode="cover"
    />
  ) : (
    <View style={styles.imagePlaceholder}>
      <Text style={styles.imagePlaceholderText}>Sin imagen</Text>
    </View>
  )}

  {/* Botones de imagen */}
  <View style={styles.imageButtons}>
    <TouchableOpacity
      style={[styles.imageBtn, imageUploading && { opacity: 0.5 }]}
      onPress={handlePickImage}
      disabled={imageUploading}
    >
      <Text style={styles.imageBtnText}>
        {imageUploading ? "Subiendo..." : "📷 Galería"}
      </Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={[styles.imageBtn, imageUploading && { opacity: 0.5 }]}
      onPress={handleTakePhoto}
      disabled={imageUploading}
    >
      <Text style={styles.imageBtnText}>
        {imageUploading ? "Subiendo..." : "📸 Cámara"}
      </Text>
    </TouchableOpacity>
  </View>

  {/* URL manual por si acaso */}
  <TextInput
    style={[styles.input, { marginTop: 8 }]}
    value={imageUrl}
    onChangeText={setImageUrl}
    placeholder="O pega una URL de imagen..."
    autoCapitalize="none"
  />

  {imageUploading && (
    <ActivityIndicator
      color="#1F2A44"
      style={{ marginTop: 8 }}
    />
  )}
</Field>

      <Field label="Texto alternativo de la imagen (alt)">
        <TextInput
          style={styles.input}
          value={imageAlt}
          onChangeText={setImageAlt}
          placeholder="Describe la imagen con tu palabra clave"
        />
      </Field>

      <Field label="Descripción corta (meta descripción)">
        <TextInput
          style={[styles.input, styles.textArea]}
          value={shortDescription}
          onChangeText={setShortDescription}
          multiline
          placeholder="120–160 caracteres, resume el producto"
        />
      </Field>

      <Field label="Descripción larga">
        <TextInput
          style={[styles.input, styles.textArea, { minHeight: 120 }]}
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Descripción completa del producto"
        />
      </Field>

      <Field label="Palabra clave objetivo (SEO)">
        <TextInput
          style={styles.input}
          value={focusKeyword}
          onChangeText={setFocusKeyword}
          placeholder="Ej. camiseta de algodón"
        />
      </Field>

      {/* Panel SEO en vivo */}
      <View style={styles.seoPanel}>
        <View style={styles.seoPanelHeader}>
          <Text style={styles.seoPanelTitle}>Análisis SEO en vivo</Text>
          <SeoBadge score={seo.score} level={seo.level} />
        </View>
        {seo.checks.map((c) => (
          <View key={c.id} style={styles.checkRow}>
            <Text
              style={[styles.checkIcon, { color: STATUS_COLOR[c.status] }]}
            >
              {STATUS_ICON[c.status]}
            </Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.checkLabel}>{c.label}</Text>
              <Text style={styles.checkDetail}>{c.detail}</Text>
            </View>
          </View>
        ))}
      </View>

      <Button
        title={saving ? "Guardando..." : "Guardar producto"}
        onPress={handleSave}
        disabled={saving}
      />

      {isEditing && (
        <TouchableOpacity onPress={handleDelete} style={{ marginTop: 16 }}>
          <Text style={styles.deleteText}>Eliminar producto</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

function Field({ label, children }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function stripHtml(html = "") {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function slugify(text = "") {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: "#F6F7FB",
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1F2A44",
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2A44",
    marginBottom: 6,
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
  textArea: { minHeight: 70, textAlignVertical: "top" },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    backgroundColor: "#fff",
    marginRight: 8,
    marginBottom: 8,
  },
  chipSelected: { backgroundColor: "#1F2A44", borderColor: "#1F2A44" },
  chipText: { fontSize: 13, color: "#1F2A44", fontWeight: "600" },
  chipTextSelected: { color: "#fff" },
  seoPanel: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#EEF0F4",
  },
  seoPanelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  seoPanelTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1F2A44",
  },
  checkRow: {
    flexDirection: "row",
    marginBottom: 10,
    alignItems: "flex-start",
  },
  checkIcon: { width: 22, fontSize: 15, fontWeight: "900" },
  checkLabel: { fontSize: 13, fontWeight: "600", color: "#1F2A44" },
  checkDetail: { fontSize: 12, color: "#5B6472" },
  imagePreview: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    marginBottom: 10,
    backgroundColor: "#F0F1F5",
  },
  imagePlaceholder: {
    width: "100%",
    height: 150,
    borderRadius: 12,
    backgroundColor: "#F0F1F5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  imagePlaceholderText: {
    color: "#B8BEC9",
    fontSize: 14,
  },
  imageButtons: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  imageBtn: {
    flex: 1,
    backgroundColor: "#1F2A44",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  imageBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
deleteText: {
    color: "#C0392B",
    textAlign: "center",
    fontWeight: "700",
  },
});
