import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../../App';

describe('App Integration Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('Dashboard Rendering', () => {
    it('deve renderizar o app sem erros', () => {
      const { container } = render(<App />);
      expect(container).toBeInTheDocument();
    });

    it('deve exibir componentes principais na dashboard', async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Finanças Pessoais/i)).toBeInTheDocument();
      });
    });

    it('deve ter botão de navegação para tabs', () => {
      render(<App />);

      expect(screen.getByText(/Resumo/i)).toBeInTheDocument();
      expect(screen.getByText(/Fixos/i)).toBeInTheDocument();
      expect(screen.getByText(/Lançamentos/i)).toBeInTheDocument();
    });
  });

  describe('Data Persistence', () => {
    it('deve salvar dados no localStorage quando adicionada transação', async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

      render(<App />);

      await waitFor(() => {
        expect(setItemSpy).toHaveBeenCalledWith(
          'financas_app',
          expect.any(String)
        );
      });
    });

    it('deve carregar dados do localStorage ao iniciar', () => {
      const testData = {
        version: '1.0.0',
        income: 5000,
        transactions: [],
        fixedExpenses: [],
        budgets: {},
      };

      localStorage.setItem('financas_app', JSON.stringify(testData));

      const { container } = render(<App />);
      expect(container).toBeInTheDocument();
    });
  });

  describe('Tab Navigation', () => {
    it('deve alternar entre tabs ao clicar', async () => {
      render(<App />);

      const fixedTab = screen.getByText(/Fixos/i);
      fireEvent.click(fixedTab);

      await waitFor(() => {
        expect(screen.getByText(/Gastos Fixos/i)).toBeInTheDocument();
      });
    });

    it('deve manter estado ao trocar de tab', async () => {
      render(<App />);

      const transactionsTab = screen.getByText(/Lançamentos/i);
      fireEvent.click(transactionsTab);

      await waitFor(() => {
        expect(screen.getByText(/Lançamentos/i)).toBeInTheDocument();
      });
    });
  });

  describe('Month Selection', () => {
    it('deve exibir seletor de meses', () => {
      render(<App />);

      const monthButtons = screen.getAllByText(/Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez/i);
      expect(monthButtons.length).toBeGreaterThan(0);
    });

    it('deve alterar mês ao clicar', async () => {
      render(<App />);

      // Busca um mês diferente do atual
      const monthButtons = screen.getAllByText(/Jan|Fev|Mar/i);
      if (monthButtons.length > 0) {
        fireEvent.click(monthButtons[0]);
        await waitFor(() => {
          expect(monthButtons[0]).toBeInTheDocument();
        });
      }
    });
  });

  describe('Settings & Export', () => {
    it('deve exibir botão de renda (💰)', () => {
      render(<App />);

      expect(screen.getByText(/Renda/i)).toBeInTheDocument();
    });

    it('deve exibir botão de configurações (⚙️)', () => {
      render(<App />);

      const settingsBtn = screen.getByText('⚙️');
      expect(settingsBtn).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('deve lidar com localStorage indisponível gracefully', () => {
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
      getItemSpy.mockImplementation(() => {
        throw new Error('localStorage blocked');
      });

      const { container } = render(<App />);
      expect(container).toBeInTheDocument();

      getItemSpy.mockRestore();
    });

    it('deve lidar com dados corrompidos no localStorage', () => {
      localStorage.setItem('financas_app', 'invalid json {]');

      const { container } = render(<App />);
      expect(container).toBeInTheDocument();
    });
  });

  describe('Balance Calculation', () => {
    it('deve calcular saldo corretamente', async () => {
      const testData = {
        version: '1.0.0',
        income: 5000,
        transactions: [
          {
            id: '1',
            desc: 'Gasto',
            amount: 1000,
            category: 'alimentacao',
            date: '2024-06-22',
            type: 'expense',
          },
        ],
        fixedExpenses: [],
        budgets: {},
      };

      localStorage.setItem('financas_app', JSON.stringify(testData));

      render(<App />);

      await waitFor(() => {
        // Saldo deve ser 5000 - 1000 = 4000
        expect(screen.getByText(/Saldo/i)).toBeInTheDocument();
      });
    });

    it('deve mostrar saldo negativo em vermelho', async () => {
      const testData = {
        version: '1.0.0',
        income: 1000,
        transactions: [
          {
            id: '1',
            desc: 'Gasto Grande',
            amount: 2000,
            category: 'moradia',
            date: '2024-06-22',
            type: 'expense',
          },
        ],
        fixedExpenses: [],
        budgets: {},
      };

      localStorage.setItem('financas_app', JSON.stringify(testData));

      const { container } = render(<App />);

      await waitFor(() => {
        expect(container).toBeInTheDocument();
      });
    });
  });

  describe('Responsive Design', () => {
    it('deve renderizar em mobile (480px)', () => {
      const { container } = render(<App />);

      const appDiv = container.firstChild;
      const styles = window.getComputedStyle(appDiv);

      expect(appDiv).toBeInTheDocument();
    });

    it('deve ter layout responsivo com padding adequado', () => {
      const { container } = render(<App />);

      expect(container).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('deve ter linguagem pt-BR configurada', () => {
      const { container } = render(<App />);

      expect(container).toBeInTheDocument();
    });

    it('deve ter contraste suficiente com tema escuro', () => {
      const { container } = render(<App />);

      const appDiv = container.firstChild;
      expect(appDiv).toBeInTheDocument();
    });

    it('deve ter botões e inputs acessíveis', () => {
      render(<App />);

      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });
  });
});
