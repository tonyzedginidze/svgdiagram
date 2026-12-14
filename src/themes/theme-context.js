import React from "react";
import { resolveTheme } from "./themes.js";

// Primitives read the theme a body renders under; outside any, they render in the default theme.
const ThemeContext = React.createContext(resolveTheme());

export function useTheme() {
  return React.useContext(ThemeContext);
}

export function withTheme(theme, element) {
  return React.createElement(ThemeContext.Provider, { value: theme }, element);
}
