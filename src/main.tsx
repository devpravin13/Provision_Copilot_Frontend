import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";   // ← THIS LINE is what loads all CSS variables
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
