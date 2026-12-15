import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertCircle, AlertTriangle, ArrowDownRight, ArrowUpRight, BarChart3, Bell,
  Boxes, CalendarDays, Check, CheckCircle2, ChefHat, ChevronDown, ChevronLeft, ChevronRight,
  CircleDollarSign, ClipboardList, Clock3, Download, FileBarChart2, FileUp, Filter, Leaf,
  Lightbulb, Menu, Package, Pencil, Plus, RefreshCw, Search, Settings, ShieldCheck, ShoppingCart,
  Sprout, Trash2, TrendingDown, TrendingUp, Utensils, Wallet, X,
} from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie,
  PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { categories, initialSettings, makeId, sampleConsumption, sampleInventory, sampleWaste, wasteReasons } from './data.js';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'expiration', label: 'Expiration tracker', icon: CalendarDays },
  { id: 'waste', label: 'Food waste', icon: Leaf },
  { id: 'risk', label: 'Risk analysis', icon: ShieldCheck },
  { id: 'purchasing', label: 'Smart purchasing', icon: ShoppingCart },
  { id: 'insights', label: 'Business insights', icon: Lightbulb },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];
const C = ['#1d6a4c', '#e69a3c', '#79ad8d', '#da7151', '#4c8b73', '#efc167', '#9c785d', '#51705f'];
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const shiftDate = (iso, days) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };
const dayDiff = (date) => Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${todayISO()}T00:00:00`).getTime()) / 86400000);
const dateLabel = (date, opts = { month: 'short', day: 'numeric' }) => date ? new Date(`${date}T12:00:00`).toLocaleDateString('en-PK', opts) : '—';
const money = (value, currency = 'PKR') => `${currency} ${Math.round(Number(value || 0)).toLocaleString('en-PK')}`;
const compactMoney = (value, currency = 'PKR') => `${currency} ${new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value || 0))}`;
const readStore = (key, fallback) => { try { const raw = localStorage.getItem(`foodsave:${key}`); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const validISODate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const [year, month, date] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, date));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === date;
};
const csvCell = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
const downloadCSV = (filename, rows) => {
  const headers = rows.length ? Object.keys(rows[0]) : ['message'];
  const body = [headers.map(csvCell).join(','), ...rows.map((row) => headers.map((key) => csvCell(row[key])).join(','))].join('\r\n');
  const blob = new Blob([`\uFEFF${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
};
const parseCSV = (text) => {
  const rows = []; let row = []; let cell = ''; let quoted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '"' && quoted && input[i + 1] === '"') { cell += '"'; i += 1; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && input[i + 1] === '\n') i += 1;
      row.push(cell.trim()); cell = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  if (!rows.length) return [];
  const headers = rows.shift().map((h) => h.toLowerCase().replaceAll(' ', '').replaceAll('_', ''));
  return rows.map((values) => Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ''])));
};

function App() {
  const [inventory, setInventory] = useState(() => readStore('inventory', sampleInventory));
  const [waste, setWaste] = useState(() => readStore('waste', sampleWaste));
  const [consumption] = useState(() => readStore('consumption', sampleConsumption));
  const [settings, setSettings] = useState(() => readStore('settings', initialSettings));
  const [activity, setActivity] = useState(() => {
    const saved = readStore('activity', null);
    return Array.isArray(saved) && saved.length ? saved : [
      { id: 'a1', title: 'Sample inventory loaded', detail: '18 fictional ingredients added', date: todayISO(), icon: 'package' },
      { id: 'a2', title: 'Historical waste imported', detail: '15 fictional records included', date: todayISO(), icon: 'leaf' },
      { id: 'a3', title: 'Consumption history ready', detail: '20 sample records available', date: todayISO(), icon: 'activity' },
    ];
  });
  const [page, setPage] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState(null);
  const [editing, setEditing] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => { localStorage.setItem('foodsave:inventory', JSON.stringify(inventory)); }, [inventory]);
  useEffect(() => { localStorage.setItem('foodsave:waste', JSON.stringify(waste)); }, [waste]);
  useEffect(() => { localStorage.setItem('foodsave:consumption', JSON.stringify(consumption)); }, [consumption]);
  useEffect(() => { localStorage.setItem('foodsave:settings', JSON.stringify(settings)); }, [settings]);
  useEffect(() => { localStorage.setItem('foodsave:activity', JSON.stringify(activity)); }, [activity]);
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(''), 3200); };
  const log = (title, detail, icon = 'activity') => setActivity((prev) => [{ id: makeId('act'), title, detail, date: todayISO(), icon }, ...prev].slice(0, 12));
  const go = (id) => { setPage(id); setMobileOpen(false); setQuery(''); };

  const risks = useMemo(() => inventory.map((item) => {
    const days = dayDiff(item.expirationDate);
    const expected = Number(item.dailyConsumption || 0) * Math.max(0, days);
    const excess = Math.max(0, Number(item.quantity) - expected);
    const loss = excess * Number(item.unitPrice || 0);
    const urgency = days < 0 ? 40 : days <= 1 ? 34 : days <= 3 ? 28 : days <= 7 ? 18 : days <= 14 ? 8 : 0;
    const excessPart = item.quantity > 0 ? (excess / item.quantity) * 45 : 0;
    const recentWaste = waste.filter((w) => w.ingredientId === item.id && dayDiff(w.date) >= -90).reduce((sum, w) => sum + Number(w.quantity || 0), 0);
    const historyPart = clamp((recentWaste / Math.max(1, Number(item.quantity))) * 15, 0, 15);
    const score = Math.round(clamp(urgency + excessPart + historyPart, 0, 100));
    const level = score >= 65 ? 'High' : score >= 35 ? 'Medium' : 'Low';
    const reasons = [];
    if (days < 0) reasons.push(`Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`);
    else if (days <= 3) reasons.push(`Expires in ${days} day${days === 1 ? '' : 's'}`);
    else if (days <= 7) reasons.push('Expires within 7 days');
    if (excess > 0) reasons.push(`${excess.toFixed(1)} ${item.unit} exceeds expected use`);
    if (recentWaste > 0) reasons.push(`${recentWaste.toFixed(1)} ${item.unit} wasted in the last 90 days`);
    return { ...item, days, expected, excess, loss, score, level, reasons, recentWaste };
  }), [inventory, waste]);

  const metric = useMemo(() => {
    const value = inventory.reduce((s, item) => s + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0);
    const losses = waste.reduce((s, item) => s + Number(item.quantity || 0) * Number(item.unitCost || 0), 0);
    const near = inventory.filter((item) => { const d = dayDiff(item.expirationDate); return d >= 0 && d <= 7; }).length;
    const high = risks.filter((item) => item.level === 'High').length;
    const quantityByUnit = waste.reduce((o, w) => { o[w.unit] = (o[w.unit] || 0) + Number(w.quantity || 0); return o; }, {});
    return { value, losses, near, high, savings: risks.reduce((s, item) => s + item.loss, 0), quantityByUnit };
  }, [inventory, waste, risks]);

  const addInventory = (form) => {
    const next = { ...form, id: editing?.id || makeId('ing'), quantity: Number(form.quantity), unitPrice: Number(form.unitPrice), minStock: Number(form.minStock), dailyConsumption: Number(form.dailyConsumption) };
    if (editing) {
      setInventory((prev) => prev.map((x) => x.id === editing.id ? next : x));
      log('Ingredient updated', `${next.name} details saved`, 'package'); notify(`${next.name} updated`);
    } else {
      setInventory((prev) => [next, ...prev]);
      log('Ingredient added', `${next.name} · ${next.quantity} ${next.unit}`, 'package'); notify(`${next.name} added to inventory`);
    }
    setModal(null); setEditing(null);
  };
  const deleteInventory = (item) => {
    if (!window.confirm(`Delete ${item.name} from inventory? Existing waste history will be kept.`)) return;
    setInventory((prev) => prev.filter((x) => x.id !== item.id));
    log('Ingredient deleted', `${item.name} removed from inventory`, 'package'); notify(`${item.name} deleted`);
  };
  const addWaste = (form) => {
    const item = inventory.find((x) => x.id === form.ingredientId);
    if (!item) { notify('Choose an ingredient still in inventory'); return; }
    const quantity = Number(form.quantity);
    const currentStock = Number(item.quantity);
    const previous = editing;
    const available = currentStock + (previous?.deducted && previous.ingredientId === item.id ? Number(previous.quantity) : 0);
    if (quantity <= 0 || quantity > available) { notify(`Enter a quantity from 0.01 to ${available} ${item.unit}`); return; }
    const record = { ...form, id: previous?.id || makeId('waste'), ingredientName: item.name, unit: item.unit, quantity, unitCost: Number(item.unitPrice), deducted: previous ? Boolean(previous.deducted) : true };
    if (!previous || previous.deducted) {
      setInventory((prev) => prev.map((x) => x.id === item.id ? { ...x, quantity: available - quantity } : x));
      if (previous?.deducted && previous.ingredientId !== item.id) {
        setInventory((prev) => prev.map((x) => x.id === previous.ingredientId ? { ...x, quantity: Number(x.quantity) + Number(previous.quantity) } : x));
      }
    }
    setWaste((prev) => previous ? prev.map((x) => x.id === previous.id ? record : x) : [record, ...prev]);
    log(previous ? 'Waste record updated' : 'Food waste recorded', `${quantity} ${item.unit} ${item.name} · ${money(quantity * item.unitPrice, settings.currency)}`, 'leaf');
    notify(previous ? 'Waste record updated and stock reconciled' : 'Waste recorded and inventory updated'); setModal(null); setEditing(null);
  };
  const deleteWaste = (record) => {
    if (!window.confirm(`Delete this ${record.quantity} ${record.unit} waste record?${record.deducted ? ' The quantity will be returned to inventory.' : ''}`)) return;
    if (record.deducted) setInventory((prev) => prev.map((x) => x.id === record.ingredientId ? { ...x, quantity: Number(x.quantity) + Number(record.quantity) } : x));
    setWaste((prev) => prev.filter((x) => x.id !== record.id));
    log('Waste record deleted', `${record.ingredientName} · ${record.quantity} ${record.unit}`, 'leaf'); notify('Waste record deleted');
  };
  const importInventory = async (file) => {
    if (!file) return;
    try {
      const parsed = parseCSV(await file.text());
      const rows = parsed.map((r) => ({
        id: makeId('ing'), name: r.name || r.ingredient || '', category: categories.includes(r.category) ? r.category : 'Other',
        quantity: Number(r.quantity), unit: r.unit || 'kg', unitPrice: Number(r.unitprice || r.price),
        purchaseDate: r.purchasedate || r.purchased || todayISO(), expirationDate: r.expirationdate || r.expiry || '',
        supplier: r.supplier || 'Imported', minStock: Number(r.minstock || 0), dailyConsumption: Number(r.dailyconsumption || 0),
      }));
      if (!rows.length || rows.some((x) => !x.name || !validISODate(x.purchaseDate) || !validISODate(x.expirationDate) || !Number.isFinite(x.quantity) || x.quantity < 0 || !Number.isFinite(x.unitPrice) || x.unitPrice < 0 || !Number.isFinite(x.minStock) || x.minStock < 0 || !Number.isFinite(x.dailyConsumption) || x.dailyConsumption < 0)) {
        notify('Import not applied: check the CSV columns, dates, quantity and unit price'); return;
      }
      setInventory((prev) => [...rows, ...prev]); log('Inventory CSV imported', `${rows.length} ingredient rows added`, 'package');
      notify(`${rows.length} ingredient${rows.length === 1 ? '' : 's'} imported`);
    } catch { notify('Could not read this CSV file'); }
    if (fileRef.current) fileRef.current.value = '';
  };

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Leaf size={20} strokeWidth={2.4} /></div><div><strong>foodsave</strong><span>SMARTER KITCHENS</span></div><button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <button className="restaurant-switch" onClick={() => go('settings')}><span className="restaurant-avatar"><ChefHat size={17} /></span><span><b>{settings.restaurantName}</b><small>Restaurant plan</small></span><ChevronDown size={15} className="muted" /></button>
      <div className="nav-label">MENU</div>
      <nav className="nav-list">{NAV.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => go(id)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{id === 'expiration' && metric.near > 0 && <em>{metric.near}</em>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="waste-tip"><span className="tip-icon"><Sprout size={17} /></span><strong>Small changes add up</strong><p>Track today, save tomorrow. Your kitchen can make a difference.</p><button onClick={() => go('insights')}>Explore insights <ChevronRight size={14} /></button></div><div className="fictional-note"><span className="dot" /> Fictional demo data · saved on this device</div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20} /></button><div className="breadcrumb">Workspace <ChevronRight size={14} /> <strong>{NAV.find((x) => x.id === page)?.label}</strong></div><div className="topbar-actions"><label className="global-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ingredients…" aria-label="Search ingredients" /><kbd>⌘ K</kbd></label><button className="top-icon" title={`${metric.near} ingredients expiring soon`} onClick={() => go('expiration')}><Bell size={18} />{metric.near > 0 && <i />}</button><div className="top-divider" /><button className="profile-chip" onClick={() => go('settings')}><span className="profile-avatar">GB</span><span><b>GreenBite</b><small>Administrator</small></span><ChevronDown size={14} /></button></div></header>
      <div className="content-area">
        {page === 'dashboard' && <Dashboard inventory={inventory} waste={waste} risks={risks} metric={metric} activity={activity} currency={settings.currency} onNavigate={go} />}
        {page === 'inventory' && <InventoryPage inventory={inventory} currency={settings.currency} query={query} onSearch={setQuery} onAdd={() => { setEditing(null); setModal('inventory'); }} onEdit={(item) => { setEditing(item); setModal('inventory'); }} onDelete={deleteInventory} onExport={() => downloadCSV('foodsave-inventory.csv', inventory.map((x) => ({ name: x.name, category: x.category, quantity: x.quantity, unit: x.unit, unitPrice: x.unitPrice, purchaseDate: x.purchaseDate, expirationDate: x.expirationDate, supplier: x.supplier, minStock: x.minStock, dailyConsumption: x.dailyConsumption })))} onImport={() => fileRef.current?.click()} />}
        {page === 'expiration' && <ExpirationPage inventory={inventory} currency={settings.currency} query={query} onSearch={setQuery} />}
        {page === 'waste' && <WastePage inventory={inventory} waste={waste} currency={settings.currency} query={query} onSearch={setQuery} onAdd={() => { setEditing(null); setModal('waste'); }} onEdit={(record) => { setEditing(record); setModal('waste'); }} onDelete={deleteWaste} />}
        {page === 'risk' && <RiskPage risks={risks} currency={settings.currency} />}
        {page === 'purchasing' && <PurchasingPage inventory={inventory} settings={settings} setSettings={setSettings} currency={settings.currency} />}
        {page === 'insights' && <InsightsPage inventory={inventory} waste={waste} consumption={consumption} risks={risks} currency={settings.currency} />}
        {page === 'reports' && <ReportsPage inventory={inventory} waste={waste} risks={risks} consumption={consumption} settings={settings} />}
        {page === 'settings' && <SettingsPage settings={settings} setSettings={setSettings} onRestore={() => { if (window.confirm('Restore the fictional GreenBite sample data? Current inventory and waste records will be replaced.')) { setInventory(sampleInventory); setWaste(sampleWaste); setActivity([{ id: makeId('act'), title: 'Sample data restored', detail: 'Fictional GreenBite demo set loaded', date: todayISO(), icon: 'refresh' }]); notify('Sample data restored'); } }} onReset={() => { if (window.confirm('Reset all FoodSave data on this device? This will restore the fictional sample data and default settings.')) { setInventory(sampleInventory); setWaste(sampleWaste); setSettings(initialSettings); setActivity([{ id: makeId('act'), title: 'Application data reset', detail: 'Fictional GreenBite sample data loaded', date: todayISO(), icon: 'refresh' }]); notify('Application data reset to sample data'); } }} />}
      </div>
      <footer className="app-footer"><span>FoodSave <span className="footer-dot">·</span> Rule-based estimates, not a trained machine learning model</span><span>All demo data is fictional</span></footer>
    </main>
    <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => importInventory(e.target.files?.[0])} />
    {modal && <Modal title={modal === 'inventory' ? (editing ? 'Edit ingredient' : 'Add ingredient') : (editing ? 'Edit waste record' : 'Record food waste')} onClose={() => { setModal(null); setEditing(null); }}>{modal === 'inventory' ? <InventoryForm initial={editing} onSubmit={addInventory} onCancel={() => setModal(null)} /> : <WasteForm inventory={inventory} initial={editing} onSubmit={addWaste} onCancel={() => setModal(null)} />}</Modal>}
    {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
  </div>;
}

function PageHeading({ eyebrow, title, description, action, children }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="heading-actions">{children}{action}</div></div>;
}
function StatCard({ label, value, note, icon: Icon, tone = 'green', trend }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div className="stat-main"><span>{label}</span><strong>{value}</strong><small>{trend && <b className={trend > 0 ? 'trend-up' : 'trend-down'}>{trend > 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(trend)}%</b>} {note}</small></div></article>;
}
function SectionTitle({ title, subtitle, action }) { return <div className="section-title"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>; }
function EmptyState({ icon: Icon = Package, title, text, action }) { return <div className="empty-state"><span><Icon size={22} /></span><strong>{title}</strong><p>{text}</p>{action}</div>; }
function Badge({ children, tone = 'neutral' }) { return <span className={`badge ${tone}`}>{children}</span>; }
function ChartTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><b>{label}</b>{payload.map((p) => <div key={p.dataKey}><span style={{ background: p.color }} />{p.name}: {p.dataKey === 'loss' || p.name?.includes('PKR') ? money(p.value, currency) : Number(p.value).toFixed(1)}</div>)}</div>;
}

function Dashboard({ inventory, waste, risks, metric, activity, currency, onNavigate }) {
  const [chartMode, setChartMode] = useState('Daily');
  const chartData = useMemo(() => {
    if (chartMode === 'Daily') return Array.from({ length: 14 }, (_, i) => {
      const date = shiftDate(todayISO(), i - 13);
      return { label: dateLabel(date), loss: waste.filter((w) => w.date === date).reduce((s, w) => s + Number(w.quantity) * Number(w.unitCost), 0) };
    });
    return Array.from({ length: 6 }, (_, i) => {
      const monthDate = new Date(); monthDate.setDate(1); monthDate.setMonth(monthDate.getMonth() - (5 - i));
      const monthKey = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
      return { label: monthDate.toLocaleDateString('en-PK', { month: 'short' }), loss: waste.filter((w) => w.date.startsWith(monthKey)).reduce((s, w) => s + Number(w.quantity) * Number(w.unitCost), 0) };
    });
  }, [chartMode, waste]);
  const byIngredient = useMemo(() => Object.entries(waste.reduce((o, w) => { o[w.ingredientName] = (o[w.ingredientName] || 0) + Number(w.quantity) * Number(w.unitCost); return o; }, {})).map(([name, loss]) => ({ name, loss })).sort((a, b) => b.loss - a.loss).slice(0, 6), [waste]);
  const categoryData = useMemo(() => Object.entries(inventory.reduce((o, item) => { o[item.category] = (o[item.category] || 0) + Number(item.quantity) * Number(item.unitPrice); return o; }, {})).map(([name, value]) => ({ name, value })), [inventory]);
  const alertItems = risks.filter((r) => r.days <= 3 || r.level === 'High').sort((a, b) => b.score - a.score).slice(0, 4);
  return <>
    <PageHeading eyebrow={new Date().toLocaleDateString('en-PK', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()} title="Good morning, GreenBite" description="Here’s what’s happening in your kitchen today."><span className="live-tag"><span /> LIVE OVERVIEW</span></PageHeading>
    <div className="stat-grid">
      <StatCard label="Total ingredients" value={inventory.length} note="active stock items" icon={Boxes} tone="green" />
      <StatCard label="Inventory value" value={compactMoney(metric.value, currency)} note="at current unit cost" icon={Wallet} tone="cream" />
          <StatCard label="Food waste tracked" value={`${waste.length} events`} note={Object.entries(metric.quantityByUnit).map(([u, n]) => `${n.toFixed(1)} ${u}`).join(' · ') || 'No records'} icon={TrendingDown} tone="rose" />
      <StatCard label="Financial loss" value={compactMoney(metric.losses, currency)} note="all recorded waste" icon={CircleDollarSign} tone="orange" />
      <StatCard label="Expiring soon" value={metric.near} note="within the next 7 days" icon={Clock3} tone="orange" />
      <StatCard label="High-risk items" value={metric.high} note="need your attention" icon={AlertTriangle} tone="rose" />
      <StatCard label="Potential savings" value={compactMoney(metric.savings, currency)} note="estimated excess stock value" icon={Sprout} tone="green" />
    </div>
    <div className="dashboard-grid top-charts">
      <section className="panel chart-panel span-two"><SectionTitle title="Waste over time" subtitle={chartMode === 'Daily' ? 'Recorded financial loss · last 14 days' : 'Recorded financial loss · last 6 months'} action={<select className="select-small" aria-label="Waste chart period" value={chartMode} onChange={(e) => setChartMode(e.target.value)}><option value="Daily">Daily · 14 days</option><option value="Monthly">Monthly · 6 months</option></select>} /><div className="chart-wrap chart-tall"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 9, bottom: 0, left: -10 }}><defs><linearGradient id="wasteFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#df8b4b" stopOpacity={0.23} /><stop offset="95%" stopColor="#df8b4b" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf0eb" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#949c95', fontSize: 11 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#949c95', fontSize: 11 }} tickFormatter={(v) => new Intl.NumberFormat('en', { notation: 'compact' }).format(v)} /><Tooltip content={<ChartTooltip currency={currency} />} /><Area name="Loss" type="monotone" dataKey="loss" stroke="#d88342" strokeWidth={2.5} fill="url(#wasteFill)" activeDot={{ r: 5, fill: '#d88342' }} /></AreaChart></ResponsiveContainer></div><div className="chart-foot"><span><i className="legend-dot orange-dot" /> {chartMode === 'Daily' ? 'Daily waste loss' : 'Monthly waste loss'}</span><b>{money(metric.losses, currency)} <small>all time</small></b></div></section>
      <section className="panel risk-summary"><SectionTitle title="Needs attention" action={<button className="text-button" onClick={() => onNavigate('expiration')}>View tracker <ChevronRight size={14} /></button>} /><div className="risk-list">{alertItems.length ? alertItems.map((item) => <div className="risk-row" key={item.id}><span className={`risk-symbol ${item.days < 0 || item.days <= 1 ? 'urgent' : 'warn'}`}><AlertTriangle size={16} /></span><span className="risk-copy"><b>{item.name}</b><small>{item.days < 0 ? `Expired ${Math.abs(item.days)} days ago` : `Expires in ${item.days} days`} · {item.quantity} {item.unit}</small></span><span className={`risk-score ${item.level.toLowerCase()}`}>{item.score}</span></div>) : <EmptyState icon={Check} title="All clear" text="No urgent expiry alerts." />}</div><div className="panel-note"><AlertCircle size={15} /> {metric.near} items expire within 7 days</div></section>
    </div>
    <div className="dashboard-grid lower-charts">
      <section className="panel"><SectionTitle title="Waste by ingredient" subtitle="Where the most value is being lost" action={<button className="icon-button tiny" title="Open waste tracker" onClick={() => onNavigate('waste')}><ChevronRight size={16} /></button>} />{byIngredient.length ? <div className="chart-wrap chart-medium"><ResponsiveContainer width="100%" height="100%"><BarChart data={byIngredient} layout="vertical" margin={{ top: 3, right: 12, left: 4, bottom: 0 }}><CartesianGrid horizontal={false} stroke="#edf0eb" /><XAxis type="number" hide /><YAxis dataKey="name" type="category" width={105} tickLine={false} axisLine={false} tick={{ fill: '#65716a', fontSize: 11 }} /><Tooltip content={<ChartTooltip currency={currency} />} /><Bar dataKey="loss" name="Loss" fill="#4b8a6c" radius={[0, 5, 5, 0]} barSize={15} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No waste records yet" text="Record waste to see patterns by ingredient." />}</section>
      <section className="panel"><SectionTitle title="Inventory mix" subtitle="Current value by category" />{categoryData.length ? <div className="donut-area"><div className="donut-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={57} outerRadius={84} paddingAngle={3} stroke="none">{categoryData.map((item, i) => <Cell key={item.name} fill={C[i % C.length]} />)}</Pie><Tooltip formatter={(v) => money(v, currency)} /></PieChart></ResponsiveContainer><div className="donut-center"><b>{inventory.length}</b><span>items</span></div></div><div className="donut-legend">{categoryData.slice(0, 6).map((x, i) => <div key={x.name}><span style={{ background: C[i % C.length] }} />{x.name}<b>{compactMoney(x.value, currency)}</b></div>)}</div></div> : <EmptyState title="No inventory yet" text="Add ingredients to see your stock mix." />}</section>
    </div>
    <div className="dashboard-grid bottom-grid"><section className="panel"><SectionTitle title="Recent activity" subtitle="Latest changes in your workspace" action={<span className="subtle-label">LATEST</span>} /><div className="activity-list">{activity.slice(0, 5).map((x) => <div className="activity-row" key={x.id}><span className={`activity-icon ${x.icon}`}><Activity size={15} /></span><span><b>{x.title}</b><small>{x.detail}</small></span><time>{dateLabel(x.date, { month: 'short', day: 'numeric' })}</time></div>)}</div></section><section className="panel quick-panel"><SectionTitle title="Quick actions" subtitle="Keep your records up to date" /><button onClick={() => onNavigate('inventory')}><span className="quick-icon green"><Plus size={16} /></span><span><b>Add an ingredient</b><small>Update your stock list</small></span><ChevronRight size={16} /></button><button onClick={() => onNavigate('waste')}><span className="quick-icon orange"><Leaf size={16} /></span><span><b>Record food waste</b><small>Track a loss and reason</small></span><ChevronRight size={16} /></button><button onClick={() => onNavigate('purchasing')}><span className="quick-icon blue"><ShoppingCart size={16} /></span><span><b>Plan your next order</b><small>Review smart suggestions</small></span><ChevronRight size={16} /></button></section></div>
  </>;
}

function InventoryPage({ inventory, currency, query, onSearch, onAdd, onEdit, onDelete, onExport, onImport }) {
  const [category, setCategory] = useState('All categories'); const [status, setStatus] = useState('All stock');
  const rows = inventory.filter((x) => `${x.name} ${x.category} ${x.supplier}`.toLowerCase().includes(query.toLowerCase()) && (category === 'All categories' || x.category === category) && (status === 'All stock' || (status === 'Low stock' ? x.quantity <= x.minStock : status === 'Healthy' ? x.quantity > x.minStock : dayDiff(x.expirationDate) < 0)));
  return <><PageHeading eyebrow="KITCHEN OPERATIONS" title="Inventory" description="Keep every ingredient, supplier and value in one place." action={<button className="btn primary" onClick={onAdd}><Plus size={16} /> Add ingredient</button>}><button className="btn secondary" onClick={onImport}><FileUp size={16} /> Import CSV</button><button className="btn secondary" onClick={onExport}><Download size={16} /> Export</button></PageHeading>
    <div className="inventory-summary"><span><b>{inventory.length}</b> ingredients</span><span><b>{money(inventory.reduce((s, x) => s + x.quantity * x.unitPrice, 0), currency)}</b> current value</span><span><b>{inventory.filter((x) => x.quantity <= x.minStock).length}</b> low stock</span></div>
    <section className="panel table-panel"><div className="table-toolbar"><div><h2>Ingredient list</h2><span>{rows.length} of {inventory.length} items</span></div><div className="filter-group"><label className="table-search"><Search size={15} /><input aria-label="Filter ingredient list" placeholder="Filter list…" value={query} onChange={(e) => onSearch(e.target.value)} /></label><select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category"><option>All categories</option>{categories.map((x) => <option key={x}>{x}</option>)}</select><select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by stock status"><option>All stock</option><option>Healthy</option><option>Low stock</option><option>Expired</option></select></div></div>
      {rows.length ? <div className="table-scroll"><table><thead><tr><th>Ingredient</th><th>Category</th><th>On hand</th><th>Unit cost</th><th>Stock value</th><th>Expires</th><th>Supplier</th><th>Status</th><th></th></tr></thead><tbody>{rows.map((x) => { const d = dayDiff(x.expirationDate); const low = x.quantity <= x.minStock; return <tr key={x.id}><td><div className="ingredient-cell"><span className="ingredient-avatar">{x.name.slice(0, 1)}</span><div><b>{x.name}</b><small>Min. {x.minStock} {x.unit}</small></div></div></td><td><span className="category-text">{x.category}</span></td><td><b>{x.quantity}</b> <small>{x.unit}</small></td><td>{money(x.unitPrice, currency)}</td><td><b>{money(x.quantity * x.unitPrice, currency)}</b></td><td><span className={d < 0 ? 'text-red' : d <= 3 ? 'text-orange' : ''}>{dateLabel(x.expirationDate)}</span><small className="cell-sub">{d < 0 ? 'Expired' : d === 0 ? 'Today' : `${d} days`}</small></td><td>{x.supplier}</td><td><Badge tone={d < 0 ? 'danger' : low ? 'warning' : 'success'}>{d < 0 ? 'Expired' : low ? 'Low stock' : 'Healthy'}</Badge></td><td><div className="row-actions"><button title={`Edit ${x.name}`} onClick={() => onEdit(x)}><Pencil size={15} /></button><button title={`Delete ${x.name}`} onClick={() => onDelete(x)}><Trash2 size={15} /></button></div></td></tr>; })}</tbody></table></div> : <EmptyState icon={Filter} title="No ingredients found" text="Try a different filter, or add an ingredient to your inventory." />}
      <div className="table-footer"><span>Stock value is quantity × unit price. Status uses each ingredient’s minimum stock.</span><button className="text-button" onClick={onExport}><Download size={14} /> Download CSV</button></div>
    </section><div className="import-hint"><FileUp size={16} /><span><b>CSV import columns:</b> name, category, quantity, unit, unitPrice, purchaseDate, expirationDate, supplier, minStock, dailyConsumption. Imported items are added to the list.</span></div>
  </>;
}

function ExpirationPage({ inventory, currency, query, onSearch }) {
  const rows = inventory.filter((x) => x.name.toLowerCase().includes(query.toLowerCase())).map((x) => ({ ...x, days: dayDiff(x.expirationDate), value: Number(x.quantity) * Number(x.unitPrice) })).sort((a, b) => a.days - b.days);
  const count = (test) => rows.filter(test).length;
  return <><PageHeading eyebrow="FRESHNESS CONTROL" title="Expiration tracker" description="Catch at-risk ingredients early and protect their value." action={<label className="table-search page-search"><Search size={15} /><input placeholder="Search ingredients…" value={query} onChange={(e) => onSearch(e.target.value)} /></label>} /><div className="expiry-stats"><div className="expiry-stat danger-box"><span>Expired</span><b>{count((x) => x.days < 0)}</b><small>Past date</small></div><div className="expiry-stat urgent-box"><span>Due today</span><b>{count((x) => x.days === 0)}</b><small>Use immediately</small></div><div className="expiry-stat warning-box"><span>Within 3 days</span><b>{count((x) => x.days >= 1 && x.days <= 3)}</b><small>Prioritize now</small></div><div className="expiry-stat safe-box"><span>Within 7 days</span><b>{count((x) => x.days >= 4 && x.days <= 7)}</b><small>Plan usage</small></div></div><section className="panel table-panel"><SectionTitle title="Ingredients by expiration" subtitle="Sorted by earliest date first" /><div className="table-scroll"><table><thead><tr><th>Ingredient</th><th>On hand</th><th>Expires on</th><th>Days left</th><th>Stock value</th><th>Risk</th><th>Suggested action</th></tr></thead><tbody>{rows.map((x) => { const risk = x.days < 0 ? 'Expired' : x.days <= 1 ? 'Urgent' : x.days <= 3 ? 'High' : x.days <= 7 ? 'Watch' : 'Safe'; const tone = risk === 'Expired' || risk === 'Urgent' ? 'danger' : risk === 'High' || risk === 'Watch' ? 'warning' : 'success'; return <tr key={x.id}><td><div className="ingredient-cell"><span className="ingredient-avatar">{x.name.slice(0, 1)}</span><div><b>{x.name}</b><small>{x.category}</small></div></div></td><td><b>{x.quantity}</b> {x.unit}</td><td>{dateLabel(x.expirationDate, { year: 'numeric', month: 'short', day: 'numeric' })}</td><td className={x.days < 0 ? 'text-red' : x.days <= 3 ? 'text-orange' : ''}>{x.days < 0 ? `${Math.abs(x.days)} days overdue` : x.days === 0 ? 'Today' : `${x.days} days`}</td><td>{money(x.value, currency)}</td><td><Badge tone={tone}>{risk}</Badge></td><td className="action-hint">{x.days < 0 ? 'Remove from usable stock' : x.days <= 3 ? 'Use in today’s specials' : x.days <= 7 ? 'Plan into upcoming menu' : 'Continue normal rotation'}</td></tr>; })}</tbody></table></div><div className="table-footer"><span><i className="legend-dot red-dot" /> Urgent &nbsp; <i className="legend-dot orange-dot" /> Approaching expiry &nbsp; <i className="legend-dot green-dot" /> Safe</span><span>{rows.length} ingredients monitored</span></div></section></>;
}

function WastePage({ inventory, waste, currency, query, onSearch, onAdd, onEdit, onDelete }) {
  const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [reason, setReason] = useState('All reasons');
  const rows = waste.filter((x) => x.ingredientName.toLowerCase().includes(query.toLowerCase()) && (!from || x.date >= from) && (!to || x.date <= to) && (reason === 'All reasons' || x.reason === reason)).sort((a, b) => b.date.localeCompare(a.date));
  const loss = rows.reduce((s, x) => s + x.quantity * x.unitCost, 0);
  return <><PageHeading eyebrow="WASTE CONTROL" title="Food waste" description="Record what was lost, why it happened, and its cost." action={<button className="btn primary" onClick={onAdd} disabled={!inventory.length}><Plus size={16} /> Record waste</button>} /><div className="inline-metrics"><div><span className="inline-icon rose"><TrendingDown size={17} /></span><span><small>Total records</small><b>{waste.length}</b></span></div><div><span className="inline-icon orange"><CircleDollarSign size={17} /></span><span><small>Recorded financial loss</small><b>{money(waste.reduce((s, x) => s + x.quantity * x.unitCost, 0), currency)}</b></span></div><div><span className="inline-icon green"><ClipboardList size={17} /></span><span><small>Filtered loss</small><b>{money(loss, currency)}</b></span></div></div><section className="panel table-panel"><div className="table-toolbar"><div><h2>Waste history</h2><span>New records deduct from stock. Fictional historical samples do not.</span></div><div className="filter-group"><label className="table-search"><Search size={15} /><input placeholder="Search ingredient…" value={query} onChange={(e) => onSearch(e.target.value)} /></label><select value={reason} onChange={(e) => setReason(e.target.value)}><option>All reasons</option>{wasteReasons.map((x) => <option key={x}>{x}</option>)}</select><input className="date-filter" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Waste from date" /><input className="date-filter" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Waste to date" /></div></div>{rows.length ? <div className="table-scroll"><table><thead><tr><th>Date</th><th>Ingredient</th><th>Quantity</th><th>Reason</th><th>Unit cost</th><th>Financial loss</th><th>Stock</th><th></th></tr></thead><tbody>{rows.map((x) => <tr key={x.id}><td>{dateLabel(x.date, { year: 'numeric', month: 'short', day: 'numeric' })}</td><td><b>{x.ingredientName}</b>{x.note?.includes('Fictional') && <small className="cell-sub">Sample history</small>}</td><td>{x.quantity} {x.unit}</td><td><Badge tone={x.reason === 'expired food' || x.reason === 'spoilage' ? 'warning' : 'neutral'}>{x.reason}</Badge></td><td>{money(x.unitCost, currency)}</td><td className="loss-cell">{money(x.quantity * x.unitCost, currency)}</td><td><Badge tone={x.deducted ? 'success' : 'neutral'}>{x.deducted ? 'Deducted' : 'Historical'}</Badge></td><td><div className="row-actions"><button title="Edit record" onClick={() => onEdit(x)}><Pencil size={15} /></button><button title="Delete record" onClick={() => onDelete(x)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={Leaf} title="No waste records match" text="Adjust the filters or record your first waste event." action={<button className="btn secondary" onClick={onAdd} disabled={!inventory.length}><Plus size={15} /> Record waste</button>} />}<div className="table-footer"><span>Financial loss = wasted quantity × unit cost at the time of recording.</span><span>{rows.length} records · {money(loss, currency)}</span></div></section></>;
}

function RiskPage({ risks, currency }) {
  const sorted = [...risks].sort((a, b) => b.score - a.score);
  const levels = ['High', 'Medium', 'Low'];
  return <><PageHeading eyebrow="PREVENTION" title="Food waste risk analysis" description="A transparent estimate of which current stock is most at risk."><Badge tone="neutral"><Activity size={13} /> RULE-BASED ESTIMATE</Badge></PageHeading><div className="notice-banner"><span><Lightbulb size={18} /></span><div><b>How to read this estimate</b><p>Potential excess = max(0, current stock − expected consumption). Expected consumption = daily consumption × days remaining. Potential loss = potential excess × unit cost. Score = expiry urgency (40 points if expired; 34 / 28 / 18 / 8 points at ≤1 / 3 / 7 / 14 days) + up to 45 points from excess as a share of current stock + up to 15 points from 90-day waste relative to current stock, capped at 100. High is 65+, Medium is 35–64, Low is below 35. This is a rule-based estimate, not a trained machine learning model.</p></div></div><div className="risk-overview">{levels.map((l) => <div key={l} className={`risk-overview-card ${l.toLowerCase()}`}><span className="risk-dot" /><b>{risks.filter((x) => x.level === l).length}</b><small>{l} risk</small></div>)}<div className="risk-overview-card savings"><CircleDollarSign size={19} /><b>{money(risks.reduce((s, x) => s + x.loss, 0), currency)}</b><small>estimated potential loss</small></div></div><section className="risk-cards">{sorted.length ? sorted.map((x) => <article key={x.id} className="panel risk-detail-card"><div className="risk-card-head"><div className="ingredient-cell"><span className="ingredient-avatar">{x.name.slice(0, 1)}</span><div><b>{x.name}</b><small>{x.category} · {x.quantity} {x.unit} on hand</small></div></div><Badge tone={x.level === 'High' ? 'danger' : x.level === 'Medium' ? 'warning' : 'success'}>{x.level} · {x.score}/100</Badge></div><div className="score-track"><i style={{ width: `${x.score}%` }} className={x.level.toLowerCase()} /></div><div className="equation-grid"><div><small>Expected use</small><b>{x.expected.toFixed(1)} {x.unit}</b></div><div><small>Potential excess</small><b>{x.excess.toFixed(1)} {x.unit}</b></div><div><small>Potential loss</small><b>{money(x.loss, currency)}</b></div><div><small>Shelf life left</small><b>{x.days < 0 ? `${Math.abs(x.days)} days overdue` : `${x.days} days`}</b></div></div><div className="risk-explanation"><b>Why this score</b><span>{x.reasons.length ? x.reasons.join(' · ') : 'No short-term expiry pressure, meaningful excess or recent recorded waste.'}</span></div><div className="recommendation"><Lightbulb size={15} /><span><b>Recommendation:</b> {x.days < 0 ? 'Remove this expired stock from usable inventory and review your ordering level.' : x.days <= 3 && x.excess > 0 ? `Prioritize ${x.name} in today's menu and pause new orders until stock falls.` : x.days <= 7 && x.excess > 0 ? `Plan ${x.name} into upcoming specials and buy only against confirmed demand.` : x.quantity <= x.minStock ? `Stock is low; plan a replenishment based on recent daily use.` : x.excess > 0 ? `Review order frequency and use the projected excess before its expiry date.` : 'Continue normal rotation and review the next delivery date.'}</span></div></article>) : <div className="panel"><EmptyState icon={ShieldCheck} title="No inventory to analyze" text="Add ingredients to receive risk estimates." /></div>}</section></>;
}

function PurchasingPage({ inventory, settings, setSettings, currency }) {
  const rows = inventory.map((x) => {
    const days = dayDiff(x.expirationDate); const usable = days < 0 ? 0 : Number(x.quantity);
    const target = Number(x.dailyConsumption) * Number(settings.coverageDays || 7); const suggested = Math.max(0, target - usable);
    return { ...x, days, usable, target, suggested, cost: suggested * Number(x.unitPrice), priority: days <= 3 && days >= 0 ? 0 : days <= 7 && days >= 0 ? 1 : suggested > 0 ? 2 : 3 };
  }).sort((a, b) => a.priority - b.priority || b.cost - a.cost);
  const total = rows.reduce((s, x) => s + x.cost, 0); const toBuy = rows.filter((x) => x.suggested > 0).length;
  return <><PageHeading eyebrow="ORDER PLANNING" title="Smart purchasing" description="Buy to your kitchen’s actual consumption and reduce over-ordering."><label className="coverage-control"><span>Coverage target</span><input type="number" min="1" max="90" value={settings.coverageDays} onChange={(e) => setSettings((s) => ({ ...s, coverageDays: clamp(Number(e.target.value || 1), 1, 90) }))} /><span>days</span></label></PageHeading><div className="notice-banner purchasing-banner"><span><ShoppingCart size={18} /></span><div><b>Recommended purchases · {settings.coverageDays}-day coverage</b><p>Target stock = daily consumption × coverage days. Suggested purchase = max(0, target − usable current stock). Expired stock is excluded from usable stock; near-expiry stock appears first so it can be used before reordering.</p></div></div><div className="purchase-summary"><div><span>Items to replenish</span><b>{toBuy}</b><small>ingredients below target stock</small></div><div><span>Estimated order value</span><b>{money(total, currency)}</b><small>based on current unit cost</small></div><div><span>Coverage period</span><b>{settings.coverageDays} days</b><small>adjust the target above</small></div></div><section className="panel table-panel"><SectionTitle title="Purchase recommendations" subtitle="Items expiring soon are prioritized for consumption before a reorder." /><div className="table-scroll"><table><thead><tr><th>Ingredient</th><th>Daily use</th><th>Usable stock</th><th>Target stock</th><th>Suggested buy</th><th>Est. cost</th><th>Expiry / priority</th></tr></thead><tbody>{rows.map((x) => <tr key={x.id}><td><div className="ingredient-cell"><span className="ingredient-avatar">{x.name.slice(0, 1)}</span><div><b>{x.name}</b><small>{x.supplier}</small></div></div></td><td>{x.dailyConsumption} {x.unit}</td><td>{x.usable} {x.unit}{x.days < 0 && <small className="text-red cell-sub">Expired stock excluded</small>}</td><td>{x.target.toFixed(1)} {x.unit}</td><td><b className={x.suggested > 0 ? 'purchase-qty' : ''}>{x.suggested.toFixed(1)} {x.unit}</b></td><td>{money(x.cost, currency)}</td><td>{x.days <= 3 && x.days >= 0 ? <Badge tone="warning">Use first · {x.days}d</Badge> : x.days < 0 ? <Badge tone="danger">Expired</Badge> : x.suggested > 0 ? <Badge tone="neutral">Replenish</Badge> : <Badge tone="success">On target</Badge>}</td></tr>)}</tbody></table></div><div className="table-footer"><span>Suggestions are estimates. Check supplier pack sizes and actual orders before purchasing.</span><b>Estimated order total: {money(total, currency)}</b></div></section></>;
}

function InsightsPage({ inventory, waste, consumption, risks, currency }) {
  const totalWasteCost = waste.reduce((s, x) => s + x.quantity * x.unitCost, 0);
  const expensive = [...waste].sort((a, b) => b.quantity * b.unitCost - a.quantity * a.unitCost)[0];
  const high = risks.filter((x) => x.level === 'High').sort((a, b) => b.loss - a.loss).slice(0, 2);
  const byReason = Object.entries(waste.reduce((o, x) => { o[x.reason] = (o[x.reason] || 0) + x.quantity * x.unitCost; return o; }, {})).sort((a, b) => b[1] - a[1]);
  const ideas = [];
  const overbuy = waste.filter((w) => w.reason === 'over-purchasing').reduce((s, w) => s + w.quantity * w.unitCost, 0);
  if (overbuy > 0) ideas.push({ icon: ShoppingCart, tone: 'orange', title: 'Tune order sizes', text: `${money(overbuy, currency)} of recorded loss is tagged as over-purchasing. Check the 7-day recommendations before your next supplier order.`, tag: 'PURCHASING' });
  if (high.length) ideas.push({ icon: Clock3, tone: 'rose', title: `Use ${high[0].name} first`, text: `${high[0].quantity} ${high[0].unit} is at ${high[0].score}/100 risk. Feature it in a daily special and pause new orders until the stock is used.`, tag: 'EXPIRY RISK' });
  if (expensive) ideas.push({ icon: CircleDollarSign, tone: 'green', title: 'Review high-cost waste', text: `Your highest single recorded loss was ${money(expensive.quantity * expensive.unitCost, currency)} from ${expensive.ingredientName}. Review storage, prep yield and portion sizes.`, tag: 'COST CONTROL' });
  if (!ideas.length) ideas.push({ icon: Leaf, tone: 'green', title: 'Keep tracking', text: 'Record consumption and waste to uncover patterns specific to your kitchen.', tag: 'NEXT STEP' });
  const recentUse = consumption.filter((x) => dayDiff(x.date) >= -30).reduce((s, x) => s + x.quantity, 0);
  const wasteRate = totalWasteCost / Math.max(1, inventory.reduce((s, x) => s + x.quantity * x.unitPrice, 0)) * 100;
  return <><PageHeading eyebrow="DECISIONS FROM YOUR DATA" title="Business insights" description="Practical ideas drawn from current stock and your recorded history." /><div className="insight-kpis"><div><span>Consumption entries</span><b>{consumption.length}</b><small>fictional sample history</small></div><div><span>Use logged · last 30 days</span><b>{recentUse.toFixed(1)} mixed units</b><small>across consumption records</small></div><div><span>Waste loss recorded</span><b>{money(totalWasteCost, currency)}</b><small>{waste.length} waste events</small></div><div><span>Loss vs current stock value</span><b>{wasteRate.toFixed(1)}%</b><small>directional comparison</small></div></div><div className="insight-layout"><section className="insight-cards">{ideas.map((x, i) => <article className="panel insight-card" key={i}><div className={`insight-icon ${x.tone}`}><x.icon size={19} /></div><div><Badge tone="neutral">{x.tag}</Badge><h3>{x.title}</h3><p>{x.text}</p></div><button className="text-button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} title="Back to the top"><ChevronRight size={16} /></button></article>)}</section><section className="panel reason-insight"><SectionTitle title="Loss by reason" subtitle="All recorded waste, based on your entries" />{byReason.length ? byReason.map(([name, value], i) => <div className="reason-bar-row" key={name}><div><span>{name}</span><b>{money(value, currency)}</b></div><div className="bar-track"><i style={{ width: `${Math.max(4, value / byReason[0][1] * 100)}%`, background: C[i % C.length] }} /></div></div>) : <EmptyState icon={BarChart3} title="No waste to analyze" text="Insights will appear when waste is recorded." />}</section></div><section className="panel insight-bottom"><span className="insight-bottom-icon"><Lightbulb size={18} /></span><div><b>Use near-expiry ingredients as a promotion opportunity</b><p>When ingredients are safe to use but nearing expiry, consider a limited-time special that pairs them with items already in stock. Check local food safety rules and use-by dates before service.</p></div></section></>;
}

function ReportsPage({ inventory, waste, risks, consumption, settings }) {
  const [kind, setKind] = useState('Inventory valuation'); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const filteredWaste = waste.filter((x) => (!from || x.date >= from) && (!to || x.date <= to));
  const filteredConsumption = consumption.filter((x) => (!from || x.date >= from) && (!to || x.date <= to));
  const rows = useMemo(() => {
    if (kind === 'Inventory valuation') return inventory.map((x) => ({ ingredient: x.name, category: x.category, quantity: x.quantity, unit: x.unit, unit_cost: x.unitPrice, stock_value: x.quantity * x.unitPrice, expiration_date: x.expirationDate, supplier: x.supplier }));
    if (kind === 'Waste by ingredient') return Object.entries(filteredWaste.reduce((o, x) => { o[x.ingredientName] = (o[x.ingredientName] || 0) + x.quantity * x.unitCost; return o; }, {})).map(([ingredient, loss]) => ({ ingredient, recorded_loss: loss, currency: settings.currency }));
    if (kind === 'Waste by reason') return Object.entries(filteredWaste.reduce((o, x) => { o[x.reason] = (o[x.reason] || 0) + x.quantity * x.unitCost; return o; }, {})).map(([reason, loss]) => ({ reason, recorded_loss: loss, currency: settings.currency }));
    if (kind === 'Monthly trends') { const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - i)); return d.toISOString().slice(0, 7); }); return months.map((month) => ({ month, recorded_loss: filteredWaste.filter((x) => x.date.startsWith(month)).reduce((s, x) => s + x.quantity * x.unitCost, 0), currency: settings.currency })); }
    if (kind === 'Expiration risks') return risks.filter((x) => x.days <= 7).map((x) => ({ ingredient: x.name, quantity: x.quantity, unit: x.unit, expiration_date: x.expirationDate, days_remaining: x.days, risk: x.level, estimated_potential_loss: x.loss, currency: settings.currency }));
    if (kind === 'Purchasing recommendations') return inventory.map((x) => { const usable = dayDiff(x.expirationDate) < 0 ? 0 : x.quantity; const suggested = Math.max(0, x.dailyConsumption * settings.coverageDays - usable); return { ingredient: x.name, daily_consumption: x.dailyConsumption, usable_stock: usable, target_stock: x.dailyConsumption * settings.coverageDays, suggested_purchase: suggested, estimated_cost: suggested * x.unitPrice, unit: x.unit }; });
    return filteredConsumption.map((x) => ({ date: x.date, ingredient: x.ingredientName, quantity: x.quantity, unit: x.unit }));
  }, [kind, inventory, filteredWaste, risks, settings, filteredConsumption]);
  const total = rows.reduce((s, x) => s + Number(x.recorded_loss || x.stock_value || x.estimated_cost || x.estimated_potential_loss || 0), 0);
  return <><PageHeading eyebrow="YOUR DATA, READY TO SHARE" title="Reports" description="Filter, review and download useful kitchen reports." action={<button className="btn primary" onClick={() => downloadCSV(`foodsave-${kind.toLowerCase().replaceAll(' ', '-')}.csv`, rows)}><Download size={16} /> Download CSV</button>} /><section className="panel reports-controls"><label><span>Report type</span><select value={kind} onChange={(e) => setKind(e.target.value)}>{['Inventory valuation', 'Waste by ingredient', 'Waste by reason', 'Monthly trends', 'Expiration risks', 'Purchasing recommendations', 'Consumption records'].map((x) => <option key={x}>{x}</option>)}</select></label><label><span>From date</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label><span>To date</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label><div className="report-note"><FileBarChart2 size={17} /><span><b>{rows.length} rows</b><small>{kind} · {from || 'any date'} to {to || 'today'}</small></span></div></section><section className="report-preview"><div className="report-preview-head"><div><span className="eyebrow">GREENBITE RESTAURANT</span><h2>{kind}</h2><p>Generated {dateLabel(todayISO(), { year: 'numeric', month: 'long', day: 'numeric' })} · Fictional demo data</p></div><div className="report-total"><small>Report total</small><b>{money(total, settings.currency)}</b></div></div>{rows.length ? <div className="table-scroll"><table><thead><tr>{Object.keys(rows[0]).map((key) => <th key={key}>{key.replaceAll('_', ' ')}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{Object.values(row).map((v, j) => <td key={j}>{typeof v === 'number' ? (String(Object.keys(row)[j]).includes('cost') || String(Object.keys(row)[j]).includes('loss') || String(Object.keys(row)[j]).includes('value') ? money(v, settings.currency) : v) : v}</td>)}</tr>)}</tbody></table></div> : <EmptyState icon={FileBarChart2} title="No rows in this report" text="Try clearing the date filters or choose a different report." />}<div className="report-foot"><span>Generated from the data currently stored in this browser.</span><button className="btn secondary" onClick={() => downloadCSV(`foodsave-${kind.toLowerCase().replaceAll(' ', '-')}.csv`, rows)}><Download size={15} /> Export CSV</button></div></section></>;
}

function SettingsPage({ settings, setSettings, onRestore, onReset }) {
  return <><PageHeading eyebrow="PREFERENCES" title="Settings" description="Set your restaurant details and manage this local demo." /><div className="settings-layout"><div className="settings-main"><section className="panel settings-panel"><SectionTitle title="Restaurant profile" subtitle="Used in your FoodSave workspace and reports." /><label className="form-field"><span>Restaurant name</span><input value={settings.restaurantName} onChange={(e) => setSettings((s) => ({ ...s, restaurantName: e.target.value }))} maxLength={60} placeholder="Your restaurant name" /></label><div className="settings-two"><label className="form-field"><span>Currency label</span><select value={settings.currency} onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value }))}>{['PKR', 'USD', 'INR', 'GBP'].map((x) => <option key={x}>{x}</option>)}</select><small>Changes the label only; no exchange-rate conversion. Sample prices are in PKR.</small></label><label className="form-field"><span>Default purchase coverage</span><div className="input-suffix"><input type="number" min="1" max="90" value={settings.coverageDays} onChange={(e) => setSettings((s) => ({ ...s, coverageDays: clamp(Number(e.target.value || 1), 1, 90) }))} /><span>days</span></div><small>Used by Smart Purchasing to set target stock.</small></label></div><div className="saved-note"><CheckCircle2 size={15} /> Changes save automatically in this browser.</div></section><section className="panel settings-panel"><SectionTitle title="Sample data" subtitle="FoodSave’s fictional GreenBite data is included for your presentation." /><div className="sample-data-row"><span className="settings-icon green"><Leaf size={17} /></span><div><b>Fictional demo dataset</b><small>18 ingredients · 20 consumption records · 15 historical waste records</small></div><button className="btn secondary" onClick={onRestore}><RefreshCw size={15} /> Restore samples</button></div></section><section className="panel settings-panel danger-settings"><SectionTitle title="Reset application data" subtitle="Replace current records and settings with the original sample data." /><button className="btn danger-btn" onClick={onReset}><Trash2 size={15} /> Reset local app data</button></section></div><aside className="settings-aside"><div className="settings-aside-mark"><Leaf size={20} /></div><h3>Your data stays on this device</h3><p>FoodSave uses your browser’s local storage. It does not send your restaurant records to an external database.</p><div className="storage-row"><span>Persistence</span><Badge tone="success">Local browser</Badge></div><div className="storage-row"><span>External API keys</span><Badge tone="success">None</Badge></div><div className="storage-row"><span>AI model</span><Badge tone="neutral">Rule-based only</Badge></div><div className="fictional-callout"><AlertCircle size={15} /><span>Sample restaurant and transactions are fictional and intended for a university demo.</span></div></aside></div></>;
}

function Modal({ title, children, onClose }) {
  useEffect(() => { const onKey = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><div><span className="eyebrow">FOODSAVE WORKSPACE</span><h2 id="modal-title">{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></header>{children}</section></div>;
}
function InventoryForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => initial || { name: '', category: 'Produce', quantity: '', unit: 'kg', unitPrice: '', purchaseDate: todayISO(), expirationDate: '', supplier: '', minStock: '', dailyConsumption: '' });
  const change = (key, value) => setForm((x) => ({ ...x, [key]: value }));
  const submit = (e) => { e.preventDefault(); if (Number(form.quantity) < 0 || Number(form.unitPrice) < 0 || Number(form.minStock) < 0 || Number(form.dailyConsumption) < 0) return; onSubmit(form); };
  return <form className="modal-form" onSubmit={submit}><div className="form-grid"><label className="form-field full"><span>Ingredient name *</span><input autoFocus required maxLength={80} value={form.name} onChange={(e) => change('name', e.target.value)} placeholder="e.g. Fresh tomatoes" /></label><label className="form-field"><span>Category *</span><select value={form.category} onChange={(e) => change('category', e.target.value)}>{categories.map((x) => <option key={x}>{x}</option>)}</select></label><label className="form-field"><span>Supplier</span><input maxLength={100} value={form.supplier} onChange={(e) => change('supplier', e.target.value)} placeholder="Supplier name" /></label><label className="form-field"><span>Quantity *</span><input required type="number" min="0" step="0.01" value={form.quantity} onChange={(e) => change('quantity', e.target.value)} /></label><label className="form-field"><span>Unit *</span><select value={form.unit} onChange={(e) => change('unit', e.target.value)}>{['kg', 'g', 'L', 'ml', 'pcs', 'dozen', 'pack'].map((x) => <option key={x}>{x}</option>)}</select></label><label className="form-field"><span>Purchase price / unit *</span><input required type="number" min="0" step="0.01" value={form.unitPrice} onChange={(e) => change('unitPrice', e.target.value)} /></label><label className="form-field"><span>Minimum stock</span><input type="number" min="0" step="0.01" value={form.minStock} onChange={(e) => change('minStock', e.target.value)} /></label><label className="form-field"><span>Purchase date *</span><input required type="date" value={form.purchaseDate} onChange={(e) => change('purchaseDate', e.target.value)} /></label><label className="form-field"><span>Expiration date *</span><input required type="date" value={form.expirationDate} onChange={(e) => change('expirationDate', e.target.value)} /></label><label className="form-field full"><span>Average daily consumption</span><div className="input-suffix"><input type="number" min="0" step="0.01" value={form.dailyConsumption} onChange={(e) => change('dailyConsumption', e.target.value)} /><span>{form.unit} / day</span></div></label></div><div className="modal-actions"><button type="button" className="btn secondary" onClick={onCancel}>Cancel</button><button type="submit" className="btn primary"><Check size={16} /> {initial ? 'Save changes' : 'Add ingredient'}</button></div></form>;
}
function WasteForm({ inventory, initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => initial || { ingredientId: inventory[0]?.id || '', quantity: '', reason: 'expired food', date: todayISO(), note: '' });
  const item = inventory.find((x) => x.id === form.ingredientId); const previousQty = initial?.deducted && initial?.ingredientId === item?.id ? Number(initial.quantity) : 0; const available = Number(item?.quantity || 0) + previousQty;
  const change = (key, value) => setForm((x) => ({ ...x, [key]: value }));
  return <form className="modal-form" onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}><div className="form-grid"><label className="form-field full"><span>Ingredient *</span><select required value={form.ingredientId} onChange={(e) => change('ingredientId', e.target.value)}>{inventory.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.quantity} {x.unit} available</option>)}</select></label><div className="field-pair"><label className="form-field"><span>Quantity *</span><input autoFocus required type="number" min="0.01" max={available} step="0.01" value={form.quantity} onChange={(e) => change('quantity', e.target.value)} /></label><div className="unit-label">{item?.unit || 'unit'}<small>{available} available</small></div></div><label className="form-field"><span>Reason *</span><select value={form.reason} onChange={(e) => change('reason', e.target.value)}>{wasteReasons.map((x) => <option key={x}>{x}</option>)}</select></label><label className="form-field"><span>Date *</span><input required type="date" value={form.date} onChange={(e) => change('date', e.target.value)} /></label><label className="form-field full"><span>Note (optional)</span><textarea rows="3" maxLength={200} value={form.note || ''} onChange={(e) => change('note', e.target.value)} placeholder="Add a short note for your team" /></label></div><div className="waste-cost-preview"><span>Estimated financial loss</span><b>{money(Number(form.quantity || 0) * Number(item?.unitPrice || 0), 'PKR')}</b><small>Based on {item?.name || 'selected ingredient'} at {money(item?.unitPrice || 0, 'PKR')} per {item?.unit || 'unit'}</small></div><div className="modal-actions"><button type="button" className="btn secondary" onClick={onCancel}>Cancel</button><button type="submit" className="btn primary"><Leaf size={16} /> {initial ? 'Update record' : 'Record waste'}</button></div></form>;
}

export default App;
