// Clave para guardar la palabra clave en meta_data de WooCommerce
export const FOCUS_KEYWORD_META_KEY = "_seo_focus_keyword";

// Obtiene la palabra clave desde meta_data del producto
export function getFocusKeyword(product) {
  const meta = product?.meta_data || [];
  const found = meta.find((m) => m.key === FOCUS_KEYWORD_META_KEY);
  return (found?.value || product?.seo_focus_keyword || "").trim().toLowerCase();
}

const stripHtml = (html = "") =>
  html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export function analyzeSeo(product) {
  const title = product?.name || "";
  const shortDesc = stripHtml(product?.short_description || "");
  const longDesc = stripHtml(product?.description || "");
  const focusKeyword = getFocusKeyword(product);
  const images = product?.images || [];
  const slug = product?.slug || "";

  const checks = [];

  // 1. Longitud del título
  const titleLen = title.length;
  checks.push({
    id: "title_length",
    label: "Longitud del título",
    status: titleLen >= 40 && titleLen <= 60 ? "ok" : titleLen === 0 ? "error" : "warning",
    detail: `${titleLen} caracteres (ideal: 40–60)`,
  });

  // 2. Palabra clave definida
  checks.push({
    id: "has_keyword",
    label: "Palabra clave objetivo definida",
    status: focusKeyword ? "ok" : "error",
    detail: focusKeyword
      ? `Palabra clave: "${focusKeyword}"`
      : "No has definido una palabra clave",
  });

  // 3. Palabra clave en el título
  if (focusKeyword) {
    const inTitle = title.toLowerCase().includes(focusKeyword);
    checks.push({
      id: "keyword_in_title",
      label: "Palabra clave en el título",
      status: inTitle ? "ok" : "warning",
      detail: inTitle ? "Presente" : "No aparece en el título",
    });
  }

  // 4. Descripción corta
  const shortLen = shortDesc.length;
  checks.push({
    id: "short_desc_length",
    label: "Descripción corta (meta descripción)",
    status:
      shortLen >= 120 && shortLen <= 160 ? "ok" : shortLen === 0 ? "error" : "warning",
    detail: `${shortLen} caracteres (ideal: 120–160)`,
  });

  // 5. Palabra clave en descripción corta
  if (focusKeyword) {
    const inShort = shortDesc.toLowerCase().includes(focusKeyword);
    checks.push({
      id: "keyword_in_short_desc",
      label: "Palabra clave en la descripción corta",
      status: inShort ? "ok" : "warning",
      detail: inShort ? "Presente" : "No aparece en la descripción corta",
    });
  }

  // 6. Descripción larga
  const longWords = longDesc.split(" ").filter(Boolean).length;
  checks.push({
    id: "long_desc_length",
    label: "Descripción larga",
    status: longWords >= 60 ? "ok" : longWords > 0 ? "warning" : "error",
    detail: `${longWords} palabras (ideal: 60+)`,
  });

  // 7. Imágenes
  checks.push({
    id: "has_images",
    label: "Imágenes del producto",
    status: images.length >= 1 ? "ok" : "error",
    detail: `${images.length} imagen(es)`,
  });

  // 8. Alt en imágenes
  const imagesWithAlt = images.filter((img) => (img.alt || "").trim().length > 0);
  checks.push({
    id: "images_alt",
    label: "Texto alternativo (alt) en imágenes",
    status:
      images.length === 0
        ? "error"
        : imagesWithAlt.length === images.length
        ? "ok"
        : "warning",
    detail: `${imagesWithAlt.length}/${images.length} imágenes con alt`,
  });

  // 9. Palabra clave en alt
  if (focusKeyword && images.length > 0) {
    const keywordInAlt = images.some((img) =>
      (img.alt || "").toLowerCase().includes(focusKeyword)
    );
    checks.push({
      id: "keyword_in_alt",
      label: "Palabra clave en el alt de alguna imagen",
      status: keywordInAlt ? "ok" : "warning",
      detail: keywordInAlt ? "Presente" : "No aparece en ningún alt",
    });
  }

  // 10. Palabra clave en slug
  if (focusKeyword && slug) {
    const keywordInSlug = slug
      .toLowerCase()
      .includes(focusKeyword.replace(/\s+/g, "-"));
    checks.push({
      id: "keyword_in_slug",
      label: "Palabra clave en la URL",
      status: keywordInSlug ? "ok" : "warning",
      detail: keywordInSlug ? "Presente" : "No aparece en el slug/URL",
    });
  }

  const score = computeScore(checks);
  return { checks, score, level: scoreLevel(score) };
}

function computeScore(checks) {
  const weight = { ok: 1, warning: 0.5, error: 0 };
  const total = checks.reduce((sum, c) => sum + weight[c.status], 0);
  return Math.round((total / checks.length) * 100);
}

function scoreLevel(score) {
  if (score >= 80) return "good";
  if (score >= 50) return "needs_work";
  return "poor";
}

export function isMissingSeo(product) {
  return analyzeSeo(product).score < 50;
}

export function mapToYoastMeta({ seoTitle, seoDescription, focusKeyword }) {
  const meta = [];
  if (seoTitle) meta.push({ key: "_yoast_wpseo_title", value: seoTitle });
  if (seoDescription) meta.push({ key: "_yoast_wpseo_metadesc", value: seoDescription });
  if (focusKeyword) meta.push({ key: "_yoast_wpseo_focuskw", value: focusKeyword });
  return meta;
}
