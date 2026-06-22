# 💰 Finanças Pessoais - PWA

Aplicativo web progressivo (PWA) para controle de finanças pessoais com notificações em tempo real, análise de gastos e visualização de crédito/débito.

## ✨ Funcionalidades

### 📊 Dashboard Principal
- **Card de Saldo** - Visualização destacada do saldo (verde = crédito, vermelho = débito)
- **Histórico de Crédito/Débito** - Últimos 3 meses com status de crédito/débito
- **Gráfico de Evolução** - Últimos 6 meses de receitas vs gastos
- **Previsão de Gastos** - Baseada na média dos últimos 3 meses
- **Análise por Categoria** - Gastos distribuídos por categoria

### 💳 Gerenciamento de Transações
- Adicionar gastos e receitas com categorias
- 8 categorias pré-definidas (Moradia, Alimentação, Transporte, etc)
- Filtro por mês selecionado
- Exclusão de transações

### 🔒 Gastos Fixos
- Cadastro de despesas recorrentes (aluguel, assinaturas, etc)
- Definição de dia do vencimento
- Ativar/desativar gastos fixos
- Cálculo automático do total mensal

### 🔔 Notificações PWA
- **Alerta de Saldo Negativo** - Notificação quando saldo fica negativo ou muito negativo
- **Lembretes Diários** - Lembrete para registrar despesas do dia
- **Funciona Offline** - Service Worker para modo offline

### 💾 Backup & Restore
- Exportar dados em JSON
- Importar backup anterior
- Dados persistidos no localStorage

## 🚀 Como Usar

### Instalação Rápida

```bash
# Instalar dependências
npm install

# Desenvolvimento com hot reload
npm run dev

# Build para produção
npm run build
```

### Usar como App Nativo

#### 📱 iOS (Safari)
1. Abra em Safari: `http://seu-dominio.com`
2. Toque em **Compartilhar** (ícone de caixa com seta)
3. Selecione **"Adicionar à Tela de Início"**
4. A app aparecerá como ícone nativo na home

#### 🤖 Android (Chrome)
1. Abra em Chrome
2. Toque no menu (⋮) → **"Instalar app"**
3. Ou toque no ícone de instalação que aparece na barra de endereço

#### 💻 Desktop (Chrome/Edge)
1. Toque no ícone de instalação na barra de endereço
2. Ou vá em Menu → **"Instalar app"**

## 📊 Estrutura de Dados

### Transação
```javascript
{
  id: "timestamp",
  desc: "Descrição",
  amount: 100.00,
  category: "alimentacao",
  date: "2024-06-22",
  type: "expense" | "income"
}
```

### Gasto Fixo
```javascript
{
  id: "timestamp",
  desc: "Aluguel",
  amount: 1500.00,
  category: "moradia",
  day: 5,
  active: true,
  createdAt: "2024-06-22"
}
```

## 🔔 Sistema de Notificações

O app utiliza a **Notification API** do navegador para enviar alertas:

1. **Na primeira abertura**, o app solicita permissão para notificações
2. **Notificações habilitadas** = Alertas quando saldo fica negativo
3. **Service Worker** = Funciona mesmo com a app fechada (se permissão concedida)

### Tipos de Notificações
- ⚠️ Saldo negativo
- ⚠️ Saldo muito negativo (< -R$ 500)
- 📝 Lembretes diários (em desenvolvimento)

## 🛠️ Tecnologias

- **React 19** - UI
- **Vite** - Build tool
- **Service Workers** - Funcionalidade PWA
- **IndexedDB/localStorage** - Persistência de dados
- **Notification API** - Notificações do navegador

## 📝 Categorias Disponíveis

- 🏠 **Moradia** - Aluguel, condomínio, etc
- 🍽️ **Alimentação** - Comida, restaurantes, supermercado
- 🚗 **Transporte** - Combustível, passagens, uber
- ❤️ **Saúde** - Medicamentos, consultórios
- 🎬 **Lazer** - Diversão, cinema, viagens
- 📚 **Educação** - Cursos, livros
- 📱 **Assinaturas** - Netflix, gym, software
- 💼 **Outros** - Itens diversos

## 💡 Dicas

### Backup Regular
- Exporte seus dados mensalmente
- Use a opção "⚙️ Dados & Backup"
- Guarde em local seguro

### Melhor Performance
- Use em navegadores modernos (Chrome, Safari, Firefox, Edge)
- Ative notificações para não perder alertas
- Instale como app para melhor experiência

### Privacidade
- ✅ Todos os dados ficam no **seu dispositivo**
- ✅ Nenhum envio para servidor
- ✅ Funciona completamente offline

## 🐛 Troubleshooting

### Notificações não aparecem
- Verifique as permissões do navegador
- Permita notificações na aba de configurações
- Reinstale a app PWA

### Dados desapareceram
- Limpe o cache/cookies pode perder dados
- Use backup para restaurar
- Tente abrir em modo anônimo

### App muito lenta
- Limpe o histórico/cache
- Desinstale e reinstale a PWA
- Use navegador moderno atualizado

## 📄 Licença

Código aberto para uso pessoal.

---

**Desenvolvido com ❤️ para controle financeiro pessoal**
