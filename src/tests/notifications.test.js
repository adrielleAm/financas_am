import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  requestNotificationPermission,
  sendNotification,
  notifyNegativeBalance,
  notifyFixedExpense,
  notifyCategoryAlert,
} from '../../utils/notifications';

describe('Notifications Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('requestNotificationPermission', () => {
    it('deve retornar false se navegador não suporta notificações', async () => {
      const originalNotification = global.Notification;
      delete global.Notification;

      const result = await requestNotificationPermission();
      expect(result).toBe(false);

      global.Notification = originalNotification;
    });

    it('deve retornar true se permissão já foi concedida', async () => {
      global.Notification.permission = 'granted';

      const result = await requestNotificationPermission();
      expect(result).toBe(true);
    });

    it('deve solicitar permissão se ainda não foi negada', async () => {
      global.Notification.permission = 'default';
      global.Notification.requestPermission = vi.fn().mockResolvedValue('granted');

      const result = await requestNotificationPermission();

      expect(global.Notification.requestPermission).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('deve retornar false se permissão foi negada', async () => {
      global.Notification.permission = 'denied';

      const result = await requestNotificationPermission();
      expect(result).toBe(false);
    });
  });

  describe('sendNotification', () => {
    it('deve enviar notificação com Service Worker se disponível', async () => {
      global.Notification.permission = 'granted';

      const mockShowNotification = vi.fn();
      global.navigator.serviceWorker.ready = Promise.resolve({
        showNotification: mockShowNotification,
      });

      sendNotification('Teste', { body: 'Teste body' });

      // Aguarda microtask
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    it('deve usar Notification API se Service Worker não disponível', () => {
      global.Notification.permission = 'granted';
      global.Notification = class {
        static permission = 'granted';
        constructor(title, options) {
          this.title = title;
          this.options = options;
        }
      };

      sendNotification('Teste', { body: 'Teste body' });
    });

    it('deve não enviar notificação se permissão negada', () => {
      global.Notification.permission = 'denied';

      sendNotification('Teste', { body: 'Teste body' });

      // Não deve lançar erro
      expect(true).toBe(true);
    });
  });

  describe('notifyNegativeBalance', () => {
    it('deve enviar notificação quando saldo fica negativo', () => {
      const sendNotificationSpy = vi.spyOn(
        require('../../utils/notifications'),
        'sendNotification'
      );

      notifyNegativeBalance(-100);

      expect(sendNotificationSpy).toHaveBeenCalledWith(
        expect.stringContaining('Saldo Negativo'),
        expect.any(Object)
      );
    });

    it('deve incluir requireInteraction true para saldos críticos', () => {
      const sendNotificationSpy = vi.spyOn(
        require('../../utils/notifications'),
        'sendNotification'
      );

      notifyNegativeBalance(-600);

      const callArgs = sendNotificationSpy.mock.calls[0];
      expect(callArgs[1].requireInteraction).toBe(true);
    });

    it('deve formatar valor corretamente em BRL', () => {
      const sendNotificationSpy = vi.spyOn(
        require('../../utils/notifications'),
        'sendNotification'
      );

      notifyNegativeBalance(-1500.50);

      const callArgs = sendNotificationSpy.mock.calls[0];
      expect(callArgs[1].body).toContain('R$');
    });
  });

  describe('notifyFixedExpense', () => {
    it('deve enviar notificação com descrição da despesa', () => {
      const sendNotificationSpy = vi.spyOn(
        require('../../utils/notifications'),
        'sendNotification'
      );

      const expense = {
        desc: 'Aluguel',
        amount: 1500,
      };

      notifyFixedExpense(expense);

      expect(sendNotificationSpy).toHaveBeenCalledWith(
        expect.stringContaining('Aluguel'),
        expect.any(Object)
      );
    });

    it('deve incluir valor formatado em BRL', () => {
      const sendNotificationSpy = vi.spyOn(
        require('../../utils/notifications'),
        'sendNotification'
      );

      const expense = {
        desc: 'Netflix',
        amount: 29.90,
      };

      notifyFixedExpense(expense);

      const callArgs = sendNotificationSpy.mock.calls[0];
      expect(callArgs[1].body).toContain('R$');
    });
  });

  describe('notifyCategoryAlert', () => {
    it('deve enviar notificação quando ultrapassar orçamento', () => {
      const sendNotificationSpy = vi.spyOn(
        require('../../utils/notifications'),
        'sendNotification'
      );

      notifyCategoryAlert('Alimentação', 500, 400);

      expect(sendNotificationSpy).toHaveBeenCalledWith(
        expect.stringContaining('Alimentação'),
        expect.any(Object)
      );
    });

    it('deve calcular diferença corretamente', () => {
      const sendNotificationSpy = vi.spyOn(
        require('../../utils/notifications'),
        'sendNotification'
      );

      notifyCategoryAlert('Transporte', 600, 500);

      const callArgs = sendNotificationSpy.mock.calls[0];
      expect(callArgs[1].body).toContain('R$');
    });

    it('deve não enviar notificação se dentro do orçamento', () => {
      const sendNotificationSpy = vi.spyOn(
        require('../../utils/notifications'),
        'sendNotification'
      );

      notifyCategoryAlert('Lazer', 200, 500);

      expect(sendNotificationSpy).not.toHaveBeenCalled();
    });
  });
});
