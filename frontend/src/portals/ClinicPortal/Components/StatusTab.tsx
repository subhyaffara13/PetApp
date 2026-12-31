import type { CapacityStatus, StatusOption } from '../schemas';
import './StatusTab.css';

interface StatusTabProps {
  status: CapacityStatus;
  currentStatus: StatusOption;
  portalOverride?: 'open' | 'closed' | 'schedule';
  openingHours?: string;
  lastUpdated: Date | null;
  error: string | null;
  isUpdating: boolean;
  statusOptions: StatusOption[];
  updateStatus: (newStatus: CapacityStatus) => Promise<void>;
  updatePortalOverride?: (override: 'open' | 'closed' | 'schedule') => Promise<void>;
}

export const StatusTab = ({
  status,
  currentStatus,
  portalOverride = 'schedule',
  openingHours,
  lastUpdated,
  error,
  isUpdating,
  statusOptions,
  updateStatus,
  updatePortalOverride,
}: StatusTabProps) => {
  return (
    <div className="tab-settings status-tab">
      {/* 1. CAPACITY & TRIAGE STATUS CARD */}
      <div className="capacity-card">
        <div
          className="capacity-card__indicator"
          style={{
            '--indicator-color': currentStatus.color,
            '--indicator-glow': currentStatus.glow,
          } as any}
        >
          <span className="capacity-card__emoji">{currentStatus.emoji}</span>
        </div>

        <h2 className="capacity-card__status">{currentStatus.label}</h2>
        <p className="capacity-card__desc">{currentStatus.description}</p>

        {lastUpdated && (
          <p className="capacity-card__time">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        )}

        {error && <p className="capacity-card__error">⚠️ {error}</p>}

        <div className="capacity-card__toggles">
          {statusOptions.map((opt) => (
            <button
              key={opt.value}
              className={`toggle-btn ${status === opt.value ? 'toggle-btn--active' : ''}`}
              style={{ '--btn-color': opt.color, '--btn-glow': opt.glow } as any}
              onClick={() => updateStatus(opt.value)}
              disabled={isUpdating || status === opt.value}
            >
              <span className="toggle-btn__emoji">{opt.emoji}</span>
              <span className="toggle-btn__label">{opt.label}</span>
              {status === opt.value && <span className="toggle-btn__check">✓</span>}
            </button>
          ))}
        </div>
      </div>

      {/* 2. PORTAL OPERATING STATUS & OPEN NOW FLAG DECLARATION */}
      {updatePortalOverride && (
        <div className="capacity-card status-tab__override-card">
          <div className="status-tab__override-header">
            <h3 className="status-tab__override-title">
              <span>🚨</span> Live Directory "Open Now" Flag Declaration
            </h3>
            <p className="status-tab__override-desc">
              Control whether the public map displays your clinic as <strong>🟢 Open Now</strong>.
              You can declare your clinic open immediately (e.g. for emergencies or extended hours) or follow standard working hours ({openingHours || 'Standard Hours'}).
            </p>
          </div>

          <div className="status-tab__override-grid">
            <button
              type="button"
              className={`toggle-btn status-tab__override-btn status-tab__override-btn--open ${portalOverride === 'open' ? 'toggle-btn--active' : ''}`}
              onClick={() => updatePortalOverride('open')}
              disabled={isUpdating || portalOverride === 'open'}
            >
              <span className="toggle-btn__emoji">🟢</span>
              <div className="status-tab__override-text">
                <strong className="status-tab__override-label">Declared Open</strong>
                <span className="status-tab__override-sub">Force Open Now</span>
              </div>
              {portalOverride === 'open' && <span className="toggle-btn__check">✓</span>}
            </button>

            <button
              type="button"
              className={`toggle-btn status-tab__override-btn status-tab__override-btn--schedule ${portalOverride === 'schedule' ? 'toggle-btn--active' : ''}`}
              onClick={() => updatePortalOverride('schedule')}
              disabled={isUpdating || portalOverride === 'schedule'}
            >
              <span className="toggle-btn__emoji">🕒</span>
              <div className="status-tab__override-text">
                <strong className="status-tab__override-label">Follow Schedule</strong>
                <span className="status-tab__override-sub">Standard Hours</span>
              </div>
              {portalOverride === 'schedule' && <span className="toggle-btn__check">✓</span>}
            </button>

            <button
              type="button"
              className={`toggle-btn status-tab__override-btn status-tab__override-btn--closed ${portalOverride === 'closed' ? 'toggle-btn--active' : ''}`}
              onClick={() => updatePortalOverride('closed')}
              disabled={isUpdating || portalOverride === 'closed'}
            >
              <span className="toggle-btn__emoji">🔴</span>
              <div className="status-tab__override-text">
                <strong className="status-tab__override-label">Declared Closed</strong>
                <span className="status-tab__override-sub">Force Closed</span>
              </div>
              {portalOverride === 'closed' && <span className="toggle-btn__check">✓</span>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
