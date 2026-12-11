import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { createProduct, uploadImage } from "./woocommerce";

const VIEWS = [
  "frontal hero shot, centered, eye-level commercial product shot",
  "three-quarter perspective angle at 45 degrees showing depth",
  "macro close-up focusing on textures, material quality, and craftsmanship",
  "top-down slight high-angle commercial catalog shot",
];

// Obtener la clave de Google guardada en Ajustes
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

// Obtener lista de modelos que SÍ aceptan imágenes (excluyendo modelos de voz/audio)
async function getVisionModels(key) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error?.message || `Error al listar modelos: ${res.status}`);
    }

    const blacklist = ["tts", "audio", "embed", "imagen", "search", "realtime"];

    // Filtrar solo modelos que generan contenido y NO son de audio
    const valid = (data.models || []).filter((m) => {
      const name = m.name.toLowerCase();
      const supportsGen = m.supportedGenerationMethods?.includes("generateContent");
      const isBlacklisted = blacklist.some((term) => name.includes(term));
      return supportsGen && !isBlacklisted && name.includes("gemini");
    });

    // Ordenar por prioridad de visión
    const sorted = valid.sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      if (aName.includes("gemini-2.0-flash")) return -1;
      if (bName.includes("gemini-2.0-flash")) return 1;
      if (aName.includes("gemini-1.5-flash")) return -1;
      if (bName.includes("gemini-1.5-flash")) return 1;
      return 0;
    });

    if (sorted.length > 0) {
      return sorted.map((m) => m.name);
    }
  } catch (err) {
    console.log("Error consultando modelos:", err.message);
  }

  // Lista de reserva segura si la consulta falla
  return [
    "models/gemini-2.0-flash",
    "models/gemini-1.5-flash",
    "models/gemini-1.5-flash-latest",
    "models/gemini-pro-vision"
  ];
}

// 1. Generar Ficha SEO probando los modelos de visión
async function generateText(name, photoBase64, key) {
  const models = await getVisionModels(key);

  const prompt = `Actúa como un experto en E-commerce y SEO.
Analiza la foto adjunta y el nombre base: "${name}".
Devuelve ÚNICAMENTE un JSON válido (sin formato markdown ni texto explicativo) con esta estructura exacta:
{
  "title": "Título atractivo SEO en español (máx 60 caracteres)",
  "short_description": "Resumen persuasivo de 2 frases en español.",
  "description": "<p>Descripción completa del producto.</p><ul><li>Característica 1</li><li>Característica 2</li><li>Beneficio principal</li></ul>",
  "visual_prompt": "Clear and detailed physical visual description of this exact product in English for studio photography."
}`;

  let lastError = null;

  for (const modelName of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/${modelName}:generateContent?key=${key}`;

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
            temperature: 0.3,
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
        lastError = json.error?.message || `Error con ${modelName}`;
      }
    } catch (e) {
      lastError = e.message;
    }
  }

  throw new Error(`No se pudo procesar la foto con Google: ${lastError}`);
}

// 2. Generar fotos en fondo blanco con Imagen 3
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

// 3. Orquestador de Creación de Producto
export async function createAutoProduct({ name, price, photoUri, cache, onStep }) {
  const apiKey = await getApiKey();

  // Optimizar la foto antes de enviarla
  const small = await manipulateAsync(
    photoUri,
    [{ resize: { width: 1024 } }],
    { compress: 0.82, format: SaveFormat.JPEG, base64: true }
  );

  // Paso 1: Generar textos con IA
  onStep("Analizando foto y generando ficha SEO…");
  cache.text = cache.text || (await generateText(name, small.base64, apiKey));

  cache.files = cache.files || [];
  cache.media = cache.media || [];

  // Paso 2: Generar y subir fotos en fondo blanco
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
      console.log(`Aviso en foto ${i + 1}:`, imgError.message);
      // Si Imagen 3 no está disponible, sube la foto original convertida a WebP
      if (cache.media.length === 0) {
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

  // Paso 3: Publicar en WooCommerce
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
