import React, { useEffect, useState } from "react";
import { ActivityIndicator, View, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { hasCredentials } from "../api/woocommerce";
import { useTheme } from "../context/ThemeContext";

import DashboardScreen from "../screens/DashboardScreen";
import QuickCreateScreen from "../screens/QuickCreateScreen";
import ProductsScreen from "../screens/ProductsScreen";
import ProductFormScreen from "../screens/ProductFormScreen";
import SettingsScreen from "../screens/SettingsScreen";
import CategoriesScreen from "../screens/CategoriesScreen";
import BulkEditScreen from "../screens/BulkEditScreen";
import SearchScreen from "../screens/SearchScreen";
import NotificationsScreen from "../screens/NotificationsScreen";

var Stack = createNativeStackNavigator();
var Tab = createBottomTabNavigator();

function TabIcon({ icon, color }) {
  return (
    <Text style={{ fontSize: 20, color: color }}>{icon}</Text>
  );
}

function TabNavigator() {
  var themeCtx = useTheme();
  var theme = themeCtx.theme;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.tabBar,
          borderTopColor: theme.colors.tabBarBorder,
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 6,
          height: 64,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: "Inicio",
          tabBarIcon: function({ color }) {
            return <TabIcon icon="🏠" color={color} />;
          },
        }}
      />
      <Tab.Screen
        name="QuickCreate"
        component={QuickCreateScreen}
        options={{ tabBarLabel: "Crear IA", tabBarIcon: ({ color }) => <TabIcon icon="✨" color={color} /> }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsScreen}
        options={{
          tabBarLabel: "Productos",
          tabBarIcon: function({ color }) {
            return <TabIcon icon="📦" color={color} />;
          },
        }}
      />
      <Tab.Screen
        name="Categories"
        component={CategoriesScreen}
        options={{
          tabBarLabel: "Categorias",
          tabBarIcon: function({ color }) {
            return <TabIcon icon="📂" color={color} />;
          },
        }}
      />
      <Tab.Screen
        name="BulkEdit"
        component={BulkEditScreen}
        options={{
          tabBarLabel: "En lote",
          tabBarIcon: function({ color }) {
            return <TabIcon icon="📋" color={color} />;
          },
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{
          tabBarLabel: "Buscar",
          tabBarIcon: function({ color }) {
            return <TabIcon icon="🔍" color={color} />;
          },
        }}
      />
      <Tab.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          tabBarLabel: "Alertas",
          tabBarIcon: function({ color }) {
            return <TabIcon icon="🔔" color={color} />;
          },
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: "Ajustes",
          tabBarIcon: function({ color }) {
            return <TabIcon icon="⚙️" color={color} />;
          },
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  var checking_state = useState(true);
  var checking = checking_state[0];
  var setChecking = checking_state[1];

  var hasSetup_state = useState(false);
  var hasSetup = hasSetup_state[0];
  var setHasSetup = hasSetup_state[1];

  var themeCtx = useTheme();
  var theme = themeCtx.theme;
  var isDark = themeCtx.isDark;

  useEffect(function() {
    hasCredentials().then(function(ok) {
      setHasSetup(ok);
    }).catch(function() {
      setHasSetup(false);
    }).finally(function() {
      setChecking(false);
    });
  }, []);

  if (checking) {
    return (
      <View style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#1F2A44",
      }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!hasSetup ? (
          <Stack.Screen name="Setup" component={SettingsScreen} />
        ) : null}
        <Stack.Screen name="Tabs" component={TabNavigator} />
        <Stack.Screen
          name="ProductForm"
          component={ProductFormScreen}
          options={{
            headerShown: true,
            headerTitle: "Producto",
            headerBackTitle: "Atras",
            headerStyle: { backgroundColor: theme.colors.background },
            headerTintColor: theme.colors.primary,
            headerTitleStyle: { fontWeight: "800" },
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
