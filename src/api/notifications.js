import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { fetchAllProducts } from "./woocommerce";
import { analyzeSeo } from "../seo/seoChecker";

Notifications.setNotificationHandler({
  handleNotification: async function() {
    return {
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    };
  },
});

export async function requestNotificationPermissions() {
  var perm = await Notifications.requestPermissionsAsync();
  return perm.status === "granted";
}

export async function scheduleLocalNotification({ title, body, data }) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: title,
      body: body,
      data: data || {},
      sound: true,
    },
    trigger: null,
  });
}

export async function analyzeSeoAndNotify() {
  try {
    var granted = await requestNotificationPermissions();
    if (!granted) return;

    var products = await fetchAllProducts();

    var poorSeo = [];
    var noImage = [];
    var noDescription = [];
    var noKeyword = [];

    products.forEach(function(p) {
      var seo = analyzeSeo(p);

      if (seo.level === "poor") {
        poorSeo.push(p);
      }

      if (!p.images || p.images.length === 0) {
        noImage.push(p);
      }

      if (!p.short_description && !p.description) {
        noDescription.push(p);
      }

      var hasFocusKeyword = false;
      if (p.meta_data) {
        p.meta_data.forEach(function(m) {
          if (m.key === "_seo_focus_keyword" && m.value) {
            hasFocusKeyword = true;
          }
        });
      }
      if (!hasFocusKeyword) {
        noKeyword.push(p);
      }
    });

    if (poorSeo.length > 0) {
      await scheduleLocalNotification({
        title: "SEO Critico",
        body: poorSeo.length + " productos tienen SEO muy bajo. Mejóralos para más visibilidad.",
        data: { type: "poor_seo", count: poorSeo.length },
      });
    }

    if (noImage.length > 0) {
      await scheduleLocalNotification({
        title: "Productos sin imagen",
        body: noImage.length + " productos no tienen imagen. Agrégales una foto.",
        data: { type: "no_image", count: noImage.length },
      });
    }

    if (noDescription.length > 0) {
      await scheduleLocalNotification({
        title: "Productos sin descripción",
        body: noDescription.length + " productos no tienen descripción.",
        data: { type: "no_description", count: noDescription.length },
      });
    }

    if (noKeyword.length > 0) {
      await scheduleLocalNotification({
        title: "Productos sin palabra clave",
        body: noKeyword.length + " productos no tienen palabra clave SEO definida.",
        data: { type: "no_keyword", count: noKeyword.length },
      });
    }

    if (poorSeo.length === 0 && noImage.length === 0 && noDescription.length === 0) {
      await scheduleLocalNotification({
        title: "Todo en orden",
        body: "Todos tus productos tienen buen SEO. Sigue así!",
        data: { type: "all_good" },
      });
    }

    return {
      poorSeo: poorSeo.length,
      noImage: noImage.length,
      noDescription: noDescription.length,
      noKeyword: noKeyword.length,
      total: products.length,
    };
  } catch (e) {
    console.log("Error en notificaciones:", e.message);
    return null;
  }
}
