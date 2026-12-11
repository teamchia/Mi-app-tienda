import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { createProduct, uploadImage } from "./woocommerce";

const TEXT_MODEL = "gemini-3.5-flash-lite";
const IMAGE_MODEL = "gemini-nano-banana-2.1";
const VIEWS = [
  "frontal hero shot, centered",
  "three-quarter perspective at 45 degrees",
  "macro close-up of textures and finishes",
  "top-down view",
];

async function gemini(model, parts, generationConfig) {
  const key = await SecureStore.getItemAsync("gemini_key");
  if (!key) throw new Error("Falta la clave de Gemini.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts }], generationConfig }),
      signal: controller.signal,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message || `Gemini ${res.status}`);
    return json.candidates?.[0]?.content?.parts || [];
  } finally {
    clearTimeout(timer);
  }
}

async function generateText(name, photo) {
  const parts = await gemini(TEXT_MODEL, [
    { text: `Producto: "${name}". Analiza la foto y responde en español con JSON: title (SEO, máx. 60 caracteres), short_description (2 frases), description (HTML con características, especificaciones y beneficios en <ul><li>). No inventes materiales, medidas, marcas ni certificaciones que no se vean o no estén en el nombre.` },
    photo,
  ], { responseMimeType: "application/json" });
  const data = JSON.parse(parts.map((p) => p.text || "").join(""));
  if (!data.title || !data.short_description || !data.description) throw new Error("Gemini devolvió una ficha incompleta.");
  return { ...data, title: data.title.slice(0, 60) };
}

async function generateImage(view, photo, index) {
  const parts = await gemini(IMAGE_MODEL, [
    { text: `Professional studio product photo of exactly this product, ${view}. Keep its shape, colors, logos and details unchanged. Pure white #FFFFFF background, soft natural drop shadow, no props, no added text. Square image.` },
    photo,
  ], { responseModalities: ["IMAGE"] });
  const image = parts.find((p) => p.inlineData)?.inlineData;
  if (!image) throw new Error(`Gemini no generó la imagen ${index + 1}.`);
  const raw = `${FileSystem.cacheDirectory}gen-${Date.now()}-${index}.png`;
  await FileSystem.writeAsStringAsync(raw, image.data, { encoding: FileSystem.EncodingType.Base64 });
  const webp = await manipulateAsync(raw, [{ resize: { width: 1200 } }], { compress: 0.82, format: SaveFormat.WEBP });
  return webp.uri;
}

// "cache" conserva lo ya hecho: reintentar no vuelve a pagar ni a subir.
export async function createAutoProduct({ name, price, photoUri, cache, onStep }) {
  const small = await manipulateAsync(photoUri, [{ resize: { width: 1024 } }], { compress: 0.85, format: SaveFormat.JPEG, base64: true });
  const photo = { inlineData: { mimeType: "image/jpeg", data: small.base64 } };

  onStep("Escribiendo la ficha…");
  cache.text = cache.text || (await generateText(name, photo));

  cache.files = cache.files || [];
  cache.media = cache.media || [];
  for (let i = 0; i < VIEWS.length; i++) {
    onStep(`Imagen ${i + 1} de 4…`);
    cache.files[i] = cache.files[i] || (await generateImage(VIEWS[i], photo, i));
    cache.media[i] = cache.media[i] || (await uploadImage(cache.files[i], cache.text.title));
  }

  onStep("Publicando en la tienda…");
  const { title, short_description, description } = cache.text;
  return createProduct({
    name: title,
    short_description,
    description,
    type: "simple",
    regular_price: price || undefined,
    status: price ? "publish" : "draft",
    images: cache.media.map((m) => ({ id: m.id })), // la primera es la destacada
  });
}
