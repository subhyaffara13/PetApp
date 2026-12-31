import React, { useState } from 'react';
import axios from 'axios';
import { Send, Sparkles, CheckCircle2, ShieldCheck, Clock, Stethoscope } from 'lucide-react';
import type { ClaimableClinic } from '../schemas';
import { API_URL } from '../../../config/api';
import { sanitizeMediaUrl } from '../../../utils/urlSanitizer';
import './ClinicCommunityTab.css';

interface ClinicCommunityTabProps {
  clinic: ClaimableClinic;
}

export const ClinicCommunityTab: React.FC<ClinicCommunityTabProps> = ({ clinic }) => {
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<'health_tip' | 'vet_update' | 'playdate'>('health_tip');
  const [mediaUrl, setMediaUrl] = useState('');
  const [storyMediaUrl, setStoryMediaUrl] = useState('');
  const [storyCaption, setStoryCaption] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'post' | 'story') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', target === 'story' ? 'stories' : 'posts');

    try {
      const res = await axios.post(`${API_URL}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (target === 'story') {
        setStoryMediaUrl(res.data.url);
      } else {
        setMediaUrl(res.data.url);
      }
    } catch {
      // Fallback local preview if offline
      const preview = URL.createObjectURL(file);
      if (target === 'story') setStoryMediaUrl(preview);
      else setMediaUrl(preview);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;

    setIsPosting(true);
    try {
      const payload = {
        authorId: clinic.id,
        authorName: clinic.name,
        authorAvatar: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=150&auto=format&fit=crop&q=80',
        authorBadge: 'vet',
        authorRole: 'clinic_admin',
        petId: `clinic-${clinic.id}`,
        petName: 'Verified Clinical Advisory',
        petBreed: 'Veterinary Medicine',
        petAvatar: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=150&auto=format&fit=crop&q=80',
        mediaUrl: mediaUrl || 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?w=600&auto=format&fit=crop&q=80',
        caption: caption.trim(),
        locationTag: clinic.address,
        category,
        contactPhone: clinic.phone || undefined,
      };

      await axios.post(`${API_URL}/community/posts`, payload);
      setCaption('');
      setMediaUrl('');
      setStatusMessage('Official Veterinary Advisory published to Community feed!');
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err) {
      console.error('Failed to publish clinic post', err);
    } finally {
      setIsPosting(false);
    }
  };

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyMediaUrl) return;

    setIsPosting(true);
    try {
      const payload = {
        authorId: clinic.id,
        authorName: clinic.name,
        authorAvatar: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=150&auto=format&fit=crop&q=80',
        authorBadge: 'vet',
        authorRole: 'clinic_admin',
        petName: clinic.name,
        petAvatar: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=150&auto=format&fit=crop&q=80',
        mediaUrl: storyMediaUrl,
        caption: storyCaption.trim() || '🏥 Official Clinic 24h Update',
        type: 'vet_tip',
        locationName: clinic.address,
      };

      await axios.post(`${API_URL}/community/stories`, payload);
      setStoryCaption('');
      setStoryMediaUrl('');
      setStatusMessage('24-Hour Verified Clinic Story published!');
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err) {
      console.error('Failed to publish clinic story', err);
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="clinic-community">
      {/* Header Banner */}
      <div className="clinic-community__banner">
        <div className="clinic-community__banner-left">
          <div className="clinic-community__icon-box">
            <Stethoscope size={26} />
          </div>
          <div>
            <div className="clinic-community__title-row">
              <h2 className="clinic-community__title">{clinic.name}</h2>
              <span className="clinic-community__verified-badge">
                <ShieldCheck size={11} /> 🏥 VERIFIED VET
              </span>
            </div>
            <p className="clinic-community__subtitle">
              Post official health advisories, emergency alerts & 24h stories directly to local pet owners
            </p>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="clinic-community__status-banner">
          <CheckCircle2 size={16} /> {statusMessage}
        </div>
      )}

      {/* Creation Grid: Post + 24h Story */}
      <div className="clinic-community__grid">
        {/* Publish Official Feed Post */}
        <div className="clinic-community__card">
          <div className="clinic-community__card-header">
            <Sparkles size={18} color="#38bdf8" />
            <h3 className="clinic-community__card-title">Publish Official Vet Advisory</h3>
          </div>

          <form onSubmit={handleCreatePost} className="clinic-community__form">
            <div>
              <label className="clinic-community__label">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="clinic-community__select"
              >
                <option value="health_tip">💡 Veterinary Health & Diet Tip</option>
                <option value="vet_update">🚨 Clinic Announcement / Emergency Intake</option>
                <option value="playdate">🐾 Recovery Story & Success Case</option>
              </select>
            </div>

            <div>
              <label className="clinic-community__label">Advisory Message & Instructions</label>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. Extreme heat advisory: ensure your dogs do not walk on hot pavement between 12:00-16:00..."
                required
                className="clinic-community__textarea"
              />
            </div>

            <div>
              <label className="clinic-community__label">Attach Clinical Photo (Optional)</label>
              <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'post')} className="clinic-community__file-input" />
              {mediaUrl && (
                <div className="clinic-community__preview-wrap">
                  <img src={mediaUrl} alt="preview" className="clinic-community__preview-img" />
                  <button type="button" onClick={() => setMediaUrl('')} className="clinic-community__remove-btn">✕</button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isPosting || isUploading || !caption.trim()}
              className="clinic-community__submit-btn"
            >
              <Send size={14} /> {isPosting ? 'Publishing...' : 'Publish Official Advisory'}
            </button>
          </form>
        </div>

        {/* Publish 24-Hour Clinic Story */}
        <div className="clinic-community__card">
          <div className="clinic-community__card-header">
            <Clock size={18} color="#10b981" />
            <h3 className="clinic-community__card-title">Publish 24h Clinic Story</h3>
          </div>

          <form onSubmit={handleCreateStory} className="clinic-community__form">
            <div>
              <label className="clinic-community__label">Story Photo / Media (Required)</label>
              <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'story')} className="clinic-community__file-input" />
              {storyMediaUrl && (
                <div className="clinic-community__preview-wrap">
                  <img src={sanitizeMediaUrl(storyMediaUrl)} alt="story preview" className="clinic-community__preview-img clinic-community__preview-img--story" />
                  <button type="button" onClick={() => setStoryMediaUrl('')} className="clinic-community__remove-btn">✕</button>
                </div>
              )}
            </div>

            <div>
              <label className="clinic-community__label">Story Caption (Optional)</label>
              <input
                type="text"
                value={storyCaption}
                onChange={(e) => setStoryCaption(e.target.value)}
                placeholder="e.g. 🐶 Max recovered safely after surgery today!"
                className="clinic-community__input"
              />
            </div>

            <p className="clinic-community__story-hint">
              ⏱️ Stories appear at the top of the community feed with your 🏥 Verified Vet badge and automatically expire after 24 hours.
            </p>

            <button
              type="submit"
              disabled={isPosting || isUploading || !storyMediaUrl}
              className="clinic-community__submit-btn clinic-community__submit-btn--story"
            >
              <Clock size={14} /> {isPosting ? 'Publishing...' : 'Publish 24h Story'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
