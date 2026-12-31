import React from 'react';
import { ShieldCheck, Check, X } from 'lucide-react';
import './ClaimVerificationTab.css';

export interface ClaimRequest {
  id: string;
  userId?: string;
  entityType: 'clinic' | 'store' | 'shelter' | 'sitter';
  practiceType?: 'stationary_clinic' | 'mobile_vet' | 'none';
  entityName: string;
  entityAddress: string;
  contactName: string;
  contactPhone: string;
  businessLicense: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

interface ClaimVerificationTabProps {
  claims: ClaimRequest[];
  onVerify: (id: string, status: 'approved' | 'rejected') => void;
}

const TYPE_CONFIG = {
  clinic: { label: '🏥 VET CLINIC', badgeClass: 'claim-verify__type-badge--clinic' },
  store: { label: '🏪 PET STORE', badgeClass: 'claim-verify__type-badge--store' },
  shelter: { label: '🏠 RESCUE SHELTER', badgeClass: 'claim-verify__type-badge--shelter' },
  sitter: { label: '🐕 PET SITTER', badgeClass: 'claim-verify__type-badge--sitter' },
};

export const ClaimVerificationTab: React.FC<ClaimVerificationTabProps> = ({ claims, onVerify }) => {
  return (
    <div className="data-table-card animate-fade-in">
      <div className="table-header">
        <div className="claim-verify__header-title">
          <ShieldCheck size={18} color="var(--admin-primary)" />
          <h3>Professional Verification & Portal Claims</h3>
        </div>
        <span className="badge-status badge-status--pending">
          {claims.filter((c) => c.status === 'pending').length} Pending Reviews
        </span>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Claim ID</th>
            <th>Type</th>
            <th>Applicant / Organization</th>
            <th>Contact & License</th>
            <th>Submitted At</th>
            <th>Status</th>
            <th>Verification Action</th>
          </tr>
        </thead>
        <tbody>
          {claims.length === 0 ? (
            <tr>
              <td colSpan={7} className="claim-verify__empty-cell">
                No claim submissions currently pending review.
              </td>
            </tr>
          ) : (
            claims.map((claim) => {
              const cfg = TYPE_CONFIG[claim.entityType] || TYPE_CONFIG.clinic;
              return (
                <tr key={claim.id}>
                  <td className="claim-verify__id-cell">{claim.id}</td>
                  <td>
                    <div className="claim-verify__type-stack">
                      <span className={`badge-status ${cfg.badgeClass}`}>
                        {cfg.label}
                      </span>
                      {claim.entityType === 'clinic' && (
                        <span
                          className={`claim-verify__practice-badge ${
                            claim.practiceType === 'mobile_vet'
                              ? 'claim-verify__practice-badge--mobile'
                              : 'claim-verify__practice-badge--local'
                          }`}
                        >
                          {claim.practiceType === 'mobile_vet' ? '🚐 ON-THE-MOVE VET' : '🏥 LOCAL CLINIC'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <strong>{claim.entityName}</strong>
                    <div className="claim-verify__address">{claim.entityAddress}</div>
                  </td>
                  <td>
                    <div>{claim.contactName} ({claim.contactPhone})</div>
                    <div className="claim-verify__license">
                      Ref: {claim.businessLicense}
                    </div>
                  </td>
                  <td className="claim-verify__submitted-cell">{claim.submittedAt}</td>
                  <td>
                    <span className={`badge-status badge-status--${claim.status}`}>
                      {claim.status.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    {claim.status === 'pending' ? (
                      <div className="claim-verify__actions">
                        <button
                          className="btn-admin-action claim-verify__approve-btn"
                          onClick={() => onVerify(claim.id, 'approved')}
                        >
                          <Check size={12} className="claim-verify__action-icon" /> Approve
                        </button>
                        <button
                          className="btn-admin-action claim-verify__reject-btn"
                          onClick={() => onVerify(claim.id, 'rejected')}
                        >
                          <X size={12} className="claim-verify__action-icon" /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="claim-verify__verified-text">Verified</span>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};
