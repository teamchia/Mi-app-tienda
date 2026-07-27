import React from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity } from "react-native";
import { SeoBadge } from "./SeoBadge";
import { analyzeSeo } from "../seo/seoChecker";

export function ProductCard({ product, onPress }) {
  const { score, level } = analyzeSeo(product);
  const image = product.images?.[0]?.src;
  const stockStatus = product.stock_status === "instock" ? "En stock" : "Agotado";

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {image ? (
        <Image source={{ uri: image }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={{ color: "#B8BEC9", fontSize: 11 }}>Sin imagen</Text>
        </View>
      )}
      <View style={styles.info}>
        <Text numberOfLines={1} style={styles.name}>
          {product.name || "(Sin nombre)"}
        </Text>
        <Text style={styles.meta}>
          {product.price ? `$${product.price}` : "Sin precio"} · {stockStatus}
        </Text>
        <SeoBadge score={score} level={level} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#EEF0F4",
    alignItems: "center",
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: "#F0F1F5",
  },
  imagePlaceholder: { alignItems: "center", justifyContent: "center" },
  info: { flex: 1, gap: 4 },
  name: { fontSize: 15, fontWeight: "700", color: "#1F2A44" },
  meta: { fontSize: 12, color: "#5B6472", marginBottom: 2 },
});
