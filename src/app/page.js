'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Gem,
  LayoutDashboard,
  Sparkles,
  Users,
  BadgeCheck,
  Plus,
  UserPlus,
  Clock,
  CalendarClock,
  Calendar,
  ArrowRight,
  Search,
  Filter,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  X,
  Check,
  CheckCircle2,
  Copy,
  Printer,
  Phone,
  MapPin,
  Cake,
  FileText,
  AlertCircle,
  AlertTriangle,
  PanelLeftClose,
  PanelLeftOpen,
  UserCog,
  Link2,
  Lock,
  Shield,
  ShieldCheck,
  ShieldAlert,
  LogOut,
  LogIn,
  KeyRound,
  Circle,
  ChevronDown,
  LoaderCircle
} from 'lucide-react';

// ============================================================================
// CONTROLE DE ACESSO E PERMISSÕES GRANULARES POR MÓDULO
// ============================================================================

const PERMISSION_MODULES = [
  {
    key: 'dashboard',
    label: 'Visão Geral (Dashboard)',
    description: 'Indicadores, métricas e agenda de entregas',
    actions: [{ key: 'view', label: 'Visualizar' }]
  },
  {
    key: 'orders',
    label: 'Solicitações de Alianças',
    description: 'Pedidos, prazos, status e comprovantes',
    actions: [
      { key: 'view', label: 'Visualizar' },
      { key: 'create', label: 'Incluir' },
      { key: 'edit', label: 'Editar' },
      { key: 'delete', label: 'Excluir' },
      { key: 'changeStatus', label: 'Alterar Status' },
      { key: 'print', label: 'Imprimir / PDF' },
      { key: 'copyWhatsApp', label: 'Copiar WhatsApp' }
    ]
  },
  {
    key: 'clients',
    label: 'Clientes',
    description: 'Cadastro completo de clientes e contatos',
    actions: [
      { key: 'view', label: 'Visualizar' },
      { key: 'create', label: 'Incluir' },
      { key: 'edit', label: 'Editar' },
      { key: 'delete', label: 'Excluir' }
    ]
  },
  {
    key: 'sellers',
    label: 'Vendedoras',
    description: 'Equipe responsável pelos atendimentos',
    actions: [
      { key: 'view', label: 'Visualizar' },
      { key: 'create', label: 'Incluir' },
      { key: 'edit', label: 'Editar' },
      { key: 'delete', label: 'Excluir' }
    ]
  },
  {
    key: 'users',
    label: 'Usuários e Acessos',
    description: 'Contas, senhas e controle de permissões',
    actions: [
      { key: 'view', label: 'Visualizar' },
      { key: 'create', label: 'Incluir' },
      { key: 'edit', label: 'Editar' },
      { key: 'delete', label: 'Excluir' },
      { key: 'managePermissions', label: 'Gerenciar Permissões' }
    ]
  }
];

const buildPermissionsMap = (fillValue = false) => {
  const map = {};
  PERMISSION_MODULES.forEach((mod) => {
    map[mod.key] = {};
    mod.actions.forEach((act) => {
      map[mod.key][act.key] = fillValue;
    });
  });
  return map;
};

const ROLE_PRESETS = {
  Administrador: buildPermissionsMap(true),
  Gerente: {
    dashboard: { view: true },
    orders: {
      view: true,
      create: true,
      edit: true,
      delete: true,
      changeStatus: true,
      print: true,
      copyWhatsApp: true
    },
    clients: { view: true, create: true, edit: true, delete: true },
    sellers: { view: true, create: true, edit: true, delete: false },
    users: { view: true, create: true, edit: true, delete: false, managePermissions: true }
  },
  Vendedora: {
    dashboard: { view: true },
    orders: {
      view: true,
      create: true,
      edit: true,
      delete: false,
      changeStatus: true,
      print: true,
      copyWhatsApp: true
    },
    clients: { view: true, create: true, edit: true, delete: false },
    sellers: { view: true, create: false, edit: false, delete: false },
    users: { view: false, create: false, edit: false, delete: false, managePermissions: false }
  },
  Atendente: {
    dashboard: { view: true },
    orders: {
      view: true,
      create: true,
      edit: false,
      delete: false,
      changeStatus: false,
      print: true,
      copyWhatsApp: true
    },
    clients: { view: true, create: true, edit: false, delete: false },
    sellers: { view: false, create: false, edit: false, delete: false },
    users: { view: false, create: false, edit: false, delete: false, managePermissions: false }
  }
};

const clonePermissions = (perms) => {
  const base = buildPermissionsMap(false);
  if (!perms) return base;
  PERMISSION_MODULES.forEach((mod) => {
    mod.actions.forEach((act) => {
      base[mod.key][act.key] = Boolean(perms?.[mod.key]?.[act.key]);
    });
  });
  return base;
};

const getPresetPermissions = (role) => {
  return clonePermissions(ROLE_PRESETS[role] || ROLE_PRESETS.Atendente);
};

const countEnabledPermissions = (permissions) => {
  let enabled = 0;
  let total = 0;
  PERMISSION_MODULES.forEach((mod) => {
    mod.actions.forEach((act) => {
      total += 1;
      if (permissions?.[mod.key]?.[act.key]) enabled += 1;
    });
  });
  return { enabled, total };
};

// ============================================================================
// UTILITÁRIOS DE FORMATAÇÃO, MÁSCARAS E DATAS
// ============================================================================

const STATUS_OPTIONS = [
  'Solicitado',
  'Em Produção',
  'Pronto para Retirada',
  'Entregue'
];

const STATUS_STYLES = {
  Solicitado: 'bg-sky-50 text-sky-700 border-sky-200',
  'Em Produção': 'bg-amber-50 text-amber-700 border-amber-200',
  'Pronto para Retirada': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Entregue: 'bg-emerald-50 text-emerald-700 border-emerald-200'
};

const generateId = (prefix) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const getTodayISO = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().split('T')[0];
};

const addDaysISO = (days) => {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().split('T')[0];
};

const formatDateBR = (isoDate) => {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const getDaysDiffFromToday = (isoDate) => {
  if (!isoDate) return null;
  const today = new Date(`${getTodayISO()}T00:00:00`);
  const target = new Date(`${isoDate}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const isOrderOverdue = (order) => {
  if (!order || order.status === 'Entregue' || !order.deliveryDate) return false;
  const diff = getDaysDiffFromToday(order.deliveryDate);
  return diff !== null && diff < 0;
};

const formatCPF = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};

const formatPhone = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 10) {
    return digits
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }
  return digits
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
};

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// ============================================================================
// DADOS INICIAIS DE DEMONSTRAÇÃO
// ============================================================================

const mapearCliente = (linha) => ({ id: linha.id, name: linha.nome, cpf: linha.cpf ? formatCPF(linha.cpf) : '', phone: linha.telefone || '', birthdate: linha.nascimento || '', address: linha.endereco || '' });
const mapearVendedora = (linha) => ({ id: linha.id, name: linha.nome, phone: linha.telefone || '' });
const mapearPedido = (linha) => ({ id: linha.id, code: linha.codigo, clientId: linha.cliente_id, sellerId: linha.vendedora_id, type: linha.tipo, dimensions: linha.dimensoes, requestDate: linha.data_solicitacao, deliveryDate: linha.data_entrega, status: linha.status, notes: linha.observacoes || '' });
const mapearUsuario = (linha) => ({ id: linha.id, name: linha.nome, email: linha.email, role: linha.perfil, sellerId: linha.vendedora_id || '', active: linha.ativo !== false, permissions: clonePermissions(linha.permissoes) });
const converterCliente = (cliente) => ({ nome: cliente.name.trim(), cpf: cliente.cpf.replace(/\D/g, ''), telefone: cliente.phone, nascimento: cliente.birthdate || null, endereco: cliente.address || '' });
const converterVendedora = (vendedora) => ({ nome: vendedora.name.trim(), telefone: vendedora.phone });
const converterPedido = (pedido) => ({ codigo: pedido.code, cliente_id: pedido.clientId, vendedora_id: pedido.sellerId, tipo: pedido.type, dimensoes: pedido.dimensions, data_solicitacao: pedido.requestDate, data_entrega: pedido.deliveryDate, status: pedido.status, observacoes: pedido.notes || '' });
async function requisicaoApi(url, opcoes = {}) {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('ohana:requisicao-iniciada'));
  try {
    const resposta = await fetch(url, { ...opcoes, headers: { 'Content-Type': 'application/json', ...opcoes.headers } });
    if (resposta.status === 401 && typeof window !== 'undefined') window.dispatchEvent(new Event('ohana:deslogado'));
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível concluir a operação.');
    return dados;
  } finally {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('ohana:requisicao-finalizada'));
  }
}

// ============================================================================
// COMPONENTE DE MODAL RESPONSIVO (SEM CORTES NO TOPO E NO RODAPÉ)
// ============================================================================

function ResponsiveModal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'max-w-lg',
  headerVariant = 'light'
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDarkHeader = headerVariant === 'dark';

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={`relative w-full ${maxWidth} bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200/80 flex flex-col max-h-[92dvh] sm:max-h-[88dvh] overflow-hidden`}
        >
          {/* Indicador visual de bottom-sheet no mobile */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 bg-inherit">
            <span
              className={`w-10 h-1 rounded-full ${
                isDarkHeader ? 'bg-slate-600' : 'bg-slate-300'
              }`}
            />
          </div>

          {/* Cabeçalho fixo */}
          <div
            className={`shrink-0 px-5 sm:px-6 py-4 flex items-start justify-between gap-3 border-b ${
              isDarkHeader
                ? 'bg-slate-900 text-white border-slate-800'
                : 'bg-slate-50/80 text-slate-900 border-slate-100'
            }`}
          >
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold leading-snug truncate">
                {title}
              </h3>
              {subtitle && (
                <p
                  className={`text-xs mt-0.5 ${
                    isDarkHeader ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              className={`p-2 rounded-xl transition shrink-0 ${
                isDarkHeader
                  ? 'text-slate-300 hover:text-white hover:bg-white/10'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Corpo com rolagem interna suave */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
            {children}
          </div>

          {/* Rodapé fixo */}
          {footer && (
            <div className="shrink-0 px-5 sm:px-6 py-4 bg-slate-50/90 border-t border-slate-100 flex items-center justify-end gap-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// APLICAÇÃO PRINCIPAL — OHANA PRATAS
// ============================================================================

export default function App() {
  // Navegação e layout
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [erroConexao, setErroConexao] = useState('');
  const [requisicoesAtivas, setRequisicoesAtivas] = useState(0);

  // Dados principais
  const [clients, setClients] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeUserId, setActiveUserId] = useState('');
  const [usuarioAutenticado, setUsuarioAutenticado] = useState(null);

  // Filtros
  const [orderSearch, setOrderSearch] = useState('');
  const [orderTypeFilter, setOrderTypeFilter] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [orderSellerFilter, setOrderSellerFilter] = useState('');
  const [clientSearch, setClientSearch] = useState('');

  // Controle de Modais
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [sellerModalOpen, setSellerModalOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [receiptOrderId, setReceiptOrderId] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [returnToOrderAfterClient, setReturnToOrderAfterClient] = useState(false);

  // Estados de senha e login
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');

  // Formulário de Pedido
  const [orderForm, setOrderForm] = useState({
    id: '',
    code: '',
    clientId: '',
    sellerId: '',
    type: 'Prata',
    dimensions: '',
    requestDate: '',
    deliveryDate: '',
    status: 'Solicitado',
    notes: ''
  });

  // Formulário de Cliente
  const [clientForm, setClientForm] = useState({
    id: '',
    name: '',
    cpf: '',
    phone: '',
    birthdate: '',
    address: ''
  });

  // Formulário de Vendedora
  const [sellerForm, setSellerForm] = useState({
    id: '',
    name: '',
    phone: ''
  });

  // Formulário de Usuário
  const [userForm, setUserForm] = useState({
    id: '',
    name: '',
    email: '',
    password: '',
    role: 'Vendedora',
    sellerId: '',
    active: true,
    permissions: getPresetPermissions('Vendedora')
  });

  // Toast de feedback
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const carregarDados = async (usuario) => {
    const permitidoNoUsuario = (modulo) => Boolean(usuario?.permissions?.[modulo]?.view);
    const [clientesApi, vendedorasApi, pedidosApi, usuariosApi] = await Promise.all([
      (permitidoNoUsuario('clients') || permitidoNoUsuario('orders')) ? requisicaoApi('/api/clientes') : [],
      (permitidoNoUsuario('sellers') || permitidoNoUsuario('orders')) ? requisicaoApi('/api/vendedoras') : [],
      permitidoNoUsuario('orders') ? requisicaoApi('/api/pedidos') : [],
      permitidoNoUsuario('users') ? requisicaoApi('/api/usuarios') : []
    ]);
    setClients(clientesApi.map(mapearCliente));
    setSellers(vendedorasApi.map(mapearVendedora));
    setOrders(pedidosApi.map(mapearPedido));
    setUsers(usuariosApi.map(mapearUsuario));
    setHydrated(true);
  };

  useEffect(() => {
    let ativo = true;
    fetch('/api/auth/me').then(async (resposta) => {
      if (!ativo) return;
      if (!resposta.ok) {
        if (resposta.status >= 500) { const dados = await resposta.json().catch(() => ({})); setErroConexao(dados.erro || 'Não foi possível validar a sessão com o servidor.'); }
        setAuthReady(true); setHydrated(true); return;
      }
      const { usuario } = await resposta.json();
      const usuarioAtivo = mapearUsuario(usuario);
      if (!ativo) return;
      setUsuarioAutenticado(usuarioAtivo);
      setActiveUserId(usuarioAtivo.id);
      await carregarDados(usuarioAtivo);
      if (ativo) { setAuthReady(true); setLoginModalOpen(false); }
    }).catch(() => {
      if (ativo) { setAuthReady(true); setHydrated(true); setErroConexao('Não foi possível conectar ao servidor. Verifique as variáveis do Supabase.'); }
    });
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    const iniciou = () => setRequisicoesAtivas((quantidade) => quantidade + 1);
    const finalizou = () => setRequisicoesAtivas((quantidade) => Math.max(0, quantidade - 1));
    window.addEventListener('ohana:requisicao-iniciada', iniciou);
    window.addEventListener('ohana:requisicao-finalizada', finalizou);
    return () => {
      window.removeEventListener('ohana:requisicao-iniciada', iniciou);
      window.removeEventListener('ohana:requisicao-finalizada', finalizou);
    };
  }, []);

  useEffect(() => {
    const encerrarPorExpiracao = () => {
      setUsuarioAutenticado(null);
      setActiveUserId(''); setClients([]); setSellers([]); setOrders([]); setUsers([]);
      setLoginError('Sua sessão expirou. Entre novamente.'); setLoginModalOpen(false);
    };
    window.addEventListener('ohana:deslogado', encerrarPorExpiracao);
    return () => window.removeEventListener('ohana:deslogado', encerrarPorExpiracao);
  }, []);

  // Mapas auxiliares
  const clientsById = useMemo(() => {
    const map = {};
    clients.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [clients]);

  const sellersById = useMemo(() => {
    const map = {};
    sellers.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [sellers]);

  // Usuário ativo e vendedora pré-selecionada vinculada
  const activeUser = usuarioAutenticado;

  // Verificador central de permissões do usuário ativo
  const hasPermission = (moduleKey, actionKey) => {
    if (!activeUser || activeUser.active === false) return false;
    return Boolean(activeUser.permissions?.[moduleKey]?.[actionKey]);
  };

  const defaultSellerId = useMemo(() => {
    if (activeUser?.sellerId && sellersById[activeUser.sellerId]) {
      return activeUser.sellerId;
    }
    return sellers[0]?.id || '';
  }, [activeUser, sellersById, sellers]);

  // Estatísticas do Dashboard
  const stats = useMemo(() => {
    const openOrders = orders.filter((o) => o.status !== 'Entregue');
    const overdueCount = openOrders.filter((o) => isOrderOverdue(o)).length;
    const upcomingCount = openOrders.filter((o) => {
      const diff = getDaysDiffFromToday(o.deliveryDate);
      return diff !== null && diff >= 0 && diff <= 7;
    }).length;
    const silverCount = orders.filter((o) => o.type === 'Prata').length;
    const goldCount = orders.filter((o) => o.type === 'Ouro').length;

    const upcomingAgenda = [...openOrders]
      .sort((a, b) => (a.deliveryDate || '').localeCompare(b.deliveryDate || ''))
      .slice(0, 6);

    return {
      openCount: openOrders.length,
      overdueCount,
      upcomingCount,
      silverCount,
      goldCount,
      upcomingAgenda
    };
  }, [orders]);

  // Listas filtradas
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const client = clientsById[order.clientId];
      const seller = sellersById[order.sellerId];

      const matchesSearch =
        !q ||
        order.code.toLowerCase().includes(q) ||
        (order.dimensions || '').toLowerCase().includes(q) ||
        (client?.name || '').toLowerCase().includes(q) ||
        (client?.cpf || '').toLowerCase().includes(q) ||
        (seller?.name || '').toLowerCase().includes(q);

      const matchesType = !orderTypeFilter || order.type === orderTypeFilter;
      const matchesStatus = !orderStatusFilter || order.status === orderStatusFilter;
      const matchesSeller = !orderSellerFilter || order.sellerId === orderSellerFilter;

      return matchesSearch && matchesType && matchesStatus && matchesSeller;
    });
  }, [
    orders,
    orderSearch,
    orderTypeFilter,
    orderStatusFilter,
    orderSellerFilter,
    clientsById,
    sellersById
  ]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.cpf.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

  const activeReceiptOrder = useMemo(
    () => orders.find((o) => o.id === receiptOrderId) || null,
    [orders, receiptOrderId]
  );

  // ============================================================================
  // AÇÕES DE SOLICITAÇÕES (PEDIDOS)
  // ============================================================================

  const openOrderModal = (order = null) => {
    if (order && !hasPermission('orders', 'edit')) {
      showToast('Você não tem permissão para editar solicitações.', 'error');
      return;
    }
    if (!order && !hasPermission('orders', 'create')) {
      showToast('Você não tem permissão para incluir novas solicitações.', 'error');
      return;
    }

    if (order) {
      setOrderForm({ ...order });
    } else {
      setOrderForm({
        id: '',
        code: '',
        clientId: clients[0]?.id || '',
        sellerId: defaultSellerId,
        type: 'Prata',
        dimensions: '',
        requestDate: getTodayISO(),
        deliveryDate: addDaysISO(10),
        status: 'Solicitado',
        notes: ''
      });
    }
    setOrderModalOpen(true);
  };

  const handleSaveOrder = (e) => {
    e.preventDefault();
    if (orderForm.id && !hasPermission('orders', 'edit')) {
      showToast('Sem permissão para editar solicitações.', 'error');
      return;
    }
    if (!orderForm.id && !hasPermission('orders', 'create')) {
      showToast('Sem permissão para incluir solicitações.', 'error');
      return;
    }
    if (!orderForm.clientId) {
      showToast('Selecione ou cadastre um cliente primeiro.', 'error');
      return;
    }
    if (!orderForm.sellerId) {
      showToast('Selecione ou cadastre uma vendedora responsável.', 'error');
      return;
    }

    (async () => {
      try {
        const dados = converterPedido(orderForm);
        await requisicaoApi(orderForm.id ? `/api/pedidos` : '/api/pedidos', { method: orderForm.id ? 'PATCH' : 'POST', body: JSON.stringify(orderForm.id ? { id: orderForm.id, ...dados } : dados) });
        await carregarDados(activeUser);
        showToast(orderForm.id ? 'Solicitação atualizada com sucesso!' : 'Nova solicitação registrada!');
        setOrderModalOpen(false);
      } catch (erro) { showToast(erro.message, 'error'); }
    })();
  };

  const handleQuickStatusChange = (orderId, newStatus) => {
    if (!hasPermission('orders', 'changeStatus')) {
      showToast('Você não tem permissão para alterar o status do pedido.', 'error');
      return;
    }
    requisicaoApi('/api/pedidos', { method: 'PATCH', body: JSON.stringify({ id: orderId, status: newStatus }) })
      .then(() => carregarDados(activeUser)).then(() => showToast(`Status alterado para "${newStatus}".`))
      .catch((erro) => showToast(erro.message, 'error'));
  };

  const confirmDeleteOrder = (order) => {
    if (!hasPermission('orders', 'delete')) {
      showToast('Você não tem permissão para excluir solicitações.', 'error');
      return;
    }
    setConfirmDialog({
      title: 'Excluir solicitação',
      message: `Deseja realmente excluir o pedido ${order.code}? Ele será ocultado das telas, mas ficará salvo no banco de dados.`,
      onConfirm: async () => {
        try {
          await requisicaoApi(`/api/pedidos?id=${encodeURIComponent(order.id)}`, { method: 'DELETE' });
          await carregarDados(activeUser);
          if (receiptOrderId === order.id) setReceiptOrderId(null);
          showToast('Solicitação excluída.');
        } catch (erro) { showToast(erro.message, 'error'); }
        setConfirmDialog(null);
      }
    });
  };

  // ============================================================================
  // AÇÕES DE CLIENTES
  // ============================================================================

  const openClientModal = (client = null, fromOrder = false) => {
    if (client && !hasPermission('clients', 'edit')) {
      showToast('Você não tem permissão para editar clientes.', 'error');
      return;
    }
    if (!client && !hasPermission('clients', 'create')) {
      showToast('Você não tem permissão para cadastrar clientes.', 'error');
      return;
    }

    setReturnToOrderAfterClient(fromOrder);
    if (fromOrder) setOrderModalOpen(false);

    if (client) {
      setClientForm({ ...client });
    } else {
      setClientForm({
        id: '',
        name: '',
        cpf: '',
        phone: '',
        birthdate: '',
        address: ''
      });
    }
    setClientModalOpen(true);
  };

  const handleCloseClientModal = () => {
    setClientModalOpen(false);
    if (returnToOrderAfterClient) {
      setReturnToOrderAfterClient(false);
      setOrderModalOpen(true);
    }
  };

  const handleSaveClient = (e) => {
    e.preventDefault();
    (async () => {
      try {
        const dados = converterCliente(clientForm);
        const retorno = await requisicaoApi('/api/clientes', { method: clientForm.id ? 'PATCH' : 'POST', body: JSON.stringify(clientForm.id ? { id: clientForm.id, ...dados } : dados) });
        await carregarDados(activeUser);
        const idCliente = clientForm.id || retorno?.[0]?.id;
        if (returnToOrderAfterClient && idCliente) setOrderForm((prev) => ({ ...prev, clientId: idCliente }));
        showToast(clientForm.id ? 'Dados do cliente atualizados!' : 'Cliente cadastrado com sucesso!');
        setClientModalOpen(false);
        if (returnToOrderAfterClient) { setReturnToOrderAfterClient(false); setOrderModalOpen(true); }
      } catch (erro) { showToast(erro.message, 'error'); }
    })();
  };

  const confirmDeleteClient = (client) => {
    if (!hasPermission('clients', 'delete')) {
      showToast('Você não tem permissão para excluir clientes.', 'error');
      return;
    }
    const linkedOrders = orders.filter((o) => o.clientId === client.id).length;
    if (linkedOrders > 0) {
      showToast(
        `Não é possível excluir: cliente possui ${linkedOrders} solicitação(ões) vinculada(s).`,
        'error'
      );
      return;
    }
    setConfirmDialog({
      title: 'Excluir cliente',
      message: `Deseja realmente excluir o cliente "${client.name}"?`,
      onConfirm: async () => {
        try { await requisicaoApi(`/api/clientes?id=${encodeURIComponent(client.id)}`, { method: 'DELETE' }); await carregarDados(activeUser); showToast('Cliente removido.'); }
        catch (erro) { showToast(erro.message, 'error'); }
        setConfirmDialog(null);
      }
    });
  };

  // ============================================================================
  // AÇÕES DE VENDEDORAS
  // ============================================================================

  const openSellerModal = (seller = null) => {
    if (seller && !hasPermission('sellers', 'edit')) {
      showToast('Você não tem permissão para editar vendedoras.', 'error');
      return;
    }
    if (!seller && !hasPermission('sellers', 'create')) {
      showToast('Você não tem permissão para cadastrar vendedoras.', 'error');
      return;
    }
    if (seller) {
      setSellerForm({ ...seller });
    } else {
      setSellerForm({ id: '', name: '', phone: '' });
    }
    setSellerModalOpen(true);
  };

  const handleSaveSeller = (e) => {
    e.preventDefault();
    (async () => {
      try {
        const dados = converterVendedora(sellerForm);
        await requisicaoApi('/api/vendedoras', { method: sellerForm.id ? 'PATCH' : 'POST', body: JSON.stringify(sellerForm.id ? { id: sellerForm.id, ...dados } : dados) });
        await carregarDados(activeUser); showToast(sellerForm.id ? 'Vendedora atualizada!' : 'Vendedora cadastrada!'); setSellerModalOpen(false);
      } catch (erro) { showToast(erro.message, 'error'); }
    })();
  };

  const confirmDeleteSeller = (seller) => {
    if (!hasPermission('sellers', 'delete')) {
      showToast('Você não tem permissão para excluir vendedoras.', 'error');
      return;
    }
    const linkedOrders = orders.filter((o) => o.sellerId === seller.id).length;
    if (linkedOrders > 0) {
      showToast(
        `Não é possível excluir: vendedora possui ${linkedOrders} pedido(s) vinculado(s).`,
        'error'
      );
      return;
    }
    setConfirmDialog({
      title: 'Excluir vendedora',
      message: `Deseja realmente excluir a vendedora "${seller.name}"?`,
      onConfirm: async () => {
        try { await requisicaoApi(`/api/vendedoras?id=${encodeURIComponent(seller.id)}`, { method: 'DELETE' }); await carregarDados(activeUser); showToast('Vendedora removida.'); }
        catch (erro) { showToast(erro.message, 'error'); }
        setConfirmDialog(null);
      }
    });
  };

  // ============================================================================
  // AÇÕES DE USUÁRIOS (SENHA, VÍNCULO DE VENDEDORA E PERMISSÕES)
  // ============================================================================

  const openUserModal = (user = null) => {
    if (user && !hasPermission('users', 'edit')) {
      showToast('Você não tem permissão para editar usuários.', 'error');
      return;
    }
    if (!user && !hasPermission('users', 'create')) {
      showToast('Você não tem permissão para cadastrar usuários.', 'error');
      return;
    }

    setShowUserPassword(false);
    if (user) {
      setUserForm({
        ...user,
        password: user.password || '',
        active: user.active !== false,
        permissions: clonePermissions(
          user.permissions || getPresetPermissions(user.role)
        )
      });
    } else {
      setUserForm({
        id: '',
        name: '',
        email: '',
        password: '',
        role: 'Vendedora',
        sellerId: '',
        active: true,
        permissions: getPresetPermissions('Vendedora')
      });
    }
    setUserModalOpen(true);
  };

  const handleUserRoleChange = (newRole) => {
    setUserForm((prev) => ({
      ...prev,
      role: newRole,
      permissions: ROLE_PRESETS[newRole]
        ? getPresetPermissions(newRole)
        : prev.permissions
    }));
  };

  const toggleUserPermission = (moduleKey, actionKey) => {
    if (!hasPermission('users', 'managePermissions')) return;
    setUserForm((prev) => {
      const nextPerms = clonePermissions(prev.permissions);
      const nextValue = !nextPerms[moduleKey][actionKey];
      nextPerms[moduleKey][actionKey] = nextValue;

      // Se ativou qualquer ação de um módulo, ativa "Visualizar" automaticamente
      if (nextValue && actionKey !== 'view' && 'view' in nextPerms[moduleKey]) {
        nextPerms[moduleKey].view = true;
      }
      // Se desativou "Visualizar", desativa todas as outras ações do mesmo módulo
      if (!nextValue && actionKey === 'view') {
        Object.keys(nextPerms[moduleKey]).forEach((k) => {
          nextPerms[moduleKey][k] = false;
        });
      }

      return { ...prev, permissions: nextPerms };
    });
  };

  const toggleAllModulePermissions = (moduleKey, value) => {
    if (!hasPermission('users', 'managePermissions')) return;
    setUserForm((prev) => {
      const nextPerms = clonePermissions(prev.permissions);
      Object.keys(nextPerms[moduleKey]).forEach((k) => {
        nextPerms[moduleKey][k] = value;
      });
      return { ...prev, permissions: nextPerms };
    });
  };

  const setAllUserPermissions = (value) => {
    if (!hasPermission('users', 'managePermissions')) return;
    setUserForm((prev) => ({
      ...prev,
      permissions: buildPermissionsMap(value)
    }));
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    const trimmedEmail = userForm.email.trim().toLowerCase();
    const duplicate = users.find(
      (u) =>
        u.email.trim().toLowerCase() === trimmedEmail && u.id !== userForm.id
    );
    if (duplicate) {
      showToast('Já existe um usuário cadastrado com este login/e-mail.', 'error');
      return;
    }

    if ((!userForm.id || userForm.password) && userForm.password.trim().length < 8) {
      showToast('A senha deve ter no mínimo 8 caracteres.', 'error');
      return;
    }
    (async () => {
      try {
        const dados = { nome: userForm.name.trim(), email: trimmedEmail, senha: userForm.password.trim(), perfil: userForm.role, vendedora_id: userForm.sellerId || null, ativo: userForm.active, permissoes: clonePermissions(userForm.permissions) };
        await requisicaoApi('/api/usuarios', { method: userForm.id ? 'PATCH' : 'POST', body: JSON.stringify(userForm.id ? { id: userForm.id, ...dados } : dados) });
        await carregarDados(activeUser);
        if (userForm.id === activeUser.id) {
          const sessao = await requisicaoApi('/api/auth/me'); setUsuarioAutenticado(mapearUsuario(sessao.usuario));
        }
        showToast(userForm.id ? 'Usuário e permissões atualizados com sucesso!' : 'Usuário cadastrado com sucesso!'); setUserModalOpen(false);
      } catch (erro) { showToast(erro.message, 'error'); }
    })();
  };

  const confirmDeleteUser = (user) => {
    if (!hasPermission('users', 'delete')) {
      showToast('Você não tem permissão para excluir usuários.', 'error');
      return;
    }
    if (users.length <= 1) {
      showToast('É necessário manter ao menos um usuário cadastrado.', 'error');
      return;
    }
    setConfirmDialog({
      title: 'Excluir usuário',
      message: `Deseja realmente excluir o usuário "${user.name}"?`,
      onConfirm: async () => {
        try { await requisicaoApi(`/api/usuarios?id=${encodeURIComponent(user.id)}`, { method: 'DELETE' }); await carregarDados(activeUser); showToast('Usuário removido.'); }
        catch (erro) { showToast(erro.message, 'error'); }
        setConfirmDialog(null);
      }
    });
  };

  const openLoginModal = (prefillEmail = '') => {
    setLoginForm({ email: prefillEmail, password: '' });
    setLoginError('');
    setShowLoginPassword(false);
    setLoginModalOpen(true);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    (async () => {
      try {
        const resultado = await requisicaoApi('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: loginForm.email.trim(), senha: loginForm.password }) });
        const usuario = mapearUsuario(resultado.usuario);
        await carregarDados(usuario);
        setUsuarioAutenticado(usuario); setActiveUserId(usuario.id); setLoginModalOpen(false); setLoginError(''); setErroConexao('');
        showToast(`Bem-vindo(a), ${usuario.name}!`);
      } catch (erro) { setLoginError(erro.message || 'Login/e-mail ou senha incorretos.'); }
    })();
  };

  const handleLogout = async () => {
    try { await requisicaoApi('/api/auth/logout', { method: 'POST' }); }
    finally {
      setUsuarioAutenticado(null); setActiveUserId(''); setClients([]); setSellers([]); setOrders([]); setUsers([]);
      setLoginModalOpen(false); setLoginError(''); setLoginForm({ email: '', password: '' });
    }
  };

  // ============================================================================
  // COMPROVANTE (WHATSAPP & IMPRESSÃO / PDF FIEL À TELA)
  // ============================================================================

  const handleCopyWhatsApp = async (order) => {
    if (!hasPermission('orders', 'copyWhatsApp')) {
      showToast(
        'Você não tem permissão para copiar o resumo para WhatsApp.',
        'error'
      );
      return;
    }
    const client = clientsById[order.clientId];
    const seller = sellersById[order.sellerId];
    const overdue = isOrderOverdue(order);

    const text = [
      `*OHANA PRATAS — Comprovante de Solicitação*`,
      `Pedido: *${order.code}*`,
      `Status: *${order.status}*${overdue ? ' (ATRASADO)' : ''}`,
      ``,
      `*Cliente:* ${client?.name || 'Não informado'}`,
      `CPF: ${client?.cpf || '—'}`,
      `Contato: ${client?.phone || '—'}`,
      ``,
      `*Detalhes da Aliança:*`,
      `• Material: *${order.type}*`,
      `• Dimensões / Aro: ${order.dimensions}`,
      `• Data de Solicitação: ${formatDateBR(order.requestDate)}`,
      `• Previsão de Entrega: *${formatDateBR(order.deliveryDate)}*`,
      `• Vendedora Responsável: ${seller?.name || '—'}`,
      order.notes ? `• Observações: ${order.notes}` : null
    ]
      .filter(Boolean)
      .join('\n');

    window.dispatchEvent(new Event('ohana:requisicao-iniciada'));
    try {
      await navigator.clipboard.writeText(text);
      showToast('Resumo copiado! Pronto para colar no WhatsApp.');
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'error');
    } finally {
      window.dispatchEvent(new Event('ohana:requisicao-finalizada'));
    }
  };

  const handlePrintReceipt = (order) => {
    if (!order) return;
    if (!hasPermission('orders', 'print')) {
      showToast('Você não tem permissão para imprimir ou salvar PDF.', 'error');
      return;
    }

    const client = clientsById[order.clientId];
    const seller = sellersById[order.sellerId];
    const overdue = isOrderOverdue(order);

    const statusBadgeStyles = {
      Solicitado: 'background:#f0f9ff;color:#0369a1;border:1px solid #bae6fd;',
      'Em Produção': 'background:#fffbeb;color:#b45309;border:1px solid #fde68a;',
      'Pronto para Retirada':
        'background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;',
      Entregue: 'background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;'
    };

    const materialBadgeStyle =
      order.type === 'Ouro'
        ? 'background:#fffbeb;color:#b45309;border:1px solid #fde68a;'
        : 'background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;';

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Comprovante ${escapeHtml(order.code)} - Ohana Pratas</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background: #f1f5f9;
      color: #0f172a;
      padding: 24px;
      display: flex;
      justify-content: center;
    }
    .card {
      width: 100%;
      max-width: 560px;
      background: #ffffff;
      border-radius: 18px;
      border: 1px solid #e2e8f0;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
    }
    .header {
      background: #0f172a;
      color: #ffffff;
      padding: 20px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .header h1 { font-size: 18px; font-weight: 700; }
    .header p { font-size: 12px; color: #94a3b8; margin-top: 2px; }
    .body { padding: 24px; }
    .row-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 18px;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
    }
    .badge-overdue {
      background: #fef2f2;
      color: #dc2626;
      border: 1px solid #fecaca;
    }
    .section {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 16px;
      margin-bottom: 14px;
    }
    .section-title {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 10px;
    }
    .client-name { font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 8px; }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      font-size: 12px;
      color: #475569;
    }
    .info-full { grid-column: 1 / -1; }
    .label { font-size: 11px; color: #64748b; display: block; margin-bottom: 2px; }
    .value { font-size: 13px; font-weight: 600; color: #0f172a; }
    .value-overdue { color: #dc2626; }
    .notes-box {
      margin-top: 10px;
      padding: 10px 12px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      font-size: 12px;
      color: #334155;
      line-height: 1.5;
    }
    .footer-sign {
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px dashed #cbd5e1;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      text-align: center;
      font-size: 11px;
      color: #64748b;
    }
    .sign-line {
      border-top: 1px solid #94a3b8;
      margin-top: 28px;
      padding-top: 6px;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .card { box-shadow: none; border: 1px solid #cbd5e1; }
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <h1>Comprovante • ${escapeHtml(order.code)}</h1>
        <p>Ohana Pratas — Atelier de Alianças</p>
      </div>
      <div style="font-size:11px;color:#cbd5e1;text-align:right;">
        Emitido em<br/><strong style="color:#fff;">${escapeHtml(formatDateBR(getTodayISO()))}</strong>
      </div>
    </div>

    <div class="body">
      <div class="row-badges">
        <span class="badge" style="${materialBadgeStyle}">Aliança de ${escapeHtml(order.type)}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${overdue ? `<span class="badge badge-overdue">Prazo Atrasado</span>` : ''}
          <span class="badge" style="${statusBadgeStyles[order.status] || statusBadgeStyles.Solicitado}">${escapeHtml(order.status)}</span>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Dados do Cliente</div>
        <div class="client-name">${escapeHtml(client?.name || 'Cliente não encontrado')}</div>
        <div class="info-grid">
          <div><span class="label">CPF</span><span class="value">${escapeHtml(client?.cpf || '—')}</span></div>
          <div><span class="label">Contato / WhatsApp</span><span class="value">${escapeHtml(client?.phone || '—')}</span></div>
          <div><span class="label">Data de Nascimento</span><span class="value">${escapeHtml(formatDateBR(client?.birthdate))}</span></div>
          <div><span class="label">Vendedora Responsável</span><span class="value">${escapeHtml(seller?.name || '—')}</span></div>
          <div class="info-full"><span class="label">Endereço</span><span class="value">${escapeHtml(client?.address || '—')}</span></div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Especificações da Solicitação</div>
        <div class="info-grid">
          <div class="info-full"><span class="label">Dimensões / Numeração (Aro)</span><span class="value">${escapeHtml(order.dimensions)}</span></div>
          <div><span class="label">Data de Solicitação</span><span class="value">${escapeHtml(formatDateBR(order.requestDate))}</span></div>
          <div>
            <span class="label">Previsão de Entrega</span>
            <span class="value ${overdue ? 'value-overdue' : ''}">${escapeHtml(formatDateBR(order.deliveryDate))}${overdue ? ' (Atrasado)' : ''}</span>
          </div>
        </div>
        ${
          order.notes
            ? `<div class="notes-box"><strong style="display:block;font-size:10px;text-transform:uppercase;color:#64748b;margin-bottom:4px;">Observações / Gravação</strong>${escapeHtml(order.notes)}</div>`
            : ''
        }
      </div>

      <div class="footer-sign">
        <div class="sign-line">Assinatura do Cliente</div>
        <div class="sign-line">Ohana Pratas (${escapeHtml(seller?.name || 'Responsável')})</div>
      </div>
    </div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 250);
    };
  </script>
</body>
</html>`;

    const printWindow = window.open('', '_blank', 'width=720,height=900');
    if (!printWindow) {
      showToast('Permita pop-ups no navegador para imprimir ou salvar em PDF.', 'error');
      return;
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // ============================================================================
  // ITENS DE NAVEGAÇÃO FILTRADOS PELAS PERMISSÕES DO USUÁRIO ATIVO
  // ============================================================================

  const allNavItems = [
    { id: 'dashboard', label: 'Visão Geral', shortLabel: 'Início', icon: LayoutDashboard },
    { id: 'orders', label: 'Solicitações', shortLabel: 'Pedidos', icon: Sparkles, badge: stats.openCount },
    { id: 'clients', label: 'Clientes', shortLabel: 'Clientes', icon: Users },
    { id: 'sellers', label: 'Vendedoras', shortLabel: 'Equipe', icon: BadgeCheck },
    { id: 'users', label: 'Usuários', shortLabel: 'Usuários', icon: UserCog }
  ];

  const navItems = allNavItems.filter((item) => hasPermission(item.id, 'view'));

  useEffect(() => {
    if (!hydrated || !activeUser) return;
    const allowedIds = ['dashboard', 'orders', 'clients', 'sellers', 'users']
      .filter((id) => Boolean(activeUser.permissions?.[id]?.view));

    if (allowedIds.length > 0 && !allowedIds.includes(activeTab)) {
      const temporizador = window.setTimeout(() => setActiveTab(allowedIds[0]), 0);
      return () => window.clearTimeout(temporizador);
    }
  }, [activeUser, activeTab, hydrated]);

  if (!authReady || !activeUser) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-10">
        <section className="w-full max-w-md rounded-3xl bg-white p-7 sm:p-9 shadow-2xl">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white"><Gem className="h-7 w-7" /></div>
          <h1 className="text-center text-2xl font-bold text-slate-900">Ohana Pratas</h1>
          <p className="mt-1 text-center text-sm text-slate-500">Entre para acessar o sistema de alianças</p>
          {!authReady ? (
            <div className="mt-8 text-center text-sm text-slate-500">Verificando sua sessão...</div>
          ) : (
            <form className="mt-7 space-y-4" onSubmit={handleLoginSubmit}>
              {(loginError || erroConexao) && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{loginError || erroConexao}</div>}
              <label className="block text-sm font-medium text-slate-700">Login ou e-mail
                <input autoComplete="username" required value={loginForm.email} onChange={(e) => setLoginForm((anterior) => ({ ...anterior, email: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-900/10" placeholder="administrador" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Senha
                <input type="password" autoComplete="current-password" required value={loginForm.password} onChange={(e) => setLoginForm((anterior) => ({ ...anterior, password: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-900/10" placeholder="Sua senha" />
              </label>
              <button type="submit" disabled={requisicoesAtivas > 0} className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-70">
                {requisicoesAtivas > 0 && <LoaderCircle className="h-4 w-4 animate-spin" />}{requisicoesAtivas > 0 ? 'Entrando...' : 'Entrar'}
              </button>
              <p className="text-center text-xs text-slate-400">Acesso protegido por sessão e permissões de usuário.</p>
            </form>
          )}
        </section>
      </main>
    );
  }

  // ============================================================================
  // RENDERIZAÇÃO PRINCIPAL
  // ============================================================================

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans antialiased overflow-x-hidden selection:bg-slate-900 selection:text-white">
      <div className="min-h-screen flex flex-col lg:flex-row">
        {/* ====================================================================
            SIDEBAR DESKTOP RETRÁTIL
            ==================================================================== */}
        <aside
          className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-300 border-r border-slate-800 z-30 transition-all duration-300 ${
            sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
          }`}
        >
          {/* Marca + Botão Recolher/Expandir */}
          <div
            className={`flex items-center h-20 border-b border-slate-800/80 transition-all ${
              sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-5'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 flex items-center justify-center shadow-lg text-slate-900 shrink-0">
                <Gem className="w-5 h-5" />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <h1 className="font-serif text-lg font-bold text-white tracking-wide leading-tight truncate">
                    Ohana Pratas
                  </h1>
                  <p className="text-[10px] uppercase tracking-widest text-slate-400 truncate">
                    Atelier de Alianças
                  </p>
                </div>
              )}
            </div>

            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                title="Recolher menu"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {sidebarCollapsed && (
            <div className="px-2 pt-3 flex justify-center">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                title="Expandir menu"
                className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Links de Navegação */}
          <nav className={`flex-1 py-5 space-y-1.5 overflow-y-auto ${sidebarCollapsed ? 'px-2.5' : 'px-4'}`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center rounded-xl text-sm font-medium transition-all ${
                    sidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'
                  } ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && (
                    <>
                      <span className="truncate">{item.label}</span>
                      {typeof item.badge === 'number' && (
                        <span
                          className={`ml-auto text-xs px-2 py-0.5 rounded-full font-semibold ${
                            active
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Usuário Ativo + Trocar Usuário + Botão Nova Solicitação */}
          <div className={`border-t border-slate-800/80 space-y-2.5 ${sidebarCollapsed ? 'p-2.5' : 'p-4'}`}>
            {activeUser && !sidebarCollapsed && (
              <div className="px-3 py-2.5 rounded-xl bg-slate-800/70 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-slate-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {activeUser.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {activeUser.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {activeUser.role}
                    {sellersById[activeUser.sellerId]?.name
                      ? ` • ${sellersById[activeUser.sellerId].name.split(' ')[0]}`
                      : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={requisicoesAtivas > 0}
                  title="Sair da conta"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition shrink-0"
                >
                {requisicoesAtivas > 0 ? <LoaderCircle className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}

            {activeUser && sidebarCollapsed && (
              <button
                type="button"
                onClick={handleLogout}
                disabled={requisicoesAtivas > 0}
                title={`Sair da conta de ${activeUser.name}`}
                className="w-full p-2.5 rounded-xl bg-slate-800/70 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                {requisicoesAtivas > 0 ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
              </button>
            )}

            {hasPermission('orders', 'create') && (
              <button
                type="button"
                onClick={() => openOrderModal()}
                title={sidebarCollapsed ? 'Nova Solicitação' : undefined}
                className={`w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm rounded-xl shadow-sm transition active:scale-[0.98] ${
                  sidebarCollapsed ? 'p-3' : 'py-3 px-4'
                }`}
              >
                <Plus className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>Nova Solicitação</span>}
              </button>
            )}
          </div>
        </aside>

        {/* ====================================================================
            HEADER MOBILE & TABLET
            ==================================================================== */}
        <header className="lg:hidden sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md text-white px-4 h-16 flex items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-100 to-slate-400 flex items-center justify-center text-slate-900 shrink-0">
              <Gem className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-serif font-bold text-base tracking-wide block leading-tight truncate">
                Ohana Pratas
              </span>
              <span className="text-[10px] text-slate-400 block truncate">
                {activeUser
                  ? `${activeUser.name} (${activeUser.role})`
                  : 'Gestão de Alianças'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              disabled={requisicoesAtivas > 0}
              title="Sair da conta"
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition"
            >
              {requisicoesAtivas > 0 ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
            </button>
            {hasPermission('orders', 'create') && (
              <button
                type="button"
                onClick={() => openOrderModal()}
                className="flex items-center gap-1.5 bg-white text-slate-900 text-xs font-semibold px-3 py-2 rounded-xl shadow-sm active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova</span>
              </button>
            )}
          </div>
        </header>

        {/* ====================================================================
            CONTEÚDO PRINCIPAL
            ==================================================================== */}
        <main
          className={`flex-1 pb-24 lg:pb-10 transition-all duration-300 ${
            sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
            {/* Fallback caso o usuário não tenha permissão em nenhum módulo */}
            {navItems.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-md mx-auto mt-10 shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Sem módulos liberados
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    O usuário atual não possui permissão de visualização em nenhuma tela. Entre com outro usuário ou solicite acesso ao administrador.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openLoginModal()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition"
                >
                  <LogIn className="w-4 h-4" />
                  Trocar Usuário
                </button>
              </div>
            )}

            {/* ==============================================================
                ABA 1: VISÃO GERAL (DASHBOARD)
                ============================================================== */}
            {activeTab === 'dashboard' && hasPermission('dashboard', 'view') && (
              <div className="space-y-6">
                {/* Cabeçalho */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      Visão Geral
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Controle digital das solicitações de alianças em ouro e prata.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {hasPermission('clients', 'create') && (
                      <button
                        type="button"
                        onClick={() => openClientModal()}
                        className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition shadow-sm"
                      >
                        <UserPlus className="w-4 h-4 shrink-0" />
                        <span>Novo Cliente</span>
                      </button>
                    )}
                    {hasPermission('orders', 'create') && (
                      <button
                        type="button"
                        onClick={() => openOrderModal()}
                        className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium transition shadow-sm"
                      >
                        <Plus className="w-4 h-4 shrink-0" />
                        <span>Nova Solicitação</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Cards KPIs */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Em Aberto
                      </span>
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-baseline gap-x-2">
                      <span className="text-2xl sm:text-3xl font-bold text-slate-900">
                        {stats.openCount}
                      </span>
                      {stats.overdueCount > 0 ? (
                        <span className="text-[11px] font-semibold text-rose-600">
                          ({stats.overdueCount} atrasado{stats.overdueCount > 1 ? 's' : ''})
                        </span>
                      ) : (
                        <span className="text-[11px] sm:text-xs text-slate-500">
                          aguardando
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Próx. Entregas
                      </span>
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <CalendarClock className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-baseline gap-x-2">
                      <span className="text-2xl sm:text-3xl font-bold text-slate-900">
                        {stats.upcomingCount}
                      </span>
                      <span className="text-[11px] sm:text-xs text-slate-500">
                        em 7 dias
                      </span>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Prata vs Ouro
                      </span>
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <Gem className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">
                        <span className="w-2 h-2 rounded-full bg-slate-400" />
                        Prata: {stats.silverCount}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        Ouro: {stats.goldCount}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Clientes
                      </span>
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-baseline gap-x-2">
                      <span className="text-2xl sm:text-3xl font-bold text-slate-900">
                        {clients.length}
                      </span>
                      <span className="text-[11px] sm:text-xs text-slate-500">
                        cadastrados
                      </span>
                    </div>
                  </div>
                </div>

                {/* Grade Inferior */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Solicitações Recentes */}
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                      <h3 className="font-semibold text-slate-900">
                        Solicitações Recentes
                      </h3>
                      {hasPermission('orders', 'view') && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('orders')}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                        >
                          Ver todas <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-slate-100">
                      {orders.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-400">
                          Nenhuma solicitação registrada ainda.
                        </div>
                      ) : (
                        orders.slice(0, 5).map((order) => {
                          const client = clientsById[order.clientId];
                          const overdue = isOrderOverdue(order);
                          return (
                            <div
                              key={order.id}
                              onClick={() => setReceiptOrderId(order.id)}
                              className={`px-5 sm:px-6 py-4 flex items-center justify-between gap-3 cursor-pointer transition ${
                                overdue
                                  ? 'bg-rose-50/70 hover:bg-rose-50'
                                  : 'hover:bg-slate-50/80'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-bold text-slate-500">
                                    {order.code}
                                  </span>
                                  <span className="font-semibold text-sm text-slate-900 truncate">
                                    {client?.name || 'Cliente removido'}
                                  </span>
                                  {overdue && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                                      <AlertTriangle className="w-3 h-3" />
                                      Atrasado
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5 truncate">
                                  {order.type} • {order.dimensions}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <span
                                  className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                                    STATUS_STYLES[order.status] ||
                                    STATUS_STYLES.Solicitado
                                  }`}
                                >
                                  {order.status}
                                </span>
                                <div
                                  className={`text-[11px] mt-1 ${
                                    overdue
                                      ? 'text-rose-600 font-semibold'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  Prev: {formatDateBR(order.deliveryDate)}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Agenda de Entregas */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                      <h3 className="font-semibold text-slate-900">
                        Agenda de Entregas
                      </h3>
                      <Calendar className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="p-4 space-y-3">
                      {stats.upcomingAgenda.length === 0 ? (
                        <p className="text-sm text-slate-400 text-center py-6">
                          Nenhuma entrega pendente.
                        </p>
                      ) : (
                        stats.upcomingAgenda.map((order) => {
                          const client = clientsById[order.clientId];
                          const overdue = isOrderOverdue(order);
                          return (
                            <button
                              key={order.id}
                              type="button"
                              onClick={() => setReceiptOrderId(order.id)}
                              className={`w-full text-left p-3.5 rounded-xl border transition ${
                                overdue
                                  ? 'bg-rose-50 border-rose-200 hover:bg-rose-100/70'
                                  : 'bg-slate-50/70 border-slate-200/70 hover:bg-slate-100/70'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900 truncate">
                                  {client?.name || 'Cliente'}
                                </span>
                                <span
                                  className={`text-[11px] font-semibold shrink-0 ${
                                    overdue ? 'text-rose-600' : 'text-slate-600'
                                  }`}
                                >
                                  {formatDateBR(order.deliveryDate)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 mt-1">
                                <span className="text-[11px] text-slate-500 truncate">
                                  {order.code} • {order.type}
                                </span>
                                {overdue && (
                                  <span className="text-[10px] font-bold uppercase text-rose-600">
                                    Atrasado
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                ABA 2: SOLICITAÇÕES DE ALIANÇAS
                ============================================================== */}
            {activeTab === 'orders' && hasPermission('orders', 'view') && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      Solicitações de Alianças
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Gerencie pedidos, numerações, prazos e vendedoras responsáveis.
                    </p>
                  </div>
                  {hasPermission('orders', 'create') && (
                    <button
                      type="button"
                      onClick={() => openOrderModal()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition shadow-sm"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Nova Solicitação</span>
                    </button>
                  )}
                </div>

                {/* Filtros */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Buscar por pedido, cliente, CPF ou aro..."
                        className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen((v) => !v)}
                      className="md:hidden inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50"
                    >
                      <Filter className="w-4 h-4" />
                      Filtros
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          mobileFiltersOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    className={`${
                      mobileFiltersOpen ? 'grid' : 'hidden md:grid'
                    } grid-cols-1 sm:grid-cols-3 gap-3`}
                  >
                    <select
                      value={orderTypeFilter}
                      onChange={(e) => setOrderTypeFilter(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    >
                      <option value="">Todos os materiais</option>
                      <option value="Prata">Prata</option>
                      <option value="Ouro">Ouro</option>
                    </select>

                    <select
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    >
                      <option value="">Todos os status</option>
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <select
                      value={orderSellerFilter}
                      onChange={(e) => setOrderSellerFilter(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    >
                      <option value="">Todas as vendedoras</option>
                      {sellers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Cards Mobile */}
                <div className="md:hidden space-y-3">
                  {filteredOrders.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-400">
                      Nenhuma solicitação encontrada com esses filtros.
                    </div>
                  ) : (
                    filteredOrders.map((order) => {
                      const client = clientsById[order.clientId];
                      const seller = sellersById[order.sellerId];
                      const overdue = isOrderOverdue(order);

                      return (
                        <div
                          key={order.id}
                          className={`rounded-2xl p-4 border shadow-sm space-y-3 ${
                            overdue
                              ? 'bg-rose-50/90 border-rose-300'
                              : 'bg-white border-slate-200/80'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-slate-500">
                                  {order.code}
                                </span>
                                <span
                                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                                    order.type === 'Ouro'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {order.type}
                                </span>
                                {overdue && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                                    <AlertTriangle className="w-3 h-3" />
                                    Atrasado
                                  </span>
                                )}
                              </div>
                              <h3 className="font-bold text-slate-900 mt-1 truncate">
                                {client?.name || 'Cliente removido'}
                              </h3>
                              <p className="text-xs text-slate-500">
                                {order.dimensions}
                              </p>
                            </div>
                          </div>

                          <div
                            className={`grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl ${
                              overdue ? 'bg-rose-100/70' : 'bg-slate-50'
                            }`}
                          >
                            <div>
                              <span className="text-slate-400 block text-[10px]">
                                Solicitação
                              </span>
                              <span className="font-semibold text-slate-700">
                                {formatDateBR(order.requestDate)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px]">
                                Previsão Entrega
                              </span>
                              <span
                                className={`font-semibold ${
                                  overdue ? 'text-rose-700' : 'text-slate-700'
                                }`}
                              >
                                {formatDateBR(order.deliveryDate)}
                              </span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-slate-400 text-[10px]">
                                Vendedora:{' '}
                              </span>
                              <span className="font-semibold text-slate-700">
                                {seller?.name || '—'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            {hasPermission('orders', 'changeStatus') ? (
                              <div className="flex items-center gap-2">
                              <select
                                disabled={requisicoesAtivas > 0}
                                value={order.status}
                                onChange={(e) =>
                                  handleQuickStatusChange(order.id, e.target.value)
                                }
                                className={`text-xs font-semibold px-2.5 py-2 rounded-xl border focus:outline-none ${
                                  STATUS_STYLES[order.status] ||
                                  STATUS_STYLES.Solicitado
                                }`}
                              >
                                {STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                              {requisicoesAtivas > 0 && <LoaderCircle aria-label="Atualizando status" className="h-4 w-4 animate-spin text-slate-500" />}
                              </div>
                            ) : (
                              <span
                                className={`text-xs font-semibold px-2.5 py-1.5 rounded-xl border ${
                                  STATUS_STYLES[order.status] ||
                                  STATUS_STYLES.Solicitado
                                }`}
                              >
                                {order.status}
                              </span>
                            )}

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setReceiptOrderId(order.id)}
                                title="Ver comprovante"
                                className="p-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {hasPermission('orders', 'edit') && (
                                <button
                                  type="button"
                                  onClick={() => openOrderModal(order)}
                                  title="Editar"
                                  className="p-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              )}
                              {hasPermission('orders', 'delete') && (
                                <button
                                  type="button"
                                  onClick={() => confirmDeleteOrder(order)}
                                  title="Excluir"
                                  className="p-2.5 rounded-xl bg-rose-100 text-rose-600 hover:bg-rose-200 transition"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Tabela Desktop */}
                <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-3.5 px-5">Pedido / Cliente</th>
                          <th className="py-3.5 px-4">Aliança & Dimensões</th>
                          <th className="py-3.5 px-4">Datas</th>
                          <th className="py-3.5 px-4">Vendedora</th>
                          <th className="py-3.5 px-4">Status</th>
                          <th className="py-3.5 px-5 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredOrders.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-10 text-center text-slate-400"
                            >
                              Nenhuma solicitação encontrada.
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.map((order) => {
                            const client = clientsById[order.clientId];
                            const seller = sellersById[order.sellerId];
                            const overdue = isOrderOverdue(order);

                            return (
                              <tr
                                key={order.id}
                                className={`transition ${
                                  overdue
                                    ? 'bg-rose-50/85 hover:bg-rose-50'
                                    : 'hover:bg-slate-50/70'
                                }`}
                              >
                                <td className="py-4 px-5">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-500">
                                      {order.code}
                                    </span>
                                    {overdue && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                                        <AlertTriangle className="w-3 h-3" />
                                        Atrasado
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-semibold text-slate-900 mt-0.5">
                                    {client?.name || 'Cliente removido'}
                                  </div>
                                  <div className="text-xs text-slate-500">
                                    {client?.phone || '—'}
                                  </div>
                                </td>

                                <td className="py-4 px-4">
                                  <span
                                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                                      order.type === 'Ouro'
                                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                    }`}
                                  >
                                    {order.type}
                                  </span>
                                  <div className="text-xs text-slate-600 mt-1 max-w-xs">
                                    {order.dimensions}
                                  </div>
                                </td>

                                <td className="py-4 px-4 whitespace-nowrap text-xs">
                                  <div className="text-slate-500">
                                    Solic: {formatDateBR(order.requestDate)}
                                  </div>
                                  <div
                                    className={`mt-0.5 font-semibold ${
                                      overdue ? 'text-rose-700' : 'text-slate-800'
                                    }`}
                                  >
                                    Prev: {formatDateBR(order.deliveryDate)}
                                  </div>
                                </td>

                                <td className="py-4 px-4 text-xs font-medium text-slate-700">
                                  {seller?.name || '—'}
                                </td>

                                <td className="py-4 px-4">
                                  {hasPermission('orders', 'changeStatus') ? (
                                    <div className="flex items-center gap-2">
                                    <select
                                      disabled={requisicoesAtivas > 0}
                                      value={order.status}
                                      onChange={(e) =>
                                        handleQuickStatusChange(
                                          order.id,
                                          e.target.value
                                        )
                                      }
                                      className={`text-xs font-semibold px-2.5 py-1.5 rounded-xl border cursor-pointer focus:outline-none ${
                                        STATUS_STYLES[order.status] ||
                                        STATUS_STYLES.Solicitado
                                      }`}
                                    >
                                      {STATUS_OPTIONS.map((st) => (
                                        <option key={st} value={st}>
                                          {st}
                                        </option>
                                      ))}
                                    </select>
                                    {requisicoesAtivas > 0 && <LoaderCircle aria-label="Atualizando status" className="h-4 w-4 animate-spin text-slate-500" />}
                                    </div>
                                  ) : (
                                    <span
                                      className={`inline-block text-xs font-semibold px-2.5 py-1.5 rounded-xl border ${
                                        STATUS_STYLES[order.status] ||
                                        STATUS_STYLES.Solicitado
                                      }`}
                                    >
                                      {order.status}
                                    </span>
                                  )}
                                </td>

                                <td className="py-4 px-5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setReceiptOrderId(order.id)}
                                      title="Comprovante"
                                      className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                    {hasPermission('orders', 'edit') && (
                                      <button
                                        type="button"
                                        onClick={() => openOrderModal(order)}
                                        title="Editar"
                                        className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                                      >
                                        <Edit2 className="w-4 h-4" />
                                      </button>
                                    )}
                                    {hasPermission('orders', 'delete') && (
                                      <button
                                        type="button"
                                        onClick={() => confirmDeleteOrder(order)}
                                        title="Excluir"
                                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                ABA 3: CLIENTES
                ============================================================== */}
            {activeTab === 'clients' && hasPermission('clients', 'view') && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      Clientes
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Cadastro completo com CPF, contato, nascimento e endereço.
                    </p>
                  </div>
                  {hasPermission('clients', 'create') && (
                    <button
                      type="button"
                      onClick={() => openClientModal()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition shadow-sm"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Cadastrar Cliente</span>
                    </button>
                  )}
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                  <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Buscar por nome, CPF ou telefone..."
                      className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                  </div>
                </div>

                {filteredClients.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
                    Nenhum cliente encontrado.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredClients.map((client) => {
                      const clientOrdersCount = orders.filter(
                        (o) => o.clientId === client.id
                      ).length;

                      return (
                        <div
                          key={client.id}
                          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                  {client.name.slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <h3 className="font-bold text-slate-900 truncate">
                                    {client.name}
                                  </h3>
                                  <span className="text-xs text-slate-500">
                                    {clientOrdersCount} pedido
                                    {clientOrdersCount === 1 ? '' : 's'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {hasPermission('clients', 'edit') && (
                                  <button
                                    type="button"
                                    onClick={() => openClientModal(client)}
                                    className="p-2 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
                                    title="Editar cliente"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                )}
                                {hasPermission('clients', 'delete') && (
                                  <button
                                    type="button"
                                    onClick={() => confirmDeleteClient(client)}
                                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                                    title="Excluir cliente"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
                              <div className="flex items-center gap-2">
                                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>CPF: {client.cpf}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{client.phone}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Cake className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>Nasc: {formatDateBR(client.birthdate)}</span>
                              </div>
                              <div className="flex items-start gap-2">
                                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                <span className="leading-snug">{client.address}</span>
                              </div>
                            </div>
                          </div>

                          {hasPermission('orders', 'create') && (
                            <button
                              type="button"
                              onClick={() => {
                                setOrderForm({
                                  id: '',
                                  code: '',
                                  clientId: client.id,
                                  sellerId: defaultSellerId,
                                  type: 'Prata',
                                  dimensions: '',
                                  requestDate: getTodayISO(),
                                  deliveryDate: addDaysISO(10),
                                  status: 'Solicitado',
                                  notes: ''
                                });
                                setOrderModalOpen(true);
                              }}
                              className="w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Nova solicitação para este cliente
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==============================================================
                ABA 4: VENDEDORAS RESPONSÁVEIS
                ============================================================== */}
            {activeTab === 'sellers' && hasPermission('sellers', 'view') && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      Vendedoras Responsáveis
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Equipe cadastrada para acompanhar as solicitações de alianças.
                    </p>
                  </div>
                  {hasPermission('sellers', 'create') && (
                    <button
                      type="button"
                      onClick={() => openSellerModal()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition shadow-sm"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Cadastrar Vendedora</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sellers.map((seller) => {
                    const count = orders.filter(
                      (o) => o.sellerId === seller.id
                    ).length;
                    return (
                      <div
                        key={seller.id}
                        className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-800 font-bold text-sm flex items-center justify-center shrink-0">
                            {seller.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 truncate">
                              {seller.name}
                            </h3>
                            <p className="text-xs text-slate-500 truncate">
                              {seller.phone || 'Sem telefone'}
                            </p>
                            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {count} solicitação{count === 1 ? '' : 'ões'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {hasPermission('sellers', 'edit') && (
                            <button
                              type="button"
                              onClick={() => openSellerModal(seller)}
                              className="p-2 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
                              title="Editar"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          {hasPermission('sellers', 'delete') && (
                            <button
                              type="button"
                              onClick={() => confirmDeleteSeller(seller)}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              title="Excluir"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==============================================================
                ABA 5: USUÁRIOS, SENHAS E CONTROLE DE ACESSOS
                ============================================================== */}
            {activeTab === 'users' && hasPermission('users', 'view') && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      Usuários e Permissões
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Gerencie senhas, vínculo de vendedora e controle detalhado de acessos por tela.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openLoginModal()}
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition shadow-sm"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Trocar Usuário</span>
                    </button>
                    {hasPermission('users', 'create') && (
                      <button
                        type="button"
                        onClick={() => openUserModal()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition shadow-sm"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Cadastrar Usuário</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {users.map((user) => {
                    const isActive = activeUser?.id === user.id;
                    const linkedSeller = sellersById[user.sellerId];
                    const permCount = countEnabledPermissions(user.permissions);
                    const allowedModules = PERMISSION_MODULES.filter(
                      (m) => user.permissions?.[m.key]?.view
                    );
                    return (
                      <div
                        key={user.id}
                        className={`rounded-2xl p-5 border shadow-sm flex flex-col justify-between gap-4 transition ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                            : 'bg-white text-slate-800 border-slate-200/80 hover:shadow-md'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 ${
                                  isActive
                                    ? 'bg-white text-slate-900'
                                    : 'bg-slate-100 text-slate-800'
                                }`}
                              >
                                {user.name.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h3
                                    className={`font-bold truncate ${
                                      isActive ? 'text-white' : 'text-slate-900'
                                    }`}
                                  >
                                    {user.name}
                                  </h3>
                                  {isActive && (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-semibold">
                                      Logado
                                    </span>
                                  )}
                                  {user.active === false && (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-600 border border-rose-300 text-[10px] font-semibold">
                                      Inativo
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`text-xs truncate ${
                                    isActive ? 'text-slate-400' : 'text-slate-500'
                                  }`}
                                >
                                  {user.email}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {hasPermission('users', 'edit') && (
                                <button
                                  type="button"
                                  onClick={() => openUserModal(user)}
                                  className={`p-2 rounded-lg transition ${
                                    isActive
                                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                                      : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
                                  }`}
                                  title="Editar usuário e permissões"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              )}
                              {hasPermission('users', 'delete') && (
                                <button
                                  type="button"
                                  onClick={() => confirmDeleteUser(user)}
                                  className={`p-2 rounded-lg transition ${
                                    isActive
                                      ? 'text-slate-400 hover:text-rose-300 hover:bg-white/10'
                                      : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                  }`}
                                  title="Excluir usuário"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div
                            className={`rounded-xl p-3 text-xs space-y-1.5 ${
                              isActive
                                ? 'bg-white/10 text-slate-200'
                                : 'bg-slate-50 text-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-400">Perfil:</span>
                              <span className="font-semibold">
                                {user.role || 'Atendente'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-slate-400">
                                <Link2 className="w-3.5 h-3.5" /> Vendedora:
                              </span>
                              <span className="font-semibold truncate">
                                {linkedSeller ? linkedSeller.name : 'Não vinculada'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-slate-400">
                                <ShieldCheck className="w-3.5 h-3.5" /> Permissões:
                              </span>
                              <span className="font-semibold">
                                {permCount.enabled} de {permCount.total} ações
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {allowedModules.length === 0 ? (
                              <span className="text-[11px] text-rose-500 font-medium">
                                Nenhum módulo liberado
                              </span>
                            ) : (
                              allowedModules.map((mod) => (
                                <span
                                  key={mod.key}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                    isActive
                                      ? 'bg-white/10 text-slate-200'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {mod.label.split(' ')[0]}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        {!isActive ? (
                          <button
                            type="button"
                            onClick={() => openLoginModal(user.email)}
                            className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Entrar com este usuário
                          </button>
                        ) : (
                          <div className="w-full py-2 px-3 rounded-xl bg-white/10 text-center text-xs font-medium text-emerald-300">
                            Sessão ativa neste navegador
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* ====================================================================
            NAVEGAÇÃO INFERIOR MOBILE
            ==================================================================== */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-30 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex justify-around items-center shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-w-[56px] py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition ${
                  active
                    ? 'text-slate-900 bg-slate-100 font-semibold'
                    : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ======================================================================
          MODAL 1: NOVA / EDITAR SOLICITAÇÃO DE ALIANÇA
          ====================================================================== */}
      <ResponsiveModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        title={
          orderForm.id
            ? `Editar Solicitação • ${orderForm.code}`
            : 'Nova Solicitação de Aliança'
        }
        subtitle="Preencha os dados do pedido de aliança do cliente."
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setOrderModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="order-form"
              disabled={requisicoesAtivas > 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition disabled:cursor-wait disabled:opacity-70"
            >
              {requisicoesAtivas > 0 && <LoaderCircle className="h-4 w-4 animate-spin" />}{requisicoesAtivas > 0 ? 'Salvando...' : 'Salvar Solicitação'}
            </button>
          </>
        }
      >
        <form id="order-form" onSubmit={handleSaveOrder} className="space-y-4 sm:space-y-5">
          {/* Cliente */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Cliente *
              </label>
              {hasPermission('clients', 'create') && (
                <button
                  type="button"
                  onClick={() => openClientModal(null, true)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Cadastrar novo
                </button>
              )}
            </div>
            <select
              required
              value={orderForm.clientId}
              onChange={(e) =>
                setOrderForm({ ...orderForm, clientId: e.target.value })
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
            >
              <option value="">Selecione um cliente...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.cpf}
                </option>
              ))}
            </select>
          </div>

          {/* Tipo da Aliança */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
              1. Tipo da Aliança *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setOrderForm({ ...orderForm, type: 'Prata' })}
                className={`p-3 rounded-xl border-2 flex items-center gap-2.5 text-left transition ${
                  orderForm.type === 'Prata'
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-100 via-slate-300 to-slate-400 border border-slate-300 flex items-center justify-center shrink-0">
                  <Circle className="w-4 h-4 text-slate-700" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-900">Prata</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    Prata 925 / 950
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setOrderForm({ ...orderForm, type: 'Ouro' })}
                className={`p-3 rounded-xl border-2 flex items-center gap-2.5 text-left transition ${
                  orderForm.type === 'Ouro'
                    ? 'border-amber-500 bg-amber-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-100 via-amber-300 to-amber-500 border border-amber-300 flex items-center justify-center shrink-0">
                  <Circle className="w-4 h-4 text-amber-800" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-900">Ouro</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    Ouro 18k / 10k
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Dimensões ou Número */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              2. Dimensões ou Número (Aro) *
            </label>
            <input
              type="text"
              required
              value={orderForm.dimensions}
              onChange={(e) =>
                setOrderForm({ ...orderForm, dimensions: e.target.value })
              }
              placeholder="Ex: Aro 16 e Aro 21 • Largura 4mm reta"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
            />
          </div>

          {/* Datas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                3. Data de Solicitação *
              </label>
              <input
                type="date"
                required
                value={orderForm.requestDate}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, requestDate: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                4. Previsão de Entrega *
              </label>
              <input
                type="date"
                required
                value={orderForm.deliveryDate}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, deliveryDate: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              />
            </div>
          </div>

          {/* Vendedora & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                5. Vendedora Responsável *
              </label>
              <select
                required
                value={orderForm.sellerId}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, sellerId: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              >
                <option value="">Selecione...</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Status do Pedido
              </label>
              <select
                value={orderForm.status}
                disabled={
                  !hasPermission('orders', 'changeStatus') && Boolean(orderForm.id)
                }
                onChange={(e) =>
                  setOrderForm({ ...orderForm, status: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Observações / Gravação Interna (Opcional)
            </label>
            <textarea
              rows={2}
              value={orderForm.notes}
              onChange={(e) =>
                setOrderForm({ ...orderForm, notes: e.target.value })
              }
              placeholder="Ex: Gravar 'Ana & Lucas 12/06' na parte interna, acabamento polido..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500 resize-none"
            />
          </div>
        </form>
      </ResponsiveModal>

      {/* ======================================================================
          MODAL 2: CADASTRAR / EDITAR CLIENTE
          ====================================================================== */}
      <ResponsiveModal
        isOpen={clientModalOpen}
        onClose={handleCloseClientModal}
        title={clientForm.id ? 'Editar Cliente' : 'Cadastrar Cliente'}
        subtitle="Dados de identificação para solicitações de alianças."
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={handleCloseClientModal}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="client-form"
              disabled={requisicoesAtivas > 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition disabled:cursor-wait disabled:opacity-70"
            >
              {requisicoesAtivas > 0 && <LoaderCircle className="h-4 w-4 animate-spin" />}{requisicoesAtivas > 0 ? 'Salvando...' : 'Salvar Cliente'}
            </button>
          </>
        }
      >
        <form id="client-form" onSubmit={handleSaveClient} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Nome Completo *
            </label>
            <input
              type="text"
              required
              value={clientForm.name}
              onChange={(e) =>
                setClientForm({ ...clientForm, name: e.target.value })
              }
              placeholder="Ex: Mariana Oliveira Santos"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                CPF *
              </label>
              <input
                type="text"
                required
                value={clientForm.cpf}
                onChange={(e) =>
                  setClientForm({ ...clientForm, cpf: formatCPF(e.target.value) })
                }
                placeholder="000.000.000-00"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Contato (WhatsApp) *
              </label>
              <input
                type="text"
                required
                value={clientForm.phone}
                onChange={(e) =>
                  setClientForm({
                    ...clientForm,
                    phone: formatPhone(e.target.value)
                  })
                }
                placeholder="(11) 99999-9999"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Data de Nascimento *
            </label>
            <input
              type="date"
              required
              value={clientForm.birthdate}
              onChange={(e) =>
                setClientForm({ ...clientForm, birthdate: e.target.value })
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Endereço Completo *
            </label>
            <textarea
              required
              rows={2}
              value={clientForm.address}
              onChange={(e) =>
                setClientForm({ ...clientForm, address: e.target.value })
              }
              placeholder="Rua, número, complemento, bairro, cidade - UF"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500 resize-none"
            />
          </div>
        </form>
      </ResponsiveModal>

      {/* ======================================================================
          MODAL 3: CADASTRAR / EDITAR VENDEDORA
          ====================================================================== */}
      <ResponsiveModal
        isOpen={sellerModalOpen}
        onClose={() => setSellerModalOpen(false)}
        title={sellerForm.id ? 'Editar Vendedora' : 'Cadastrar Vendedora'}
        subtitle="Responsável pelo atendimento e pedido."
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSellerModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="seller-form"
              disabled={requisicoesAtivas > 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition disabled:cursor-wait disabled:opacity-70"
            >
              {requisicoesAtivas > 0 && <LoaderCircle className="h-4 w-4 animate-spin" />}{requisicoesAtivas > 0 ? 'Salvando...' : 'Salvar Vendedora'}
            </button>
          </>
        }
      >
        <form id="seller-form" onSubmit={handleSaveSeller} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Nome da Vendedora *
            </label>
            <input
              type="text"
              required
              value={sellerForm.name}
              onChange={(e) =>
                setSellerForm({ ...sellerForm, name: e.target.value })
              }
              placeholder="Ex: Camila Ferreira"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Contato (Opcional)
            </label>
            <input
              type="text"
              value={sellerForm.phone}
              onChange={(e) =>
                setSellerForm({
                  ...sellerForm,
                  phone: formatPhone(e.target.value)
                })
              }
              placeholder="(11) 98888-7777"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
            />
          </div>
        </form>
      </ResponsiveModal>

      {/* ======================================================================
          MODAL 4: CADASTRAR / EDITAR USUÁRIO (COM SENHA E MATRIZ DE PERMISSÕES)
          ====================================================================== */}
      <ResponsiveModal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={userForm.id ? 'Editar Usuário e Permissões' : 'Cadastrar Usuário'}
        subtitle="Defina credenciais, vendedora vinculada e controle de acesso por tela."
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="user-form"
              disabled={requisicoesAtivas > 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition disabled:cursor-wait disabled:opacity-70"
            >
              {requisicoesAtivas > 0 && <LoaderCircle className="h-4 w-4 animate-spin" />}{requisicoesAtivas > 0 ? 'Salvando...' : 'Salvar Usuário'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSaveUser} className="space-y-5">
          {/* Dados Básicos e Credenciais */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Nome do Usuário *
              </label>
              <input
                type="text"
                required
                value={userForm.name}
                onChange={(e) =>
                  setUserForm({ ...userForm, name: e.target.value })
                }
                placeholder="Ex: Camila Ferreira"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Login ou E-mail *
              </label>
              <input
                type="text"
                required
                value={userForm.email}
                onChange={(e) =>
                  setUserForm({ ...userForm, email: e.target.value })
                }
                placeholder="Ex: camila@ohanapratas.com.br"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Senha de Acesso *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showUserPassword ? 'text' : 'password'}
                  minLength={8}
                  required={!userForm.id}
                  value={userForm.password}
                  onChange={(e) =>
                    setUserForm({ ...userForm, password: e.target.value })
                  }
                  placeholder={userForm.id ? 'Deixe em branco para manter a senha' : 'Mínimo 8 caracteres'}
                  className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowUserPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                  title={showUserPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showUserPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Perfil Base
              </label>
              <select
                value={userForm.role}
                onChange={(e) => handleUserRoleChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              >
                <option value="Administrador">Administrador (Acesso Total)</option>
                <option value="Gerente">Gerente</option>
                <option value="Vendedora">Vendedora</option>
                <option value="Atendente">Atendente</option>
              </select>
            </div>
          </div>

          {/* Vínculo de Vendedora + Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Vincular Vendedora Responsável
              </label>
              <select
                value={userForm.sellerId}
                onChange={(e) =>
                  setUserForm({ ...userForm, sellerId: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              >
                <option value="">Sem vínculo (escolher manualmente)</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Situação da Conta
              </label>
              <button
                type="button"
                onClick={() =>
                  setUserForm((prev) => ({ ...prev, active: !prev.active }))
                }
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium flex items-center justify-between transition ${
                  userForm.active
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                <span>
                  {userForm.active
                    ? 'Usuário Ativo'
                    : 'Usuário Inativo (Bloqueado)'}
                </span>
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    userForm.active ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Matriz de Permissões por Módulo */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-slate-700" />
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Controle de Acessos por Tela
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Escolha exatamente o que este usuário pode visualizar e executar em cada módulo.
                  </p>
                </div>
              </div>

              {hasPermission('users', 'managePermissions') && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAllUserPermissions(true)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition"
                  >
                    Liberar tudo
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllUserPermissions(false)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold transition"
                  >
                    Limpar tudo
                  </button>
                </div>
              )}
            </div>

            {!hasPermission('users', 'managePermissions') && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                Seu perfil atual não possui permissão para alterar acessos detalhados. As permissões estão em modo somente leitura.
              </div>
            )}

            <div className="space-y-2.5">
              {PERMISSION_MODULES.map((mod) => {
                const modPerms = userForm.permissions?.[mod.key] || {};
                const allChecked = mod.actions.every((a) =>
                  Boolean(modPerms[a.key])
                );
                return (
                  <div
                    key={mod.key}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {mod.label}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {mod.description}
                        </div>
                      </div>
                      {hasPermission('users', 'managePermissions') &&
                        mod.actions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleAllModulePermissions(mod.key, !allChecked)
                            }
                            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 shrink-0"
                          >
                            {allChecked ? 'Desmarcar módulo' : 'Marcar módulo'}
                          </button>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {mod.actions.map((act) => {
                        const checked = Boolean(modPerms[act.key]);
                        return (
                          <button
                            key={act.key}
                            type="button"
                            disabled={!hasPermission('users', 'managePermissions')}
                            onClick={() => toggleUserPermission(mod.key, act.key)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                              checked
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                            } disabled:opacity-60 disabled:cursor-not-allowed`}
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                                checked
                                  ? 'bg-white text-slate-900 border-white'
                                  : 'border-slate-300 bg-slate-50'
                              }`}
                            >
                              {checked && (
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              )}
                            </span>
                            {act.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </form>
      </ResponsiveModal>

      {/* ======================================================================
          MODAL 5: LOGIN / TROCA DE USUÁRIO (COM SENHA)
          ====================================================================== */}
      <ResponsiveModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        title="Entrar / Trocar Usuário"
        subtitle="Informe o login e a senha cadastrados para aplicar as permissões do usuário."
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setLoginModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="login-form"
              disabled={requisicoesAtivas > 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition disabled:cursor-wait disabled:opacity-70"
            >
              {requisicoesAtivas > 0 && <LoaderCircle className="h-4 w-4 animate-spin" />}{requisicoesAtivas > 0 ? 'Entrando...' : 'Entrar'}
            </button>
          </>
        }
      >
        <form id="login-form" onSubmit={handleLoginSubmit} className="space-y-4">
          {loginError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Login ou E-mail *
            </label>
            <input
              type="text"
              required
              value={loginForm.email}
              onChange={(e) => {
                setLoginError('');
                setLoginForm({ ...loginForm, email: e.target.value });
              }}
              placeholder="Ex: beatriz@ohanapratas.com.br"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Senha *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showLoginPassword ? 'text' : 'password'}
                required
                value={loginForm.password}
                onChange={(e) => {
                  setLoginError('');
                  setLoginForm({ ...loginForm, password: e.target.value });
                }}
                placeholder="Digite sua senha"
                className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowLoginPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
              >
                {showLoginPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Usuários disponíveis (clique para preencher login)
            </p>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() =>
                    setLoginForm((prev) => ({ ...prev, email: u.email }))
                  }
                  className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200/70 flex items-center justify-between gap-2 text-xs transition"
                >
                  <span className="font-medium text-slate-800 truncate">
                    {u.email}
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                    {u.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </form>
      </ResponsiveModal>

      {/* ======================================================================
          MODAL 6: COMPROVANTE DIGITAL DO PEDIDO
          ====================================================================== */}
      <ResponsiveModal
        isOpen={Boolean(activeReceiptOrder)}
        onClose={() => setReceiptOrderId(null)}
        title={
          activeReceiptOrder ? `Comprovante • ${activeReceiptOrder.code}` : ''
        }
        subtitle="Ohana Pratas — Atelier de Alianças"
        headerVariant="dark"
        maxWidth="max-w-lg"
        footer={
          activeReceiptOrder &&
          (hasPermission('orders', 'copyWhatsApp') ||
            hasPermission('orders', 'print')) && (
            <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2">
              {hasPermission('orders', 'copyWhatsApp') && (
                <button
                  type="button"
                  disabled={requisicoesAtivas > 0}
                  onClick={() => handleCopyWhatsApp(activeReceiptOrder)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-70"
                >
                  {requisicoesAtivas > 0 ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
                  {requisicoesAtivas > 0 ? 'Copiando...' : 'Copiar p/ WhatsApp'}
                </button>
              )}
              {hasPermission('orders', 'print') && (
                <button
                  type="button"
                  disabled={requisicoesAtivas > 0}
                  onClick={() => handlePrintReceipt(activeReceiptOrder)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition disabled:cursor-wait disabled:opacity-70"
                >
                  {requisicoesAtivas > 0 ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                  Imprimir / Salvar PDF
                </button>
              )}
            </div>
          )
        }
      >
        {activeReceiptOrder && (() => {
          const client = clientsById[activeReceiptOrder.clientId];
          const seller = sellersById[activeReceiptOrder.sellerId];
          const overdue = isOrderOverdue(activeReceiptOrder);

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${
                    activeReceiptOrder.type === 'Ouro'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  Aliança de {activeReceiptOrder.type}
                </span>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {overdue && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Prazo Atrasado
                    </span>
                  )}
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                      STATUS_STYLES[activeReceiptOrder.status] ||
                      STATUS_STYLES.Solicitado
                    }`}
                  >
                    {activeReceiptOrder.status}
                  </span>
                </div>
              </div>

              {/* Bloco Cliente */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Dados do Cliente
                </span>
                <div className="text-base font-bold text-slate-900">
                  {client?.name || 'Cliente não encontrado'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <span className="text-slate-400 block">CPF</span>
                    <span className="font-semibold text-slate-800">
                      {client?.cpf || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Contato</span>
                    <span className="font-semibold text-slate-800">
                      {client?.phone || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Nascimento</span>
                    <span className="font-semibold text-slate-800">
                      {formatDateBR(client?.birthdate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Vendedora</span>
                    <span className="font-semibold text-slate-800">
                      {seller?.name || '—'}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block">Endereço</span>
                    <span className="font-semibold text-slate-800">
                      {client?.address || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bloco Especificações */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Especificações da Solicitação
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block">
                      Dimensões / Numeração (Aro)
                    </span>
                    <span className="font-semibold text-slate-900 text-sm">
                      {activeReceiptOrder.dimensions}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">
                      Data de Solicitação
                    </span>
                    <span className="font-semibold text-slate-800">
                      {formatDateBR(activeReceiptOrder.requestDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">
                      Previsão de Entrega
                    </span>
                    <span
                      className={`font-semibold ${
                        overdue ? 'text-rose-600' : 'text-slate-800'
                      }`}
                    >
                      {formatDateBR(activeReceiptOrder.deliveryDate)}
                      {overdue ? ' (Atrasado)' : ''}
                    </span>
                  </div>
                </div>

                {activeReceiptOrder.notes && (
                  <div className="mt-2 p-3 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-700">
                    <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Observações / Gravação
                    </span>
                    {activeReceiptOrder.notes}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </ResponsiveModal>

      {/* ======================================================================
          MODAL 7: DIÁLOGO DE CONFIRMAÇÃO (SUBSTITUI window.confirm)
          ====================================================================== */}
      <ResponsiveModal
        isOpen={Boolean(confirmDialog)}
        onClose={() => setConfirmDialog(null)}
        title={confirmDialog?.title || 'Confirmar ação'}
        maxWidth="max-w-sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmDialog(null)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={requisicoesAtivas > 0}
              onClick={() => confirmDialog?.onConfirm?.()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition disabled:cursor-wait disabled:opacity-70"
            >
              {requisicoesAtivas > 0 && <LoaderCircle className="h-4 w-4 animate-spin" />}{requisicoesAtivas > 0 ? 'Processando...' : 'Excluir'}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600 leading-relaxed">
          {confirmDialog?.message}
        </p>
      </ResponsiveModal>

      {/* ======================================================================
          TOAST DE FEEDBACK
          ====================================================================== */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50">
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 text-sm font-medium ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 rounded-lg hover:bg-white/10 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
