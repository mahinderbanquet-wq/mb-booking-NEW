import { AppTab } from '../types';
import { useDesk } from '../context/DeskContext';
import { FirmLogo } from './FirmLogo';

interface AppHeaderProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
}

export function AppHeader({ activeTab, onNavigate }: AppHeaderProps) {
  const { firmSettings, user, isOnline, cloudSynced } = useDesk();

  const statusText = !isOnline
    ? 'Offline Ready · Local Cache'
    : user && cloudSynced
    ? 'Synced · Offline Ready'
    : user
    ? 'Connecting · Offline Ready'
    : 'Local Cache · Sign in to Sync';

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'entry', label: 'New Booking' },
    { id: 'history', label: 'Booking History' },
    { id: 'settings', label: 'Firm Settings' },
  ];

  return (
    <header className="no-print sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-page-margin py-gutter-sm">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
        <button
          type="button"
          onClick={() => onNavigate('entry')}
          className="flex items-center gap-gutter-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
        >
          <FirmLogo
            initials={firmSettings.logoInitials}
            logoDataUrl={firmSettings.logoDataUrl}
            size="sm"
          />
          <div>
            <span className="font-headline text-headline-md text-light-primary block leading-none whitespace-nowrap">
              {firmSettings.firmName}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant whitespace-nowrap">
              Booking &amp; Receipt Desk
            </span>
          </div>
        </button>

        <nav
          aria-label="Primary Navigation"
          className="flex items-center gap-gutter-xs bg-light-surface-container p-1 rounded-md"
        >
          {navItems.map((item) => {
            const isActive =
              activeTab === item.id ||
              (activeTab === 'receipt' && item.id === 'entry');
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
                className={`px-gutter-md py-gutter-xs rounded font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface hover:bg-light-surface-container-high'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          title={user ? `Signed in as ${user.email}` : 'Open Firm Settings to sign in for cloud sync'}
          className="flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap shrink-0"
        >
          <span
            className="material-symbols-outlined text-[16px] text-light-tertiary"
            aria-hidden="true"
          >
            {isOnline ? (user ? 'cloud_done' : 'cloud_off') : 'offline_pin'}
          </span>
          <span className="font-label text-label-sm text-light-tertiary">
            {statusText}
          </span>
        </button>
      </div>
    </header>
  );
}
