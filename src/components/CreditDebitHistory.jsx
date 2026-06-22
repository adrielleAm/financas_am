import React from 'react';

export function CreditDebitHistory({ history, fmt, MONTHS }) {
  return (
    <div style={{
      background: "#1e293b",
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      border: "1px solid #334155",
    }}>
      <div style={{
        fontSize: 12,
        color: "#64748b",
        marginBottom: 12,
        fontWeight: 600,
      }}>
        💳 Histórico de Crédito/Débito
      </div>

      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}>
        {history.slice(-3).reverse().map((h, idx) => {
          const balance = h.income - h.expenses;
          const isPositive = balance >= 0;

          return (
            <div
              key={h.month}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 0",
                borderBottom: idx < 2 ? "1px solid #334155" : "none",
              }}
            >
              <div>
                <div style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#f1f5f9",
                }}>
                  {h.label}
                </div>
                <div style={{
                  fontSize: 10,
                  color: "#64748b",
                  marginTop: 2,
                }}>
                  Receita: {fmt(h.income)} | Gastos: {fmt(h.expenses)}
                </div>
              </div>
              <div style={{
                textAlign: "right",
              }}>
                <div style={{
                  fontSize: 14,
                  fontWeight: 800,
                  color: isPositive ? "#10b981" : "#ef4444",
                }}>
                  {isPositive ? "+" : ""}{fmt(balance)}
                </div>
                <div style={{
                  fontSize: 10,
                  color: isPositive ? "#10b981" : "#ef4444",
                  marginTop: 2,
                }}>
                  {isPositive ? "Crédito" : "Débito"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
