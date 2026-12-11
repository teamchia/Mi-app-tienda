import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { createProduct, uploadImage } from "./woocommerce";

// Lista de modelos ordenados por prioridad y versiones de API
const CANDIDATE_MODELS = [
  { version: "v1beta", model: "gemini-2.0-flash" },
  { version: "v1",     model: "gemini-1.5-flash" },
  { version: "v1beta", model: "gemini-1.5-flash-latest" },
  { version: "v1beta", model: "gemini-1.5-flash" },
];

const VIEWS = [
  "frontal hero shot, centered, eye-level commercial product shot",
  "three-quarter perspective angle at 45 degrees showing depth",
  "macro close-up focusing on textures, material quality, and craftsmanship",
  "top-down slight high-angle commercial catalog shot",
];

// Obtener la clave API de Google guardada en Ajustes
async function getApiKey() {
  let key = null;
  try {
    key = (await SecureStore.getItemAsync("gemini_key")) || (await SecureStore.getItemAsync("google_ai_key"));
  } catch (e) {}

  if (!key) {
    try {
      key = (await AsyncStorage.getItem("google_ai_key")) || (await AsyncStorage.getItem("gemini_key"));
    } catch (e) {}
  }

  if (!key) {
    throw new Error("No se encontró la clave de Google AI. Configúrala en la pestaña Ajustes.");
  }
  return key.trim();
}

// 1. Generar Ficha SEO probando los modelos disponibles de Google
async function generateText(name, photoBase64, key) {
  const prompt = `Actúa como un experto en E-commerce y SEO.
Analiza la imagen adjunta y el nombre base: "${name}".
Devuelve exclusivamente un objeto JSON (sin bloques de código markdown ni texto adicional) con esta estructura:
{
  "title": "Título atractivo optimizado para SEO en español (máx 60 caracteres)",
  "short_description": "Resumen persuasivo de 2 frases en español.",
  "description": "<p>Descripción completa del producto.</p><ul><li>Característica principal</li><li>Detalle de calidad</li><li>Beneficio para el comprador</li></ul>",
  "visual_prompt": "Clear and detailed physical visual description of this exact product in English for studio photography."
}`;

  let lastError = null;

  // Itera sobre los modelos hasta que uno responda con éxito
  for (const candidate of CANDIDATE_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/${candidate.version}/models/${candidate.model}:generateContent?key=${key}`;
      
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType: "image/jpeg", data: photoBase64 } },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.4,
          },
        }),
      });

      const json = await res.json();

      if (res.ok && json.candidates?.[0]?.content?.parts?.[0]?.text) {
        const rawText = json.candidates[0].content.parts[0].text;
        const cleanJson = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        const data = JSON.parse(cleanJson);

        return {
          title: (data.title || name).slice(0, 60),
          short_description: data.short_description || "",
          description: data.description || "",
          visual_prompt: data.visual_prompt || name,
        };
      } else {
        lastError = json.error?.message || `Error HTTP ${res.status}`;
      }
    } catch (e) {
      lastError = e.message;
    }
  }

  throw new Error(`Google AI no pudo procesar la solicitud: ${lastError}`);
}

// 2. Generar imágenes en fondo blanco con Imagen 3
async function generateImage(viewDesc, visualPrompt, index, key) {
  const fullPrompt = `Commercial e-commerce studio product photography of ${visualPrompt}, ${viewDesc}. Seamless pure solid white background (#FFFFFF), crisp studio lighting, soft subtle drop shadow underneath, 8k resolution, centered, professional catalog quality.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${key}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify({
        instances: [{ prompt: fullPrompt }],
        parameters: {
          sampleCount: 1,
          aspectRatio: "1:1",
          outputOptions: { mimeType: "image/jpeg" },
        },
      }),
    }
  );

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message || `Error Imagen 3: ${res.status}`);
  }

  const b64 = json.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error(`No se generó la imagen ${index + 1}`);

  const tempFile = `${FileSystem.cacheDirectory}gen-${Date.now()}-${index}.jpg`;
  await FileSystem.writeAsStringAsync(tempFile, b64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const webp = await manipulateAsync(
    tempFile,
    [{ resize: { width: 1200, height: 1200 } }],
    { compress: 0.85, format: SaveFormat.WEBP }
  );

  return webp.uri;
}

// 3. Orquestador Principal
export async function createAutoProduct({ name, price, photoUri, cache, onStep }) {
  const apiKey = await getApiKey();

  // Optimizar foto base
  const small = await manipulateAsync(
    photoUri,
    [{ resize: { width: 1024 } }],
    { compress: 0.82, format: SaveFormat.JPEG, base64: true }
  );

  // Paso 1: Generación de textos con IA
  onStep("Escribiendo ficha y SEO con IA…");
  cache.text = cache.text || (await generateText(name, small.base64, apiKey));

  cache.files = cache.files || [];
  cache.media = cache.media || [];

  // Paso 2: Generación de fotos en fondo blanco
  for (let i = 0; i < VIEWS.length; i++) {
    onStep(`Generando foto ${i + 1} de 4 en fondo blanco…`);
    try {
      if (!cache.files[i]) {
        cache.files[i] = await generateImage(VIEWS[i], cache.text.visual_prompt, i, apiKey);
      }
      if (!cache.media[i]) {
        onStep(`Subiendo foto ${i + 1} a WordPress…`);
        cache.media[i] = await uploadImage(cache.files[i], `${cache.text.title} - ${i + 1}`);
      }
    } catch (imgError) {
      console.log(`Aviso en imagen ${i + 1}:`, imgError.message);
      // Sistema de respaldo: Si Imagen 3 no está disponible, sube la foto original convertida a WebP
      if (cache.media.length === 0) {
        onStep("Optimizando foto a WebP…");
        const fallbackWebp = await manipulateAsync(
          photoUri,
          [{ resize: { width: 1200 } }],
          { compress: 0.85, format: SaveFormat.WEBP }
        );
        const uploaded = await uploadImage(fallbackWebp.uri, cache.text.title);
        cache.media.push(uploaded);
        break;
      }
    }
  }

  // Paso 3: Publicación en WooCommerce
  onStep("Publicando producto en WooCommerce…");
  const { title, short_description, description } = cache.text;

  return createProduct({
    name: title,
    short_description,
    description,
    type: "simple",
    regular_price: price || undefined,
    status: price ? "publish" : "draft",
    images: cache.media.map((m) => ({ id: m.id })),
  });
}
