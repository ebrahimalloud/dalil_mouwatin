import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminAPI } from '../../services/api';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Users, FileText, Search, DollarSign, TrendingUp } from 'lucide-react';

const PACK_COLORS = { free: '#9ca3af', medium: '#3b82f6', premium: '#f59e0b' };

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.stats()
      .then(({ data }) => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex-center" style={{ minHeight: 400 }}>
      <div className="spinner" />
    </div>
  );

  if (!stats) return <p style={{ color: 'var(--color-gray)' }}>Impossible de charger les statistiques.</p>;

  const STAT_CARDS = [
    { icon: <Users size={22} />, label: t('admin.total_users'), value: stats.total_users, color: 'var(--color-red)', bg: '#fee2e2' },
    { icon: <FileText size={22} />, label: t('admin.total_services'), value: stats.total_services, color: 'var(--color-blue)', bg: '#dbeafe' },
    { icon: <Search size={22} />, label: t('admin.searches'), value: stats.total_searches, color: 'var(--color-green)', bg: '#d1fae5' },
    { icon: <DollarSign size={22} />, label: t('admin.revenue'), value: `${stats.revenue} MAD`, color: 'var(--color-gold)', bg: '#fef3c7' },
  ];

  const packData = Object.entries(stats.pack_distribution || {}).map(([name, value]) => ({ name, value }));

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', marginBottom: 4 }}>{t('admin.dashboard')}</h1>
        <p style={{ color: 'var(--color-gray)', fontSize: '.875rem' }}>Vue d'ensemble de la plateforme</p>
      </div>

      {/* Stat Cards */}
      <div className="grid-4 stats-grid" style={{ marginBottom: 28 }}>
        {STAT_CARDS.map((s, i) => (
          <div key={i} className="stat-card" style={{ borderLeftColor: s.color }}>
            <div className="stat-icon" style={{ background: s.bg, color: s.color }}>
              {s.icon}
            </div>
            <div>
              <div style={{ fontSize: '.78rem', color: 'var(--color-gray)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{s.label}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 700, color: 'var(--color-dark)' }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid-2" style={{ marginBottom: 28 }}>
        {/* User Growth */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} color="var(--color-red)" /> Croissance des utilisateurs (30j)
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={stats.user_growth || []}>
              <defs>
                <linearGradient id="ugGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-red)" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="var(--color-red)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area type="monotone" dataKey="count" stroke="var(--color-red)" fill="url(#ugGrad)" strokeWidth={2} name="Inscrits" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Services by category */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Services par catégorie</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.services_by_category || []} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="category" tick={{ fontSize: 10 }} width={90} />
              <Tooltip />
              <Bar dataKey="count" fill="var(--color-gold)" radius={[0, 4, 4, 0]} name="Services" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pack Distribution */}
      <div className="card" style={{ padding: '1.5rem' }}>
        <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Distribution des abonnements</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          <ResponsiveContainer width={200} height={200}>
            <PieChart>
              <Pie data={packData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                {packData.map((entry) => (
                  <Cell key={entry.name} fill={PACK_COLORS[entry.name] || '#ccc'} />
                ))}
              </Pie>
              <Tooltip formatter={(v, n) => [v, n === 'free' ? 'Gratuit' : n === 'medium' ? 'Médium' : 'Premium']} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {packData.map((p) => (
              <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 12, height: 12, borderRadius: 3, background: PACK_COLORS[p.name] }} />
                <span style={{ fontSize: '.875rem', fontWeight: 600, textTransform: 'capitalize' }}>
                  {p.name === 'free' ? 'Gratuit' : p.name === 'medium' ? 'Médium' : 'Premium'}
                </span>
                <span style={{ color: 'var(--color-gray)', fontSize: '.875rem' }}>{p.value} utilisateurs</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
