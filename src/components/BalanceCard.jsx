import React from 'react';

export function BalanceCard({ balance, totalIncome, totalExpenses, fmt }) {
  const isPositive = balance >= 0;
  const isCritical = balance < 0;

  return (
    <div style={{
      background: isPositive
        ? "linear-gradient(135deg, #059669 0%, #047857 100%)"
        : "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)",
      borderRadius: 16,
      padding: 20,
      marginBottom: 12,
      boxShadow: isCritical ? "0 0 20px rgba(220, 38, 38, 0.3)" : "none",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Background accent */}
      <div style={{
        position: "absolute",
        top: -40,
        right: -40,
        width: 120,
        height: 120,
        borderRadius: "50%",
        background: "rgba(255, 255, 255, 0.1)",
      }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", marginBottom: 4 }}>
              {isPositive ? "💚 Saldo Positivo" : "❌ Saldo Negativo"}
            </div>
            <div style={{ fontSize: 36, fontWeight: 900, color: "#fff", letterSpacing: -1 }}>
              {fmt(balance)}
            </div>
          </div>
          <div style={{
            fontSize: 48,
            opacity: 0.2,
          }}>
            {isPositive ? "📈" : "📉"}
          </div>
        </div>

        {/* Breakdown */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 12,
          marginBottom: 12,
          paddingBottom: 12,
          borderBottom: "1px solid rgba(255,255,255,0.2)",
        }}>
          <div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>
              Receita
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>
              +{fmt(totalIncome)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>
              Gastos
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>
              -{fmt(totalExpenses)}
            </div>
          </div>
        </div>

        {/* Status indicator */}
        <div style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.8)",
          fontWeight: 600,
        }}>
          {isPositive ? (
            <span>✅ Você está com as contas em dia</span>
          ) : (
            <span>⚠️ Atenção: Você tem débito em aberto</span>
          )}
        </div>
      </div>
    </div>
  );
}
