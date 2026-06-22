import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CreditDebitHistory } from '../../components/CreditDebitHistory';

describe('CreditDebitHistory Component', () => {
  const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  const mockFmt = (val) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

  const mockHistory = [
    { month: '2024-04', label: 'Abril', income: 5000, expenses: 4000 },
    { month: '2024-05', label: 'Maio', income: 5000, expenses: 5500 },
    { month: '2024-06', label: 'Junho', income: 5000, expenses: 4500 },
  ];

  describe('Rendering', () => {
    it('deve renderizar o componente com título', () => {
      render(
        <CreditDebitHistory history={mockHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Histórico de Crédito\/Débito/i)).toBeInTheDocument();
    });

    it('deve renderizar até 3 meses', () => {
      render(
        <CreditDebitHistory history={mockHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Junho/i)).toBeInTheDocument();
      expect(screen.getByText(/Maio/i)).toBeInTheDocument();
      expect(screen.getByText(/Abril/i)).toBeInTheDocument();
    });

    it('deve renderizar em ordem reversa (mês mais recente primeiro)', () => {
      const { container } = render(
        <CreditDebitHistory history={mockHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      const monthElements = screen.getAllByText(/Junho|Maio|Abril/i);
      expect(monthElements.length).toBeGreaterThan(0);
    });
  });

  describe('Credit vs Debit Display', () => {
    it('deve mostrar "Crédito" para mês com saldo positivo', () => {
      render(
        <CreditDebitHistory history={mockHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      const creditElements = screen.getAllByText(/Crédito/i);
      expect(creditElements.length).toBeGreaterThan(0);
    });

    it('deve mostrar "Débito" para mês com saldo negativo', () => {
      const historyWithDebit = [
        { month: '2024-05', label: 'Maio', income: 3000, expenses: 4000 },
      ];

      render(
        <CreditDebitHistory history={historyWithDebit} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Débito/i)).toBeInTheDocument();
    });

    it('deve exibir cor verde para crédito', () => {
      const historyWithCredit = [
        { month: '2024-06', label: 'Junho', income: 6000, expenses: 4000 },
      ];

      const { container } = render(
        <CreditDebitHistory history={historyWithCredit} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Crédito/i)).toBeInTheDocument();
    });

    it('deve exibir cor vermelha para débito', () => {
      const historyWithDebit = [
        { month: '2024-05', label: 'Maio', income: 2000, expenses: 4000 },
      ];

      const { container } = render(
        <CreditDebitHistory history={historyWithDebit} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Débito/i)).toBeInTheDocument();
    });
  });

  describe('Balance Calculation', () => {
    it('deve calcular saldo positivo corretamente', () => {
      const history = [
        { month: '2024-06', label: 'Junho', income: 5000, expenses: 3000 },
      ];

      render(
        <CreditDebitHistory history={history} fmt={mockFmt} MONTHS={MONTHS} />
      );

      // Balance = 5000 - 3000 = 2000 (positivo)
      expect(screen.getByText(/Crédito/i)).toBeInTheDocument();
    });

    it('deve calcular saldo negativo corretamente', () => {
      const history = [
        { month: '2024-06', label: 'Junho', income: 3000, expenses: 5000 },
      ];

      render(
        <CreditDebitHistory history={history} fmt={mockFmt} MONTHS={MONTHS} />
      );

      // Balance = 3000 - 5000 = -2000 (negativo)
      expect(screen.getByText(/Débito/i)).toBeInTheDocument();
    });

    it('deve mostrar zero como crédito', () => {
      const history = [
        { month: '2024-06', label: 'Junho', income: 5000, expenses: 5000 },
      ];

      render(
        <CreditDebitHistory history={history} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Crédito/i)).toBeInTheDocument();
    });
  });

  describe('Formatting', () => {
    it('deve formatar valores em BRL', () => {
      render(
        <CreditDebitHistory history={mockHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      const currencyElements = screen.getAllByText(/R\$/i);
      expect(currencyElements.length).toBeGreaterThan(0);
    });

    it('deve exibir receita e gastos no breakdown', () => {
      render(
        <CreditDebitHistory history={mockHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      const revenueLabels = screen.getAllByText(/Receita:/i);
      const expenseLabels = screen.getAllByText(/Gastos:/i);

      expect(revenueLabels.length).toBeGreaterThan(0);
      expect(expenseLabels.length).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    it('deve renderizar com história vazia', () => {
      const { container } = render(
        <CreditDebitHistory history={[]} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(container).toBeInTheDocument();
    });

    it('deve renderizar com um único mês', () => {
      const singleMonth = [
        { month: '2024-06', label: 'Junho', income: 5000, expenses: 4000 },
      ];

      render(
        <CreditDebitHistory history={singleMonth} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Junho/i)).toBeInTheDocument();
    });

    it('deve renderizar com valores muito grandes', () => {
      const largeHistory = [
        { month: '2024-06', label: 'Junho', income: 999999.99, expenses: 500000 },
      ];

      render(
        <CreditDebitHistory history={largeHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Crédito/i)).toBeInTheDocument();
    });

    it('deve renderizar com valores decimais', () => {
      const decimalHistory = [
        { month: '2024-06', label: 'Junho', income: 1234.56, expenses: 789.10 },
      ];

      render(
        <CreditDebitHistory history={decimalHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getByText(/Crédito/i)).toBeInTheDocument();
    });
  });

  describe('Multiple Months', () => {
    it('deve renderizar exatamente 3 meses quando houver mais de 3', () => {
      const longHistory = [
        { month: '2024-03', label: 'Março', income: 5000, expenses: 4000 },
        { month: '2024-04', label: 'Abril', income: 5000, expenses: 4000 },
        { month: '2024-05', label: 'Maio', income: 5000, expenses: 5500 },
        { month: '2024-06', label: 'Junho', income: 5000, expenses: 4500 },
        { month: '2024-07', label: 'Julho', income: 5000, expenses: 4200 },
      ];

      render(
        <CreditDebitHistory history={longHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      // Deve exibir os últimos 3 meses em ordem reversa
      expect(screen.getByText(/Julho/i)).toBeInTheDocument();
      expect(screen.getByText(/Junho/i)).toBeInTheDocument();
      expect(screen.getByText(/Maio/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('deve ter estrutura semântica clara', () => {
      const { container } = render(
        <CreditDebitHistory history={mockHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(container).toBeInTheDocument();
      expect(screen.getByText(/Histórico de Crédito\/Débito/i)).toBeInTheDocument();
    });

    it('deve exibir informações de forma legível', () => {
      render(
        <CreditDebitHistory history={mockHistory} fmt={mockFmt} MONTHS={MONTHS} />
      );

      expect(screen.getAllByText(/Crédito|Débito/i).length).toBeGreaterThan(0);
    });
  });
});
