'use client';

import { useState, useEffect, useCallback, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  Search, Wallet, FileText, Settings, Users, Shield, Clock, CheckCircle, XCircle,
  ArrowRight, CreditCard, Upload, Eye, Edit, Trash2, Plus, ChevronDown, Menu, X,
  Home, ShoppingBag, Package, LogOut, LogIn, UserPlus, RefreshCw, DollarSign, Zap,
  Star, ChevronLeft, TrendingUp, AlertCircle, ExternalLink, Copy, Check, Ban, EyeOff, ImageIcon,
  Bell, Megaphone,
} from 'lucide-react';

/* ─── Types ─────────────────────────────────────────────────────────── */

type Page = 'home' | 'services' | 'service-detail' | 'login' | 'register' | 'dashboard' | 'orders' | 'wallet' | 'admin';
type AdminTab = 'services' | 'apis' | 'users' | 'orders' | 'payments' | 'config' | 'notifications';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  balance: number;
  _count?: { orders: number };
}

interface Service {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  deliveryTime: string;
  categorySlug: string;
  active: boolean;
  requiresData: string;
  category: { name: string; slug: string; icon: string };
}

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  _count: { services: number };
}

interface Order {
  id: string;
  userId: string;
  serviceId: string;
  status: string;
  inputData: string;
  resultData: string;
  totalPrice: number;
  createdAt: string;
  service: Service;
  user?: User;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  status: string;
  createdAt: string;
}

interface Payment {
  id: string;
  amount: number;
  method: string;
  reference: string;
  status: string;
  evidence: string;
  createdAt: string;
  user?: User;
  userId?: string;
}

interface ApiConfig {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  headers: string;
  enabled: boolean;
  _count?: { services: number };
}

interface SiteConfig {
  bank_name: string;
  bank_clabe: string;
  bank_account: string;
  whatsapp: string;
  support_email: string;
}

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdBy: string;
  createdAt: string;
  user?: { id: string; name: string; email: string };
}

/* ─── Category icon map ────────────────────────────────────────────── */

const categoryIconMap: Record<string, React.ReactNode> = {
  'documentos': <FileText className="w-6 h-6" />,
  'financieros': <DollarSign className="w-6 h-6" />,
  'personales': <Users className="w-6 h-6" />,
  'gobierno': <Shield className="w-6 h-6" />,
  'educativos': <Star className="w-6 h-6" />,
  'profesionales': <Settings className="w-6 h-6" />,
  'vehiculares': <Zap className="w-6 h-6" />,
  'salud': <CheckCircle className="w-6 h-6" />,
};

function getCategoryIcon(slug?: string) {
  if (!slug) return <Package className="w-6 h-6" />;
  return categoryIconMap[slug] || <Package className="w-6 h-6" />;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  processing: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  completed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  failed: 'bg-red-500/20 text-red-400 border-red-500/30',
  cancelled: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

const statusLabels: Record<string, string> = {
  pending: 'Pendiente',
  processing: 'En Proceso',
  completed: 'Completado',
  failed: 'Fallido',
  cancelled: 'Cancelado',
};

const paymentStatusLabels: Record<string, string> = {
  pending: 'Pendiente',
  verified: 'Verificado',
  rejected: 'Rechazado',
};

/* ─── Main Component ───────────────────────────────────────────────── */

export default function NexumApp() {
  const [page, setPage] = useState<Page>('home');
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [userDropdown, setUserDropdown] = useState(false);

  // Data
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>({ bank_name: '', bank_clabe: '', bank_account: '', whatsapp: '', support_email: '' });

  // Admin
  const [adminTab, setAdminTab] = useState<AdminTab>('services');
  const [adminUsers, setAdminUsers] = useState<User[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminPayments, setAdminPayments] = useState<Payment[]>([]);
  const [adminApis, setAdminApis] = useState<ApiConfig[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Loading
  const [loading, setLoading] = useState(false);

  // Forms
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [orderInputData, setOrderInputData] = useState<Record<string, string>>({});
  const [walletAmount, setWalletAmount] = useState('');
  const [walletEvidence, setWalletEvidence] = useState('');

  // Admin forms
  const [showApiDialog, setShowApiDialog] = useState(false);
  const [apiForm, setApiForm] = useState({ name: '', baseUrl: '', apiKey: '', headers: '{}' });
  const [editingApi, setEditingApi] = useState<ApiConfig | null>(null);
  const [adminConfig, setAdminConfig] = useState<SiteConfig>({ bank_name: '', bank_clabe: '', bank_account: '', whatsapp: '', support_email: '' });

  // Search services page
  const [servicesSearch, setServicesSearch] = useState('');
  const [servicesCategoryFilter, setServicesCategoryFilter] = useState('');

  // Expanded order
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  // Notifications
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);

  // Admin notification form
  const [notifForm, setNotifForm] = useState({ title: '', message: '', type: 'info', userId: '' });
  const [adminNotifications, setAdminNotifications] = useState<Notification[]>([]);

  // Service dialog (add/edit)
  const [showServiceDialog, setShowServiceDialog] = useState(false);
  const [serviceForm, setServiceForm] = useState({ name: '', description: '', price: '', deliveryTime: '10-15 MIN', categorySlug: '', requiresData: '[]' });
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [adminServiceSearch, setAdminServiceSearch] = useState('');
  const [adminServiceCategory, setAdminServiceCategory] = useState('');

  /* ─── API Helper ──────────────────────────────────────────────────── */

  const api = useCallback(async (url: string, options?: RequestInit) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const t = token || localStorage.getItem('nexum_token');
    if (t) headers['Authorization'] = `Bearer ${t}`;
    const res = await fetch(url, { ...options, headers });
    return res.json();
  }, [token]);

  /* ─── Init ────────────────────────────────────────────────────────── */

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const savedToken = localStorage.getItem('nexum_token');
    if (savedToken) {
      setToken(savedToken);
      api('/api/auth/me').then((res) => {
        if (res.success && res.data) {
          setUser(res.data);
        } else {
          localStorage.removeItem('nexum_token');
          setToken(null);
        }
      });
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (token) {
      api('/api/auth/me').then((res) => {
        if (res.success && res.data) setUser(res.data);
      });
    }
  }, [token, api]);

  /* ─── Data Fetchers ───────────────────────────────────────────────── */

  const fetchCategories = useCallback(async () => {
    const res = await api('/api/categories');
    if (res.success) setCategories(res.data || []);
  }, [api]);

  const fetchServices = useCallback(async (search = '', category = '') => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    const res = await api(`/api/services?${params.toString()}`);
    if (res.success) setServices(res.data?.services || res.data?.items || res.data || []);
    setLoading(false);
  }, [api]);

  const fetchUserOrders = useCallback(async () => {
    const res = await api('/api/orders');
    if (res.success) setOrders(res.data || []);
  }, [api]);

  const fetchUserPayments = useCallback(async () => {
    const res = await api('/api/payments');
    if (res.success) setPayments(res.data || []);
  }, [api]);

  const fetchWalletTransactions = useCallback(async () => {
    const res = await api('/api/wallet/transactions');
    if (res.success) setTransactions(res.data || []);
  }, [api]);

  const fetchSiteConfig = useCallback(async () => {
    const res = await api('/api/config');
    if (res.success && res.data) {
      const cfg = res.data;
      setSiteConfig({ bank_name: cfg.bank_name || '', bank_clabe: cfg.bank_clabe || '', bank_account: cfg.bank_account || '', whatsapp: cfg.whatsapp || '', support_email: cfg.support_email || '' });
    }
  }, [api]);

  const fetchAdminUsers = useCallback(async () => {
    const res = await api('/api/admin/users');
    if (res.success) setAdminUsers(res.data || []);
  }, [api]);

  const fetchAdminOrders = useCallback(async () => {
    const res = await api('/api/admin/orders');
    if (res.success) setAdminOrders(res.data || []);
  }, [api]);

  const fetchAdminPayments = useCallback(async () => {
    const res = await api('/api/admin/payments');
    if (res.success) setAdminPayments(res.data || []);
  }, [api]);

  const fetchAdminApis = useCallback(async () => {
    const res = await api('/api/admin/apis');
    if (res.success) setAdminApis(res.data || []);
  }, [api]);

  const fetchAdminConfig = useCallback(async () => {
    const res = await api('/api/config');
    if (res.success && res.data) {
      setAdminConfig({ bank_name: res.data.bank_name || '', bank_clabe: res.data.bank_clabe || '', bank_account: res.data.bank_account || '', whatsapp: res.data.whatsapp || '', support_email: res.data.support_email || '' });
    }
  }, [api]);

  const refreshUser = useCallback(async () => {
    const res = await api('/api/auth/me');
    if (res.success && res.data) setUser(res.data);
  }, [api]);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    const res = await api('/api/notifications');
    if (res.success) {
      setNotifications(res.data || []);
      setUnreadCount(res.unread || 0);
    }
  }, [api, token]);

  const fetchAdminNotifications = useCallback(async () => {
    const res = await api('/api/admin/notifications');
    if (res.success) setAdminNotifications(res.data || []);
  }, [api]);

  /* ─── Page navigation triggers data loading ──────────────────────── */

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (page === 'home' || page === 'services') {
      fetchCategories();
      fetchServices(page === 'services' ? servicesSearch : '', page === 'services' ? servicesCategoryFilter : '');
    }
    if (page === 'dashboard' || page === 'orders') fetchUserOrders();
    if (page === 'dashboard' || page === 'wallet') {
      fetchWalletTransactions();
      fetchUserPayments();
      fetchSiteConfig();
    }
    if (page === 'wallet') fetchSiteConfig();
    if (page === 'admin') {
      fetchAdminUsers();
      fetchAdminOrders();
      fetchAdminPayments();
      fetchAdminApis();
      fetchAdminConfig();
      fetchAdminNotifications();
      fetchCategories();
      const adminParams = new URLSearchParams();
      if (adminServiceSearch) adminParams.set('search', adminServiceSearch);
      if (adminServiceCategory) adminParams.set('category', adminServiceCategory);
      api(`/api/admin/services?${adminParams.toString()}`).then((res: any) => { if (res.success) setServices(res.data || []); });
    }
  }, [page]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Poll notifications every 30s
  useEffect(() => {
    if (!token) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [token, fetchNotifications]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (page === 'services') fetchServices(servicesSearch, servicesCategoryFilter);
  }, [servicesSearch, servicesCategoryFilter]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* ─── Auth handlers ───────────────────────────────────────────────── */

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(loginForm) });
    setLoading(false);
    if (res.success && res.data) {
      localStorage.setItem('nexum_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      toast.success('Sesión iniciada correctamente');
      setPage('dashboard');
    } else {
      toast.error(res.error || 'Error al iniciar sesión');
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await api('/api/auth/register', { method: 'POST', body: JSON.stringify(registerForm) });
    setLoading(false);
    if (res.success) {
      toast.success('Cuenta creada. Iniciando sesión...');
      const loginRes = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: registerForm.email, password: registerForm.password }) });
      if (loginRes.success && loginRes.data) {
        localStorage.setItem('nexum_token', loginRes.data.token);
        setToken(loginRes.data.token);
        setUser(loginRes.data.user);
        setPage('dashboard');
      }
    } else {
      toast.error(res.error || 'Error al crear cuenta');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('nexum_token');
    setToken(null);
    setUser(null);
    setPage('home');
    toast.success('Sesión cerrada');
  };

  /* ─── Order handler ───────────────────────────────────────────────── */

  const handlePlaceOrder = async () => {
    if (!selectedService || !user) return;
    setLoading(true);
    const res = await api('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ serviceId: selectedService.id, inputData: orderInputData }),
    });
    setLoading(false);
    if (res.success) {
      toast.success('Pedido realizado con éxito');
      refreshUser();
      setPage('orders');
    } else {
      toast.error(res.error || 'Error al realizar pedido');
    }
  };

  /* ─── Wallet / Payment handler ────────────────────────────────────── */

  const handlePayment = async (e: FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(walletAmount);
    if (!amount || amount < 250) { toast.error('La recarga mínima es de $250.00 MXN'); return; }
    if (!walletEvidence) { toast.error('Sube el comprobante de pago'); return; }
    setLoading(true);
    const res = await api('/api/payments', {
      method: 'POST',
      body: JSON.stringify({ amount, method: 'transferencia', evidence: walletEvidence }),
    });
    setLoading(false);
    if (res.success) {
      toast.success('Solicitud enviada. Verificaremos tu pago pronto.');
      setWalletAmount('');
      setWalletEvidence('');
      fetchUserPayments();
    } else {
      toast.error(res.error || 'Error al enviar solicitud');
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('La imagen no debe superar 5MB'); return; }
    const reader = new FileReader();
    reader.onload = () => setWalletEvidence(reader.result as string);
    reader.readAsDataURL(file);
  };

  /* ─── Admin handlers ──────────────────────────────────────────────── */

  const handleUpdateServicePrice = async (serviceId: string, price: number) => {
    const res = await api('/api/admin/services', { method: 'PUT', body: JSON.stringify({ id: serviceId, price }) });
    if (res.success) { toast.success('Precio actualizado'); } else { toast.error(res.error || 'Error'); }
  };

  const handleToggleServiceActive = async (serviceId: string, active: boolean) => {
    const res = await api('/api/admin/services', { method: 'PUT', body: JSON.stringify({ id: serviceId, active }) });
    if (res.success) { toast.success('Estado actualizado'); } else { toast.error(res.error || 'Error'); }
  };

  const handleSaveApi = async (e: FormEvent) => {
    e.preventDefault();
    let headers = apiForm.headers;
    try { JSON.parse(headers); } catch { toast.error('Headers deben ser JSON válido'); return; }
    if (editingApi) {
      const res = await api('/api/admin/apis', { method: 'PUT', body: JSON.stringify({ id: editingApi.id, ...apiForm }) });
      if (res.success) { toast.success('API actualizada'); fetchAdminApis(); setShowApiDialog(false); setEditingApi(null); } else { toast.error(res.error || 'Error'); }
    } else {
      const res = await api('/api/admin/apis', { method: 'POST', body: JSON.stringify(apiForm) });
      if (res.success) { toast.success('API agregada'); fetchAdminApis(); setShowApiDialog(false); } else { toast.error(res.error || 'Error'); }
    }
    setApiForm({ name: '', baseUrl: '', apiKey: '', headers: '{}' });
  };

  const handleDeleteApi = async (id: string) => {
    const res = await api('/api/admin/apis', { method: 'DELETE', body: JSON.stringify({ id }) });
    if (res.success) { toast.success('API eliminada'); fetchAdminApis(); } else { toast.error(res.error || 'Error'); }
  };

  const handleUpdateUser = async (userId: string, data: Partial<User>) => {
    const res = await api('/api/admin/users', { method: 'PUT', body: JSON.stringify({ id: userId, ...data }) });
    if (res.success) { toast.success('Usuario actualizado'); fetchAdminUsers(); } else { toast.error(res.error || 'Error'); }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    const res = await api('/api/admin/orders', { method: 'PATCH', body: JSON.stringify({ id: orderId, status }) });
    if (res.success) { toast.success('Estado actualizado'); fetchAdminOrders(); } else { toast.error(res.error || 'Error'); }
  };

  const handleUpdatePaymentStatus = async (paymentId: string, status: string) => {
    const res = await api('/api/admin/payments', { method: 'PATCH', body: JSON.stringify({ id: paymentId, status }) });
    if (res.success) { toast.success('Pago actualizado'); fetchAdminPayments(); fetchAdminUsers(); } else { toast.error(res.error || 'Error'); }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    const res = await api('/api/config', { method: 'PUT', body: JSON.stringify(adminConfig) });
    if (res.success) { toast.success('Configuración guardada'); } else { toast.error(res.error || 'Error'); }
  };

  /* ─── Notification handlers ─────────────────────────────────────── */

  const handleMarkNotifRead = async (id: string) => {
    await api('/api/notifications', { method: 'PATCH', body: JSON.stringify({ id }) });
    fetchNotifications();
  };

  const handleMarkAllRead = async () => {
    await api('/api/notifications', { method: 'PATCH', body: JSON.stringify({ markAllRead: true }) });
    fetchNotifications();
    toast.success('Todas las notificaciones marcadas como leídas');
  };

  const handleSendNotification = async (e: FormEvent) => {
    e.preventDefault();
    if (!notifForm.title || !notifForm.message) { toast.error('Título y mensaje requeridos'); return; }
    const res = await api('/api/admin/notifications', { method: 'POST', body: JSON.stringify(notifForm) });
    if (res.success) {
      toast.success(notifForm.userId ? 'Aviso enviado al usuario' : `Aviso enviado a ${res.sent} usuarios`);
      setNotifForm({ title: '', message: '', type: 'info', userId: '' });
      fetchAdminNotifications();
    } else { toast.error(res.error || 'Error'); }
  };

  /* ─── Service CRUD handlers ─────────────────────────────────────── */

  const handleAddService = async (e: FormEvent) => {
    e.preventDefault();
    if (!serviceForm.name || !serviceForm.price || !serviceForm.categorySlug) { toast.error('Nombre, precio y categoría requeridos'); return; }
    const res = await api('/api/admin/services', { method: 'POST', body: JSON.stringify({ ...serviceForm, price: parseFloat(serviceForm.price) }) });
    if (res.success) {
      toast.success('Servicio creado');
      setShowServiceDialog(false);
      setServiceForm({ name: '', description: '', price: '', deliveryTime: '10-15 MIN', categorySlug: '', requiresData: '[]' });
      // Refresh admin services
      const adminParams = new URLSearchParams();
      if (adminServiceSearch) adminParams.set('search', adminServiceSearch);
      if (adminServiceCategory) adminParams.set('category', adminServiceCategory);
      api(`/api/admin/services?${adminParams.toString()}`).then((r: any) => { if (r.success) setServices(r.data || []); });
    } else { toast.error(res.error || 'Error'); }
  };

  const handleEditService = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    const res = await api(`/api/admin/services/${editingService.id}`, { method: 'PUT', body: JSON.stringify({ ...serviceForm, price: parseFloat(serviceForm.price) }) });
    if (res.success) {
      toast.success('Servicio actualizado');
      setShowServiceDialog(false);
      setEditingService(null);
      setServiceForm({ name: '', description: '', price: '', deliveryTime: '10-15 MIN', categorySlug: '', requiresData: '[]' });
      const adminParams = new URLSearchParams();
      if (adminServiceSearch) adminParams.set('search', adminServiceSearch);
      if (adminServiceCategory) adminParams.set('category', adminServiceCategory);
      api(`/api/admin/services?${adminParams.toString()}`).then((r: any) => { if (r.success) setServices(r.data || []); });
    } else { toast.error(res.error || 'Error'); }
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!confirm('¿Estás seguro de eliminar este servicio?')) return;
    const res = await api(`/api/admin/services/${serviceId}`, { method: 'DELETE' });
    if (res.success) {
      toast.success('Servicio eliminado');
      setServices(prev => prev.filter(s => s.id !== serviceId));
    } else { toast.error(res.error || 'Error'); }
  };

  const openEditService = (s: Service) => {
    setEditingService(s);
    setServiceForm({ name: s.name, description: s.description || '', price: String(s.price), deliveryTime: s.deliveryTime, categorySlug: s.categorySlug, requiresData: s.requiresData });
    setShowServiceDialog(true);
  };

  const openAddService = () => {
    setEditingService(null);
    setServiceForm({ name: '', description: '', price: '', deliveryTime: '10-15 MIN', categorySlug: categories[0]?.slug || '', requiresData: '[]' });
    setShowServiceDialog(true);
  };

  const handleAdminServiceSearch = () => {
    const adminParams = new URLSearchParams();
    if (adminServiceSearch) adminParams.set('search', adminServiceSearch);
    if (adminServiceCategory) adminParams.set('category', adminServiceCategory);
    setLoading(true);
    api(`/api/admin/services?${adminParams.toString()}`).then((res: any) => { if (res.success) setServices(res.data || []); setLoading(false); });
  };

  /* ─── Navigate to service detail ──────────────────────────────────── */

  const goToServiceDetail = async (service: Service) => {
    setSelectedService(service);
    setPage('service-detail');
    setOrderInputData({});
    // Fetch full service
    const res = await api(`/api/services/${service.id}`);
    if (res.success && res.data) {
      setSelectedService(res.data);
    }
  };

  const goBack = () => {
    setPage('services');
    setSelectedService(null);
  };

  /* ─── Helpers ─────────────────────────────────────────────────────── */

  const formatDate = (d: string) => {
    if (!d) return '';
    const date = new Date(d);
    return date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatMoney = (n: number) => `$${(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN`;
  const formatMoneyShort = (n: number) => `$${(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const navigateTo = (p: Page) => {
    setPage(p);
    setMobileMenu(false);
    setUserDropdown(false);
    window.scrollTo(0, 0);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => toast.success('Copiado al portapapeles'));
  };

  /* ─── NAVBAR ──────────────────────────────────────────────────────── */

  const renderNavbar = () => (
    <nav className="sticky top-0 z-40 bg-[#0a0a0f]/80 backdrop-blur-xl border-b border-[#2a2a45]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <button onClick={() => navigateTo('home')} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#a800e6] to-[#c026d3] flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-500 to-fuchsia-500 bg-clip-text text-transparent">NEXUM</span>
          </button>

          {/* Center links - desktop */}
          <div className="hidden md:flex items-center gap-6">
            <button onClick={() => navigateTo('home')} className="text-sm text-gray-300 hover:text-white transition-colors flex items-center gap-1.5">
              <Home className="w-4 h-4" /> Inicio
            </button>
            <button onClick={() => navigateTo('services')} className="text-sm text-gray-300 hover:text-white transition-colors flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4" /> Servicios
            </button>
          </div>

          {/* Right - desktop */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <button onClick={() => navigateTo('wallet')} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#a800e6]/10 border border-[#a800e6]/30">
                  <Wallet className="w-4 h-4 text-[#a800e6]" />
                  <span className="text-sm font-semibold text-[#a800e6]">{formatMoneyShort(user.balance)}</span>
                </button>
                {/* Notification Bell */}
                <div className="relative">
                  <button onClick={() => { setNotifPanelOpen(!notifPanelOpen); }} className="relative p-2 rounded-lg bg-[#25253d] border border-[#2a2a45] hover:bg-[#2f2f4a] transition-colors">
                    <Bell className="w-4 h-4 text-gray-300" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">{unreadCount > 9 ? '9+' : unreadCount}</span>
                    )}
                  </button>
                  {notifPanelOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setNotifPanelOpen(false)} />
                      <div className="absolute right-0 mt-2 w-80 bg-[#1a1a2e] border border-[#2a2a45] rounded-xl shadow-xl z-20 max-h-96 overflow-hidden animate-fade-in">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a45]">
                          <h3 className="text-sm font-semibold text-white">Notificaciones</h3>
                          {unreadCount > 0 && <button onClick={handleMarkAllRead} className="text-xs text-[#a800e6] hover:underline">Leer todo</button>}
                        </div>
                        <div className="overflow-y-auto max-h-72">
                          {notifications.length === 0 ? (
                            <p className="text-sm text-gray-500 px-4 py-6 text-center">No hay notificaciones</p>
                          ) : (
                            notifications.slice(0, 15).map(n => (
                              <button key={n.id} onClick={() => handleMarkNotifRead(n.id)} className={`w-full text-left px-4 py-3 border-b border-[#2a2a45]/50 hover:bg-[#25253d] transition-colors ${!n.read ? 'bg-[#a800e6]/5' : ''}`}>
                                <div className="flex items-start gap-2">
                                  {!n.read && <div className="w-2 h-2 rounded-full bg-[#a800e6] mt-1.5 flex-shrink-0" />}
                                  <div className={n.read ? 'pl-4' : ''}>
                                    <p className="text-sm font-medium text-white">{n.title}</p>
                                    <p className="text-xs text-gray-400 mt-0.5">{n.message}</p>
                                    <p className="text-xs text-gray-600 mt-1">{formatDate(n.createdAt)}</p>
                                  </div>
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="relative">
                  <button onClick={() => setUserDropdown(!userDropdown)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#25253d] border border-[#2a2a45] hover:bg-[#2f2f4a] transition-colors">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#a800e6] to-[#c026d3] flex items-center justify-center text-white text-xs font-bold">
                      {user.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <span className="text-sm text-gray-300">{user.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                  {userDropdown && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setUserDropdown(false)} />
                      <div className="absolute right-0 mt-2 w-52 bg-[#1a1a2e] border border-[#2a2a45] rounded-xl shadow-xl z-20 py-1 animate-fade-in">
                        <button onClick={() => navigateTo('dashboard')} className="w-full text-left px-4 py-2.5 text-sm text-gray-300 hover:bg-[#25253d] hover:text-white flex items-center gap-3">
                          <Home className="w-4 h-4" /> Dashboard
                        </button>
                        <button onClick={() => navigateTo('orders')} className="w-full text-left px-4 py-2.5 text-sm text-gray-300 hover:bg-[#25253d] hover:text-white flex items-center gap-3">
                          <Package className="w-4 h-4" /> Mis Pedidos
                        </button>
                        <button onClick={() => navigateTo('wallet')} className="w-full text-left px-4 py-2.5 text-sm text-gray-300 hover:bg-[#25253d] hover:text-white flex items-center gap-3">
                          <Wallet className="w-4 h-4" /> Monedero
                        </button>
                        {user.role === 'admin' && (
                          <button onClick={() => navigateTo('admin')} className="w-full text-left px-4 py-2.5 text-sm text-purple-400 hover:bg-[#25253d] hover:text-purple-300 flex items-center gap-3">
                            <Shield className="w-4 h-4" /> Admin Panel
                          </button>
                        )}
                        <div className="border-t border-[#2a2a45] my-1" />
                        <button onClick={handleLogout} className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-[#25253d] flex items-center gap-3">
                          <LogOut className="w-4 h-4" /> Cerrar Sesión
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <button onClick={() => navigateTo('login')} className="flex items-center gap-1.5 px-4 py-2 text-sm text-gray-300 hover:text-white bg-[#25253d] border border-[#2a2a45] rounded-xl hover:bg-[#2f2f4a] transition-all">
                  <LogIn className="w-4 h-4" /> Iniciar Sesión
                </button>
                <button onClick={() => navigateTo('register')} className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#a800e6] to-[#c026d3] rounded-xl hover:from-[#8b00c0] hover:to-[#a020b0] transition-all">
                  <UserPlus className="w-4 h-4" /> Registrarse
                </button>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button onClick={() => setMobileMenu(!mobileMenu)} className="md:hidden p-2 text-gray-300">
            {mobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenu && (
        <div className="md:hidden bg-[#0a0a0f] border-t border-[#2a2a45] animate-fade-in">
          <div className="px-4 py-4 space-y-2">
            <button onClick={() => navigateTo('home')} className="w-full text-left px-4 py-3 text-gray-300 hover:text-white rounded-lg hover:bg-[#1a1a2e] flex items-center gap-3">
              <Home className="w-5 h-5" /> Inicio
            </button>
            <button onClick={() => navigateTo('services')} className="w-full text-left px-4 py-3 text-gray-300 hover:text-white rounded-lg hover:bg-[#1a1a2e] flex items-center gap-3">
              <ShoppingBag className="w-5 h-5" /> Servicios
            </button>
            {user ? (
              <>
                <button onClick={() => navigateTo('dashboard')} className="w-full text-left px-4 py-3 text-gray-300 hover:text-white rounded-lg hover:bg-[#1a1a2e] flex items-center gap-3">
                  <Home className="w-5 h-5" /> Dashboard
                </button>
                <button onClick={() => navigateTo('orders')} className="w-full text-left px-4 py-3 text-gray-300 hover:text-white rounded-lg hover:bg-[#1a1a2e] flex items-center gap-3">
                  <Package className="w-5 h-5" /> Mis Pedidos
                </button>
                <button onClick={() => navigateTo('wallet')} className="w-full text-left px-4 py-3 text-gray-300 hover:text-white rounded-lg hover:bg-[#1a1a2e] flex items-center gap-3">
                  <Wallet className="w-5 h-5" /> Monedero
                </button>
                {user.role === 'admin' && (
                  <button onClick={() => navigateTo('admin')} className="w-full text-left px-4 py-3 text-purple-400 hover:text-purple-300 rounded-lg hover:bg-[#1a1a2e] flex items-center gap-3">
                    <Shield className="w-5 h-5" /> Admin Panel
                  </button>
                )}
                <div className="border-t border-[#2a2a45] pt-2">
                  <button onClick={handleLogout} className="w-full text-left px-4 py-3 text-red-400 flex items-center gap-3">
                    <LogOut className="w-5 h-5" /> Cerrar Sesión
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="border-t border-[#2a2a45] pt-2 space-y-2">
                  <button onClick={() => navigateTo('login')} className="w-full text-center px-4 py-3 text-gray-300 hover:text-white bg-[#25253d] border border-[#2a2a45] rounded-xl">
                    Iniciar Sesión
                  </button>
                  <button onClick={() => navigateTo('register')} className="w-full text-center px-4 py-3 text-white font-semibold bg-gradient-to-r from-[#a800e6] to-[#c026d3] rounded-xl">
                    Registrarse
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );

  /* ─── HOME PAGE ───────────────────────────────────────────────────── */

  const renderHomePage = () => (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#a800e6]/5 to-transparent" />
        <div className="absolute top-20 left-1/4 w-72 h-72 bg-[#a800e6]/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-1/4 w-56 h-56 bg-[#c026d3]/10 rounded-full blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#a800e6]/10 border border-[#a800e6]/20 text-[#a800e6] text-sm mb-6">
            <Zap className="w-4 h-4" /> Plataforma #1 de Trámites Digitales
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
            Tu Plataforma de{' '}
            <span className="bg-gradient-to-r from-purple-500 to-fuchsia-500 bg-clip-text text-transparent">
              Trámites Digitales
            </span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto mb-10">
            Gestiona todos tus trámites y servicios en un solo lugar. Rápido, seguro y sin complicaciones.
          </p>
          <div className="max-w-xl mx-auto relative mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="text"
              placeholder="Buscar trámites, documentos, certificados..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setServicesSearch(searchQuery); navigateTo('services'); } }}
              className="w-full bg-[#1a1a2e] border border-[#2a2a45] rounded-xl pl-12 pr-4 py-4 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none text-lg"
            />
          </div>
          <button onClick={() => { setServicesSearch(searchQuery); navigateTo('services'); }} className="inline-flex items-center gap-2 bg-gradient-to-r from-[#a800e6] to-[#c026d3] hover:from-[#8b00c0] hover:to-[#a020b0] text-white font-semibold py-3.5 px-8 rounded-xl transition-all text-lg">
            Ver Servicios <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Stats */}
      <section className="py-8 border-y border-[#2a2a45] bg-[#0f0f1a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {[
              { value: '97+', label: 'Servicios', icon: <Package className="w-5 h-5" /> },
              { value: '8', label: 'Categorías', icon: <ShoppingBag className="w-5 h-5" /> },
              { value: '24/7', label: 'Disponible', icon: <Clock className="w-5 h-5" /> },
              { value: '100%', label: 'Pagos Seguros', icon: <Shield className="w-5 h-5" /> },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#a800e6]/10">{stat.icon}</div>
                <div>
                  <div className="text-xl font-bold text-white">{stat.value}</div>
                  <div className="text-sm text-gray-400">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">Categorías</h2>
            <p className="text-gray-400">Encuentra el servicio que necesitas por categoría</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => { setServicesCategoryFilter(cat.slug); setServicesSearch(''); navigateTo('services'); }}
                className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-5 hover:border-[#a800e6]/50 hover:shadow-[0_0_15px_rgba(168,0,230,0.15)] transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-lg bg-[#a800e6]/10 flex items-center justify-center text-[#a800e6] mb-3 group-hover:bg-[#a800e6]/20 transition-colors">
                  {getCategoryIcon(cat.icon)}
                </div>
                <h3 className="font-semibold text-white text-sm mb-1">{cat.name}</h3>
                <p className="text-xs text-gray-500">{cat._count?.services || 0} servicios</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Services */}
      <section className="py-16 md:py-20 bg-[#0f0f1a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">Servicios Populares</h2>
            <p className="text-gray-400">Los trámites más solicitados por nuestros usuarios</p>
          </div>
          {loading ? (
            <div className="text-center py-12 text-gray-400">Cargando...</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {services.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  onClick={() => goToServiceDetail(s)}
                  className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-6 hover:border-[#a800e6]/50 hover:shadow-[0_0_15px_rgba(168,0,230,0.15)] transition-all text-left group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg bg-[#a800e6]/10 flex items-center justify-center text-[#a800e6] group-hover:bg-[#a800e6]/20 transition-colors">
                      {getCategoryIcon(s.category?.slug)}
                    </div>
                    <span className="text-xs px-2 py-1 rounded-full bg-[#a800e6]/20 text-[#a800e6] border border-[#a800e6]/30 font-semibold">
                      {formatMoneyShort(s.price)}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors">{s.name}</h3>
                  <p className="text-sm text-gray-400 mb-4 line-clamp-2">{s.description}</p>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {s.deliveryTime}</span>
                    <span className="flex items-center gap-1"><ArrowRight className="w-3.5 h-3.5" /> Ver más</span>
                  </div>
                </button>
              ))}
            </div>
          )}
          <div className="text-center mt-10">
            <button onClick={() => navigateTo('services')} className="inline-flex items-center gap-2 bg-[#25253d] hover:bg-[#2f2f4a] border border-[#2a2a45] text-white font-semibold py-3 px-6 rounded-xl transition-all">
              Ver Todos los Servicios <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-[#2a2a45]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#a800e6] to-[#c026d3] flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-500 to-fuchsia-500 bg-clip-text text-transparent">NEXUM</span>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <a href="https://politica.synkdata.online/" target="_blank" rel="noopener noreferrer" className="hover:text-[#a800e6] transition-colors underline underline-offset-2">Política de Privacidad</a>
              <span>|</span>
              <p>&copy; {new Date().getFullYear()} Nexum. Todos los derechos reservados.</p>
            </div>
            <p className="text-sm text-gray-600">Powered by <span className="bg-gradient-to-r from-purple-400 to-fuchsia-400 bg-clip-text text-transparent font-semibold">Synkdata</span></p>
          </div>
        </div>
      </footer>
    </div>
  );

  /* ─── SERVICES PAGE ───────────────────────────────────────────────── */

  const renderServicesPage = () => (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <h1 className="text-3xl font-bold mb-6">Servicios</h1>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
        <input
          type="text"
          placeholder="Buscar servicios..."
          value={servicesSearch}
          onChange={(e) => setServicesSearch(e.target.value)}
          className="w-full bg-[#1a1a2e] border border-[#2a2a45] rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none"
        />
      </div>

      {/* Category filter pills */}
      <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-none">
        <button
          onClick={() => setServicesCategoryFilter('')}
          className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${!servicesCategoryFilter ? 'bg-[#a800e6] text-white' : 'bg-[#25253d] text-gray-400 hover:text-white'}`}
        >
          Todos
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setServicesCategoryFilter(cat.slug)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${servicesCategoryFilter === cat.slug ? 'bg-[#a800e6] text-white' : 'bg-[#25253d] text-gray-400 hover:text-white'}`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Services grid */}
      {loading ? (
        <div className="text-center py-20 text-gray-400">
          <RefreshCw className="w-8 h-8 mx-auto mb-3 animate-spin" /> Cargando servicios...
        </div>
      ) : services.length === 0 ? (
        <div className="text-center py-20">
          <Search className="w-12 h-12 mx-auto mb-4 text-gray-600" />
          <p className="text-gray-400 text-lg">No se encontraron servicios</p>
          <p className="text-gray-500 text-sm mt-1">Intenta con otra búsqueda o categoría</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {services.map((s) => (
            <button
              key={s.id}
              onClick={() => goToServiceDetail(s)}
              className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-6 hover:border-[#a800e6]/50 hover:shadow-[0_0_15px_rgba(168,0,230,0.15)] transition-all text-left group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-[#a800e6]/10 flex items-center justify-center text-[#a800e6] group-hover:bg-[#a800e6]/20 transition-colors">
                  {getCategoryIcon(s.category?.slug)}
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-[#a800e6]/20 text-[#a800e6] border border-[#a800e6]/30 font-semibold">
                  {formatMoneyShort(s.price)}
                </span>
              </div>
              <h3 className="font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors">{s.name}</h3>
              <p className="text-sm text-gray-400 mb-4 line-clamp-2">{s.description}</p>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Clock className="w-3 h-3" /> {s.deliveryTime}
                </span>
                <span className="px-2 py-1 rounded-full bg-[#25253d] text-gray-400">
                  {s.category?.name}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  /* ─── SERVICE DETAIL PAGE ─────────────────────────────────────────── */

  const renderServiceDetailPage = () => {
    if (!selectedService) return null;

    let formFields: { label: string; key: string; type?: string; placeholder?: string; required?: boolean }[] = [];
    try {
      const parsed = JSON.parse(selectedService.requiresData || '[]');
      if (Array.isArray(parsed)) {
        formFields = parsed.map((f: any) => {
          if (typeof f === 'string') {
            return { key: f, label: f.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()), type: 'text', required: true, placeholder: f.replace(/_/g, ' ') };
          }
          return { key: f.key || f.label || '', label: f.label || f.key || '', type: f.type || 'text', required: f.required !== false, placeholder: f.placeholder || f.label || '' };
        });
      }
    } catch { /* empty */ }

    const hasFields = formFields.length > 0;
    const allFilled = formFields.every(f => !f.required || orderInputData[f.key]?.trim());
    const insufficientBalance = user && user.balance < selectedService.price;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        <button onClick={goBack} className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors">
          <ChevronLeft className="w-5 h-5" /> Volver a servicios
        </button>

        <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-6 md:p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#a800e6]/10 flex items-center justify-center text-[#a800e6]">
                {getCategoryIcon(selectedService.category?.slug)}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{selectedService.name}</h1>
                <span className="text-sm text-gray-400">{selectedService.category?.name}</span>
              </div>
            </div>
          </div>

          <p className="text-gray-300 mb-6">{selectedService.description}</p>

          <div className="flex flex-wrap gap-3 mb-8">
            <div className="px-4 py-2 rounded-xl bg-[#a800e6]/10 border border-[#a800e6]/20">
              <span className="text-sm text-gray-400">Precio</span>
              <div className="text-lg font-bold text-[#a800e6]">{formatMoney(selectedService.price)}</div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <span className="text-sm text-gray-400">Tiempo de entrega</span>
              <div className="text-lg font-bold text-amber-400">{selectedService.deliveryTime}</div>
            </div>
          </div>

          {/* Dynamic form */}
          {hasFields && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-4">Datos requeridos</h3>
              <div className="space-y-4">
                {formFields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      {field.label} {field.required && <span className="text-red-400">*</span>}
                    </label>
                    <input
                      type={field.type === 'number' ? 'number' : 'text'}
                      placeholder={field.placeholder || field.label}
                      value={orderInputData[field.key] || ''}
                      onChange={(e) => setOrderInputData(prev => ({ ...prev, [field.key]: e.target.value }))}
                      className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Warnings */}
          {!user && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 mb-6">
              <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0" />
              <p className="text-sm text-blue-300">Debes <button onClick={() => navigateTo('login')} className="underline font-semibold">iniciar sesión</button> para solicitar este trámite.</p>
            </div>
          )}
          {user && insufficientBalance && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 mb-6">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-sm text-red-300">Saldo insuficiente. Tu saldo es {formatMoneyShort(user.balance)}. <button onClick={() => navigateTo('wallet')} className="underline font-semibold">Recarga aquí</button>.</p>
            </div>
          )}

          <button
            onClick={handlePlaceOrder}
            disabled={!user || insufficientBalance || loading || (hasFields && !allFilled)}
            className="w-full bg-gradient-to-r from-[#a800e6] to-[#c026d3] hover:from-[#8b00c0] hover:to-[#a020b0] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
            Solicitar Trámite
          </button>
        </div>
      </div>
    );
  };

  /* ─── LOGIN PAGE ──────────────────────────────────────────────────── */

  const renderLoginPage = () => (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 animate-fade-in">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#a800e6] to-[#c026d3] flex items-center justify-center mx-auto mb-4">
            <Zap className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-1">Iniciar Sesión</h1>
          <p className="text-gray-400 text-sm">Accede a tu cuenta de Nexum</p>
        </div>
        <form onSubmit={handleLogin} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-6 md:p-8 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Correo electrónico</label>
            <input type="email" required value={loginForm.email} onChange={(e) => setLoginForm(p => ({ ...p, email: e.target.value }))} placeholder="tu@email.com" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Contraseña</label>
            <input type="password" required value={loginForm.password} onChange={(e) => setLoginForm(p => ({ ...p, password: e.target.value }))} placeholder="••••••••" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-[#a800e6] to-[#c026d3] hover:from-[#8b00c0] hover:to-[#a020b0] text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50">
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />} Iniciar Sesión
          </button>
          <p className="text-center text-sm text-gray-400">
            ¿No tienes cuenta? <button type="button" onClick={() => navigateTo('register')} className="text-[#a800e6] hover:underline font-semibold">Registrarse</button>
          </p>
        </form>
      </div>
    </div>
  );

  /* ─── REGISTER PAGE ───────────────────────────────────────────────── */

  const renderRegisterPage = () => (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 animate-fade-in">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#a800e6] to-[#c026d3] flex items-center justify-center mx-auto mb-4">
            <UserPlus className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-1">Crear Cuenta</h1>
          <p className="text-gray-400 text-sm">Regístrate para comenzar a usar Nexum</p>
        </div>
        <form onSubmit={handleRegister} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-6 md:p-8 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Nombre completo</label>
            <input type="text" required value={registerForm.name} onChange={(e) => setRegisterForm(p => ({ ...p, name: e.target.value }))} placeholder="Tu nombre" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Correo electrónico</label>
            <input type="email" required value={registerForm.email} onChange={(e) => setRegisterForm(p => ({ ...p, email: e.target.value }))} placeholder="tu@email.com" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Teléfono</label>
            <input type="tel" value={registerForm.phone} onChange={(e) => setRegisterForm(p => ({ ...p, phone: e.target.value }))} placeholder="+52 55 1234 5678" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Contraseña</label>
            <input type="password" required minLength={6} value={registerForm.password} onChange={(e) => setRegisterForm(p => ({ ...p, password: e.target.value }))} placeholder="Mínimo 6 caracteres" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-[#a800e6] to-[#c026d3] hover:from-[#8b00c0] hover:to-[#a020b0] text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50">
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />} Crear Cuenta
          </button>
          <p className="text-center text-sm text-gray-400">
            ¿Ya tienes cuenta? <button type="button" onClick={() => navigateTo('login')} className="text-[#a800e6] hover:underline font-semibold">Iniciar Sesión</button>
          </p>
        </form>
      </div>
    </div>
  );

  /* ─── DASHBOARD PAGE ──────────────────────────────────────────────── */

  const renderDashboardPage = () => {
    if (!user) return null;
    const totalOrders = orders.length;
    const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'processing').length;
    const completedOrders = orders.filter(o => o.status === 'completed').length;

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1">¡Hola, {user.name}!</h1>
          <p className="text-gray-400">Bienvenido a tu panel de control</p>
        </div>

        {/* Balance card */}
        <div className="bg-gradient-to-br from-[#a800e6] to-[#c026d3] rounded-2xl p-6 md:p-8 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <span className="text-white/80 text-sm font-medium">Saldo Disponible</span>
            </div>
            <div className="text-3xl md:text-4xl font-bold text-white mb-2">{formatMoney(user.balance)}</div>
            <button onClick={() => navigateTo('wallet')} className="inline-flex items-center gap-2 text-sm font-medium text-white/90 hover:text-white bg-white/20 hover:bg-white/30 px-4 py-2 rounded-xl transition-colors">
              <CreditCard className="w-4 h-4" /> Recargar Saldo
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4 md:p-5 text-center">
            <Package className="w-6 h-6 text-gray-400 mx-auto mb-2" />
            <div className="text-2xl font-bold">{totalOrders}</div>
            <div className="text-xs text-gray-400">Total Pedidos</div>
          </div>
          <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4 md:p-5 text-center">
            <Clock className="w-6 h-6 text-yellow-400 mx-auto mb-2" />
            <div className="text-2xl font-bold">{pendingOrders}</div>
            <div className="text-xs text-gray-400">Pendientes</div>
          </div>
          <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4 md:p-5 text-center">
            <CheckCircle className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
            <div className="text-2xl font-bold">{completedOrders}</div>
            <div className="text-xs text-gray-400">Completados</div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <button onClick={() => navigateTo('wallet')} className="flex items-center gap-3 bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4 hover:border-[#a800e6]/50 transition-all">
            <div className="w-10 h-10 rounded-lg bg-[#a800e6]/10 flex items-center justify-center text-[#a800e6]"><CreditCard className="w-5 h-5" /></div>
            <div className="text-left"><div className="font-semibold text-sm">Recargar Saldo</div><div className="text-xs text-gray-400">Agregar fondos</div></div>
          </button>
          <button onClick={() => navigateTo('services')} className="flex items-center gap-3 bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4 hover:border-[#a800e6]/50 transition-all">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400"><ShoppingBag className="w-5 h-5" /></div>
            <div className="text-left"><div className="font-semibold text-sm">Ver Servicios</div><div className="text-xs text-gray-400">Explorar trámites</div></div>
          </button>
          <button onClick={() => navigateTo('orders')} className="flex items-center gap-3 bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4 hover:border-[#a800e6]/50 transition-all">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"><Package className="w-5 h-5" /></div>
            <div className="text-left"><div className="font-semibold text-sm">Mis Pedidos</div><div className="text-xs text-gray-400">Ver historial</div></div>
          </button>
        </div>

        {/* Recent orders */}
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Package className="w-5 h-5 text-[#a800e6]" /> Pedidos Recientes</h2>
            {orders.length === 0 ? (
              <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-8 text-center">
                <Package className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400">No tienes pedidos aún</p>
                <button onClick={() => navigateTo('services')} className="text-[#a800e6] text-sm hover:underline mt-2">Explorar servicios</button>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 5).map((order) => (
                  <div key={order.id} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">{order.service?.name || 'Servicio'}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColors[order.status] || statusColors.pending}`}>{statusLabels[order.status] || order.status}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>{formatDate(order.createdAt)}</span>
                      <span className="font-semibold text-white">{formatMoneyShort(order.totalPrice)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-[#a800e6]" /> Movimientos Recientes</h2>
            {transactions.length === 0 ? (
              <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-8 text-center">
                <TrendingUp className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400">No hay movimientos</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.slice(0, 5).map((tx) => (
                  <div key={tx.id} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{tx.description}</span>
                      <span className={`text-sm font-semibold ${tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {tx.amount >= 0 ? '+' : ''}{formatMoneyShort(tx.amount)}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">{formatDate(tx.createdAt)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  /* ─── ORDERS PAGE ─────────────────────────────────────────────────── */

  const renderOrdersPage = () => {
    if (!user) return null;

    const filteredOrders = orderStatusFilter === 'all' ? orders : orders.filter(o => o.status === orderStatusFilter);

    const statusTabs = [
      { key: 'all', label: 'Todos' },
      { key: 'pending', label: 'Pendientes' },
      { key: 'processing', label: 'En Proceso' },
      { key: 'completed', label: 'Completados' },
      { key: 'failed', label: 'Fallidos' },
    ];

    let inputDataParsed: Record<string, string> = {};
    try { inputDataParsed = typeof expandedOrder === 'string' && orders ? JSON.parse(orders.find(o => o.id === expandedOrder)?.inputData || '{}') : {}; } catch { /* empty */ }

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        <h1 className="text-3xl font-bold mb-6">Mis Pedidos</h1>

        {/* Status filter tabs */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
          {statusTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setOrderStatusFilter(tab.key)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${orderStatusFilter === tab.key ? 'bg-[#a800e6] text-white' : 'bg-[#25253d] text-gray-400 hover:text-white'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400 text-lg">No tienes pedidos {orderStatusFilter !== 'all' ? `con estado "${statusLabels[orderStatusFilter] || orderStatusFilter}"` : ''}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              let parsedInput: Record<string, string> = {};
              try { parsedInput = JSON.parse(order.inputData || '{}'); } catch { /* empty */ }
              let parsedResult: Record<string, string> = {};
              try { parsedResult = JSON.parse(order.resultData || '{}'); } catch { /* empty */ }

              return (
                <div key={order.id} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl overflow-hidden">
                  <button
                    onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                    className="w-full p-4 md:p-5 text-left hover:bg-[#1f1f35] transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#a800e6]/10 flex items-center justify-center text-[#a800e6]">
                          <FileText className="w-4 h-4" />
                        </div>
                        <span className="font-semibold">{order.service?.name || 'Servicio'}</span>
                      </div>
                      <span className={`text-xs px-2.5 py-1 rounded-full border ${statusColors[order.status] || statusColors.pending}`}>{statusLabels[order.status] || order.status}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm text-gray-400">
                      <span>{formatDate(order.createdAt)}</span>
                      <span className="font-semibold text-white">{formatMoneyShort(order.totalPrice)}</span>
                    </div>
                  </button>
                  {expandedOrder === order.id && (
                    <div className="px-4 md:px-5 pb-4 md:pb-5 border-t border-[#2a2a45] pt-4 animate-fade-in space-y-3">
                      {/* User submitted data */}
                      <div>
                        <h4 className="text-sm font-semibold text-gray-300 mb-2">Datos enviados:</h4>
                        <div className="bg-[#0f0f1a] rounded-lg p-3">
                          {Object.keys(parsedInput).length > 0 ? (
                            <div className="space-y-0">
                              {Object.entries(parsedInput).map(([k, v]) => (
                                <div key={k} className="flex justify-between py-1.5 text-sm border-b border-[#2a2a45] last:border-0">
                                  <span className="text-gray-400 capitalize">{String(k).replace(/_/g, ' ')}:</span>
                                  <span className="text-white font-medium">{v || '-'}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 italic">Sin datos adicionales</p>
                          )}
                        </div>
                      </div>

                      {/* Document download */}
                      {order.status === 'completed' && parsedResult.document && (parsedResult.document.startsWith('data:') || parsedResult.document.startsWith('http')) && (
                        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 flex items-center gap-3">
                          <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                          <span className="text-sm text-emerald-300 font-medium">Tu documento está listo</span>
                          <button onClick={() => downloadDocument(parsedResult.document, `${order.service?.name || 'documento'}.pdf`)} className="ml-auto text-xs text-[#a800e6] hover:underline flex items-center gap-1 font-semibold">
                            <ExternalLink className="w-3.5 h-3.5" /> Descargar Documento
                          </button>
                        </div>
                      )}

                      {/* Result data (non-document) */}
                      {order.status === 'completed' && parsedResult.result && !parsedResult.document && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-300 mb-2">Resultado:</h4>
                          <div className="bg-[#0f0f1a] rounded-lg p-3">
                            <p className="text-sm text-white">{parsedResult.result}</p>
                          </div>
                        </div>
                      )}

                      {/* Status message */}
                      {order.status === 'processing' && (
                        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 flex items-center gap-3">
                          <RefreshCw className="w-5 h-5 text-blue-400 animate-spin" />
                          <span className="text-sm text-blue-300">Tu pedido está siendo procesado. Te notificaremos cuando esté listo.</span>
                        </div>
                      )}
                      {order.status === 'pending' && (
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 flex items-center gap-3">
                          <Clock className="w-5 h-5 text-yellow-400" />
                          <span className="text-sm text-yellow-300">Tu pedido está pendiente. Pronto será atendido.</span>
                        </div>
                      )}
                      {order.status === 'failed' && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-center gap-3">
                          <XCircle className="w-5 h-5 text-red-400" />
                          <span className="text-sm text-red-300">Este pedido fue rechazado. El monto fue reembolsado a tu saldo.</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  /* ─── WALLET PAGE ─────────────────────────────────────────────────── */

  const renderWalletPage = () => {
    if (!user) return null;

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        <h1 className="text-3xl font-bold mb-6">Monedero</h1>

        {/* Balance */}
        <div className="bg-gradient-to-br from-[#a800e6] to-[#c026d3] rounded-2xl p-6 md:p-8 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative">
            <div className="flex items-center gap-3 mb-3">
              <Wallet className="w-6 h-6 text-white/80" />
              <span className="text-white/80">Saldo Disponible</span>
            </div>
            <div className="text-3xl md:text-4xl font-bold text-white">{formatMoney(user.balance)}</div>
          </div>
        </div>

        {/* Recharge section */}
        <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-6 md:p-8 mb-8">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><CreditCard className="w-5 h-5 text-[#a800e6]" /> Recargar Saldo</h2>
          <form onSubmit={handlePayment}>
            {/* Amount */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">Monto a recargar</label>
              <div className="flex gap-2 mb-3 flex-wrap">
                {[250, 500, 1000, 2000, 5000].map(amt => (
                  <button type="button" key={amt} onClick={() => setWalletAmount(String(amt))} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${walletAmount === String(amt) ? 'bg-[#a800e6] text-white' : 'bg-[#25253d] text-gray-400 hover:text-white border border-[#2a2a45]'}`}>
                    ${amt}
                  </button>
                ))}
              </div>
              <input type="number" min="250" step="0.01" required value={walletAmount} onChange={(e) => setWalletAmount(e.target.value)} placeholder="Monto minimo $250.00 MXN" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
            </div>

            {/* Bank info */}
            {siteConfig.bank_clabe && (
              <div className="mb-6 p-4 rounded-xl bg-[#0f0f1a] border border-[#2a2a45]">
                <h3 className="text-sm font-semibold text-gray-300 mb-3">Realiza tu transferencia a la siguiente cuenta:</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Banco:</span>
                    <span className="text-sm font-medium text-white">{siteConfig.bank_name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">CLABE:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-medium text-white">{siteConfig.bank_clabe}</span>
                      <button type="button" onClick={() => copyToClipboard(siteConfig.bank_clabe.replace(/\s/g, ''))} className="text-gray-400 hover:text-[#a800e6]"><Copy className="w-4 h-4" /></button>
                    </div>
                  </div>
                  {siteConfig.bank_account && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">Titular:</span>
                      <span className="text-sm font-medium text-white">{siteConfig.bank_account}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Concepto:</span>
                    <span className="text-sm font-semibold text-[#a800e6]">PANELTRAMITES</span>
                  </div>
                </div>
              </div>
            )}

            {/* Evidence upload */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">Comprobante de pago</label>
              <div className="relative">
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" id="evidence-upload" />
                <label htmlFor="evidence-upload" className="flex items-center justify-center gap-3 w-full py-6 border-2 border-dashed border-[#2a2a45] rounded-xl hover:border-[#a800e6]/50 transition-colors cursor-pointer">
                  {walletEvidence ? (
                    <>
                      <Eye className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm text-emerald-400">Comprobante cargado</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-gray-500" />
                      <span className="text-sm text-gray-400">Haz clic para subir el comprobante</span>
                    </>
                  )}
                </label>
              </div>
              {walletEvidence && (
                <div className="mt-3 relative inline-block">
                  <img src={walletEvidence} alt="Comprobante" className="max-h-32 rounded-lg border border-[#2a2a45]" />
                  <button type="button" onClick={() => setWalletEvidence('')} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button type="submit" disabled={loading || !walletAmount || !walletEvidence} className="w-full bg-gradient-to-r from-[#a800e6] to-[#c026d3] hover:from-[#8b00c0] hover:to-[#a020b0] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2">
              {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />} Enviar Solicitud
            </button>
          </form>
        </div>

        {/* Payment history */}
        <div>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Clock className="w-5 h-5 text-[#a800e6]" /> Historial de Pagos</h2>
          {payments.length === 0 ? (
            <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-8 text-center">
              <CreditCard className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">No tienes pagos registrados</p>
            </div>
          ) : (
            <div className="space-y-3">
              {payments.map((payment) => (
                <div key={payment.id} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm">{payment.reference || 'Recarga'}</div>
                    <div className="text-xs text-gray-500">{formatDate(payment.createdAt)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-sm">{formatMoneyShort(payment.amount)}</div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${payment.status === 'verified' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : payment.status === 'rejected' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'}`}>
                      {paymentStatusLabels[payment.status] || payment.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  /* ─── ADMIN PAGE ──────────────────────────────────────────────────── */

  const renderAdminPage = () => {
    if (!user || user.role !== 'admin') return null;

    const adminTabs = [
      { key: 'services' as AdminTab, label: 'Servicios', icon: <ShoppingBag className="w-4 h-4" /> },
      { key: 'apis' as AdminTab, label: 'APIs', icon: <Settings className="w-4 h-4" /> },
      { key: 'users' as AdminTab, label: 'Usuarios', icon: <Users className="w-4 h-4" /> },
      { key: 'orders' as AdminTab, label: 'Pedidos', icon: <Package className="w-4 h-4" /> },
      { key: 'payments' as AdminTab, label: 'Pagos', icon: <CreditCard className="w-4 h-4" /> },
      { key: 'notifications' as AdminTab, label: 'Avisos', icon: <Megaphone className="w-4 h-4" /> },
      { key: 'config' as AdminTab, label: 'Configuración', icon: <Settings className="w-4 h-4" /> },
    ];

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        <h1 className="text-3xl font-bold mb-6 flex items-center gap-3">
          <Shield className="w-8 h-8 text-[#a800e6]" /> Panel de Administración
        </h1>

        {/* Admin tabs */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
          {adminTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setAdminTab(tab.key)}
              className={`flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${adminTab === tab.key ? 'bg-[#a800e6] text-white' : 'bg-[#25253d] text-gray-400 hover:text-white border border-[#2a2a45]'}`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Admin - Services */}
        {adminTab === 'services' && (
          <div>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input type="text" placeholder="Buscar servicios..." value={adminServiceSearch} onChange={(e) => setAdminServiceSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAdminServiceSearch()} className="w-full bg-[#1a1a2e] border border-[#2a2a45] rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
              </div>
              <select value={adminServiceCategory} onChange={(e) => setAdminServiceCategory(e.target.value)} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl px-4 py-3 text-white outline-none focus:border-[#a800e6]">
                <option value="">Todas las categorías</option>
                {categories.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
              <button onClick={handleAdminServiceSearch} className="px-4 py-3 bg-[#25253d] border border-[#2a2a45] rounded-xl text-gray-300 hover:bg-[#2f2f4a] transition-colors">Buscar</button>
              <button onClick={openAddService} className="flex items-center gap-2 bg-gradient-to-r from-[#a800e6] to-[#c026d3] text-white text-sm font-medium py-3 px-5 rounded-xl hover:from-[#8b00c0] hover:to-[#a020b0] transition-all">
                <Plus className="w-4 h-4" /> Nuevo Servicio
              </button>
            </div>
            <div className="bg-[#1a1a2e] rounded-xl border border-[#2a2a45] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#0f0f1a] text-gray-400 text-sm uppercase">
                      <th className="text-left px-4 py-3 font-medium">Servicio</th>
                      <th className="text-left px-4 py-3 font-medium">Categoría</th>
                      <th className="text-left px-4 py-3 font-medium">Precio</th>
                      <th className="text-center px-4 py-3 font-medium">Activo</th>
                      <th className="text-right px-4 py-3 font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2a45]">
                    {services.map(s => (
                      <tr key={s.id} className="hover:bg-[#1f1f35] transition-colors">
                        <td className="px-4 py-3 font-medium text-sm">{s.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{s.category?.icon} {s.category?.name}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            defaultValue={s.price}
                            onBlur={(e) => { const val = parseFloat(e.target.value); if (val > 0) handleUpdateServicePrice(s.id, val); }}
                            className="w-28 bg-[#0f0f1a] border border-[#2a2a45] rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:border-[#a800e6]"
                            step="0.01"
                            min="0"
                          />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleToggleServiceActive(s.id, !s.active)}
                            className={`w-10 h-5 rounded-full transition-colors ${s.active ? 'bg-[#a800e6]' : 'bg-gray-600'}`}
                          >
                            <div className={`w-4 h-4 bg-white rounded-full mx-auto transition-transform ${s.active ? 'translate-x-2.5' : 'translate-x-0.5 mt-0.5'}`} />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openEditService(s)} className="text-gray-400 hover:text-blue-400" title="Editar"><Edit className="w-4 h-4" /></button>
                            <button onClick={() => handleDeleteService(s.id)} className="text-gray-400 hover:text-red-400" title="Eliminar"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Service Dialog (Add/Edit) */}
            {showServiceDialog && (
              <>
                <div className="fixed inset-0 bg-black/60 z-40" onClick={() => { setShowServiceDialog(false); setEditingService(null); }} />
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl shadow-xl w-full max-w-lg p-6 animate-fade-in">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-white">{editingService ? 'Editar Servicio' : 'Nuevo Servicio'}</h3>
                      <button onClick={() => { setShowServiceDialog(false); setEditingService(null); }} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                    </div>
                    <form onSubmit={editingService ? handleEditService : handleAddService} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Nombre del Servicio</label>
                        <input type="text" value={serviceForm.name} onChange={(e) => setServiceForm(p => ({ ...p, name: e.target.value }))} required className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] outline-none" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Descripcion</label>
                        <textarea value={serviceForm.description} onChange={(e) => setServiceForm(p => ({ ...p, description: e.target.value }))} rows={2} className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] outline-none resize-none" placeholder="Descripcion breve del servicio" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1.5">Precio (MXN)</label>
                          <input type="number" value={serviceForm.price} onChange={(e) => setServiceForm(p => ({ ...p, price: e.target.value }))} required min="0" step="0.01" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] outline-none" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1.5">Tiempo de Entrega</label>
                          <input type="text" value={serviceForm.deliveryTime} onChange={(e) => setServiceForm(p => ({ ...p, deliveryTime: e.target.value }))} className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] outline-none" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Categoría</label>
                        <select value={serviceForm.categorySlug} onChange={(e) => setServiceForm(p => ({ ...p, categorySlug: e.target.value }))} required className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white outline-none focus:border-[#a800e6]">
                          <option value="">Seleccionar categoría</option>
                          {categories.map(c => <option key={c.id} value={c.slug}>{c.icon} {c.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Campos Requeridos (JSON)</label>
                        <textarea value={serviceForm.requiresData} onChange={(e) => setServiceForm(p => ({ ...p, requiresData: e.target.value }))} rows={3} className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] outline-none font-mono text-sm" placeholder='["campo1","campo2"]' />
                      </div>
                      <div className="flex gap-3 pt-2">
                        <button type="button" onClick={() => { setShowServiceDialog(false); setEditingService(null); }} className="flex-1 py-3 px-4 bg-[#25253d] border border-[#2a2a45] rounded-xl text-gray-300 hover:bg-[#2f2f4a] transition-colors">Cancelar</button>
                        <button type="submit" className="flex-1 py-3 px-4 bg-gradient-to-r from-[#a800e6] to-[#c026d3] rounded-xl text-white font-semibold hover:from-[#8b00c0] hover:to-[#a020b0] transition-all">{editingService ? 'Guardar Cambios' : 'Crear Servicio'}</button>
                      </div>
                    </form>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Admin - APIs */}
        {adminTab === 'apis' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">APIs Configuradas</h2>
              <button onClick={() => { setApiForm({ name: '', baseUrl: '', apiKey: '', headers: '{}' }); setEditingApi(null); setShowApiDialog(true); }} className="flex items-center gap-2 bg-gradient-to-r from-[#a800e6] to-[#c026d3] text-white text-sm font-medium py-2.5 px-4 rounded-xl hover:from-[#8b00c0] hover:to-[#a020b0] transition-all">
                <Plus className="w-4 h-4" /> Agregar API
              </button>
            </div>

            {adminApis.length === 0 ? (
              <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-8 text-center">
                <Settings className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400">No hay APIs configuradas</p>
              </div>
            ) : (
              <div className="space-y-3">
                {adminApis.map(apiItem => (
                  <div key={apiItem.id} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-5">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold">{apiItem.name}</h3>
                        <p className="text-sm text-gray-400 mt-1 font-mono">{apiItem.baseUrl}</p>
                      </div>
                      <span className={`text-xs px-2.5 py-1 rounded-full border ${apiItem.enabled ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-gray-500/20 text-gray-400 border-gray-500/30'}`}>
                        {apiItem.enabled ? 'Activa' : 'Inactiva'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                      <span>{apiItem._count?.services || 0} servicios vinculados</span>
                      <span>•</span>
                      <span>Key: {apiItem.apiKey ? '••••••••' + apiItem.apiKey.slice(-4) : 'N/A'}</span>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => { setApiForm({ name: apiItem.name, baseUrl: apiItem.baseUrl, apiKey: apiItem.apiKey, headers: apiItem.headers }); setEditingApi(apiItem); setShowApiDialog(true); }} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-[#25253d] text-gray-300 rounded-lg hover:bg-[#2f2f4a] transition-colors">
                        <Edit className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button onClick={() => handleDeleteApi(apiItem.id)} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* API Dialog */}
            {showApiDialog && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-black/60" onClick={() => setShowApiDialog(false)} />
                <div className="relative w-full max-w-lg bg-[#1a1a2e] border border-[#2a2a45] rounded-2xl p-6 animate-fade-in">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold">{editingApi ? 'Editar API' : 'Agregar API'}</h2>
                    <button onClick={() => setShowApiDialog(false)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                  </div>
                  <form onSubmit={handleSaveApi} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Nombre</label>
                      <input type="text" required value={apiForm.name} onChange={(e) => setApiForm(p => ({ ...p, name: e.target.value }))} placeholder="Nombre de la API" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Base URL</label>
                      <input type="url" required value={apiForm.baseUrl} onChange={(e) => setApiForm(p => ({ ...p, baseUrl: e.target.value }))} placeholder="https://api.example.com" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">API Key</label>
                      <input type="password" value={apiForm.apiKey} onChange={(e) => setApiForm(p => ({ ...p, apiKey: e.target.value }))} placeholder="sk-..." className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Headers (JSON)</label>
                      <textarea value={apiForm.headers} onChange={(e) => setApiForm(p => ({ ...p, headers: e.target.value }))} rows={3} placeholder='{"Authorization": "Bearer ..."}' className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none resize-none font-mono text-sm" />
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button type="button" onClick={() => setShowApiDialog(false)} className="flex-1 py-3 px-4 bg-[#25253d] text-gray-300 rounded-xl font-medium hover:bg-[#2f2f4a] transition-colors">Cancelar</button>
                      <button type="submit" className="flex-1 py-3 px-4 bg-gradient-to-r from-[#a800e6] to-[#c026d3] text-white rounded-xl font-semibold hover:from-[#8b00c0] hover:to-[#a020b0] transition-all">Guardar</button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Admin - Users */}
        {adminTab === 'users' && (
          <div>
            <h2 className="text-lg font-semibold mb-6">Usuarios</h2>
            <div className="bg-[#1a1a2e] rounded-xl border border-[#2a2a45] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#0f0f1a] text-gray-400 text-sm uppercase">
                      <th className="text-left px-4 py-3 font-medium">Nombre</th>
                      <th className="text-left px-4 py-3 font-medium">Email</th>
                      <th className="text-left px-4 py-3 font-medium">Saldo</th>
                      <th className="text-left px-4 py-3 font-medium">Rol</th>
                      <th className="text-right px-4 py-3 font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2a45]">
                    {adminUsers.map(u => (
                      <tr key={u.id} className="hover:bg-[#1f1f35] transition-colors">
                        <td className="px-4 py-3 font-medium text-sm">{u.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{u.email}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            defaultValue={u.balance || 0}
                            onBlur={(e) => { const val = parseFloat(e.target.value); if (!isNaN(val)) handleUpdateUser(u.id, { balance: val }); }}
                            className="w-28 bg-[#0f0f1a] border border-[#2a2a45] rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:border-[#a800e6]"
                            step="0.01"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => handleUpdateUser(u.id, { role: u.role === 'admin' ? 'customer' : 'admin' })} className={`text-xs px-2.5 py-1 rounded-full font-medium ${u.role === 'admin' ? 'bg-[#a800e6]/20 text-[#a800e6] border border-[#a800e6]/30' : 'bg-[#25253d] text-gray-400 border border-[#2a2a45]'}`}>
                            {u.role === 'admin' ? 'Admin' : 'Cliente'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => handleUpdateUser(u.id, { name: u.name })} className="text-[#a800e6] text-sm hover:underline font-medium">Guardar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Admin - Orders */}
        {adminTab === 'orders' && (
          <div>
            <h2 className="text-lg font-semibold mb-6">Todos los Pedidos</h2>
            <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
              {['all', 'pending', 'processing', 'completed', 'failed', 'cancelled'].map(status => (
                <button key={status} onClick={() => setOrderStatusFilter(status)} className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${orderStatusFilter === status ? 'bg-[#a800e6] text-white' : 'bg-[#25253d] text-gray-400 hover:text-white'}`}>
                  {status === 'all' ? 'Todos' : statusLabels[status] || status}
                </button>
              ))}
            </div>
            <div className="space-y-3">
              {adminOrders.filter(o => orderStatusFilter === 'all' || o.status === orderStatusFilter).slice(0, 50).map(order => {
                let parsedInput: Record<string, string> = {};
                try { parsedInput = JSON.parse(order.inputData || '{}'); } catch { /* empty */ }
                let parsedResult: Record<string, string> = {};
                try { parsedResult = JSON.parse(order.resultData || '{}'); } catch { /* empty */ }
                const hasDocument = parsedResult.document && (parsedResult.document.startsWith('data:') || parsedResult.document.startsWith('http'));

                return (
                  <div key={order.id} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl overflow-hidden">
                    {/* Order header - always visible */}
                    <div className="p-4 md:p-5">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-[#a800e6]/10 flex items-center justify-center text-[#a800e6]">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-semibold">{order.service?.name || 'Servicio'}</p>
                            <p className="text-sm text-gray-400">{order.user?.name || 'N/A'} &middot; {order.user?.email || ''}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className={`text-xs px-2.5 py-1 rounded-full border ${statusColors[order.status] || statusColors.pending}`}>{statusLabels[order.status] || order.status}</span>
                          <span className="text-sm font-semibold">{formatMoneyShort(order.totalPrice)}</span>
                          <span className="text-sm text-gray-500">{formatDate(order.createdAt)}</span>
                          <button
                            onClick={() => { setExpandedAdminOrder(expandedAdminOrder === order.id ? null : order.id); if (expandedAdminOrder === order.id) setAdminOrderResultFile(null); }}
                            className="text-gray-400 hover:text-[#a800e6] transition-colors flex items-center gap-1"
                          >
                            {expandedAdminOrder === order.id ? <ChevronLeft className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            <span className="text-xs">Detalles</span>
                          </button>
                        </div>
                      </div>

                      {/* Expanded detail panel */}
                      {expandedAdminOrder === order.id && (
                        <div className="mt-4 pt-4 border-t border-[#2a2a45] animate-fade-in space-y-4">
                          {/* User submitted data */}
                          <div>
                            <h4 className="text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2"><Eye className="w-4 h-4 text-[#a800e6]" /> Datos ingresados por el usuario:</h4>
                            <div className="bg-[#0f0f1a] rounded-lg p-3">
                              {Object.keys(parsedInput).length > 0 ? (
                                <div className="space-y-0">
                                  {Object.entries(parsedInput).map(([k, v]) => (
                                    <div key={k} className="flex justify-between py-2 text-sm border-b border-[#2a2a45] last:border-0">
                                      <span className="text-gray-400 capitalize">{String(k).replace(/_/g, ' ')}:</span>
                                      <span className="text-white font-medium">{v || '-'}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm text-gray-500 italic">El usuario no ingresó datos adicionales</p>
                              )}
                            </div>
                          </div>

                          {/* Document already uploaded */}
                          {hasDocument && (
                            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 flex items-center gap-3">
                              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                              <span className="text-sm text-emerald-300 font-medium">Documento entregado al usuario</span>
                              <button onClick={() => downloadDocument(parsedResult.document, `${order.service?.name || 'documento'}.pdf`)} className="ml-auto text-xs text-[#a800e6] hover:underline flex items-center gap-1">
                                <ExternalLink className="w-3.5 h-3.5" /> Ver / Descargar
                              </button>
                            </div>
                          )}

                          {/* Actions: change status + upload document */}
                          {order.status !== 'completed' && order.status !== 'cancelled' && (
                            <div className="bg-[#0f0f1a] rounded-lg p-4 space-y-4">
                              <h4 className="text-sm font-semibold text-gray-300 flex items-center gap-2"><Settings className="w-4 h-4 text-[#a800e6]" /> Acciones del administrador:</h4>

                              {/* Status buttons */}
                              <div className="flex flex-wrap gap-2">
                                {order.status !== 'pending' && (
                                  <button onClick={() => handleUpdateOrderStatus(order.id, 'pending')} className="px-3 py-2 text-xs font-medium rounded-lg bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-500/20 transition-colors">
                                    Pendiente
                                  </button>
                                )}
                                {order.status !== 'processing' && (
                                  <button onClick={() => handleUpdateOrderStatus(order.id, 'processing')} className="px-3 py-2 text-xs font-medium rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/30 hover:bg-blue-500/20 transition-colors">
                                    En Proceso
                                  </button>
                                )}
                                <button onClick={() => handleUpdateOrderStatus(order.id, 'failed')} className="px-3 py-2 text-xs font-medium rounded-lg bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 transition-colors">
                                  Rechazar / Reembolsar
                                </button>
                              </div>

                              {/* Upload document and complete */}
                              <div className="border-t border-[#2a2a45] pt-4">
                                <h5 className="text-xs font-semibold text-gray-400 mb-3 uppercase tracking-wider">Completar con documento resultado</h5>
                                <div className="flex flex-col sm:flex-row gap-3">
                                  <label className="flex-1 cursor-pointer">
                                    <div className={`flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed rounded-xl text-sm transition-colors ${adminOrderResultFile ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10' : 'border-[#2a2a45] text-gray-400 hover:border-[#a800e6] hover:text-[#a800e6]'}`}>
                                      <Upload className="w-4 h-4" />
                                      {adminOrderResultFile ? 'Archivo seleccionado' : 'Seleccionar documento (PDF, imagen)'}
                                    </div>
                                    <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={handleAdminFileUpload} className="hidden" />
                                  </label>
                                  <button
                                    onClick={() => handleCompleteOrderWithFile(order.id)}
                                    className="px-5 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-sm font-semibold rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all flex items-center justify-center gap-2"
                                  >
                                    <CheckCircle className="w-4 h-4" /> Completar
                                  </button>
                                </div>
                              </div>

                              {/* Complete without document */}
                              <div className="border-t border-[#2a2a45] pt-3">
                                <button onClick={() => handleUpdateOrderStatus(order.id, 'completed')} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
                                  Marcar como completado sin documento
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {adminOrders.filter(o => orderStatusFilter === 'all' || o.status === orderStatusFilter).length === 0 && (
                <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-8 text-center">
                  <Package className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-400">No hay pedidos {orderStatusFilter !== 'all' ? `con estado "${statusLabels[orderStatusFilter] || orderStatusFilter}"` : ''}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Admin - Payments */}
        {adminTab === 'payments' && (
          <div>
            <h2 className="text-lg font-semibold mb-6">Solicitudes de Pago</h2>
            <div className="space-y-3">
              {adminPayments.length === 0 ? (
                <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-8 text-center">
                  <CreditCard className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-400">No hay solicitudes de pago</p>
                </div>
              ) : (
                adminPayments.map(payment => (
                  <div key={payment.id} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="font-semibold">{payment.user?.name || 'Usuario'}</span>
                          <span className="text-sm text-gray-400">{payment.user?.email}</span>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-400">
                          <span>Monto: <span className="font-semibold text-white">{formatMoney(payment.amount)}</span></span>
                          <span>Ref: {payment.reference || '-'}</span>
                          <span>{formatDate(payment.createdAt)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {payment.evidence && (
                          <a href={payment.evidence} target="_blank" rel="noopener noreferrer" className="text-[#a800e6] hover:text-purple-300 flex items-center gap-1 text-sm">
                            <ImageIcon className="w-4 h-4" /> Ver comprobante
                          </a>
                        )}
                        <span className={`text-xs px-2.5 py-1 rounded-full border ${payment.status === 'verified' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : payment.status === 'rejected' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'}`}>
                          {paymentStatusLabels[payment.status] || payment.status}
                        </span>
                        {payment.status === 'pending' && (
                          <>
                            <button onClick={() => handleUpdatePaymentStatus(payment.id, 'verified')} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-emerald-500/10 text-emerald-400 rounded-lg hover:bg-emerald-500/20 transition-colors">
                              <CheckCircle className="w-3.5 h-3.5" /> Verificar
                            </button>
                            <button onClick={() => handleUpdatePaymentStatus(payment.id, 'rejected')} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors">
                              <XCircle className="w-3.5 h-3.5" /> Rechazar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Admin - Avisos / Notifications */}
        {adminTab === 'notifications' && (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Send notification form */}
            <div>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Megaphone className="w-5 h-5 text-[#a800e6]" /> Enviar Aviso</h2>
              <form onSubmit={handleSendNotification} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Título</label>
                  <input type="text" value={notifForm.title} onChange={(e) => setNotifForm(p => ({ ...p, title: e.target.value }))} required placeholder="Ej: Mantenimiento programado" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Mensaje</label>
                  <textarea value={notifForm.message} onChange={(e) => setNotifForm(p => ({ ...p, message: e.target.value }))} required rows={4} placeholder="Escribe el mensaje del aviso..." className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] outline-none resize-none" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Tipo</label>
                    <select value={notifForm.type} onChange={(e) => setNotifForm(p => ({ ...p, type: e.target.value }))} className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white outline-none focus:border-[#a800e6]">
                      <option value="info">Información</option>
                      <option value="order">Pedido</option>
                      <option value="alert">Alerta</option>
                      <option value="announcement">Anuncio</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Enviar a</label>
                    <select value={notifForm.userId} onChange={(e) => setNotifForm(p => ({ ...p, userId: e.target.value }))} className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white outline-none focus:border-[#a800e6]">
                      <option value="">Todos los usuarios</option>
                      {adminUsers.filter(u => u.role !== 'admin').map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button type="submit" className="w-full bg-gradient-to-r from-[#a800e6] to-[#c026d3] hover:from-[#8b00c0] hover:to-[#a020b0] text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2">
                  <Megaphone className="w-5 h-5" /> {notifForm.userId ? 'Enviar a Usuario' : 'Enviar a Todos'}
                </button>
              </form>
            </div>

            {/* Notification history */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Historial de Avisos</h2>
              <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl overflow-hidden max-h-[500px] overflow-y-auto">
                {adminNotifications.length === 0 ? (
                  <p className="text-sm text-gray-500 p-6 text-center">No hay avisos enviados</p>
                ) : (
                  <div className="divide-y divide-[#2a2a45]">
                    {adminNotifications.map(n => (
                      <div key={n.id} className="px-4 py-3 hover:bg-[#1f1f35] transition-colors">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs px-2 py-0.5 rounded-full ${n.type === 'alert' ? 'bg-red-500/20 text-red-400' : n.type === 'order' ? 'bg-blue-500/20 text-blue-400' : n.type === 'announcement' ? 'bg-purple-500/20 text-purple-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                                {n.type === 'alert' ? 'Alerta' : n.type === 'order' ? 'Pedido' : n.type === 'announcement' ? 'Anuncio' : 'Info'}
                              </span>
                              <p className="text-sm font-medium text-white">{n.title}</p>
                            </div>
                            <p className="text-xs text-gray-400 mt-1">{n.message}</p>
                            {n.user && <p className="text-xs text-gray-500 mt-1">Para: {n.user.name}</p>}
                            <p className="text-xs text-gray-600 mt-1">{formatDate(n.createdAt)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Admin - Config */}
        {adminTab === 'config' && (
          <div>
            <h2 className="text-lg font-semibold mb-6">Configuración del Sitio</h2>
            <form onSubmit={handleSaveConfig} className="bg-[#1a1a2e] border border-[#2a2a45] rounded-xl p-6 md:p-8 max-w-2xl">
              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Nombre del Banco</label>
                  <input type="text" value={adminConfig.bank_name} onChange={(e) => setAdminConfig(p => ({ ...p, bank_name: e.target.value }))} placeholder="BBVA, Santander..." className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">CLABE</label>
                  <input type="text" value={adminConfig.bank_clabe} onChange={(e) => setAdminConfig(p => ({ ...p, bank_clabe: e.target.value }))} placeholder="18 dígitos" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">No. de Cuenta</label>
                  <input type="text" value={adminConfig.bank_account} onChange={(e) => setAdminConfig(p => ({ ...p, bank_account: e.target.value }))} placeholder="Número de cuenta" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">WhatsApp</label>
                  <input type="text" value={adminConfig.whatsapp} onChange={(e) => setAdminConfig(p => ({ ...p, whatsapp: e.target.value }))} placeholder="+52 55 1234 5678" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Email de Soporte</label>
                  <input type="email" value={adminConfig.support_email} onChange={(e) => setAdminConfig(p => ({ ...p, support_email: e.target.value }))} placeholder="soporte@nexum.com" className="w-full bg-[#0f0f1a] border border-[#2a2a45] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:border-[#a800e6] focus:ring-1 focus:ring-[#a800e6]/50 outline-none" />
                </div>
              </div>
              <button type="submit" className="bg-gradient-to-r from-[#a800e6] to-[#c026d3] hover:from-[#8b00c0] hover:to-[#a020b0] text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center gap-2">
                <CheckCircle className="w-5 h-5" /> Guardar Configuración
              </button>
            </form>
          </div>
        )}
      </div>
    );
  };

  /* ─── MAIN RENDER ─────────────────────────────────────────────────── */

  return (
    <div className="min-h-screen flex flex-col">
      {renderNavbar()}
      <main className="flex-1">
        {page === 'home' && renderHomePage()}
        {page === 'services' && renderServicesPage()}
        {page === 'service-detail' && renderServiceDetailPage()}
        {page === 'login' && renderLoginPage()}
        {page === 'register' && renderRegisterPage()}
        {page === 'dashboard' && renderDashboardPage()}
        {page === 'orders' && renderOrdersPage()}
        {page === 'wallet' && renderWalletPage()}
        {page === 'admin' && renderAdminPage()}
      </main>
    </div>
  );
}

/* ─── Send icon (used in wallet) ─────────────────────────────────────── */
function Send({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 2L11 13" /><path d="M22 2L15 22L11 13L2 9L22 2Z" />
    </svg>
  );
}
