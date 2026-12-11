import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Image,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import {
  fetchProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  fetchCategories,
  uploadImage,
  fetchVariations,
  createVariation,
  updateVariation,
  deleteVariation,
  duplicateProduct,
} from "../api/woocommerce";
import {
  analyzeSeo,
  FOCUS_KEYWORD_META_KEY,
  getFocusKeyword,
} from "../seo/seoChecker";
import { Button } from "../components/Button";
import { SeoBadge } from "../components/SeoBadge";
import { SeoSuggestions } from "../components/SeoSuggestions";

var STATUS_COLOR = {
  ok: "#1E8A4C",
  warning: "#B5790A",
  error: "#C0392B",
};
var STATUS_ICON = { ok: "✓", warning: "!", error: "✕" };
var MAX_IMAGES = 4;

export default function ProductFormScreen({ route, navigation }) {
  var params = route.params || {};
  var productId = params.productId;
  var isEditing = Boolean(productId);

  var loading_state = useState(isEditing);
  var loading = loading_state[0];
  var setLoading = loading_state[1];

  var saving_state = useState(false);
  var saving = saving_state[0];
  var setSaving = saving_state[1];

  var categories_state = useState([]);
  var categories = categories_state[0];
  var setCategories = categories_state[1];

  var name_state = useState("");
  var name = name_state[0];
  var setName = name_state[1];

  var price_state = useState("");
  var price = price_state[0];
  var setPrice = price_state[1];

  var shortDescription_state = useState("");
  var shortDescription = shortDescription_state[0];
  var setShortDescription = shortDescription_state[1];

  var description_state = useState("");
  var description = description_state[0];
  var setDescription = description_state[1];

  var focusKeyword_state = useState("");
  var focusKeyword = focusKeyword_state[0];
  var setFocusKeyword = focusKeyword_state[1];

  var selectedCategoryIds_state = useState([]);
  var selectedCategoryIds = selectedCategoryIds_state[0];
  var setSelectedCategoryIds = selectedCategoryIds_state[1];

  var productType_state = useState("simple");
  var productType = productType_state[0];
  var setProductType = productType_state[1];

  var images_state = useState([]);
  var images = images_state[0];
  var setImages = images_state[1];

  var imageUploading_state = useState(false);
  var imageUploading = imageUploading_state[0];
  var setImageUploading = imageUploading_state[1];

  var variations_state = useState([]);
  var variations = variations_state[0];
  var setVariations = variations_state[1];

  var attributes_state = useState([]);
  var attributes = attributes_state[0];
  var setAttributes = attributes_state[1];

  var savingVariation_state = useState(false);
  var savingVariation = savingVariation_state[0];
  var setSavingVariation = savingVariation_state[1];

  useEffect(function() {
    (async function() {
      try {
        var cats = await fetchCategories();
        setCategories(cats);
        if (isEditing) {
          var p = await fetchProduct(productId);
          originalHtml.current = { short: p.short_description || "", long: p.description || "" };
          setName(p.name || "");
          setPrice(p.regular_price || p.price || "");
          setShortDescription(stripHtml(p.short_description || ""));
          setDescription(stripHtml(p.description || ""));
          setFocusKeyword(getFocusKeyword(p));
          setSelectedCategoryIds((p.categories || []).map(function(c) { return c.id; }));
          setProductType(p.type || "simple");
          setImages(
            (p.images || []).slice(0, MAX_IMAGES).map(function(img) {
              return { id: img.id, src: img.src, alt: img.alt || "", uploaded: true };
            })
          );
          setAttributes(p.attributes || []);
          if (p.type === "variable") {
            var vars = await fetchVariations(productId);
            setVariations(vars);
          }
        }
      } catch (e) {
        Alert.alert("Error", "No se pudo cargar el producto.");
      } finally {
        setLoading(false);
      }
    })();
  }, [productId]);

  var originalHtml = React.useRef({});

  var draftProduct = useMemo(function() {
    return {
      name: name,
      short_description: shortDescription,
      description: description,
      slug: slugify(name),
      images: images.map(function(img) { return { src: img.src, alt: img.alt }; }),
      meta_data: [{ key: FOCUS_KEYWORD_META_KEY, value: focusKeyword }],
    };
  }, [name, shortDescription, description, focusKeyword, images]);

  var seo = analyzeSeo(draftProduct);

  var pickImage = async function(useCamera) {
    if (images.length >= MAX_IMAGES) {
      Alert.alert("Limite alcanzado", "Maximo " + MAX_IMAGES + " imagenes por producto.");
      return;
    }
    try {
      var result;
      if (useCamera) {
        var camPerm = await ImagePicker.requestCameraPermissionsAsync();
        if (camPerm.status !== "granted") {
          Alert.alert("Permiso denegado", "Necesitamos acceso a tu camara.");
          return;
        }
        result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 });
      } else {
        var libPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (libPerm.status !== "granted") {
          Alert.alert("Permiso denegado", "Necesitamos acceso a tu galeria.");
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          quality: 0.8,
        });
      }
      if (result.canceled) return;
      var localUri = result.assets[0].uri;
      setImageUploading(true);
      var uploaded = await uploadImage(localUri);
      setImages(function(prev) {
        return [...prev, { id: uploaded.id, src: uploaded.src, alt: uploaded.alt || "", uploaded: true }];
      });
      Alert.alert("Imagen subida", "La imagen se agrego correctamente.");
    } catch (e) {
      Alert.alert("Error al subir imagen", e.message || "Intenta de nuevo.");
    } finally {
      setImageUploading(false);
    }
  };

  var moveImageUp = function(index) {
    if (index === 0) return;
    setImages(function(prev) {
      var newArr = prev.slice();
      var temp = newArr[index - 1];
      newArr[index - 1] = newArr[index];
      newArr[index] = temp;
      return newArr;
    });
  };

  var moveImageDown = function(index) {
    if (index >= images.length - 1) return;
    setImages(function(prev) {
      var newArr = prev.slice();
      var temp = newArr[index + 1];
      newArr[index + 1] = newArr[index];
      newArr[index] = temp;
      return newArr;
    });
  };

  var makeMainImage = function(index) {
    if (index === 0) return;
    setImages(function(prev) {
      var newArr = prev.slice();
      var item = newArr.splice(index, 1)[0];
      newArr.unshift(item);
      return newArr;
    });
    Alert.alert("Imagen principal", "Esta imagen ahora es la principal.");
  };

  var removeImage = function(index) {
    Alert.alert("Eliminar imagen", "Quieres eliminar esta imagen?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: function() {
          setImages(function(prev) { return prev.filter(function(_, i) { return i !== index; }); });
        },
      },
    ]);
  };

  var updateImageAlt = function(index, alt) {
    setImages(function(prev) {
      return prev.map(function(img, i) {
        if (i === index) return Object.assign({}, img, { alt: alt });
        return img;
      });
    });
  };

  var toggleCategory = function(id) {
    setSelectedCategoryIds(function(prev) {
      if (prev.includes(id)) return prev.filter(function(x) { return x !== id; });
      return [...prev, id];
    });
  };

  var addVariation = function() {
    setVariations(function(prev) {
      return [
        ...prev,
        {
          id: null,
          isNew: true,
          regular_price: "",
          stock_quantity: "",
          sku: "",
          attributes: attributes.map(function(a) {
            return { id: a.id, name: a.name, option: "" };
          }),
        },
      ];
    });
  };

  var updateVariationField = function(index, field, value) {
    setVariations(function(prev) {
      return prev.map(function(v, i) {
        if (i !== index) return v;
        var updated = Object.assign({}, v);
        updated[field] = value;
        return updated;
      });
    });
  };

  var updateVariationAttribute = function(varIndex, attrIndex, value) {
    setVariations(function(prev) {
      return prev.map(function(v, i) {
        if (i !== varIndex) return v;
        var newAttrs = v.attributes.map(function(a, j) {
          if (j !== attrIndex) return a;
          return Object.assign({}, a, { option: value });
        });
        return Object.assign({}, v, { attributes: newAttrs });
      });
    });
  };

  var addAttribute = function() {
    Alert.prompt(
      "Nuevo atributo",
      "Nombre del atributo (ej: Talla, Color)",
      function(attrName) {
        if (!attrName || !attrName.trim()) return;
        var newAttr = {
          id: Date.now(),
          name: attrName.trim(),
          options: [],
          variation: true,
          visible: true,
          isNew: true,
        };
        setAttributes(function(prev) { return [...prev, newAttr]; });
        setVariations(function(prev) {
          return prev.map(function(v) {
            return Object.assign({}, v, {
              attributes: [...v.attributes, { id: newAttr.id, name: newAttr.name, option: "" }],
            });
          });
        });
      },
      "plain-text"
    );
  };

  var removeVariation = function(index) {
    Alert.alert("Eliminar variacion", "Quieres eliminar esta variacion?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async function() {
          var variation = variations[index];
          if (variation.id && isEditing) {
            try {
              await deleteVariation(productId, variation.id);
            } catch (e) {
              Alert.alert("Error", "No se pudo eliminar la variacion.");
              return;
            }
          }
          setVariations(function(prev) { return prev.filter(function(_, i) { return i !== index; }); });
        },
      },
    ]);
  };

  var handleDuplicate = async function() {
    Alert.alert(
      "Duplicar producto",
      "Se creara una copia de este producto como borrador. Continuar?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Duplicar",
          onPress: async function() {
            try {
              var copy = await duplicateProduct(productId);
              Alert.alert(
                "Producto duplicado",
                "Se creo una copia como borrador.",
                [
                  {
                    text: "Editar copia",
                    onPress: function() {
                      navigation.replace("ProductForm", { productId: copy.id });
                    },
                  },
                  { text: "Cerrar", style: "cancel" },
                ]
              );
            } catch (e) {
              Alert.alert("Error", "No se pudo duplicar el producto.");
            }
          },
        },
      ]
    );
  };

  var handleSave = async function() {
    if (!name.trim()) {
      Alert.alert("Falta el nombre", "El producto necesita un nombre.");
      return;
    }
    setSaving(true);
    try {
      var payload = {
        name: name,
        type: productType,
        regular_price: productType === "simple" ? String(price) : undefined,
        short_description: isEditing && shortDescription === stripHtml(originalHtml.current.short) ? undefined : shortDescription,
        description: isEditing && description === stripHtml(originalHtml.current.long) ? undefined : description,
        categories: selectedCategoryIds.map(function(id) { return { id: id }; }),
        images: images.map(function(img) { return img.id ? { id: img.id, alt: img.alt } : { src: img.src, alt: img.alt }; }),
        meta_data: [{ key: FOCUS_KEYWORD_META_KEY, value: focusKeyword }],
        attributes: productType !== "variable" ? undefined : attributes.map(function(a) {
          return {
            id: a.isNew ? undefined : a.id,
            name: a.name,
            variation: true,
            visible: true,
            options: variations
              .map(function(v) {
                var found = v.attributes.find(function(x) { return x.name === a.name; });
                return found ? found.option : null;
              })
              .filter(Boolean),
          };
        }),
      };

      var savedProductId = productId;

      if (isEditing) {
        await updateProduct(productId, payload);
      } else {
        var created = await createProduct(payload);
        savedProductId = created.id;
      }

      if (productType === "variable" && savedProductId) {
        setSavingVariation(true);
        for (var vi = 0; vi < variations.length; vi++) {
          var variation = variations[vi];
          var varPayload = {
            regular_price: String(variation.regular_price || ""),
            stock_quantity: variation.stock_quantity ? Number(variation.stock_quantity) : undefined,
            sku: variation.sku || "",
            attributes: variation.attributes.map(function(a) {
              return { id: a.id, name: a.name, option: a.option };
            }),
          };
          if (variation.id && !variation.isNew) {
            await updateVariation(savedProductId, variation.id, varPayload);
          } else {
            await createVariation(savedProductId, varPayload);
          }
        }
        setSavingVariation(false);
      }

      Alert.alert("Guardado", "El producto se sincronizo con tu tienda.");
      navigation.goBack();
    } catch (e) {
      var errMsg = "Intenta de nuevo.";
      if (e.response && e.response.data && e.response.data.message) {
        errMsg = e.response.data.message;
      } else if (e.message) {
        errMsg = e.message;
      }
      Alert.alert("Error al guardar", errMsg);
    } finally {
      setSaving(false);
      setSavingVariation(false);
    }
  };

  var handleDelete = function() {
    Alert.alert(
      "Eliminar producto",
      "Seguro que quieres eliminarlo de tu tienda?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async function() {
            try {
              await deleteProduct(productId);
              navigation.goBack();
            } catch (e) {
              Alert.alert("Error", "No se pudo eliminar el producto.");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1F2A44" />
        <Text style={{ color: "#5B6472", marginTop: 12 }}>Cargando producto...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        {isEditing ? "Editar producto" : "Nuevo producto"}
      </Text>

      <Field label="Tipo de producto">
        <View style={styles.chipsRow}>
          {["simple", "variable"].map(function(type) {
            return (
              <TouchableOpacity
                key={type}
                style={[styles.chip, productType === type && styles.chipSelected]}
                onPress={function() { setProductType(type); }}
              >
                <Text style={[styles.chipText, productType === type && styles.chipTextSelected]}>
                  {type === "simple" ? "Simple" : "Variable"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Field>

      <Field label="Nombre del producto">
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ej. Camiseta basica"
        />
      </Field>

      {productType === "simple" && (
        <Field label="Precio">
          <TextInput
            style={styles.input}
            value={String(price)}
            onChangeText={setPrice}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
        </Field>
      )}

      <Field label="Categorias">
        <View style={styles.chipsRow}>
          {categories.map(function(cat) {
            var selected = selectedCategoryIds.includes(cat.id);
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={function() { toggleCategory(cat.id); }}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Field>

      <Field label={"Imagenes del producto (" + images.length + "/" + MAX_IMAGES + ")"}>
        <View style={styles.imagesGrid}>
          {images.map(function(img, index) {
            return (
              <View key={index} style={styles.imageWrapper}>
                <Image
                  source={{ uri: img.src }}
                  style={styles.imageThumb}
                  resizeMode="cover"
                />
                {index === 0 ? (
                  <View style={styles.mainBadge}>
                    <Text style={styles.mainBadgeText}>Principal</Text>
                  </View>
                ) : null}
                <View style={styles.imageActions}>
                  {index !== 0 ? (
                    <TouchableOpacity
                      style={styles.imgActionBtn}
                      onPress={function() { makeMainImage(index); }}
                    >
                      <Text style={styles.imgActionText}>★</Text>
                    </TouchableOpacity>
                  ) : null}
                  {index > 0 ? (
                    <TouchableOpacity
                      style={styles.imgActionBtn}
                      onPress={function() { moveImageUp(index); }}
                    >
                      <Text style={styles.imgActionText}>▲</Text>
                    </TouchableOpacity>
                  ) : null}
                  {index < images.length - 1 ? (
                    <TouchableOpacity
                      style={styles.imgActionBtn}
                      onPress={function() { moveImageDown(index); }}
                    >
                      <Text style={styles.imgActionText}>▼</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    style={[styles.imgActionBtn, { backgroundColor: "#C0392B" }]}
                    onPress={function() { removeImage(index); }}
                  >
                    <Text style={[styles.imgActionText, { color: "#fff" }]}>X</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={styles.altInput}
                  value={img.alt}
                  onChangeText={function(val) { updateImageAlt(index, val); }}
                  placeholder="Texto alt..."
                  placeholderTextColor="#B8BEC9"
                />
              </View>
            );
          })}
          {images.length < MAX_IMAGES ? (
            <View style={styles.addImageWrapper}>
              {imageUploading ? (
                <ActivityIndicator color="#1F2A44" />
              ) : (
                <View style={styles.addImageBtns}>
                  <TouchableOpacity
                    style={styles.addImageBtn}
                    onPress={function() { pickImage(false); }}
                  >
                    <Text style={styles.addImageIcon}>🖼</Text>
                    <Text style={styles.addImageText}>Galeria</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.addImageBtn}
                    onPress={function() { pickImage(true); }}
                  >
                    <Text style={styles.addImageIcon}>📸</Text>
                    <Text style={styles.addImageText}>Camara</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : null}
        </View>
      </Field>

      <Field label="Descripcion corta">
        <TextInput
          style={[styles.input, styles.textArea]}
          value={shortDescription}
          onChangeText={setShortDescription}
          multiline
          placeholder="120-160 caracteres"
        />
      </Field>
<Field label="Descripcion larga">
        <TextInput
          style={[styles.input, styles.textArea, { minHeight: 120 }]}
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Descripcion completa del producto"
        />
      </Field>

      <Field label="Palabra clave objetivo (SEO)">
        <TextInput
          style={styles.input}
          value={focusKeyword}
          onChangeText={setFocusKeyword}
          placeholder="Ej. camiseta de algodon"
        />
      </Field>

      <SeoSuggestions
        productName={name}
        category={
          categories.find(function(c) { return selectedCategoryIds.includes(c.id); })
? categories.find(function(c) { return selectedCategoryIds.includes(c.id); }).name
            : ""
        }
        keyword={focusKeyword}
        onSelectTitle={function(title) { setName(title); }}
        onSelectMetaDescription={function(meta) { setShortDescription(meta); }}
        onSelectKeyword={function(kw) { setFocusKeyword(kw); }}
        onSelectDescription={function(desc) { setDescription(desc); }}
      />

      <View style={styles.seoPanel}>
        <View style={styles.seoPanelHeader}>
          <Text style={styles.seoPanelTitle}>Analisis SEO en vivo</Text>
          <SeoBadge score={seo.score} level={seo.level} />
        </View>
        {seo.checks.map(function(c) {
          return (
            <View key={c.id} style=
{styles.checkRow}>
              <Text style={[styles.checkIcon, { color: STATUS_COLOR[c.status] }]}>
                {STATUS_ICON[c.status]}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.checkLabel}>{c.label}</Text>
                <Text style={styles.checkDetail}>{c.detail}</Text>
              </View>
            </View>
          );
        })}
      </View>

      {productType === "variable" ? (
        <View style={styles.variationsPanel}>
          <Text style={styles.variationsTitle}>Variaciones</Text>
          <View style={styles.attributesRow}>
            {attributes.map(function(attr) {
              return (
<View key={attr.id} style={styles.attributeBadge}>
                  <Text style={styles.attributeText}>{attr.name}</Text>
                </View>
              );
            })}
            <TouchableOpacity style={styles.addAttrBtn} onPress={addAttribute}>
              <Text style={styles.addAttrText}>+ Atributo</Text>
            </TouchableOpacity>
          </View>
          {variations.map(function(variation, varIndex) {
            return (
              <View key={varIndex} style={styles.variationCard}>
                <View style={styles.variationHeader}>
                  <Text style={styles.variationTitle}>
{"Variacion " + (varIndex + 1)}
                  </Text>
                  <TouchableOpacity onPress={function() { removeVariation(varIndex); }}>
                    <Text style={styles.removeVariationText}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
                {variation.attributes.map(function(attr, attrIndex) {
                  return (
                    <View key={attrIndex} style={styles.variationField}>
                      <Text style={styles.variationFieldLabel}>{attr.name}</Text>
                      <TextInput
                        style={styles.variationInput}
                        value={attr.option}
                        onChangeText={function(val) {
                          updateVariationAttribute(varIndex, attrIndex, val);
                        }}
                        placeholder="Ej. Rojo"
  />
                    </View>
                  );
                })}
                <View style={styles.variationField}>
                  <Text style={styles.variationFieldLabel}>Precio</Text>
                  <TextInput
                    style={styles.variationInput}
                    value={String(variation.regular_price || "")}
                    onChangeText={function(val) {
                      updateVariationField(varIndex, "regular_price", val);
                    }}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.variationField}>
<Text style={styles.variationFieldLabel}>Stock</Text>
                  <TextInput
                    style={styles.variationInput}
                    value={String(variation.stock_quantity || "")}
                    onChangeText={function(val) {
                      updateVariationField(varIndex, "stock_quantity", val);
                    }}
                    placeholder="0"
                    keyboardType="number-pad"
                  />
                </View>
                <View style={styles.variationField}>
                  <Text style={styles.variationFieldLabel}>SKU</Text>
                  <TextInput
                    style={styles.variationInput}
                    value={variation.sku || ""}
                    onChangeText={function(val) {

updateVariationField(varIndex, "sku", val);
                    }}
                    placeholder="Codigo unico"
                    autoCapitalize="none"
                  />
                </View>
              </View>
            );
          })}
          <TouchableOpacity style={styles.addVariationBtn} onPress={addVariation}>
            <Text style={styles.addVariationText}>+ Agregar variacion</Text>
          </TouchableOpacity>
          {savingVariation ? (
            <View style={styles.savingRow}>
              <ActivityIndicator color="#1F2A44" size="small" />
              <Text style={styles.savingText}>Guardando variaciones...</Text>
            </View>
          ) : null}
        </View>
      ) : null}
<Button
        title={saving ? "Guardando..." : "Guardar producto"}
        onPress={handleSave}
        disabled={saving}
      />

      {isEditing ? (
        <View style={{ marginTop: 16, gap: 12 }}>
          <TouchableOpacity style={styles.duplicateBtn} onPress={handleDuplicate}>
            <Text style={styles.duplicateBtnText}>Duplicar producto</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete}>
            <Text style={styles.deleteText}>Eliminar producto</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}
function Field({ label, children }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function slugify(text) {
  if (!text) return "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

var styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: "#F6F7FB",
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F6F7FB",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1F2A44",
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2A44",
    marginBottom: 6,
  },
input: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textArea: { minHeight: 70, textAlignVertical: "top" },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    backgroundColor: "#fff",
    marginRight: 8,
    marginBottom: 8,
  },
chipSelected: { backgroundColor: "#1F2A44", borderColor: "#1F2A44" },
  chipText: { fontSize: 13, color: "#1F2A44", fontWeight: "600" },
  chipTextSelected: { color: "#fff" },
  imagesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  imageWrapper: { width: "47%", marginBottom: 8 },
  imageThumb: {
    width: "100%",
    height: 120,
    borderRadius: 10,
    backgroundColor: "#F0F1F5",
  },
  mainBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: "#1F2A44",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
mainBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  imageActions: {
    position: "absolute",
    top: 4,
    right: 4,
    flexDirection: "row",
    gap: 3,
  },
  imgActionBtn: {
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 6,
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  imgActionText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1F2A44",
  },
altInput: {
    backgroundColor: "#fff",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 11,
    marginTop: 4,
    color: "#1F2A44",
  },
  addImageWrapper: {
    width: "47%",
    height: 120,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#E1E4EB",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  addImageBtns: {
    flexDirection: "row",
    gap: 8,
  },
addImageBtn: {
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  addImageIcon: { fontSize: 24 },
  addImageText: {
    fontSize: 11,
    color: "#5B6472",
    fontWeight: "600",
    marginTop: 4,
  },
  seoPanel: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#EEF0F4",
  },
  seoPanelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
seoPanelTitle: { fontSize: 15, fontWeight: "800", color: "#1F2A44" },
  checkRow: {
    flexDirection: "row",
    marginBottom: 10,
    alignItems: "flex-start",
  },
  checkIcon: { width: 22, fontSize: 15, fontWeight: "900" },
  checkLabel: { fontSize: 13, fontWeight: "600", color: "#1F2A44" },
  checkDetail: { fontSize: 12, color: "#5B6472" },
  variationsPanel: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#EEF0F4",
  },
  variationsTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1F2A44",
    marginBottom: 12,
  },
attributesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  attributeBadge: {
    backgroundColor: "#EEF0F4",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  attributeText: { fontSize: 12, fontWeight: "700", color: "#1F2A44" },
  addAttrBtn: {
    backgroundColor: "#1F2A44",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
addAttrText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  variationCard: {
    backgroundColor: "#F6F7FB",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E1E4EB",
  },
  variationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  variationTitle: { fontSize: 14, fontWeight: "700", color: "#1F2A44" },
  removeVariationText: { color: "#C0392B", fontSize: 12, fontWeight: "700" },
  variationField: { marginBottom: 8 },
  variationFieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#5B6472",
    marginBottom: 4,
  },
variationInput: {
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E1E4EB",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  addVariationBtn: {
    borderWidth: 2,
    borderColor: "#1F2A44",
    borderStyle: "dashed",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 4,
  },
  addVariationText: { color: "#1F2A44", fontWeight: "700", fontSize: 14 },
  savingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
savingText: { color: "#5B6472", fontSize: 13 },
  duplicateBtn: {
    backgroundColor: "#F0F4FF",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#1F2A44",
  },
  duplicateBtnText: {
    color: "#1F2A44",
    fontWeight: "700",
    fontSize: 14,
  },
  deleteText: {
    color: "#C0392B",
    textAlign: "center",
    fontWeight: "700",
  },
});
