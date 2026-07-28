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
import { fetchAllProducts, updateProduct } from "../api/woocommerce";

export default function BulkEditScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [products, setProducts] = useState([]);
  const [edits, setEdits] = useState({});
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  const load = useCallback(async function() {
    try {
      var prods = await fetchAllProducts();
      setProducts(prods);
      var initialEdits = {};
      prods.forEach(function(p) {
        initialEdits[p.id] = {
          price: p.regular_price || p.price || "",
          stock: p.stock_quantity !== null ? String(p.stock_quantity || "") : "",
        };
      });
      setEdits(initialEdits);
    } catch (e) {
      Alert.alert("Error", "No se pudieron cargar los productos.");
    }
  }, []);

  useFocusEffect(
    useCallback(function() {
      setLoading(true);
      load().finally(function() { setLoading(false); });
    }, [load])
  );

  var onRefresh = function() {
    setRefreshing(true);
    load().finally(function() { setRefreshing(false); });
  };

  var toggleSelect = function(id) {
    setSelectedIds(function(prev) {
      if (prev.indexOf(id) !== -1) {
        return prev.filter(function(x) { return x !== id; });
      }
      return [...prev, id];
    });
  };

  var selectAll = function() {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map(function(p) { return p.id; }));
    }
  };

  var updateEdit = function(id, field, value) {
    setEdits(function(prev) {
      var current = prev[id] || { price: "", stock: "" };
      var updated = {};
      updated[field] = value;
      var newEdit = Object.assign({}, current, updated);
      var result = Object.assign({}, prev);
      result[id] = newEdit;
      return result;
    });
  };

  var handleSaveAll = async function() {
    if (selectedIds.length === 0) {
      Alert.alert("Sin seleccion", "Selecciona al menos un producto para guardar.");
      return;
    }
    Alert.alert(
      "Guardar cambios",
      "Se actualizaran " + selectedIds.length + " productos en tu tienda. Continuar?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Guardar",
          onPress: async function() {
            setSaving(true);
            var errors = 0;
            try {
              for (var i = 0; i < selectedIds.length; i++) {
                var id = selectedIds[i];
                var edit = edits[id];
                if (!edit) continue;
                try {
                  var payload = {};
                  if (edit.price !== "") {
                    payload.regular_price = String(edit.price);
                  }
                  if (edit.stock !== "") {
                    payload.stock_quantity = Number(edit.stock);
                    payload.manage_stock = true;
                  }
                  await updateProduct(id, payload);
                } catch (e) {
                  errors = errors + 1;
                }
              }
              if (errors > 0) {
                Alert.alert(
                  "Completado con errores",
                  "Se actualizaron " + (selectedIds.length - errors) + " productos. " + errors + " fallaron."
                );
              } else {
                Alert.alert(
                  "Guardado",
                  "Se actualizaron " + selectedIds.length + " productos correctamente."
                );
              }
              setSelectedIds([]);
              await load();
            } catch (e) {
              Alert.alert("Error", "No se pudieron guardar los cambios.");
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  var filteredProducts = products.filter(function(p) {
    if (!search.trim()) return true;
    return p.name && p.name.toLowerCase().indexOf(search.trim().toLowerCase()) !== -1;
  });

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1F2A44" />
        <Text style={styles.loadingText}>Cargando productos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Edicion en lote</Text>
        <Text style={styles.subtitle}>
          {products.length} productos · {selectedIds.length} seleccionados
        </Text>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Buscar producto..."
        value={search}
        onChangeText={setSearch}
      />

      <View style={styles.toolbar}>
        <TouchableOpacity style={styles.selectAllBtn} onPress={selectAll}>
          <Text style={styles.selectAllText}>
            {selectedIds.length === filteredProducts.length && filteredProducts.length > 0
              ? "Deseleccionar todo"
              : "Seleccionar todo"}
          </Text>
        </TouchableOpacity>
        {selectedIds.length > 0 && (
          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.5 }]}
            onPress={handleSaveAll}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveBtnText}>
                Guardar {selectedIds.length}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={function(item) { return String(item.id); }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ paddingBottom: 100 }}
        renderItem={function({ item }) {
          var isSelected = selectedIds.indexOf(item.id) !== -1;
          var edit = edits[item.id] || { price: "", stock: "" };
          return (
            <View style={[styles.productCard, isSelected && styles.productCardSelected]}>
              <TouchableOpacity
                style={styles.checkbox}
                onPress={function() { toggleSelect(item.id); }}
              >
                <View style={[styles.checkboxBox, isSelected && styles.checkboxBoxSelected]}>
                  {isSelected && <Text style={styles.checkboxCheck}>✓</Text>}
                </View>
              </TouchableOpacity>

              <View style={styles.productInfo}>
                <Text numberOfLines={1} style={styles.productName}>
                  {item.name || "(Sin nombre)"}
                </Text>
                <View style={styles.fieldsRow}>
                  <View style={styles.fieldBox}>
                    <Text style={styles.fieldLabel}>Precio</Text>
                    <TextInput
                      style={styles.fieldInput}
                      value={String(edit.price)}
                      onChangeText={function(val) {
                        updateEdit(item.id, "price", val);
                        if (selectedIds.indexOf(item.id) === -1) {
                          toggleSelect(item.id);
                        }
                      }}
                      placeholder="0.00"
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={styles.fieldBox}>
                    <Text style={styles.fieldLabel}>Stock</Text>
                    <TextInput
                      style={styles.fieldInput}
                      value={String(edit.stock)}
                      onChangeText={function(val) {
                        updateEdit(item.id, "stock", val);
                        if (selectedIds.indexOf(item.id) === -1) {
                          toggleSelect(item.id);
                        }
                      }}
                      placeholder="0"
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.empty}>No hay productos que coincidan.</Text>
        }
      />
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
    marginBottom: 10,
    fontSize: 15,
  },
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  selectAllBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#EEF0F4",
    borderRadius: 8,
  },
  selectAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2A44",
  },
  saveBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: "#1F2A44",
    borderRadius: 8,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#fff",
  },
  productCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#EEF0F4",
    flexDirection: "row",
    alignItems: "center",
  },
  productCardSelected: {
    borderColor: "#1F2A44",
    borderWidth: 2,
  },
  checkbox: {
    marginRight: 12,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#E1E4EB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  checkboxBoxSelected: {
    backgroundColor: "#1F2A44",
    borderColor: "#1F2A44",
  },
  checkboxCheck: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2A44",
    marginBottom: 8,
  },
  fieldsRow: {
    flexDirection: "row",
    gap: 10,
  },
  fieldBox: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#5B6472",
    marginBottom: 4,
  },
  fieldInput: {
    backgroundColor: "#F6F7FB",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  empty: {
    textAlign: "center",
    color: "#5B6472",
    marginTop: 40,
  },
});
