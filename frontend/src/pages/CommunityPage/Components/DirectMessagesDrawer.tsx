import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { X, Send, Lock, ShieldAlert, Image as ImageIcon, ArrowLeft, Sparkles, CheckCheck, Database } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useImageUpload } from '../../../Hooks/useImageUpload';
import { encryptMessage, decryptMessage } from '../../../utils/cryptoUtils';
import type { UserProfileData } from './SocialProfileBar';

import { API_URL } from '../../../config/api';
import './DirectMessagesDrawer.css';

interface MessageItem {
  _id: string;
  senderId: string;
  recipientId: string;
  senderName: string;
  senderAvatar: string;
  recipientName: string;
  recipientAvatar: string;
  encryptedPayload: string;
  iv: string;
  mediaUrl?: string;
  createdAt: string;
  decryptedText?: string;
  isRead?: boolean;
}

interface DirectMessagesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialPartner?: UserProfileData | null;
  onOpenReport: (targetUser: UserProfileData, chatTranscriptSnippet?: string) => void;
}

export const DirectMessagesDrawer: React.FC<DirectMessagesDrawerProps> = ({
  isOpen,
  onClose,
  initialPartner,
  onOpenReport,
}) => {
  const { user: authUser } = useAuth();
  const { showToast } = useToast();
  const { image, isUploading, handleFileChange, clearImage } = useImageUpload('posts');

  const [activePartner, setActivePartner] = useState<UserProfileData | null>(initialPartner || null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeImageUrl = image?.url || image?.previewUrl || '';

  useEffect(() => {
    if (initialPartner) {
      setActivePartner(initialPartner);
    }
  }, [initialPartner]);

  // Load active conversations list with lean thread summaries
  const fetchConversations = async () => {
    if (!authUser) return;
    try {
      const res = await axios.get(`${API_URL}/community/messages/conversations`, {
        params: { userId: authUser.id },
      });
      setConversations(res.data || []);
    } catch {}
  };

  // Load and decrypt messages for active conversation, then clear unread counter
  const fetchAndDecryptMessages = async () => {
    if (!authUser || !activePartner) return;
    try {
      const res = await axios.get<MessageItem[]>(`${API_URL}/community/messages/${activePartner.id}`, {
        params: { userId: authUser.id },
      });
      const rawMessages = res.data || [];

      const decrypted = await Promise.all(
        rawMessages.map(async (m) => {
          const text = await decryptMessage(m.encryptedPayload, m.iv, m.senderId, m.recipientId);
          return { ...m, decryptedText: text };
        })
      );

      setMessages(decrypted);

      // Auto-clear unread count in Atlas ConversationThread
      axios.post(`${API_URL}/community/messages/${activePartner.id}/read`, {
        userId: authUser.id,
      }).catch(() => {});

      // Clear unread count in local state
      setConversations((prev) =>
        prev.map((c) =>
          c.partnerId === activePartner.id ? { ...c, unreadCount: 0, isRead: true } : c
        )
      );
    } catch (err) {
      console.error('Failed to load messages', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchConversations();
      if (activePartner) {
        fetchAndDecryptMessages();
      }
    }
  }, [isOpen, activePartner]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !activeImageUrl) || !authUser || !activePartner || isSending) return;

    setIsSending(true);
    const plain = inputText.trim() || '📷 Photo';

    try {
      // 1. Client-Side E2EE Encryption
      const { encryptedPayload, iv } = await encryptMessage(plain, authUser.id, activePartner.id);

      const payload = {
        senderId: authUser.id,
        recipientId: activePartner.id,
        senderName: authUser.name,
        senderAvatar: authUser.avatar || '',
        recipientName: activePartner.name,
        recipientAvatar: activePartner.avatar || '',
        encryptedPayload,
        iv,
        mediaUrl: activeImageUrl,
      };

      const res = await axios.post(`${API_URL}/community/messages`, payload);
      const newMsg: MessageItem = {
        ...res.data,
        decryptedText: plain,
      };

      setMessages((prev) => [...prev, newMsg]);
      setInputText('');
      clearImage();
    } catch (err) {
      showToast('Failed to send encrypted message.', 'error', '❌ Delivery Error');
    } finally {
      setIsSending(false);
    }
  };

  const getChatTranscriptSnippet = (): string => {
    return messages
      .slice(-15)
      .map((m) => `[${new Date(m.createdAt).toLocaleTimeString()}] ${m.senderName}: ${m.decryptedText || '[Media]'}`)
      .join('\n');
  };

  if (!isOpen) return null;

  return (
    <div className="auth-modal-overlay dm-drawer-overlay" onClick={onClose}>
      <div
        className="auth-modal card animate-scale-up dm-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="dm-drawer__header">
          {activePartner ? (
            <div className="dm-drawer__partner-info">
              <button
                type="button"
                className="dm-drawer__back-btn"
                onClick={() => setActivePartner(null)}
              >
                <ArrowLeft size={18} />
              </button>
              <img
                src={activePartner.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                alt=""
                className="dm-drawer__partner-avatar"
              />
              <div>
                <strong className="dm-drawer__partner-name">{activePartner.name}</strong>
                <span className="dm-drawer__e2ee-badge">
                  <Lock size={10} /> AES-GCM 256-bit Encrypted · Stored in Atlas
                </span>
              </div>
            </div>
          ) : (
            <div className="dm-drawer__title-group">
              <Lock size={18} color="#38bdf8" />
              <h3 className="dm-drawer__title">Encrypted Direct Messages</h3>
            </div>
          )}

          <div className="dm-drawer__header-actions">
            {activePartner && (
              <button
                type="button"
                className="dm-drawer__report-btn"
                onClick={() => onOpenReport(activePartner, getChatTranscriptSnippet())}
              >
                <ShieldAlert size={12} /> Report
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        {!activePartner ? (
          /* Conversations List */
          <div className="dm-drawer__list-body">
            {/* Anti-Bloat Storage Optimization Pill */}
            <div className="dm-drawer__storage-pill">
              <Database size={14} color="#38bdf8" className="dm-drawer__storage-icon" />
              <span>Optimized storage: O(1) conversation indexing with auto-pruned history in MongoDB Atlas.</span>
            </div>

            {conversations.length === 0 ? (
              <div className="dm-drawer__empty">
                <Sparkles size={32} className="dm-drawer__empty-icon" />
                <p className="dm-drawer__empty-title">No conversations yet.</p>
                <p className="dm-drawer__empty-subtitle">Search any pet parent or click "Message" on their profile to start chatting.</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.partnerId}
                  onClick={() =>
                    setActivePartner({
                      id: conv.partnerId,
                      name: conv.partnerName,
                      handle: `@${conv.partnerName.toLowerCase().replace(/\s+/g, '')}`,
                      avatar: conv.partnerAvatar,
                      bio: '',
                      followersCount: 0,
                      followingCount: 0,
                      postsCount: 0,
                    })
                  }
                  className={`dm-drawer__conv-item ${conv.unreadCount > 0 ? 'dm-drawer__conv-item--unread' : ''}`}
                >
                  <img
                    src={conv.partnerAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                    alt=""
                    className="dm-drawer__conv-avatar"
                  />
                  <div className="dm-drawer__conv-content">
                    <div className="dm-drawer__conv-top">
                      <strong className="dm-drawer__conv-name">{conv.partnerName}</strong>
                      <div className="dm-drawer__conv-meta">
                        {conv.unreadCount > 0 && (
                          <span className="dm-drawer__unread-badge">
                            {conv.unreadCount}
                          </span>
                        )}
                        <span className="dm-drawer__conv-time">
                          {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                    <div className="dm-drawer__conv-bottom">
                      <p className={`dm-drawer__conv-preview ${conv.unreadCount > 0 ? 'dm-drawer__conv-preview--unread' : ''}`}>
                        🔒 Encrypted Message
                      </p>
                      {conv.messageCount > 0 && (
                        <span className="dm-drawer__conv-count">
                          {conv.messageCount} msgs
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Active Chat Thread */
          <div className="dm-drawer__thread">
            <div className="dm-drawer__messages">
              {messages.length === 0 ? (
                <div className="dm-drawer__thread-empty">
                  <Lock size={20} color="#10b981" className="dm-drawer__thread-empty-icon" />
                  Messages in this conversation are end-to-end encrypted with AES-GCM. No third parties, including PetSOS servers, can read them.
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderId === authUser?.id;
                  return (
                    <div
                      key={m._id}
                      className={`dm-drawer__msg-row ${isMe ? 'dm-drawer__msg-row--me' : 'dm-drawer__msg-row--other'}`}
                    >
                      <div
                        className={`dm-drawer__msg-bubble ${isMe ? 'dm-drawer__msg-bubble--me' : 'dm-drawer__msg-bubble--other'}`}
                      >
                        {m.mediaUrl && (
                          <img
                            src={m.mediaUrl}
                            alt=""
                            className="dm-drawer__msg-media"
                          />
                        )}
                        {m.decryptedText}
                      </div>
                      <div className="dm-drawer__msg-footer">
                        <span className="dm-drawer__msg-time">
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isMe && (
                          <CheckCheck size={12} color={m.isRead ? '#38bdf8' : '#64748b'} />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Photo Attachment Preview */}
            {activeImageUrl && (
              <div className="dm-drawer__attachment-bar">
                <img src={activeImageUrl} alt="preview" className="dm-drawer__attachment-img" />
                <span className="dm-drawer__attachment-label">Photo attached</span>
                <button type="button" onClick={clearImage} className="dm-drawer__attachment-remove">
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Message Input Box */}
            <form
              onSubmit={handleSendMessage}
              className="dm-drawer__form"
            >
              <label className="dm-drawer__upload-label">
                <ImageIcon size={18} />
                <input type="file" accept="image/*" onChange={handleFileChange} className="dm-drawer__hidden-input" />
              </label>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isUploading ? 'Uploading photo...' : 'Type an encrypted message...'}
                className="dm-drawer__input"
              />

              <button
                type="submit"
                disabled={(!inputText.trim() && !activeImageUrl) || isSending || isUploading}
                className={`dm-drawer__send-btn ${(!inputText.trim() && !activeImageUrl) ? 'dm-drawer__send-btn--empty' : ''}`}
              >
                <Send size={15} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
