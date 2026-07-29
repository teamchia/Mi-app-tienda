import axios from "axios";

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

// La clave NUNCA debe escribirse aquí como texto literal: quedaría dentro
// del APK y en el historial de GitHub, visible para cualquiera que lo revise.
// Se lee de una variable de entorno (ver .env.example) que EAS/Expo inyecta
// en tiempo de build y que .gitignore ya excluye del repositorio.
const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

async function askGemini(prompt) {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "Falta configurar EXPO_PUBLIC_GEMINI_API_KEY (revisa .env.example)."
    );
  }

  const response = await axios.post(
    GEMINI_API_URL + "?key=" + GEMINI_API_KEY,
    {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    },
    {
      headers: { "Content-Type": "application/json" },
      timeout: 30000,
    }
  );

  return response.data.candidates[0].content.parts[0].text;
}

export async function suggestTitle({ productName, category, keyword }) {
  const prompt = "Eres un experto en SEO para tiendas WooCommerce en espanol. Genera 3 titulos SEO optimizados para este producto. Nombre: " + productName + ". Categoria: " + (category || "General") + ". Palabra clave: " + (keyword || "no definida") + ". Reglas: cada titulo debe tener entre 40 y 60 caracteres, debe incluir la palabra clave si esta definida, debe ser atractivo. Escribe SOLO los 3 titulos, uno por linea, sin numeracion ni explicaciones, sin comillas.";

  const text = await askGemini(prompt);
  return text
    .split("\n")
    .map(function(t) { return t.trim(); })
    .filter(function(t) { return t.length > 0; })
    .slice(0, 3);
}

export async function suggestMetaDescription({ productName, category, keyword }) {
  const prompt = "Eres un experto en SEO para tiendas WooCommerce en espanol. Genera 3 meta descripciones SEO optimizadas para este producto. Nombre: " + productName + ". Categoria: " + (category || "General") + ". Palabra clave: " + (keyword || "no definida") + ". Reglas: cada meta descripcion debe tener entre 120 y 160 caracteres, debe incluir la palabra clave si esta definida, debe invitar a comprar. Escribe SOLO las 3 meta descripciones, una por linea, sin numeracion ni explicaciones, sin comillas.";

  const text = await askGemini(prompt);
  return text
    .split("\n")
    .map(function(t) { return t.trim(); })
    .filter(function(t) { return t.length > 0; })
    .slice(0, 3);
}

export async function suggestKeywords({ productName, category }) {
  const prompt = "Eres un experto en SEO para tiendas WooCommerce en espanol. Genera 5 palabras clave SEO para este producto. Nombre: " + productName + ". Categoria: " + (category || "General") + ". Reglas: cada palabra clave debe tener entre 2 y 5 palabras, deben ser terminos que la gente busca en Google. Escribe SOLO las palabras clave, una por linea, sin numeracion ni explicaciones, sin comillas.";

  const text = await askGemini(prompt);
  return text
    .split("\n")
    .map(function(t) { return t.trim(); })
    .filter(function(t) { return t.length > 0; })
    .slice(0, 5);
}

export async function suggestDescription({ productName, category, keyword }) {
  const prompt = "Eres un experto en SEO para tiendas WooCommerce en espanol. Genera una descripcion larga SEO optimizada para este producto. Nombre: " + productName + ". Categoria: " + (category || "General") + ". Palabra clave: " + (keyword || "no definida") + ". Reglas: minimo 100 palabras, incluye la palabra clave al menos 2 veces, describe beneficios y caracteristicas, tono persuasivo y profesional. Escribe SOLO la descripcion, sin titulos ni explicaciones adicionales.";

  const text = await askGemini(prompt);
  return text.trim();
}
