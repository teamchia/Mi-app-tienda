import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { fetchAllProducts, fetchCategories } from "../api/woocommerce";
import { analyzeSeo } from "../seo/seoChecker";
import { ProductCard } from "../components/ProductCard";

export default function ProductsScreen({ route, navigation }) {
  const {
    categoryId,
    categoryName,
    filterMissingSeo,
    filterSeoLevel,
  } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [allProducts, setAllProducts] = useState([]);
  const [allCategories, setAllCategories] = useState([]);

  const getTitle = () => {
    if (categoryName) return categoryName;
    if (filterSeoLevel === "good") return "✓ SEO Completo";
    if (filterSeoLevel === "needs_work") return "! SEO a medias";
    if (filterSeoLevel === "poor") return "✕ Falta SEO";
    if (filterMissingSeo) return "Falta SEO";
    return "Todos los productos";
  };

  // Solo golpea la red (WooCommerce) al entrar a la pantalla o al hacer
  // pull-to-refresh. Escribir en el buscador NO debe volver a descargar
  // el catálogo completo: eso es lento y gasta datos con catálogos grandes.
  const load = useCallback(async () => {
    try {
      const [products, categories] = await Promise.all([
        fetchAllProducts(),
        fetchCategories(),
      ]);
      setAllProducts(products);
      setAllCategories(categories);
    } catch (e) {
      console.log("Error cargando productos:", e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load().finally(() => setLoading(false));
    }, [load])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load().finally(() => setRefreshing(false));
  };

  // El filtrado (categoría, SEO, texto de búsqueda) se recalcula en memoria,
  // sin volver a llamar a la API, cada vez que cambian los filtros o el texto.
  const sections = useMemo(() => {
    let filtered = allProducts;

    if (categoryId) {
      filtered = filtered.filter((p) =>
        p.categories?.some((c) => c.id === categoryId)
      );
    }

    if (filterSeoLevel) {
      filtered = filtered.filter(
        (p) => analyzeSeo(p).level === filterSeoLevel
      );
    }

    if (filterMissingSeo) {
      filtered = filtered.filter((p) => analyzeSeo(p).score < 50);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((p) => p.name?.toLowerCase().includes(q));
    }

    if (categoryId || filterSeoLevel || filterMissingSeo) {
      return [{ title: getTitle(), data: filtered }];
    }

    const grouped = allCategories
      .map((cat) => ({
        title: cat.name,
        data: filtered.filter((p) => p.categories?.some((c) => c.id === cat.id)),
      }))
      .filter((s) => s.data.length > 0);

    const uncategorized = filtered.filter(
      (p) => !p.categories || p.categories.length === 0
    );

    if (uncategorized.length > 0) {
      grouped.push({ title: "Sin categoría", data: uncategorized });
    }

    return grouped;
  }, [
    allProducts,
    allCategories,
    categoryId,
    categoryName,
    filterMissingSeo,
    filterSeoLevel,
    search,
  ]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{getTitle()}</Text>

      <TextInput
        style={styles.search}
        placeholder="Buscar producto..."
        value={search}
        onChangeText={setSearch}
      />

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#1F2A44"
          style={{ marginTop: 40 }}
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() =>
                navigation.navigate("ProductForm", { productId: item.id })
              }
            />
          )}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionHeader}>
              {section.title} ({section.data.length})
            </Text>
          )}
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              No hay productos que coincidan.
            </Text>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("ProductForm", {})}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F7FB",
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1F2A44",
    marginBottom: 14,
  },
  search: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "800",
    color: "#5B6472",
    textTransform: "uppercase",
    marginTop: 14,
    marginBottom: 8,
  },
  empty: {
    textAlign: "center",
    color: "#5B6472",
    marginTop: 40,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 30,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#1F2A44",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  fabText: { color: "#fff", fontSize: 30, lineHeight: 32 },
});
