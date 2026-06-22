import React from 'react';
import { useState, useEffect, useMemo } from "react";
import { BalanceCard } from "./components/BalanceCard";
import { CreditDebitHistory } from "./components/CreditDebitHistory";
import { notifyNegativeBalance, sendNotification } from "./utils/notifications";

const CATEGORIES = [
  { id: "moradia", label: "Moradia", icon: "🏠", color: "#6366f1" },
  { id: "alimentacao", label: "Alimentação", icon: "🍽️", color: "#f59e0b" },
  { id: "transporte", label: "Transporte", icon: "🚗", color: "#10b981" },
  { id: "saude", label: "Saúde", icon: "❤️", color: "#ef4444" },
  { id: "lazer", label: "Lazer", icon: "🎬", color: "#8b5cf6" },
  { id: "educacao", label: "Educação", icon: "📚", color: "#3b82f6" },
  { id: "assinaturas", label: "Assinaturas", icon: "📱", color: "#ec4899" },
  { id: "outros", label: "Outros", icon: "💼", color: "#64748b" },
];

const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const VERSION = "1.0.0";

const defaultData = {
  version: VERSION,
  income: 0,
  transactions: [],
  fixedExpenses: [],
  budgets: {},
};

function loadData() {
  try {
    const raw = localStorage.getItem("financas_app");
    return raw ? { ...defaultData, ...JSON.parse(raw) } : defaultData;
  } catch { return defaultData; }
}

function saveData(data) {
  localStorage.setItem("financas_app", JSON.stringify(data));
}

function fmt(val) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val || 0);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function monthKey(dateStr) {
  return dateStr ? dateStr.slice(0, 7) : "";
}

function currentMonthKey() {
  return today().slice(0, 7);
}

export default function App() {
  const [data, setData] = useState(() => loadData());
  const [tab, setTab] = useState("dashboard");
  const [modal, setModal] = useState(null); // null | 'addTx' | 'addFixed' | 'income' | 'export'
  const [form, setForm] = useState({});
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey());
  const [lastBalance, setLastBalance] = useState(null);

  useEffect(() => { saveData(data); }, [data]);

  // Monitorar saldo e enviar notificações
 /*
  useEffect(() => {
    if (lastBalance !== null && balance !== lastBalance) {
      if (balance < 0 && lastBalance >= 0) {
        // Saldo ficou negativo
        notifyNegativeBalance(balance);
      } else if (balance < -500 && lastBalance > balance) {
        // Saldo ficou muito negativo
        notifyNegativeBalance(balance);
      }
    }
    setLastBalance(balance);
  }, [lastBalance]);
  */

  const curMonth = selectedMonth;

  // Transações do mês selecionado
  const monthTxs = useMemo(() =>
    data.transactions.filter(t => monthKey(t.date) === curMonth),
    [data.transactions, curMonth]
  );

  // Gastos fixos ativos
  const activeFixed = data.fixedExpenses.filter(f => f.active !== false);

  // Totais do mês
  const totalFixed = activeFixed.reduce((s, f) => s + (f.amount || 0), 0);
  const totalVariable = monthTxs.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const totalIncome = monthTxs.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0) + data.income;
  const totalExpenses = totalFixed + totalVariable;
  const balance = totalIncome - totalExpenses;

  // Gastos por categoria no mês
  const byCat = useMemo(() => {
    const map = {};
    activeFixed.forEach(f => {
      map[f.category] = (map[f.category] || 0) + f.amount;
    });
    monthTxs.filter(t => t.type === "expense").forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return map;
  }, [activeFixed, monthTxs]);

  // Previsão: média dos últimos 3 meses de gastos variáveis
  const forecast = useMemo(() => {
    const months = [];
    for (let i = 1; i <= 3; i++) {
      const d = new Date(curMonth + "-01");
      d.setMonth(d.getMonth() - i);
      months.push(d.toISOString().slice(0, 7));
    }
    const totals = months.map(m =>
      data.transactions.filter(t => monthKey(t.date) === m && t.type === "expense")
        .reduce((s, t) => s + t.amount, 0)
    ).filter(v => v > 0);
    const avgVar = totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : totalVariable;
    return totalFixed + avgVar;
  }, [data.transactions, curMonth, totalFixed, totalVariable]);

  // Histórico dos últimos 6 meses
  const history = useMemo(() => {
    const result = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentMonthKey() + "-01");
      d.setMonth(d.getMonth() - i);
      const mk = d.toISOString().slice(0, 7);
      const txs = data.transactions.filter(t => monthKey(t.date) === mk);
      const varExp = txs.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
      const inc = txs.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0) + data.income;
      result.push({ month: mk, label: MONTHS[d.getMonth()], expenses: totalFixed + varExp, income: inc });
    }
    return result;
  }, [data.transactions, data.income, totalFixed]);

  function updateData(fn) {
    setData(prev => { const next = fn(prev); saveData(next); return next; });
  }

  function addTransaction() {
    const { desc, amount, category, date, type } = form;
    if (!desc || !amount || !category || !date) return;
    updateData(d => ({
      ...d,
      transactions: [...d.transactions, {
        id: Date.now().toString(),
        desc, amount: parseFloat(amount), category,
        date, type: type || "expense"
      }]
    }));
    setModal(null); setForm({});
  }

  function addFixed() {
    const { desc, amount, category, day } = form;
    if (!desc || !amount || !category) return;
    updateData(d => ({
      ...d,
      fixedExpenses: [...d.fixedExpenses, {
        id: Date.now().toString(),
        desc, amount: parseFloat(amount), category,
        day: parseInt(day) || 1, active: true,
        createdAt: today()
      }]
    }));
    setModal(null); setForm({});
  }

  function toggleFixed(id) {
    updateData(d => ({
      ...d,
      fixedExpenses: d.fixedExpenses.map(f => f.id === id ? { ...f, active: !f.active } : f)
    }));
  }

  function deleteFixed(id) {
    updateData(d => ({ ...d, fixedExpenses: d.fixedExpenses.filter(f => f.id !== id) }));
  }

  function deleteTx(id) {
    updateData(d => ({ ...d, transactions: d.transactions.filter(t => t.id !== id) }));
  }

  function setIncome() {
    updateData(d => ({ ...d, income: parseFloat(form.income) || 0 }));
    setModal(null); setForm({});
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `financas_backup_${today()}.json`; a.click();
  }

  function importData(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const imported = JSON.parse(ev.target.result);
        updateData(() => ({ ...defaultData, ...imported }));
        alert("Dados importados com sucesso!");
      } catch { alert("Arquivo inválido."); }
    };
    reader.readAsText(file);
  }

  const maxBar = Math.max(...history.map(h => Math.max(h.expenses, h.income)), 1);

  return (
    <div style={{ 
      fontFamily: "'Inter', system-ui, sans-serif", 
      background: "#0f172a", 
      minHeight: "100vh", 
      height: "100%",
      width: "100%",
      maxWidth: "100vw",
      color: "#f1f5f9", 
      margin: 0,
      padding: 0,
      display: "flex",
      flexDirection: "column",
      overflow: "hidden"
    }}>

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)", padding: "20px 20px 16px", borderBottom: "1px solid #1e293b" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 2, textTransform: "uppercase", marginBottom: 2 }}>Finanças Pessoais</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#f1f5f9" }}>Meu Controle</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => { setForm({ income: data.income }); setModal("income"); }}
              style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 10, padding: "6px 12px", color: "#94a3b8", fontSize: 12, cursor: "pointer" }}>
              Renda
            </button>
            <button onClick={() => setModal("export")}
              style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 10, padding: "6px 12px", color: "#94a3b8", fontSize: 12, cursor: "pointer" }}>
              ⚙️
            </button>
          </div>
        </div>

        {/* Month selector */}
        <div style={{ display: "flex", gap: 6, marginTop: 14, overflowX: "auto", paddingBottom: 4 }}>
          {history.map(h => (
            <button key={h.month} onClick={() => setSelectedMonth(h.month)}
              style={{ flexShrink: 0, padding: "4px 12px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
                background: h.month === curMonth ? "#6366f1" : "#1e293b",
                color: h.month === curMonth ? "#fff" : "#64748b" }}>
              {h.label}
            </button>
          ))}
        </div>
      </div>
      {/* Main Content - Scrollable */}
      <div style={{ 
        flex: 1, 
        overflowY: "auto",
        overflowX: "hidden",
        width: "100%",
        WebkitOverflowScrolling: "touch",
        scrollBehavior: "smooth",
        paddingBottom: "80px"
      }}>

      {/* Cards */}
      {tab === "dashboard" && (
        <div style={{ padding: "16px 16px 0" }}>
          {/* Balance Card Component */}
          <BalanceCard balance={balance} totalIncome={totalIncome} totalExpenses={totalExpenses} fmt={fmt} />

          {/* Histórico de Crédito/Débito */}
          <CreditDebitHistory history={history} fmt={fmt} MONTHS={MONTHS} />

          {/* Previsão */}
          <div style={{ background: "#1e293b", borderRadius: 16, padding: 16, marginBottom: 12, border: "1px solid #334155" }}>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>📊 Previsão de Gastos (próximos meses)</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#f59e0b" }}>{fmt(forecast)}</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Baseado na média dos últimos 3 meses</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 12, color: forecast > totalIncome ? "#ef4444" : "#10b981", fontWeight: 700 }}>
                  {forecast > totalIncome ? "⚠️ Déficit projetado" : "✅ Dentro do orçamento"}
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Margem: {fmt(totalIncome - forecast)}</div>
              </div>
            </div>
          </div>

          {/* Fixed vs Variable */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
            <div style={{ background: "#1e293b", borderRadius: 14, padding: 14, border: "1px solid #334155" }}>
              <div style={{ fontSize: 11, color: "#64748b" }}>🔒 Fixos</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#6366f1", marginTop: 4 }}>{fmt(totalFixed)}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>{activeFixed.length} itens</div>
            </div>
            <div style={{ background: "#1e293b", borderRadius: 14, padding: 14, border: "1px solid #334155" }}>
              <div style={{ fontSize: 11, color: "#64748b" }}>💳 Variáveis</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#f59e0b", marginTop: 4 }}>{fmt(totalVariable)}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>{monthTxs.filter(t=>t.type==="expense").length} lançamentos</div>
            </div>
          </div>

          {/* Chart */}
          <div style={{ background: "#1e293b", borderRadius: 16, padding: 16, marginBottom: 12, border: "1px solid #334155" }}>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>📈 Evolução dos últimos 6 meses</div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
              {history.map(h => (
                <div key={h.month} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                  <div style={{ width: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", height: 64, gap: 2 }}>
                    <div style={{ height: `${(h.income / maxBar) * 64}px`, background: "#059669", borderRadius: "4px 4px 0 0", minHeight: h.income > 0 ? 3 : 0, opacity: 0.7 }} />
                    <div style={{ height: `${(h.expenses / maxBar) * 64}px`, background: h.month === curMonth ? "#6366f1" : "#334155", borderRadius: "4px 4px 0 0", minHeight: h.expenses > 0 ? 3 : 0 }} />
                  </div>
                  <div style={{ fontSize: 9, color: "#64748b" }}>{h.label}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 10, height: 10, borderRadius: 2, background: "#059669", opacity: 0.7 }}/><span style={{ fontSize: 10, color: "#64748b" }}>Receita</span></div>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 10, height: 10, borderRadius: 2, background: "#6366f1" }}/><span style={{ fontSize: 10, color: "#64748b" }}>Gastos</span></div>
            </div>
          </div>

          {/* Categories */}
          <div style={{ background: "#1e293b", borderRadius: 16, padding: 16, border: "1px solid #334155", marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 10 }}>Gastos por categoria</div>
            {CATEGORIES.filter(c => byCat[c.id] > 0).map(c => {
              const val = byCat[c.id] || 0;
              const pct = totalExpenses > 0 ? (val / totalExpenses) * 100 : 0;
              return (
                <div key={c.id} style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 12 }}>{c.icon} {c.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: c.color }}>{fmt(val)}</span>
                  </div>
                  <div style={{ height: 5, background: "#334155", borderRadius: 4 }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: c.color, borderRadius: 4, transition: "width 0.5s" }} />
                  </div>
                </div>
              );
            })}
            {Object.keys(byCat).length === 0 && <div style={{ fontSize: 12, color: "#64748b", textAlign: "center", padding: 8 }}>Nenhum gasto neste mês</div>}
          </div>
        </div>
      )}

      {/* Fixed Expenses */}
      {tab === "fixed" && (
        <div style={{ padding: "16px 16px 0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>🔒 Gastos Fixos</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: "#6366f1" }}>{fmt(totalFixed)}/mês</div>
          </div>
          {data.fixedExpenses.map(f => {
            const cat = CATEGORIES.find(c => c.id === f.category) || CATEGORIES[7];
            return (
              <div key={f.id} style={{ background: "#1e293b", borderRadius: 14, padding: 14, marginBottom: 10, border: `1px solid ${f.active !== false ? "#334155" : "#1e293b"}`, opacity: f.active !== false ? 1 : 0.5 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <div style={{ width: 36, height: 36, background: cat.color + "22", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{cat.icon}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{f.desc}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Vence dia {f.day} • {cat.label}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: cat.color }}>{fmt(f.amount)}</div>
                    <div style={{ display: "flex", gap: 6, marginTop: 4, justifyContent: "flex-end" }}>
                      <button onClick={() => toggleFixed(f.id)} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 6, border: "none", cursor: "pointer", background: f.active !== false ? "#064e3b" : "#334155", color: f.active !== false ? "#10b981" : "#64748b" }}>
                        {f.active !== false ? "Ativo" : "Pausado"}
                      </button>
                      <button onClick={() => deleteFixed(f.id)} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 6, border: "none", cursor: "pointer", background: "#450a0a", color: "#ef4444" }}>
                        Excluir
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {data.fixedExpenses.length === 0 && (
            <div style={{ textAlign: "center", color: "#64748b", padding: 32 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🔒</div>
              <div>Nenhum gasto fixo cadastrado ainda</div>
            </div>
          )}
        </div>
      )}

      {/* Transactions */}
      {tab === "transactions" && (
        <div style={{ padding: "16px 16px 0" }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>💳 Lançamentos — {MONTHS[parseInt(curMonth.slice(5,7))-1]}</div>
          {monthTxs.length === 0 && (
            <div style={{ textAlign: "center", color: "#64748b", padding: 32 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
              <div>Nenhum lançamento neste mês</div>
            </div>
          )}
          {[...monthTxs].reverse().map(t => {
            const cat = CATEGORIES.find(c => c.id === t.category) || CATEGORIES[7];
            return (
              <div key={t.id} style={{ background: "#1e293b", borderRadius: 14, padding: 13, marginBottom: 8, border: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ width: 34, height: 34, background: cat.color + "22", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{t.type === "income" ? "💰" : cat.icon}</div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{t.desc}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{t.date} • {cat.label}</div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: t.type === "income" ? "#10b981" : "#f1f5f9" }}>
                    {t.type === "income" ? "+" : "-"}{fmt(t.amount)}
                  </div>
                  <button onClick={() => deleteTx(t.id)} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 6, border: "none", cursor: "pointer", background: "#450a0a", color: "#ef4444", marginTop: 4 }}>
                    Excluir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Nav */}
      <div style={{ 
        position: "fixed", 
        bottom: 0, 
        left: 0,
        right: 0,
        width: "100%",
        maxWidth: "100vw",
        background: "#1e293b", 
        borderTop: "1px solid #334155", 
        display: "flex", 
        padding: "8px 0 max(12px, env(safe-area-inset-bottom))",
        zIndex: 50
      }}>
        {[
          { id: "dashboard", icon: "📊", label: "Resumo" },
          { id: "fixed", icon: "🔒", label: "Fixos" },
          { id: "transactions", icon: "📋", label: "Lançamentos" },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, opacity: tab === t.id ? 1 : 0.4 }}>
            <div style={{ fontSize: 20 }}>{t.icon}</div>
            <div style={{ fontSize: 10, color: tab === t.id ? "#6366f1" : "#64748b", fontWeight: tab === t.id ? 700 : 400 }}>{t.label}</div>
          </button>
        ))}
        <button onClick={() => { setForm({ date: today(), type: "expense" }); setModal(tab === "fixed" ? "addFixed" : "addTx"); }}
          style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <div style={{ width: 36, height: 36, background: "#6366f1", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: "#fff", marginTop: -8, boxShadow: "0 4px 16px #6366f166" }}>+</div>
          <div style={{ fontSize: 10, color: "#64748b" }}>Novo</div>
        </button>
      </div>

      {/* Modals */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", zIndex: 100 }} onClick={() => setModal(null)}>
          <div style={{ background: "#1e293b", borderRadius: "20px 20px 0 0", padding: 24, width: "100%", maxWidth: 480, margin: "0 auto" }} onClick={e => e.stopPropagation()}>

            {/* Add Transaction */}
            {modal === "addTx" && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Novo Lançamento</div>
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  {["expense", "income"].map(tp => (
                    <button key={tp} onClick={() => setForm(f => ({ ...f, type: tp }))}
                      style={{ flex: 1, padding: 10, borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                        background: form.type === tp ? (tp === "expense" ? "#dc2626" : "#059669") : "#334155",
                        color: form.type === tp ? "#fff" : "#94a3b8" }}>
                      {tp === "expense" ? "Gasto" : "Receita"}
                    </button>
                  ))}
                </div>
                <input placeholder="Descrição" value={form.desc || ""} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))}
                  style={inputStyle} />
                <input placeholder="Valor" type="number" value={form.amount || ""} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  style={inputStyle} />
                <select value={form.category || ""} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={inputStyle}>
                  <option value="">Categoria</option>
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                </select>
                <input type="date" value={form.date || today()} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={inputStyle} />
                <button onClick={addTransaction} style={btnStyle}>Adicionar</button>
              </>
            )}

            {/* Add Fixed */}
            {modal === "addFixed" && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Novo Gasto Fixo</div>
                <input placeholder="Ex: Aluguel, Netflix..." value={form.desc || ""} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} style={inputStyle} />
                <input placeholder="Valor mensal" type="number" value={form.amount || ""} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} style={inputStyle} />
                <select value={form.category || ""} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={inputStyle}>
                  <option value="">Categoria</option>
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                </select>
                <input placeholder="Dia do vencimento (1-31)" type="number" min="1" max="31" value={form.day || ""} onChange={e => setForm(f => ({ ...f, day: e.target.value }))} style={inputStyle} />
                <button onClick={addFixed} style={btnStyle}>Adicionar Fixo</button>
              </>
            )}

            {/* Set Income */}
            {modal === "income" && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>💰 Renda Mensal Base</div>
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>Defina sua renda fixa mensal. Receitas avulsas podem ser lançadas como transação.</div>
                <input placeholder="Salário / Renda base" type="number" value={form.income || ""} onChange={e => setForm(f => ({ ...f, income: e.target.value }))} style={inputStyle} />
                <button onClick={setIncome} style={btnStyle}>Salvar</button>
              </>
            )}

            {/* Export / Import */}
            {modal === "export" && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>⚙️ Dados & Backup</div>
                <div style={{ fontSize: 11, color: "#64748b", marginBottom: 16 }}>Versão {VERSION} • {data.transactions.length} transações</div>
                <button onClick={exportData} style={{ ...btnStyle, background: "#1e40af", marginBottom: 10 }}>📤 Exportar Backup (JSON)</button>
                <label style={{ ...btnStyle, background: "#334155", textAlign: "center", display: "block", cursor: "pointer" }}>
                  📥 Importar Backup
                  <input type="file" accept=".json" onChange={importData} style={{ display: "none" }} />
                </label>
                <div style={{ marginTop: 16, padding: 12, background: "#0f172a", borderRadius: 10 }}>
                  <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>💡 Como usar no iPhone:</div>
                  <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.6 }}>
                    1. Abra este app no Safari<br/>
                    2. Toque em Compartilhar (□↑)<br/>
                    3. "Adicionar à Tela de Início"<br/>
                    4. Acesso rápido como app nativo!
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      </div>

      {/* Bottom Nav */}
      <div style={{ 
        position: "fixed", 
        bottom: 0, 
        left: 0,
        right: 0,
        width: "100%",
        maxWidth: "100vw",
        background: "#1e293b", 
        borderTop: "1px solid #334155", 
        display: "flex", 
        padding: "8px 0 max(12px, env(safe-area-inset-bottom))",
        zIndex: 50
      }}>
        {[
          { id: "dashboard", icon: "📊", label: "Resumo" },
          { id: "fixed", icon: "🔒", label: "Fixos" },
          { id: "transactions", icon: "📋", label: "Lançamentos" },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, opacity: tab === t.id ? 1 : 0.4 }}>
            <div style={{ fontSize: 20 }}>{t.icon}</div>
            <div style={{ fontSize: 10, color: tab === t.id ? "#6366f1" : "#64748b", fontWeight: tab === t.id ? 700 : 400 }}>{t.label}</div>
          </button>
        ))}
        <button onClick={() => { setForm({ date: today(), type: "expense" }); setModal(tab === "fixed" ? "addFixed" : "addTx"); }}
          style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <div style={{ width: 36, height: 36, background: "#6366f1", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: "#fff", marginTop: -8, boxShadow: "0 4px 16px #6366f166" }}>+</div>
          <div style={{ fontSize: 10, color: "#64748b" }}>Novo</div>
        </button>
      </div>

      {/* Modals */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", zIndex: 100 }} onClick={() => setModal(null)}>
          <div style={{ background: "#1e293b", borderRadius: "20px 20px 0 0", padding: 24, width: "100%", maxWidth: "100vw", margin: "0 auto" }} onClick={e => e.stopPropagation()}>

            {/* Add Transaction */}
            {modal === "addTx" && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Novo Lançamento</div>
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  {["expense", "income"].map(tp => (
                    <button key={tp} onClick={() => setForm(f => ({ ...f, type: tp }))}
                      style={{ flex: 1, padding: 10, borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                        background: form.type === tp ? (tp === "expense" ? "#dc2626" : "#059669") : "#334155",
                        color: form.type === tp ? "#fff" : "#94a3b8" }}>
                      {tp === "expense" ? "Gasto" : "Receita"}
                    </button>
                  ))}
                </div>
                <input placeholder="Descrição" value={form.desc || ""} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))}
                  style={inputStyle} />
                <input placeholder="Valor" type="number" value={form.amount || ""} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  style={inputStyle} />
                <select value={form.category || ""} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={inputStyle}>
                  <option value="">Categoria</option>
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                </select>
                <input type="date" value={form.date || today()} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={inputStyle} />
                <button onClick={addTransaction} style={btnStyle}>Adicionar</button>
              </>
            )}

            {/* Add Fixed */}
            {modal === "addFixed" && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Novo Gasto Fixo</div>
                <input placeholder="Ex: Aluguel, Netflix..." value={form.desc || ""} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} style={inputStyle} />
                <input placeholder="Valor mensal" type="number" value={form.amount || ""} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} style={inputStyle} />
                <select value={form.category || ""} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={inputStyle}>
                  <option value="">Categoria</option>
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                </select>
                <input placeholder="Dia do vencimento (1-31)" type="number" min="1" max="31" value={form.day || ""} onChange={e => setForm(f => ({ ...f, day: e.target.value }))} style={inputStyle} />
                <button onClick={addFixed} style={btnStyle}>Adicionar Fixo</button>
              </>
            )}

            {/* Set Income */}
            {modal === "income" && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>💰 Renda Mensal Base</div>
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>Defina sua renda fixa mensal. Receitas avulsas podem ser lançadas como transação.</div>
                <input placeholder="Salário / Renda base" type="number" value={form.income || ""} onChange={e => setForm(f => ({ ...f, income: e.target.value }))} style={inputStyle} />
                <button onClick={setIncome} style={btnStyle}>Salvar</button>
              </>
            )}

            {/* Export / Import */}
            {modal === "export" && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>⚙️ Dados & Backup</div>
                <div style={{ fontSize: 11, color: "#64748b", marginBottom: 16 }}>Versão {VERSION} • {data.transactions.length} transações</div>
                <button onClick={exportData} style={{ ...btnStyle, background: "#1e40af", marginBottom: 10 }}>📤 Exportar Backup (JSON)</button>
                <label style={{ ...btnStyle, background: "#334155", textAlign: "center", display: "block", cursor: "pointer" }}>
                  📥 Importar Backup
                  <input type="file" accept=".json" onChange={importData} style={{ display: "none" }} />
                </label>
                <div style={{ marginTop: 16, padding: 12, background: "#0f172a", borderRadius: 10 }}>
                  <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>💡 Como usar no iPhone:</div>
                  <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.6 }}>
                    1. Abra este app no Safari<br/>
                    2. Toque em Compartilhar (□↑)<br/>
                    3. "Adicionar à Tela de Início"<br/>
                    4. Acesso rápido como app nativo!
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const inputStyle = {
  width: "100%", marginBottom: 10, padding: "12px 14px", borderRadius: 12,
  background: "#0f172a", border: "1px solid #334155", color: "#f1f5f9",
  fontSize: 14, boxSizing: "border-box", outline: "none"
};

const btnStyle = {
  width: "100%", padding: 14, borderRadius: 12, border: "none",
  background: "#6366f1", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 4
};
