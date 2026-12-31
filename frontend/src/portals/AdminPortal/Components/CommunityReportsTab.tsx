import React, { useState } from 'react';
import { ShieldAlert, UserX, CheckCircle, Clock, MessageSquare } from 'lucide-react';
import './CommunityReportsTab.css';

export interface CommunityReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  reason: string;
  details: string;
  chatTranscriptSnippet: string;
  status: 'pending' | 'reviewed' | 'action_taken' | 'dismissed';
  createdAt: string;
}

interface CommunityReportsTabProps {
  reports: CommunityReportItem[];
  onAction: (id: string, action: 'dismiss' | 'action_taken' | 'block_user') => Promise<void>;
  apiUrl: string;
}

export const CommunityReportsTab: React.FC<CommunityReportsTabProps> = ({ reports, onAction }) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'action_taken' | 'dismissed'>('all');

  const filtered = reports.filter((r) => filter === 'all' || r.status === filter);
  const pendingCount = reports.filter((r) => r.status === 'pending').length;

  return (
    <div className="community-reports">
      {/* Header */}
      <div className="community-reports__header">
        <div>
          <h2 className="community-reports__title">
            <ShieldAlert size={22} color="#ef4444" /> Community Safety & Harassment Reports
          </h2>
          <p className="community-reports__subtitle">
            Review user reports, inspect attached encrypted chat transcripts, and enforce platform safety rules
          </p>
        </div>

        {/* Filter Pills */}
        <div className="community-reports__filters">
          {(['all', 'pending', 'action_taken', 'dismissed'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`community-reports__filter-btn ${filter === f ? 'community-reports__filter-btn--active' : ''}`}
            >
              {f === 'all' && `All (${reports.length})`}
              {f === 'pending' && `Pending (${pendingCount})`}
              {f === 'action_taken' && 'Action Taken'}
              {f === 'dismissed' && 'Dismissed'}
            </button>
          ))}
        </div>
      </div>

      {/* Reports List */}
      {filtered.length === 0 ? (
        <div className="community-reports__empty">
          <CheckCircle size={36} color="#10b981" className="community-reports__empty-icon" />
          <p className="community-reports__empty-title">No safety reports found</p>
          <p className="community-reports__empty-text">Community conversations and interactions are healthy.</p>
        </div>
      ) : (
        <div className="community-reports__list">
          {filtered.map((report) => (
            <div
              key={report.id}
              className={`community-reports__card ${report.status === 'pending' ? 'community-reports__card--pending' : ''}`}
            >
              <div className="community-reports__card-top">
                <div>
                  <div className="community-reports__meta-row">
                    <span className="community-reports__reason-badge">
                      {report.reason.replace('_', ' ')}
                    </span>
                    <span className="community-reports__time">
                      <Clock size={11} /> {report.createdAt}
                    </span>
                  </div>
                  <strong className="community-reports__reported-user">
                    Reported User: <span className="community-reports__reported-name">{report.reportedUserName || report.reportedUserId}</span>
                  </strong>
                  <span className="community-reports__reporter">
                    (Filed by: {report.reporterName || report.reporterId})
                  </span>
                </div>

                {/* Status Badge */}
                <span
                  className={`community-reports__status-badge ${
                    report.status === 'pending'
                      ? 'community-reports__status-badge--pending'
                      : report.status === 'action_taken'
                      ? 'community-reports__status-badge--action_taken'
                      : ''
                  }`}
                >
                  {report.status.toUpperCase()}
                </span>
              </div>

              {/* Report Description */}
              {report.details && (
                <div className="community-reports__details">
                  <strong>Reporter Notes:</strong> {report.details}
                </div>
              )}

              {/* Attached Decrypted Chat Transcript */}
              {report.chatTranscriptSnippet && (
                <div className="community-reports__transcript-box">
                  <div className="community-reports__transcript-title">
                    <MessageSquare size={13} /> Attached Decrypted Chat Transcript:
                  </div>
                  <pre className="community-reports__transcript-pre">
                    {report.chatTranscriptSnippet}
                  </pre>
                </div>
              )}

              {/* Admin Actions */}
              <div className="community-reports__actions">
                <button
                  type="button"
                  onClick={() => onAction(report.id, 'block_user')}
                  className="community-reports__action-btn community-reports__action-btn--block"
                >
                  <UserX size={13} /> Block Reported User
                </button>

                <button
                  type="button"
                  onClick={() => onAction(report.id, 'action_taken')}
                  className="community-reports__action-btn community-reports__action-btn--approve"
                >
                  <CheckCircle size={13} /> Mark Action Taken
                </button>

                <button
                  type="button"
                  onClick={() => onAction(report.id, 'dismiss')}
                  className="community-reports__action-btn community-reports__action-btn--dismiss"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
