import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchAllProducts, fetchCategories } from "./woocommerce";
import { analyzeSeo } from "../seo/seoChecker";

var SYNC_KEY = "last_sync_time";
var SYNC_DATA_KEY = "cached_sync_data";
var SYNC_INTERVAL = 5 * 60 * 1000;

export async function getLastSyncTime() {
  var time = await AsyncStorage.getItem(SYNC_KEY);
  return time ? Number(time) : null;
}

export async function setLastSyncTime() {
  await AsyncStorage.setItem(SYNC_KEY, String(Date.now()));
}

export function formatSyncTime(timestamp) {
  if (!timestamp) return "Nunca";
  var now = Date.now();
  var diff = now - timestamp;

  if (diff < 60000) return "Hace unos segundos";
  if (diff < 3600000) {
    var mins = Math.floor(diff / 60000);
    return "Hace " + mins + " min";
  }
  if (diff < 86400000) {
    var hours = Math.floor(diff / 3600000);
    return "Hace " + hours + " hora" + (hours > 1 ? "s" : "");
  }
  var days = Math.floor(diff / 86400000);
  return "Hace " + days + " dia" + (days > 1 ? "s" : "");
}

export async function needsSync() {
  var lastSync = await getLastSyncTime();
  if (!lastSync) return true;
  return Date.now() - lastSync > SYNC_INTERVAL;
}

export async function syncData() {
  try {
    var products = await fetchAllProducts();
    var categories = await fetchCategories();

    var seoGood = 0;
    var seoNeeds = 0;
    var seoPoor = 0;
    var noImage = 0;
    var noDesc = 0;

    products.forEach(function(p) {
      var seo = analyzeSeo(p);
      if (seo.level === "good") seoGood++;
      else if (seo.level === "needs_work") seoNeeds++;
      else seoPoor++;

      if (!p.images || p.images.length === 0) noImage++;
      if (!p.short_description && !p.description) noDesc++;
    });

    var data = {
      products: products,
      categories: categories,
      stats: {
        total: products.length,
        seoGood: seoGood,
        seoNeeds: seoNeeds,
        seoPoor: seoPoor,
        noImage: noImage,
        noDesc: noDesc,
      },
      syncTime: Date.now(),
    };

    await AsyncStorage.setItem(SYNC_DATA_KEY, JSON.stringify(data));
    await setLastSyncTime();

    return data;
  } catch (e) {
    console.log("Error sincronizando:", e.message);
    throw e;
  }
}

export async function getCachedData() {
  try {
    var cached = await AsyncStorage.getItem(SYNC_DATA_KEY);
    if (cached) return JSON.parse(cached);
    return null;
  } catch (e) {
    return null;
  }
}

export async function clearCache() {
  await AsyncStorage.removeItem(SYNC_DATA_KEY);
  await AsyncStorage.removeItem(SYNC_KEY);
}
