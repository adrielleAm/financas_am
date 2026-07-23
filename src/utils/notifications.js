

/* ---- Notificações — adapter leve sobre a Notification API do navegador ----
   Local apenas: como não há servidor de push, os alertas só disparam com
   o app aberto. Sem suporte do navegador ou sem permissão concedida, cai
   automaticamente para um toast dentro do próprio app. */
export function notificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}
export async function requestNotificationPermission() {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}
export function sendNotification(title, body, onFallback) {
  if (notificationsSupported() && Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: "/icon-192.png" });
      return;
    } catch {
      /* segue para o fallback abaixo */
    }
  }
  onFallback?.(`${title} — ${body}`);
}
