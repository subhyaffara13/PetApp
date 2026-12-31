import React, { useState } from 'react';
import { Users, UserPlus, ShieldAlert, Archive, CheckCircle } from 'lucide-react';
import './UserManagementTab.css';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'clinic_admin' | 'store_merchant';
  status: 'active' | 'blocked' | 'archived';
  createdAt: string;
  lastActive: string;
}

interface UserManagementTabProps {
  users: UserAccount[];
  onUserAction: (id: string, action: 'block' | 'unblock' | 'archive') => void;
  onCreateUser: (name: string, email: string, role: 'customer' | 'clinic_admin' | 'store_merchant') => void;
}

export const UserManagementTab: React.FC<UserManagementTabProps> = ({
  users,
  onUserAction,
  onCreateUser,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'customer' | 'clinic_admin' | 'store_merchant'>('customer');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newEmail) return;
    onCreateUser(newName, newEmail, newRole);
    setShowAddModal(false);
    setNewName('');
    setNewEmail('');
  };

  return (
    <div className="data-table-card animate-fade-in">
      <div className="table-header">
        <div className="user-mgmt__header-title">
          <Users size={18} color="var(--admin-primary)" />
          <h3>Atlas Control: User & Merchant Accounts Directory</h3>
        </div>
        <button
          className="btn-admin-action user-mgmt__primary-btn"
          onClick={() => setShowAddModal(true)}
        >
          <UserPlus size={13} className="user-mgmt__btn-icon" /> Create Account
        </button>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>User ID</th>
            <th>Name & Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Created Date</th>
            <th>Atlas DB Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td className="user-mgmt__id-cell">
                {u.id}
              </td>
              <td>
                <strong>{u.name}</strong>
                <div className="user-mgmt__email">{u.email}</div>
              </td>
              <td>
                <span className="badge-status user-mgmt__role-badge">
                  {u.role.replace('_', ' ').toUpperCase()}
                </span>
              </td>
              <td>
                <span className={`badge-status badge-status--${u.status}`}>
                  {u.status.toUpperCase()}
                </span>
              </td>
              <td>{u.createdAt}</td>
              <td>
                <div className="user-mgmt__actions">
                  {u.status === 'active' ? (
                    <button className="btn-admin-action" onClick={() => onUserAction(u.id, 'block')}>
                      <ShieldAlert size={12} className="user-mgmt__action-icon" /> Block
                    </button>
                  ) : (
                    <button className="btn-admin-action" onClick={() => onUserAction(u.id, 'unblock')}>
                      <CheckCircle size={12} className="user-mgmt__action-icon" /> Unblock
                    </button>
                  )}
                  <button className="btn-admin-action" onClick={() => onUserAction(u.id, 'archive')}>
                    <Archive size={12} className="user-mgmt__action-icon" /> Archive
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {showAddModal && (
        <div className="user-mgmt__modal-overlay">
          <div className="user-mgmt__modal-card">
            <h3 className="user-mgmt__modal-title">Create Account in Atlas DB</h3>
            <form onSubmit={handleSubmit}>
              <div className="user-mgmt__field">
                <label className="user-mgmt__label">Full Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="user-mgmt__input"
                  required
                />
              </div>
              <div className="user-mgmt__field">
                <label className="user-mgmt__label">Email Address</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="user-mgmt__input"
                  required
                />
              </div>
              <div className="user-mgmt__field user-mgmt__field--last">
                <label className="user-mgmt__label">Account Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as any)}
                  className="user-mgmt__input"
                >
                  <option value="customer">🐾 Pet Parent (Customer)</option>
                  <option value="clinic_admin">🏥 Clinic / Vet Admin (EMR)</option>
                  <option value="store_merchant">🏪 Store Merchant</option>
                </select>
              </div>
              <div className="user-mgmt__modal-actions">
                <button type="button" className="btn-admin-action" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn-admin-action user-mgmt__primary-btn">Save to Database</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
