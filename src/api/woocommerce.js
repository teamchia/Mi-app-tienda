import axios from "axios";
import * as SecureStore from "expo-secure-store";

// React Native (Hermes) no incluye `btoa` de forma nativa, así que lo
// implementamos manualmente en vez de depender de una función global
// que no existe en el motor de la app y provocaría un crash al subir imágenes.
const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function encodeBase64(input) {
  let output = "";
  let i = 0;
  while (i < input.length) {
    const c1 = input.charCodeAt(i++) & 0xff;
    const c2 = i < input.length ? input.charCodeAt(i++) & 0xff : NaN;
    const c3 = i < input.length ? input.charCodeAt(i++) & 0xff : NaN;

    const e1 = c1 >> 2;
    const e2 = ((c1 & 3) << 4) | (isNaN(c2) ? 0 : c2 >> 4);
    const e3 = isNaN(c2) ? 64 : ((c2 & 15) << 2) | (isNaN(c3) ? 0 : c3 >> 6);
    const e4 = isNaN(c3) ? 64 : c3 & 63;

    output +=
      BASE64_CHARS[e1] + BASE64_CHARS[e2] + BASE64_CHARS[e3] + BASE64_CHARS[e4];
  }
  return output;
}

const KEY_URL = "wc_site_url";
const KEY_CK = "wc_consumer_key";
const KEY_CS = "wc_consumer_secret";

export async function saveCredentials({ siteUrl, consumerKey, consumerSecret }) {
  await SecureStore.setItemAsync(KEY_URL, siteUrl.trim().replace(/\/+$/, ""));
  await SecureStore.setItemAsync(KEY_CK, consumerKey.trim());
  await SecureStore.setItemAsync(KEY_CS, consumerSecret.trim());
}

export async function getCredentials() {
  const siteUrl = await SecureStore.getItemAsync(KEY_URL);
  const consumerKey = await SecureStore.getItemAsync(KEY_CK);
  const consumerSecret = await SecureStore.getItemAsync(KEY_CS);
  return { siteUrl, consumerKey, consumerSecret };
}

export async function hasCredentials() {
  const { siteUrl, consumerKey, consumerSecret } = await getCredentials();
  return Boolean(siteUrl && consumerKey && consumerSecret);
}

async function client() {
  const { siteUrl, consumerKey, consumerSecret } = await getCredentials();
  if (!siteUrl || !consumerKey || !consumerSecret) {
    throw new Error(
      "Faltan credenciales de WooCommerce. Configúralas en Ajustes."
    );
  }
  return axios.create({
    baseURL: `${siteUrl}/wp-json/wc/v3`,
    auth: {
      username: consumerKey,
      password: consumerSecret,
    },
    timeout: 15000,
  });
}

// ---------- Productos ----------

export async function fetchProducts({ page = 1, perPage = 50, category, search } = {}) {
  const api = await client();
  const { data, headers } = await api.get("/products", {
    params: {
      page,
      per_page: perPage,
      category,
      search,
      status: "any",
    },
  });
  return {
    products: data,
    totalPages: Number(headers["x-wp-totalpages"] || 1),
    total: Number(headers["x-wp-total"] || data.length),
  };
}

export async function fetchAllProducts() {
  let page = 1;
  let all = [];
  while (true) {
    const { products, totalPages } = await fetchProducts({ page, perPage: 100 });
    all = all.concat(products);
    if (page >= totalPages) break;
    page += 1;
  }
  return all;
}

export async function fetchProduct(id) {
  const api = await client();
  const { data } = await api.get(`/products/${id}`);
  return data;
}

export async function createProduct(payload) {
  const api = await client();
  const { data } = await api.post("/products", payload);
  return data;
}

export async function updateProduct(id, payload) {
  const api = await client();
  const { data } = await api.put(`/products/${id}`, payload);
  return data;
}

export async function deleteProduct(id) {
  const api = await client();
  const { data } = await api.delete(`/products/${id}`, { params: { force: true } });
  return data;
}

export async function duplicateProduct(id) {
  const original = await fetchProduct(id);

  // Quitamos campos que no se deben copiar (identificadores únicos, fechas, slug, etc.)
  const {
    id: _id,
    slug: _slug,
    permalink: _permalink,
    date_created: _dc,
    date_created_gmt: _dcg,
    date_modified: _dm,
    date_modified_gmt: _dmg,
    sku: _sku,
    ...rest
  } = original;

  const payload = {
    ...rest,
    name: `${original.name} (copia)`,
    status: "draft",
  };

  const api = await client();
  const { data } = await api.post("/products", payload);
  return data;
}

// ---------- Categorías ----------

export async function fetchCategories() {
  const api = await client();
  const { data } = await api.get("/products/categories", {
    params: { per_page: 100 },
  });
  return data;
}

export async function createCategory(name) {
  const api = await client();
  const { data } = await api.post("/products/categories", { name });
  return data;
}

// ---------- Variaciones ----------

export async function fetchVariations(productId) {
  const api = await client();
  const { data } = await api.get(`/products/${productId}/variations`, {
    params: { per_page: 100 },
  });
  return data;
}

export async function createVariation(productId, payload) {
  const api = await client();
  const { data } = await api.post(`/products/${productId}/variations`, payload);
  return data;
}

export async function updateVariation(productId, variationId, payload) {
  const api = await client();
  const { data } = await api.put(
    `/products/${productId}/variations/${variationId}`,
    payload
  );
  return data;
}

export async function deleteVariation(productId, variationId) {
  const api = await client();
  const { data } = await api.delete(
    `/products/${productId}/variations/${variationId}`,
    { params: { force: true } }
  );
  return data;
}

// ---------- Atributos ----------

export async function fetchAttributes() {
  const api = await client();
  const { data } = await api.get("/products/attributes", {
    params: { per_page: 100 },
  });
  return data;
}

export async function createAttribute(name) {
  const api = await client();
  const { data } = await api.post("/products/attributes", {
    name,
    type: "select",
    has_archives: false,
  });
  return data;
}

export async function fetchAttributeTerms(attributeId) {
  const api = await client();
  const { data } = await api.get(
    `/products/attributes/${attributeId}/terms`,
    { params: { per_page: 100 } }
  );
  return data;
}

// ---------- Media / Imágenes ----------

export async function uploadImage(localUri, alt = "") {
  const { siteUrl } = await getCredentials();
  const user = await SecureStore.getItemAsync("wp_user");
  const pass = await SecureStore.getItemAsync("wp_app_password");
  if (!siteUrl || !user || !pass) {
    throw new Error("Falta la URL o la contraseña de aplicación (pestaña Crear IA).");
  }
  const filename = localUri.split("/").pop();
  const ext = filename.split(".").pop().toLowerCase();
  const type = ext === "webp" ? "image/webp" : ext === "png" ? "image/png" : "image/jpeg";
  const form = new FormData();
  form.append("file", { uri: localUri, name: filename, type });
  if (alt) form.append("alt_text", alt);
  const res = await fetch(`${siteUrl}/wp-json/wp/v2/media`, {
    method: "POST",
    headers: { Authorization: `Basic ${encodeBase64(`${user}:${pass}`)}` },
    body: form,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `Error ${res.status} al subir la imagen`);
  return { id: data.id, src: data.source_url, alt: data.alt_text || "" };
}
