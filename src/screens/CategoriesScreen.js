import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  fetchCategories,
  createCategory,
  fetchAllProducts,
} from "../api/woocommerce";

export default function CategoriesScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [categories, setCategories] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [newCatName, setNewCatName] = useState("");
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      var cats = await fetchCategories();
      var products = await fetchAllProducts();

      var counts = {};
      cats.forEach(function(cat) {
        counts[cat.id] = 0;
      });
      products.forEach(function(p) {
        if (p.categories) {
          p.categories.forEach(function(c) {
            if (counts[c.id] !== undefined) {
              counts[c.id] = counts[c.id] + 1;
            }
          });
        }
      });

      setCategories(cats);
      setProductCounts(counts);
    } catch (e) {
      Alert.alert("Error", "No se pudieron cargar las categorias.");
    }
  }, []);

  useFocusEffect(
    useCallback(function() {
      setLoading(true);
      load().finally(function() {
        setLoading(false);
      });
    }, [load])
  );

  var onRefresh = function() {
    setRefreshing(true);
    load().finally(function() {
      setRefreshing(false);
    });
  };

  var handleCreate = async function() {
    if (!newCatName.trim()) {
      Alert.alert("Falta el nombre", "Escribe un nombre para la categoria.");
      return;
    }
    setCreating(true);
    try {
      await createCategory(newCatName.trim());
      setNewCatName("");
      setShowForm(false);
      Alert.alert("Categoria creada", "La categoria se creo correctamente.");
      await load();
    } catch (e) {
      var msg = "No se pudo crear la categoria.";
      if (e.response && e.response.data && e.response.data.message) {
        msg = e.response.data.message;
      }
      Alert.alert("Error", msg);
    } finally {
      setCreating(false);
    }
  };

  var filteredCategories = categories.filter(function(cat) {
    if (!search.trim()) return true;
    return cat.name.toLowerCase().indexOf(search.trim().toLowerCase()) !== -1;
  });

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1F2A44" />
        <Text style={styles.loadingText}>Cargando categorias...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Categorias</Text>
        <Text style={styles.subtitle}>
          {categories.length} categorias en tu tienda
        </Text>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Buscar categoria..."
        value={search}
        onChangeText={setSearch}
      />

      {showForm ? (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Nueva categoria</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre de la categoria"
            value={newCatName}
            onChangeText={setNewCatName}
            autoFocus
          />
          <View style={styles.formButtons}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={function() {
                setShowForm(false);
                setNewCatName("");
              }}
            >
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.createBtn, creating && { opacity: 0.5 }]}
              onPress={handleCreate}
              disabled={creating}
            >
              {creating ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.createBtnText}>Crear</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <FlatList
        data={filteredCategories}
        keyExtractor={function(item) { return String(item.id); }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        renderItem={function({ item }) {
          var count = productCounts[item.id] || 0;
          return (
            <TouchableOpacity
              style={styles.categoryCard}
              onPress={function() {
                navigation.navigate("Products", {
                  categoryId: item.id,
                  categoryName: item.name,
                });
              }}
            >
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryName}>{item.name}</Text>
                <Text style={styles.categorySlug}>/{item.slug}</Text>
              </View>
              <View style={styles.categoryRight}>
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{count}</Text>
                </View>
                <Text style={styles.arrowText}>&gt;</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No hay categorias.</Text>
            <Text style={styles.emptySubtext}>
              Crea tu primera categoria tocando el boton +
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={function() { setShowForm(true); }}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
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
    backgroundColor: "#F6F7FB",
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
  search: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    fontSize: 15,
  },
  formCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#EEF0F4",
  },
  formTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1F2A44",
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#F6F7FB",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 12,
  },
  formButtons: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: "#F6F7FB",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E1E4EB",
  },
  cancelBtnText: {
    color: "#5B6472",
    fontWeight: "700",
    fontSize: 14,
  },
  createBtn: {
    flex: 1,
    backgroundColor: "#1F2A44",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  createBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  categoryCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#EEF0F4",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1F2A44",
  },
  categorySlug: {
    fontSize: 12,
    color: "#B8BEC9",
    marginTop: 2,
  },
  categoryRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  countBadge: {
    backgroundColor: "#F0F4FF",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2A44",
  },
  arrowText: {
    fontSize: 16,
    color: "#B8BEC9",
    fontWeight: "700",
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
  fabText: {
    color: "#fff",
    fontSize: 30,
    lineHeight: 32,
  },
});
