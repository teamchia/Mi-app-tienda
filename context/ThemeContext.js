import React, { createContext, useContext, useState } from 'react';

const ThemeContext = createContext();

export const theme = {
  colors: {
    primary: '#1F2A44',
    accent: '#3B82F6',
    background: '#F8FAFC',
    card: '#FFFFFF',
    text: '#1E293B',
    textSecondary: '#64748B',
    border: '#E2E8F0',
    error: '#EF4444',
    success: '#10B981',
    white: '#FFFFFF',
  },
};

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(false);

  return (
    <ThemeContext.Provider value={{ theme, isDark, setIsDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext) || { theme };
export default ThemeContext;
