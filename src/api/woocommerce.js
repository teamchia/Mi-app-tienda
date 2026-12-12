import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system";

// Lector universal de credenciales (busca en SecureStore y AsyncStorage)
async function getStoreValue(keys) {
  for (const k of keys) {
    try {
      const val = await SecureStore.getItemAsync(k);
      if (val && val.trim()) return val.trim();
    } catch (e) {}
    try {
      const val = await AsyncStorage.getItem(k);
      if (val && val.trim()) return val.trim();
    } catch (e) {}
  }
  return null;
}

export async function getCredentials() {
  const url = await getStoreValue(["wc_url", "wp_url", "url", "site_url"]);
  const wcKey = await getStoreValue(["wc_key", "consumer_key", "ck"]);
  const wcSecret = await getStoreValue(["wc_secret", "consumer_secret", "cs"]);
  const wpUser = await getStoreValue(["wp_user", "username", "user"]);
  const wpPass = await getStoreValue(["wp_app_pass", "wp_app_password", "wp_password", "app_password"]);

  if (!url) throw new Error("Falta la URL de la tienda. Configúrala en Ajustes.");
  if (!wpUser || !wpPass) throw new Error("Falta el Usuario o Contraseña de Aplicación de WordPress en Ajustes.");

  return {
    url: url.replace(/\/$/, ""),
    wcKey,
    wcSecret,
    wpUser,
    wpPass: wpPass.replace(/\s+/g, ""), // Limpiar espacios de la contraseña
  };
}

// 1. Subir imagen a la biblioteca de medios de WordPress
export async function uploadImage(fileUri, title = "Producto") {
  const { url, wpUser, wpPass } = await getCredentials();

  const authHeader = `Basic ${btoa(`${wpUser}:${wpPass}`)}`;
  const cleanTitle = (title || "producto").toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 30);
  const filename = `${cleanTitle}-${Date.now()}.webp`;

  const endpoint = `${url}/wp-json/wp/v2/media`;

  const uploadResult = await FileSystem.uploadAsync(endpoint, fileUri, {
    httpMethod: "POST",
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: "file",
    headers: {
      Authorization: authHeader,
      Accept: "application/json",
    },
    parameters: {
      title: title || "Foto de Producto",
      alt_text: title || "Foto de Producto",
    },
  });

  if (uploadResult.status !== 201 && uploadResult.status !== 200) {
    let errorDetail = uploadResult.body;
    try {
      const parsed = JSON.parse(uploadResult.body);
      errorDetail = parsed.message || uploadResult.body;
    } catch (e) {}
    throw new Error(`WordPress rechazó la imagen (${uploadResult.status}): ${errorDetail}`);
  }

  const mediaData = JSON.parse(uploadResult.body);
  return {
    id: mediaData.id,
    src: mediaData.source_url,
  };
}

// 2. Crear producto en WooCommerce vía REST API
export async function createProduct(productData) {
  const { url, wcKey, wcSecret, wpUser, wpPass } = await getCredentials();

  let authHeader = "";
  if (wcKey && wcSecret) {
    authHeader = `Basic ${btoa(`${wcKey}:${wcSecret}`)}`;
  } else {
    // Si no hay claves de WooCommerce, usa la de WordPress si tiene permisos de admin
    authHeader = `Basic ${btoa(`${wpUser}:${wpPass}`)}`;
  }

  const endpoint = `${url}/wp-json/wc/v3/products`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authHeader,
    },
    body: JSON.stringify(productData),
  });

  const json = await res.json();

  if (!res.ok) {
    throw new Error(json.message || `Error al crear producto en WooCommerce: HTTP ${res.status}`);
  }

  return json;
}
