import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { usersAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Pencil, Trash2, X } from 'lucide-react';

export default function AdminUsers() {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editUser, setEditUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await usersAPI.list();
      setUsers(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleDelete = async (id) => {
    if (!window.confirm(t('admin.confirm_delete'))) return;
    try {
      await usersAPI.delete(id);
      toast.success('Utilisateur supprimé');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || t('common.error'));
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await usersAPI.update(editUser.id, { pack: editUser.pack, active: editUser.active, role: editUser.role });
      toast.success('Utilisateur mis à jour');
      setEditUser(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const filtered = users.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex-between" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', marginBottom: 4 }}>{t('admin.users')}</h1>
          <p style={{ color: 'var(--color-gray)', fontSize: '.875rem' }}>{users.length} utilisateurs enregistrés</p>
        </div>
        <input
          className="form-input"
          placeholder="Rechercher un utilisateur..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 280 }}
        />
      </div>

      {loading ? (
        <div className="flex-center" style={{ minHeight: 300 }}><div className="spinner" /></div>
      ) : (
        <div className="data-table-wrap" style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Utilisateur</th><th>Email</th><th>Rôle</th><th>Pack</th><th>Statut</th><th>Inscrit le</th><th>Recherches</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 36, height: 36, background: 'var(--color-sand)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '.9rem', color: 'var(--color-red)', flexShrink: 0 }}>
                        {u.name?.[0]?.toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600, fontSize: '.875rem' }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ fontSize: '.85rem', color: 'var(--color-gray)' }}>{u.email}</td>
                  <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                  <td><span className={`badge badge-${u.pack}`}>{u.pack}</span></td>
                  <td><span className={`badge badge-${u.active ? 'active' : 'inactive'}`}>{u.active ? 'Actif' : 'Inactif'}</span></td>
                  <td style={{ fontSize: '.8rem', color: 'var(--color-gray)' }}>
                    {u.join_date ? new Date(u.join_date).toLocaleDateString('fr-MA') : '—'}
                  </td>
                  <td style={{ fontSize: '.875rem' }}>{u.search_count || 0}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditUser({ ...u })} title="Modifier"><Pencil size={14} /></button>
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(u.id)} title="Supprimer" style={{ color: 'var(--color-red)' }}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal */}
      {editUser && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditUser(null)}>
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="flex-between" style={{ marginBottom: 20 }}>
              <h2 style={{ fontWeight: 700 }}>Modifier l'utilisateur</h2>
              <button onClick={() => setEditUser(null)} className="btn btn-ghost btn-sm"><X size={18} /></button>
            </div>

            <div style={{ marginBottom: 16, padding: '1rem', background: 'var(--color-sand-light)', borderRadius: 10 }}>
              <div style={{ fontWeight: 700 }}>{editUser.name}</div>
              <div style={{ fontSize: '.85rem', color: 'var(--color-gray)' }}>{editUser.email}</div>
            </div>

            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">Pack</label>
                <select className="form-select" value={editUser.pack} onChange={(e) => setEditUser({ ...editUser, pack: e.target.value })}>
                  <option value="free">Gratuit</option>
                  <option value="medium">Médium (49 MAD/mois)</option>
                  <option value="premium">Premium (99 MAD/mois)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rôle</label>
                <select className="form-select" value={editUser.role} onChange={(e) => setEditUser({ ...editUser, role: e.target.value })}>
                  <option value="user">Utilisateur</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Statut du compte</label>
                <select className="form-select" value={String(editUser.active)} onChange={(e) => setEditUser({ ...editUser, active: e.target.value === 'true' })}>
                  <option value="true">Actif</option>
                  <option value="false">Désactivé</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setEditUser(null)}>{t('common.cancel')}</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? t('common.loading') : t('common.save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
