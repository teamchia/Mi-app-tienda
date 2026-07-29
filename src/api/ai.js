import axios from "axios";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

// La clave NUNCA debe escribirse aquí como texto literal: quedaría dentro
// del APK y en el historial de GitHub, visible para cualquiera que lo revise.
// Se lee de una variable de entorno (ver .env.example) que EAS/Expo inyecta
// en tiempo de build y que .gitignore ya excluye del repositorio.
const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY;

async function askAI(prompt) {
  if (!GROQ_API_KEY) {
    throw new Error(
      "Falta configurar EXPO_PUBLIC_GROQ_API_KEY (revisa .env.example)."
    );
  }

  const response = await axios.post(
    GROQ_API_URL,
    {
      model: GROQ_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1024,
    },
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + GROQ_API_KEY,
      },
      timeout: 30000,
    }
  );

  return response.data.choices[0].message.content;
}

export async function suggestTitle({ productName, category, keyword }) {
  const prompt = "Eres un experto en SEO para tiendas WooCommerce en espanol. Genera 3 titulos SEO optimizados para este producto. Nombre: " + productName + ". Categoria: " + (category || "General") + ". Palabra clave: " + (keyword || "no definida") + ". Reglas: cada titulo debe tener entre 40 y 60 caracteres, debe incluir la palabra clave si esta definida, debe ser atractivo. Escribe SOLO los 3 titulos, uno por linea, sin numeracion ni explicaciones, sin comillas.";

  const text = await askAI(prompt);
  return text
    .split("\n")
    .map(function(t) { return t.trim(); })
    .filter(function(t) { return t.length > 0; })
    .slice(0, 3);
}

export async function suggestMetaDescription({ productName, category, keyword }) {
  const prompt = "Eres un experto en SEO para tiendas WooCommerce en espanol. Genera 3 meta descripciones SEO optimizadas para este producto. Nombre: " + productName + ". Categoria: " + (category || "General") + ". Palabra clave: " + (keyword || "no definida") + ". Reglas: cada meta descripcion debe tener entre 120 y 160 caracteres, debe incluir la palabra clave si esta definida, debe invitar a comprar. Escribe SOLO las 3 meta descripciones, una por linea, sin numeracion ni explicaciones, sin comillas.";

  const text = await askAI(prompt);
  return text
    .split("\n")
    .map(function(t) { return t.trim(); })
    .filter(function(t) { return t.length > 0; })
    .slice(0, 3);
}

export async function suggestKeywords({ productName, category }) {
  const prompt = "Eres un experto en SEO para tiendas WooCommerce en espanol. Genera 5 palabras clave SEO para este producto. Nombre: " + productName + ". Categoria: " + (category || "General") + ". Reglas: cada palabra clave debe tener entre 2 y 5 palabras, deben ser terminos que la gente busca en Google. Escribe SOLO las palabras clave, una por linea, sin numeracion ni explicaciones, sin comillas.";

  const text = await askAI(prompt);
  return text
    .split("\n")
    .map(function(t) { return t.trim(); })
    .filter(function(t) { return t.length > 0; })
    .slice(0, 5);
}

export async function suggestDescription({ productName, category, keyword }) {
  const prompt = "Eres un experto en SEO para tiendas WooCommerce en espanol. Genera una descripcion larga SEO optimizada para este producto. Nombre: " + productName + ". Categoria: " + (category || "General") + ". Palabra clave: " + (keyword || "no definida") + ". Reglas: minimo 100 palabras, incluye la palabra clave al menos 2 veces, describe beneficios y caracteristicas, tono persuasivo y profesional. Escribe SOLO la descripcion, sin titulos ni explicaciones adicionales.";

  const text = await askAI(prompt);
  return text.trim();
}
