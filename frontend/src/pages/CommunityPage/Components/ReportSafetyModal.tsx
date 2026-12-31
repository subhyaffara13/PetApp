import React, { useState } from 'react';
import axios from 'axios';
import { X, ShieldAlert, Send, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import type { UserProfileData } from './SocialProfileBar';

import { API_URL } from '../../../config/api';
import './ReportSafetyModal.css';

interface ReportSafetyModalProps {
  reportedUser: UserProfileData;
  chatTranscriptSnippet?: string;
  onClose: () => void;
}

export const ReportSafetyModal: React.FC<ReportSafetyModalProps> = ({
  reportedUser,
  chatTranscriptSnippet,
  onClose,
}) => {
  const { user: authUser } = useAuth();
  const { showToast } = useToast();
  const [reason, setReason] = useState<'harassment' | 'spam' | 'scam' | 'inappropriate_content' | 'other'>('harassment');
  const [details, setDetails] = useState('');
  const [attachChat, setAttachChat] = useState(!!chatTranscriptSnippet);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await axios.post(`${API_URL}/community/report`, {
        reporterId: authUser?.id || 'current-user',
        reporterName: authUser?.name || 'Anonymous Reporter',
        reportedUserId: reportedUser.id,
        reportedUserName: reportedUser.name,
        reason,
        details,
        chatTranscriptSnippet: attachChat ? chatTranscriptSnippet : '',
      });

      setSubmitted(true);
      showToast('Report submitted to safety moderation team', 'info', '🛡️ Safety Report');
      setTimeout(() => {
        onClose();
      }, 1600);
    } catch {
      showToast('Failed to submit report. Please try again.', 'error', '❌ Error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-modal-overlay report-modal-overlay" onClick={onClose}>
      <div
        className="auth-modal card animate-scale-up report-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="report-modal__header">
          <div className="report-modal__title-group">
            <ShieldAlert size={20} color="#ef4444" />
            <h3 className="report-modal__title">Report User or Chat</h3>
          </div>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div className="report-modal__success">
            <CheckCircle2 size={48} color="#10b981" className="report-modal__success-icon" />
            <h4 className="report-modal__success-title">Report Received</h4>
            <p className="report-modal__success-text">
              Our safety and moderation team has received your report against <strong>{reportedUser.name}</strong>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="report-modal__form">
            <p className="report-modal__intro">
              Reporting <strong>{reportedUser.name}</strong> ({reportedUser.handle}). All reports are reviewed by PetSOS admins within 24 hours.
            </p>

            <div>
              <label className="report-modal__label">
                Reason for Report
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as any)}
                className="report-modal__select"
              >
                <option value="harassment" className="report-modal__option">Harassment / Threatening Behavior</option>
                <option value="spam" className="report-modal__option">Spam or Bot Activity</option>
                <option value="scam" className="report-modal__option">Scam or Fraudulent Pet Listing</option>
                <option value="inappropriate_content" className="report-modal__option">Inappropriate or Graphic Content</option>
                <option value="other" className="report-modal__option">Other Violation</option>
              </select>
            </div>

            <div>
              <label className="report-modal__label">
                Additional Details (Optional)
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Explain what happened..."
                rows={3}
                className="report-modal__textarea"
              />
            </div>

            {chatTranscriptSnippet && (
              <label className="report-modal__attach-label">
                <input
                  type="checkbox"
                  checked={attachChat}
                  onChange={(e) => setAttachChat(e.target.checked)}
                  className="report-modal__attach-checkbox"
                />
                <span className="report-modal__attach-text">
                  <strong>Attach recent chat transcript:</strong> Securely share the message log with moderators to verify harassment or scams.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="report-modal__submit-btn"
            >
              <Send size={16} /> {isSubmitting ? 'Submitting Report...' : 'Submit Report'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
