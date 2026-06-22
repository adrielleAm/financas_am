import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { requestNotificationPermission } from "./utils/notifications";

// Registrar Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register('/sw.js').catch(err => {
      console.error("SW registration failed:", err);
    });
  });
}

// Solicitar permissão de notificações
if ("Notification" in window && Notification.permission === "default") {
  requestNotificationPermission().catch(err => {
    console.log("Notificações não habilitadas:", err);
  });
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);