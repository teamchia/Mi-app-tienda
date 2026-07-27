import axios from "axios";
import * as SecureStore from "expo-secure-store";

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

// ---------- Media / Imágenes ----------

export async function uploadImage(localUri) {
  const { siteUrl, consumerKey, consumerSecret } = await getCredentials();
  if (!siteUrl || !consumerKey || !consumerSecret) {
    throw new Error("Faltan credenciales.");
  }

  // Obtener el nombre del archivo
  const filename = localUri.split("/").pop();
  const match = /\.(\w+)$/.exec(filename);
  const ext = match ? match[1].toLowerCase() : "jpg";
  const mimeType = ext === "png" ? "image/png" : "image/jpeg";

  // Crear el FormData
  const formData = new FormData();
  formData.append("file", {
    uri: localUri,
    name: filename,
    type: mimeType,
  });

  // Crear credenciales en base64
  const credentials = btoa(`${consumerKey}:${consumerSecret}`);

  const response = await axios.post(
    `${siteUrl}/wp-json/wp/v2/media`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Basic ${credentials}`,
      },
      timeout: 60000,
    }
  );

  return {
    id: response.data.id,
    src: response.data.source_url,
    alt: response.data.alt_text || "",
  };
}
}

