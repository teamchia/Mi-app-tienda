import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Text } from "react-native";

import { hasCredentials } from "../api/woocommerce";
import DashboardScreen from "../screens/DashboardScreen";
import ProductsScreen from "../screens/ProductsScreen";
import ProductFormScreen from "../screens/ProductFormScreen";
import SettingsScreen from "../screens/SettingsScreen";
import CategoriesScreen from "../screens/CategoriesScreen";
import BulkEditScreen from "../screens/BulkEditScreen";
import SearchScreen from "../screens/SearchScreen";
import NotificationsScreen from "../screens/NotificationsScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Iconos simples con texto/emoji para las tabs
function TabIcon({ icon, color }) {
  return (
    <Text style={{ fontSize: 20, color }}>{icon}</Text>
  );
}

// Bottom tabs principales
function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopColor: "#EEF0F4",
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 6,
          height: 64,
        },
        tabBarActiveTintColor: "#1F2A44",
        tabBarInactiveTintColor: "#B8BEC9",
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
          tabBarIcon: ({ color }) => (
            <TabIcon icon="🏠" color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsScreen}
        options={{
          tabBarLabel: "Productos",
          tabBarIcon: ({ color }) => (
            <TabIcon icon="📦" color={color} />
          ),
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
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: "Ajustes",
          tabBarIcon: ({ color }) => (
            <TabIcon icon="⚙️" color={color} />
          ),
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
    </Tab.Navigator>
  );
}

// Navegador principal
export default function AppNavigator() {
  const [checking, setChecking] = useState(true);
  const [hasSetup, setHasSetup] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const ok = await hasCredentials();
        setHasSetup(ok);
      } catch (e) {
        setHasSetup(false);
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  if (checking) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#1F2A44",
        }}
      >
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!hasSetup ? (
          // Si no hay credenciales va directo a Settings
          <Stack.Screen name="Setup" component={SettingsScreen} />
        ) : null}
        <Stack.Screen name="Tabs" component={TabNavigator} />
        <Stack.Screen
          name="ProductForm"
          component={ProductFormScreen}
          options={{
            headerShown: true,
            headerTitle: "Producto",
            headerBackTitle: "Atrás",
            headerStyle: { backgroundColor: "#F6F7FB" },
            headerTintColor: "#1F2A44",
            headerTitleStyle: { fontWeight: "800" },
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
