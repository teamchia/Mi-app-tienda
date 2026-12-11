import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { createProduct, uploadImage } from "./woocommerce";

// Modelos oficiales y vigentes de Google AI Studio
const TEXT_MODEL = "gemini-1.5-flash";
const IMAGE_MODEL = "imagen-3.0-generate-002";

const VIEWS = [
  "frontal hero shot, centered, eye-level commercial product shot",
  "three-quarter perspective angle at 45 degrees showing depth",
  "macro close-up focusing on textures, material quality, and craftsmanship",
  "top-down slight high-angle commercial catalog shot",
];

// Obtener la clave de Google desde cualquier almacenamiento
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
    throw new Error("No se encontró la clave de Google AI. Configúrala en Ajustes.");
  }
  return key.trim();
}

// 1. Generar Título, SEO y Descripción con Gemini 1.5 Flash (Gratuito)
async function generateText(name, photoBase64, key) {
  const prompt = `Actúa como un experto en E-commerce y SEO.
Analiza la imagen adjunta y el nombre base: "${name}".
Devuelve exclusivamente un objeto JSON (sin bloques de código markdown ni texto adicional) con esta estructura:
{
  "title": "Título atractivo optimizado para SEO en español (máx 60 caracteres)",
  "short_description": "Resumen persuasivo de 2 frases en español.",
  "description": "<p>Descripción completa del producto.</p><ul><li>Característica 1</li><li>Característica 2</li><li>Beneficio principal</li></ul>",
  "visual_prompt": "Clear and detailed physical visual description of this exact product in English: colors, materials, shape, branding elements for studio photography."
}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${TEXT_MODEL}:generateContent?key=${key}`,
    {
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
    }
  );

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message || `Error en Gemini Texto: ${res.status}`);
  }

  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error("Gemini no devolvió texto para la ficha.");

  const cleanJson = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
  const data = JSON.parse(cleanJson);

  return {
    title: (data.title || name).slice(0, 60),
    short_description: data.short_description || "",
    description: data.description || "",
    visual_prompt: data.visual_prompt || name,
  };
}

// 2. Generar imágenes en fondo blanco con Imagen 3
async function generateImage(viewDesc, visualPrompt, index, key) {
  const fullPrompt = `Commercial e-commerce studio product photography of ${visualPrompt}, ${viewDesc}. Seamless pure solid white background (#FFFFFF), crisp studio lighting, soft subtle drop shadow underneath, 8k resolution, centered, professional catalog quality.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:predict?key=${key}`,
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

  // Conversión obligatoria a WebP optimizado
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

  // Optimizar la foto original
  const small = await manipulateAsync(
    photoUri,
    [{ resize: { width: 1024 } }],
    { compress: 0.82, format: SaveFormat.JPEG, base64: true }
  );

  // Paso 1: Ficha de producto con IA
  onStep("Analizando foto y escribiendo ficha SEO…");
  cache.text = cache.text || (await generateText(name, small.base64, apiKey));

  cache.files = cache.files || [];
  cache.media = cache.media || [];

  // Paso 2: Generar 4 tomas en fondo blanco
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
      // Fallback: Si Imagen 3 no tiene facturación activada, sube la foto original como WebP
      if (i === 0 && cache.media.length === 0) {
        onStep("Optimizando foto original a WebP…");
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
