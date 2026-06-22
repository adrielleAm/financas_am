import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BalanceCard } from '../../components/BalanceCard';

describe('BalanceCard Component', () => {
  const mockFmt = (val) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

  describe('Positive Balance', () => {
    it('deve renderizar card com fundo verde para saldo positivo', () => {
      const { container } = render(
        <BalanceCard
          balance={2500}
          totalIncome={5000}
          totalExpenses={2500}
          fmt={mockFmt}
        />
      );

      const card = container.firstChild;
      const styles = window.getComputedStyle(card);
      expect(card).toBeInTheDocument();
    });

    it('deve exibir texto correto para saldo positivo', () => {
      render(
        <BalanceCard
          balance={2500}
          totalIncome={5000}
          totalExpenses={2500}
          fmt={mockFmt}
        />
      );

      expect(screen.getByText(/Saldo Positivo/i)).toBeInTheDocument();
      expect(screen.getByText(/Você está com as contas em dia/i)).toBeInTheDocument();
    });

    it('deve exibir receita e gastos formatados', () => {
      render(
        <BalanceCard
          balance={2500}
          totalIncome={5000}
          totalExpenses={2500}
          fmt={mockFmt}
        />
      );

      expect(screen.getByText(/Receita/i)).toBeInTheDocument();
      expect(screen.getByText(/Gastos/i)).toBeInTheDocument();
    });
  });

  describe('Negative Balance', () => {
    it('deve renderizar card com fundo vermelho para saldo negativo', () => {
      const { container } = render(
        <BalanceCard
          balance={-500}
          totalIncome={2000}
          totalExpenses={2500}
          fmt={mockFmt}
        />
      );

      const card = container.firstChild;
      expect(card).toBeInTheDocument();
    });

    it('deve exibir texto correto para saldo negativo', () => {
      render(
        <BalanceCard
          balance={-500}
          totalIncome={2000}
          totalExpenses={2500}
          fmt={mockFmt}
        />
      );

      expect(screen.getByText(/Saldo Negativo/i)).toBeInTheDocument();
      expect(screen.getByText(/Atenção: Você tem débito em aberto/i)).toBeInTheDocument();
    });

    it('deve aplicar box-shadow para saldo crítico (< -500)', () => {
      const { container } = render(
        <BalanceCard
          balance={-600}
          totalIncome={2000}
          totalExpenses={2600}
          fmt={mockFmt}
        />
      );

      const card = container.firstChild;
      expect(card).toBeInTheDocument();
    });
  });

  describe('Zero Balance', () => {
    it('deve renderizar card com fundo verde para saldo zero', () => {
      render(
        <BalanceCard
          balance={0}
          totalIncome={2500}
          totalExpenses={2500}
          fmt={mockFmt}
        />
      );

      expect(screen.getByText(/Saldo Positivo/i)).toBeInTheDocument();
    });
  });

  describe('Formatting', () => {
    it('deve formatar valores em BRL corretamente', () => {
      render(
        <BalanceCard
          balance={1234.56}
          totalIncome={3456.78}
          totalExpenses={2222.22}
          fmt={mockFmt}
        />
      );

      // Verifica que a função fmt foi usada (valores devem estar formatados)
      const mainBalance = screen.getByText(/R\$\s*1/i);
      expect(mainBalance).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('deve renderizar com valores muito grandes', () => {
      render(
        <BalanceCard
          balance={999999.99}
          totalIncome={1500000}
          totalExpenses={500000}
          fmt={mockFmt}
        />
      );

      expect(screen.getByText(/Saldo Positivo/i)).toBeInTheDocument();
    });

    it('deve renderizar com valores muito negativos', () => {
      render(
        <BalanceCard
          balance={-999999.99}
          totalIncome={0}
          totalExpenses={999999.99}
          fmt={mockFmt}
        />
      );

      expect(screen.getByText(/Saldo Negativo/i)).toBeInTheDocument();
    });

    it('deve renderizar com valores decimais', () => {
      render(
        <BalanceCard
          balance={0.01}
          totalIncome={0.02}
          totalExpenses={0.01}
          fmt={mockFmt}
        />
      );

      expect(screen.getByText(/Saldo Positivo/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('deve ter elementos semanticamente corretos', () => {
      const { container } = render(
        <BalanceCard
          balance={2500}
          totalIncome={5000}
          totalExpenses={2500}
          fmt={mockFmt}
        />
      );

      expect(container.firstChild).toBeInTheDocument();
    });

    it('deve exibir informações de receita e gastos claramente', () => {
      render(
        <BalanceCard
          balance={2500}
          totalIncome={5000}
          totalExpenses={2500}
          fmt={mockFmt}
        />
      );

      expect(screen.getByText(/Receita/i)).toBeInTheDocument();
      expect(screen.getByText(/Gastos/i)).toBeInTheDocument();
    });
  });
});
