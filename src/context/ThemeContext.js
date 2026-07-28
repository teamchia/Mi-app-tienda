import React, { useState, useEffect, createContext, useContext } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

var THEME_KEY = "app_theme_preference";

var lightTheme = {
  dark: false,
  colors: {
    background: "#F6F7FB",
    surface: "#ffffff",
    primary: "#1F2A44",
    primaryLight: "#F0F4FF",
    text: "#1F2A44",
    textSecondary: "#5B6472",
    textMuted: "#B8BEC9",
    border: "#E1E4EB",
    borderLight: "#EEF0F4",
    card: "#ffffff",
    inputBg: "#ffffff",
    chipBg: "#ffffff",
    sectionBg: "#F6F7FB",
    success: "#1E8A4C",
    successBg: "#E4F7EC",
    warning: "#B5790A",
    warningBg: "#FFF4DE",
    error: "#C0392B",
    errorBg: "#FDEAEA",
    tabBar: "#ffffff",
    tabBarBorder: "#EEF0F4",
  },
};

var darkTheme = {
  dark: true,
  colors: {
    background: "#0F1623",
    surface: "#1A2335",
    primary: "#4A90D9",
    primaryLight: "#1A2A40",
    text: "#E8ECF0",
    textSecondary: "#8A95A3",
    textMuted: "#4A5568",
    border: "#2A3548",
    borderLight: "#1E2D42",
    card: "#1A2335",
    inputBg: "#1A2335",
    chipBg: "#1A2335",
    sectionBg: "#0F1623",
    success: "#2ECC71",
    successBg: "#0D2E1A",
    warning: "#F39C12",
    warningBg: "#2E1F0D",
    error: "#E74C3C",
    errorBg: "#2E0D0D",
    tabBar: "#1A2335",
    tabBarBorder: "#2A3548",
  },
};

var ThemeContext = createContext({
  theme: lightTheme,
  isDark: false,
  toggleTheme: function() {},
  setThemeMode: function() {},
  themeMode: "system",
});

export function ThemeProvider({ children }) {
  var systemScheme = useColorScheme();

  var themeMode_state = useState("system");
  var themeMode = themeMode_state[0];
  var setThemeModeState = themeMode_state[1];

  var isDark_state = useState(false);
  var isDark = isDark_state[0];
  var setIsDark = isDark_state[1];

  useEffect(function() {
    AsyncStorage.getItem(THEME_KEY).then(function(saved) {
      if (saved) {
        setThemeModeState(saved);
        if (saved === "dark") setIsDark(true);
        else if (saved === "light") setIsDark(false);
        else setIsDark(systemScheme === "dark");
      } else {
        setIsDark(systemScheme === "dark");
      }
    });
  }, []);

  useEffect(function() {
    if (themeMode === "system") {
      setIsDark(systemScheme === "dark");
    }
  }, [systemScheme, themeMode]);

  var handleSetThemeMode = async function(mode) {
    setThemeModeState(mode);
    await AsyncStorage.setItem(THEME_KEY, mode);
    if (mode === "dark") setIsDark(true);
    else if (mode === "light") setIsDark(false);
    else setIsDark(systemScheme === "dark");
  };

  var toggleTheme = function() {
    var newMode = isDark ? "light" : "dark";
    handleSetThemeMode(newMode);
  };

  var theme = isDark ? darkTheme : lightTheme;

  return React.createElement(
    ThemeContext.Provider,
    {
      value: {
        theme: theme,
        isDark: isDark,
        toggleTheme: toggleTheme,
        setThemeMode: handleSetThemeMode,
        themeMode: themeMode,
      }
    },
    children
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
