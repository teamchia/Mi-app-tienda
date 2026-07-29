import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import {
  suggestTitle,
  suggestMetaDescription,
  suggestKeywords,
  suggestDescription,
} from "../api/ai";

export function SeoSuggestions({
  productName,
  category,
  keyword,
  onSelectTitle,
  onSelectMetaDescription,
  onSelectKeyword,
  onSelectDescription,
}) {
  const [loading, setLoading] = useState(false);
  const [loadingType, setLoadingType] = useState(null);
  const [titles, setTitles] = useState([]);
  const [metas, setMetas] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [description, setDescription] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const handleSuggest = async (type) => {
    if (!productName?.trim()) {
      Alert.alert(
        "Falta el nombre",
        "Escribe el nombre del producto primero para obtener sugerencias."
      );
      return;
    }

    setLoading(true);
    setLoadingType(type);

    try {
      if (type === "title") {
        const results = await suggestTitle({ productName, category, keyword });
        setTitles(results);
      } else if (type === "meta") {
        const results = await suggestMetaDescription({
          productName,
          category,
          keyword,
        });
        setMetas(results);
      } else if (type === "keyword") {
        const results = await suggestKeywords({ productName, category });
        setKeywords(results);
      } else if (type === "description") {
        const result = await suggestDescription({
          productName,
          category,
          keyword,
        });
        setDescription(result);
      }
    } catch (e) {
      Alert.alert(
        "Error con la IA",
        e?.response?.data?.error?.message ||
          e.message ||
          "No se pudo conectar con el servicio de IA. Verifica tu API Key."
      );
    } finally {
      setLoading(false);
      setLoadingType(null);
    }
  };

  const handleSuggestAll = async () => {
    if (!productName?.trim()) {
      Alert.alert(
        "Falta el nombre",
        "Escribe el nombre del producto primero."
      );
      return;
    }
    setLoading(true);
    try {
      const [t, m, k, d] = await Promise.all([
        suggestTitle({ productName, category, keyword }),
        suggestMetaDescription({ productName, category, keyword }),
        suggestKeywords({ productName, category }),
        suggestDescription({ productName, category, keyword }),
      ]);
      setTitles(t);
      setMetas(m);
      setKeywords(k);
      setDescription(d);
      setExpanded(true);
    } catch (e) {
      Alert.alert(
        "Error con la IA",
        e?.response?.data?.error?.message ||
          e.message ||
          "No se pudo conectar con el servicio de IA."
      );
    } finally {
      setLoading(false);
      setLoadingType(null);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded(!expanded)}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.headerIcon}>🤖</Text>
          <Text style={styles.headerTitle}>Sugerencias SEO con IA</Text>
        </View>
        <Text style={styles.headerArrow}>{expanded ? "▲" : "▼"}</Text>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.content}>
          {/* Botón sugerir todo */}
          <TouchableOpacity
            style={[styles.suggestAllBtn, loading && { opacity: 0.6 }]}
            onPress={handleSuggestAll}
            disabled={loading}
          >
            {loading && !loadingType ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.suggestAllText}>
                ✨ Sugerir todo automáticamente
              </Text>
            )}
          </TouchableOpacity>

          {/* Títulos */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📝 Títulos sugeridos</Text>
              <TouchableOpacity
                style={[
                  styles.suggestBtn,
                  loadingType === "title" && { opacity: 0.6 },
                ]}
                onPress={() => handleSuggest("title")}
                disabled={loading}
              >
                {loadingType === "title" ? (
                  <ActivityIndicator color="#1F2A44" size="small" />
                ) : (
                  <Text style={styles.suggestBtnText}>Generar</Text>
                )}
              </TouchableOpacity>
            </View>
            {titles.map((title, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionItem}
                onPress={() => {
                  onSelectTitle(title);
                  Alert.alert("✅ Aplicado", "Título aplicado al producto.");
                }}
              >
                <Text style={styles.suggestionText}>{title}</Text>
                <Text style={styles.charCount}>{title.length} chars</Text>
                <Text style={styles.applyText}>Usar →</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Palabras clave */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🔑 Palabras clave</Text>
              <TouchableOpacity
                style={[
                  styles.suggestBtn,
                  loadingType === "keyword" && { opacity: 0.6 },
                ]}
                onPress={() => handleSuggest("keyword")}
                disabled={loading}
              >
                {loadingType === "keyword" ? (
                  <ActivityIndicator color="#1F2A44" size="small" />
                ) : (
                  <Text style={styles.suggestBtnText}>Generar</Text>
                )}
              </TouchableOpacity>
            </View>
            <View style={styles.keywordsRow}>
              {keywords.map((kw, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.keywordChip}
                  onPress={() => {
                    onSelectKeyword(kw);
                    Alert.alert("✅ Aplicado", "Palabra clave aplicada.");
                  }}
                >
                  <Text style={styles.keywordText}>{kw}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Meta descripciones */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📄 Meta descripciones</Text>
              <TouchableOpacity
                style={[
                  styles.suggestBtn,
                  loadingType === "meta" && { opacity: 0.6 },
                ]}
                onPress={() => handleSuggest("meta")}
                disabled={loading}
              >
                {loadingType === "meta" ? (
                  <ActivityIndicator color="#1F2A44" size="small" />
                ) : (
                  <Text style={styles.suggestBtnText}>Generar</Text>
                )}
              </TouchableOpacity>
            </View>
            {metas.map((meta, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionItem}
                onPress={() => {
                  onSelectMetaDescription(meta);
                  Alert.alert("✅ Aplicado", "Meta descripción aplicada.");
                }}
              >
                <Text style={styles.suggestionText}>{meta}</Text>
                <Text style={styles.charCount}>{meta.length} chars</Text>
                <Text style={styles.applyText}>Usar →</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Descripción larga */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📋 Descripción larga</Text>
              <TouchableOpacity
                style={[
                  styles.suggestBtn,
                  loadingType === "description" && { opacity: 0.6 },
                ]}
                onPress={() => handleSuggest("description")}
                disabled={loading}
              >
                {loadingType === "description" ? (
                  <ActivityIndicator color="#1F2A44" size="small" />
                ) : (
                  <Text style={styles.suggestBtnText}>Generar</Text>
                )}
              </TouchableOpacity>
            </View>
            {description && (
              <View style={styles.descriptionBox}>
                <Text style={styles.descriptionText}>{description}</Text>
                <TouchableOpacity
                  style={styles.applyDescBtn}
                  onPress={() => {
                    onSelectDescription(description);
                    Alert.alert("✅ Aplicado", "Descripción aplicada.");
                  }}
                >
                  <Text style={styles.applyDescText}>
                    Usar esta descripción →
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    borderRadius: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#EEF0F4",
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F0F4FF",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerIcon: { fontSize: 20 },
  headerTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1F2A44",
  },
  headerArrow: {
    fontSize: 12,
    color: "#5B6472",
  },
  content: {
    padding: 16,
  },
  suggestAllBtn: {
    backgroundColor: "#1F2A44",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginBottom: 16,
  },
  suggestAllText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2A44",
  },
  suggestBtn: {
    backgroundColor: "#F0F4FF",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#1F2A44",
  },
  suggestBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1F2A44",
  },
  suggestionItem: {
    backgroundColor: "#F6F7FB",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E1E4EB",
  },
  suggestionText: {
    fontSize: 13,
    color: "#1F2A44",
    lineHeight: 18,
    marginBottom: 4,
  },
  charCount: {
    fontSize: 11,
    color: "#B8BEC9",
    marginBottom: 4,
  },
  applyText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1F2A44",
    textAlign: "right",
  },
  keywordsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  keywordChip: {
    backgroundColor: "#F0F4FF",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#1F2A44",
    marginBottom: 8,
  },
  keywordText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1F2A44",
  },
  descriptionBox: {
    backgroundColor: "#F6F7FB",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E1E4EB",
  },
  descriptionText: {
    fontSize: 13,
    color: "#1F2A44",
    lineHeight: 20,
    marginBottom: 10,
  },
  applyDescBtn: {
    backgroundColor: "#1F2A44",
    borderRadius: 8,
    padding: 10,
    alignItems: "center",
  },
  applyDescText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
  },
});
