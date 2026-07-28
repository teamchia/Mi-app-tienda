import axios from "axios";

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

// Reemplaza con tu API Key de Gemini
const GEMINI_API_KEY = "AQ.Ab8RN6J8w4tejnT1ISure2oF66Qpn--D9SPRcibCzv-Rftmh6A";

async function askGemini(prompt) {
  const response = await axios.post(
    `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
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

/**
 * Sugiere título SEO optimizado para un producto
 */
export async function suggestTitle({ productName, category, keyword }) {
  const prompt = `
Eres un experto en SEO para tiendas WooCommerce en español.

Genera 3 títulos SEO optimizados para este producto:
- Nombre del producto: ${productName}
- Categoría: ${category || "General"}
- Palabra clave principal: ${keyword || "no definida"}

Reglas:
- Cada título debe tener entre 40 y 60 caracteres
- Debe incluir la palabra clave principal si está definida
- Debe ser atractivo y descriptivo
- Escribe SOLO los 3 títulos, uno por línea, sin numeración ni explicaciones
- No uses comillas
`;

  const text = await askGemini(prompt);
  return text
    .split("\n")
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 3);
}

/**
 * Sugiere meta descripción SEO optimizada
 */
export async function suggestMetaDescription({ productName, category, keyword }) {
  const prompt = `
Eres un experto en SEO para tiendas WooCommerce en español.

Genera 3 meta descripciones SEO optimizadas para este producto:
- Nombre del producto: ${productName}
- Categoría: ${category || "General"}
- Palabra clave principal: ${keyword || "no definida"}

Reglas:
- Cada meta descripción debe tener entre 120 y 160 caracteres
- Debe incluir la palabra clave principal si está definida
- Debe invitar al usuario a comprar
- Escribe SOLO las 3 meta descripciones, una por línea, sin numeración ni explicaciones
- No uses comillas
`;

  const text = await askGemini(prompt);
  return text
    .split("\n")
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 3);
}

/**
 * Sugiere palabras clave SEO
 */
export async function suggestKeywords({ productName, category }) {
  const prompt = `
Eres un experto en SEO para tiendas WooCommerce en español.

Genera 5 palabras clave SEO para este producto:
- Nombre del producto: ${productName}
- Categoría: ${category || "General"}

Reglas:
- Cada palabra clave debe tener entre 2 y 5 palabras
- Deben ser términos que la gente busca en Google
- Ordénalas de mayor a menor volumen de búsqueda estimado
- Escribe SOLO las palabras clave, una por línea, sin numeración ni explicaciones
- No uses comillas
`;

  const text = await askGemini(prompt);
  return text
    .split("\n")
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 5);
}

/**
 * Sugiere descripción larga SEO optimizada
 */
export async function suggestDescription({ productName, category, keyword }) {
  const prompt = `
Eres un experto en SEO para tiendas WooCommerce en español.

Genera una descripción larga SEO optimizada para este producto:
- Nombre del producto: ${productName}
- Categoría: ${category || "General"}
- Palabra clave principal: ${keyword || "no definida"}

Reglas:
- Mínimo 100 palabras
- Incluye la palabra clave principal al menos 2 veces
- Describe beneficios y características del producto
- Usa un tono persuasivo y profesional
- Escribe SOLO la descripción, sin títulos ni explicaciones adicionales
`;

  const text = await askGemini(prompt);
  return text.trim();
}
