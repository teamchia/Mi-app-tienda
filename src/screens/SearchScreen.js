import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { fetchAllProducts, fetchCategories } from "../api/woocommerce";
import { analyzeSeo } from "../seo/seoChecker";
import { ProductCard } from "../components/ProductCard";

var SEO_LEVELS = [
  { label: "Todos", value: null },
  { label: "SEO bien", value: "good" },
  { label: "SEO a medias", value: "needs_work" },
  { label: "Falta SEO", value: "poor" },
];

var STOCK_OPTIONS = [
  { label: "Todos", value: null },
  { label: "En stock", value: "instock" },
  { label: "Agotado", value: "outofstock" },
];

var TYPE_OPTIONS = [
  { label: "Todos", value: null },
  { label: "Simple", value: "simple" },
  { label: "Variable", value: "variable" },
];

var SORT_OPTIONS = [
  { label: "Nombre A-Z", value: "name_asc" },
  { label: "Nombre Z-A", value: "name_desc" },
  { label: "Precio menor", value: "price_asc" },
  { label: "Precio mayor", value: "price_desc" },
  { label: "SEO mayor", value: "seo_desc" },
  { label: "SEO menor", value: "seo_asc" },
];

export default function SearchScreen({ navigation }) {
  var loading_state = useState(false);
  var loading = loading_state[0];
  var setLoading = loading_state[1];

  var allProducts_state = useState([]);
  var allProducts = allProducts_state[0];
  var setAllProducts = allProducts_state[1];

  var categories_state = useState([]);
  var categories = categories_state[0];
  var setCategories = categories_state[1];

  var results_state = useState([]);
  var results = results_state[0];
  var setResults = results_state[1];

  var search_state = useState("");
  var search = search_state[0];
  var setSearch = search_state[1];

  var seoFilter_state = useState(null);
  var seoFilter = seoFilter_state[0];
  var setSeoFilter = seoFilter_state[1];

  var stockFilter_state = useState(null);
  var stockFilter = stockFilter_state[0];
  var setStockFilter = stockFilter_state[1];

  var typeFilter_state = useState(null);
  var typeFilter = typeFilter_state[0];
  var setTypeFilter = typeFilter_state[1];

  var categoryFilter_state = useState(null);
  var categoryFilter = categoryFilter_state[0];
  var setCategoryFilter = categoryFilter_state[1];

  var minPrice_state = useState("");
  var minPrice = minPrice_state[0];
  var setMinPrice = minPrice_state[1];

  var maxPrice_state = useState("");
  var maxPrice = maxPrice_state[0];
  var setMaxPrice = maxPrice_state[1];

  var sortBy_state = useState("name_asc");
  var sortBy = sortBy_state[0];
  var setSortBy = sortBy_state[1];

  var showFilters_state = useState(false);
  var showFilters = showFilters_state[0];
  var setShowFilters = showFilters_state[1];

  var loaded_state = useState(false);
  var loaded = loaded_state[0];
  var setLoaded = loaded_state[1];

  var loadData = useCallback(async function() {
    setLoading(true);
    try {
      var prods = await fetchAllProducts();
      var cats = await fetchCategories();
      setAllProducts(prods);
      setCategories(cats);
      setResults(prods);
      setLoaded(true);
    } catch (e) {
      console.log("Error:", e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(function() {
      if (!loaded) {
        loadData();
      }
    }, [loaded, loadData])
  );

  var applyFilters = useCallback(function() {
    var filtered = allProducts.slice();

    if (search.trim()) {
      var q = search.trim().toLowerCase();
      filtered = filtered.filter(function(p) {
        return p.name && p.name.toLowerCase().indexOf(q) !== -1;
      });
    }

    if (seoFilter) {
      filtered = filtered.filter(function(p) {
        return analyzeSeo(p).level === seoFilter;
      });
    }

    if (stockFilter) {
      filtered = filtered.filter(function(p) {
        return p.stock_status === stockFilter;
      });
    }

    if (typeFilter) {
      filtered = filtered.filter(function(p) {
        return p.type === typeFilter;
      });
    }

    if (categoryFilter) {
      filtered = filtered.filter(function(p) {
        return p.categories && p.categories.some(function(c) {
          return c.id === categoryFilter;
        });
      });
    }

    if (minPrice !== "") {
      var min = parseFloat(minPrice);
      filtered = filtered.filter(function(p) {
        return parseFloat(p.price || "0") >= min;
      });
    }

    if (maxPrice !== "") {
      var max = parseFloat(maxPrice);
      filtered = filtered.filter(function(p) {
        return parseFloat(p.price || "0") <= max;
      });
    }

    filtered.sort(function(a, b) {
      if (sortBy === "name_asc") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "name_desc") return (b.name || "").localeCompare(a.name || "");
      if (sortBy === "price_asc") return parseFloat(a.price || "0") - parseFloat(b.price || "0");
      if (sortBy === "price_desc") return parseFloat(b.price || "0") - parseFloat(a.price || "0");
      if (sortBy === "seo_desc") return analyzeSeo(b).score - analyzeSeo(a).score;
      if (sortBy === "seo_asc") return analyzeSeo(a).score - analyzeSeo(b).score;
      return 0;
    });

    setResults(filtered);
  }, [allProducts, search, seoFilter, stockFilter, typeFilter, categoryFilter, minPrice, maxPrice, sortBy]);

  React.useEffect(function() {
    applyFilters();
  }, [applyFilters]);

  var resetFilters = function() {
    setSearch("");
    setSeoFilter(null);
    setStockFilter(null);
    setTypeFilter(null);
    setCategoryFilter(null);
    setMinPrice("");
    setMaxPrice("");
    setSortBy("name_asc");
  };

  var activeFiltersCount = [seoFilter, stockFilter, typeFilter, categoryFilter, minPrice, maxPrice]
    .filter(function(f) { return f !== null && f !== ""; }).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Busqueda avanzada</Text>
        <Text style={styles.subtitle}>{results.length} resultados</Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar producto..."
          value={search}
          onChangeText={setSearch}
        />
        <TouchableOpacity
          style={[
            styles.filterToggleBtn,
            activeFiltersCount > 0 && styles.filterToggleBtnActive,
          ]}
          onPress={function() {
            setShowFilters(function(prev) { return !prev; });
          }}
        >
          <Text style={[
            styles.filterToggleText,
            activeFiltersCount > 0 && styles.filterToggleTextActive,
          ]}>
            {activeFiltersCount > 0 ? "Filtros (" + activeFiltersCount + ")" : "Filtros"}
          </Text>
        </TouchableOpacity>
      </View>

      {showFilters ? (
        <ScrollView
          style={styles.filtersPanel}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
        >
          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Estado SEO</Text>
            <View style={styles.filterChips}>
              {SEO_LEVELS.map(function(opt) {
                return (
                  <TouchableOpacity
                    key={String(opt.value)}
                    style={[styles.filterChip, seoFilter === opt.value && styles.filterChipActive]}
                    onPress={function() { setSeoFilter(opt.value); }}
                  >
                    <Text style={[styles.filterChipText, seoFilter === opt.value && styles.filterChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Stock</Text>
            <View style={styles.filterChips}>
              {STOCK_OPTIONS.map(function(opt) {
                return (
                  <TouchableOpacity
                    key={String(opt.value)}
                    style={[styles.filterChip, stockFilter === opt.value && styles.filterChipActive]}
                    onPress={function() { setStockFilter(opt.value); }}
                  >
                    <Text style={[styles.filterChipText, stockFilter === opt.value && styles.filterChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Tipo</Text>
            <View style={styles.filterChips}>
              {TYPE_OPTIONS.map(function(opt) {
                return (
                  <TouchableOpacity
                    key={String(opt.value)}
                    style={[styles.filterChip, typeFilter === opt.value && styles.filterChipActive]}
                    onPress={function() { setTypeFilter(opt.value); }}
                  >
                    <Text style={[styles.filterChipText, typeFilter === opt.value && styles.filterChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Categoria</Text>
            <View style={styles.filterChips}>
              <TouchableOpacity
                style={[styles.filterChip, categoryFilter === null && styles.filterChipActive]}
                onPress={function() { setCategoryFilter(null); }}
              >
                <Text style={[styles.filterChipText, categoryFilter === null && styles.filterChipTextActive]}>
                  Todas
                </Text>
              </TouchableOpacity>
              {categories.map(function(cat) {
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.filterChip, categoryFilter === cat.id && styles.filterChipActive]}
                    onPress={function() { setCategoryFilter(cat.id); }}
                  >
                    <Text style={[styles.filterChipText, categoryFilter === cat.id && styles.filterChipTextActive]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Rango de precio</Text>
            <View style={styles.priceRow}>
              <TextInput
                style={styles.priceInput}
                placeholder="Min"
                value={minPrice}
                onChangeText={setMinPrice}
                keyboardType="decimal-pad"
              />
              <Text style={styles.priceSeparator}>-</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="Max"
                value={maxPrice}
                onChangeText={setMaxPrice}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Ordenar por</Text>
            <View style={styles.filterChips}>
              {SORT_OPTIONS.map(function(opt) {
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.filterChip, sortBy === opt.value && styles.filterChipActive]}
                    onPress={function() { setSortBy(opt.value); }}
                  >
                    <Text style={[styles.filterChipText, sortBy === opt.value && styles.filterChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <TouchableOpacity style={styles.resetBtn} onPress={resetFilters}>
            <Text style={styles.resetBtnText}>Limpiar filtros</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1F2A44" />
          <Text style={styles.loadingText}>Cargando productos...</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={function(item) { return String(item.id); }}
          renderItem={function({ item }) {
            return (
              <ProductCard
                product={item}
                onPress={function() {
                  navigation.navigate("ProductForm", { productId: item.id });
                }}
              />
            );
          }}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Sin resultados</Text>
              <Text style={styles.emptySubtext}>
                Prueba con otros filtros o terminos de busqueda
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

var styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F7FB",
    paddingHorizontal: 20,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#5B6472",
    fontSize: 14,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1F2A44",
  },
  subtitle: {
    fontSize: 13,
    color: "#5B6472",
    marginTop: 4,
  },
  searchRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  filterToggleBtn: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  filterToggleBtnActive: {
    backgroundColor: "#1F2A44",
    borderColor: "#1F2A44",
  },
  filterToggleText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2A44",
  },
  filterToggleTextActive: {
    color: "#fff",
  },
  filtersPanel: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#EEF0F4",
    maxHeight: 300,
  },
  filterSection: {
    marginBottom: 14,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5B6472",
    marginBottom: 8,
    textTransform: "uppercase",
  },
  filterChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    backgroundColor: "#F6F7FB",
    marginBottom: 4,
  },
  filterChipActive: {
    backgroundColor: "#1F2A44",
    borderColor: "#1F2A44",
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1F2A44",
  },
  filterChipTextActive: {
    color: "#fff",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  priceInput: {
    flex: 1,
    backgroundColor: "#F6F7FB",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  priceSeparator: {
    fontSize: 16,
    color: "#5B6472",
    fontWeight: "700",
  },
  resetBtn: {
    backgroundColor: "#FDEAEA",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginTop: 4,
    marginBottom: 8,
  },
  resetBtnText: {
    color: "#C0392B",
    fontWeight: "700",
    fontSize: 14,
  },
  emptyBox: {
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#5B6472",
  },
  emptySubtext: {
    fontSize: 13,
    color: "#B8BEC9",
    marginTop: 6,
    textAlign: "center",
  },
});
