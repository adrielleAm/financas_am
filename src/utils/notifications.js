/**
 * Serviço de notificações para PWA
 * Gerencia notificações do navegador e do Service Worker
 */

export async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    console.log("Navegador não suporta notificações");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  return false;
}

export function sendNotification(title, options = {}) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const defaultOptions = {
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    tag: "financas-notification",
    requireInteraction: false,
  };

  try {
    if ("serviceWorker" in navigator && "ServiceWorkerContainer" in window) {
      navigator.serviceWorker.ready.then(registration => {
        registration.showNotification(title, { ...defaultOptions, ...options });
      });
    } else {
      new Notification(title, { ...defaultOptions, ...options });
    }
  } catch (error) {
    console.error("Erro ao enviar notificação:", error);
  }
}

export function notifyNegativeBalance(balance) {
  const isNegative = balance < 0;
  const isCritical = balance < -500;

  if (isNegative) {
    sendNotification(
      "⚠️ Saldo Negativo",
      {
        body: `Seu saldo ficou negativo: ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(balance)}`,
        tag: "balance-negative",
        badge: "/favicon.ico",
        requireInteraction: isCritical,
      }
    );
  }
}

export function notifyFixedExpense(expense) {
  sendNotification(
    `💰 Despesa Fixa: ${expense.desc}`,
    {
      body: `Valor: ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(expense.amount)}`,
      tag: "fixed-expense",
    }
  );
}

export function notifyCategoryAlert(category, amount, limit) {
  const isOverBudget = amount > limit;

  if (isOverBudget) {
    sendNotification(
      `📊 Alerta de Categoria: ${category}`,
      {
        body: `Você ultrapassou o orçamento em ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(amount - limit)}`,
        tag: `category-${category}`,
        requireInteraction: false,
      }
    );
  }
}

export function notifyDailyReminder() {
  sendNotification(
    "📝 Lembrete Diário",
    {
      body: "Não esqueça de registrar suas despesas de hoje!",
      tag: "daily-reminder",
      badge: "/favicon.ico",
    }
  );
}

export function scheduleNotifications() {
  // Agendamento diário de lembretes (9:00 AM)
  const now = new Date();
  const scheduledTime = new Date();
  scheduledTime.setHours(9, 0, 0, 0);

  if (now > scheduledTime) {
    scheduledTime.setDate(scheduledTime.getDate() + 1);
  }

  const timeUntilReminder = scheduledTime.getTime() - now.getTime();

  // Agendador local (funciona apenas enquanto a app está aberta)
  setInterval(() => {
    notifyDailyReminder();
  }, 24 * 60 * 60 * 1000); // A cada 24 horas

  return timeUntilReminder;
}
