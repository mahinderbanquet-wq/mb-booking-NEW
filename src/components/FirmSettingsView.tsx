import React, { useEffect, useRef, useState } from 'react';
import { useDesk } from '../context/DeskContext';
import { FIELD_LIMITS } from '../types';
import { FirmLogo } from './FirmLogo';

async function compressLogoImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const size = 160;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl.slice(0, FIELD_LIMITS.logoDataUrl));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      const scale = Math.max(size / img.width, size / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      const webp = canvas.toDataURL('image/webp', 0.8);
      if (webp.length <= FIELD_LIMITS.logoDataUrl) {
        resolve(webp);
      } else {
        resolve(canvas.toDataURL('image/jpeg', 0.7).slice(0, FIELD_LIMITS.logoDataUrl));
      }
    };
    img.onerror = () => reject(new Error('Invalid image file.'));
    img.src = dataUrl;
  });
}

export function FirmSettingsView() {
  const {
    firmSettings,
    saveFirmSettings,
    user,
    cloudSynced,
    rememberSession,
    setRememberSession,
    signInWithGoogle,
    signOutUser,
    syncLocalToCloud,
    bookings,
  } = useDesk();

  const [firmName, setFirmName] = useState(firmSettings.firmName);
  const [firmPhone, setFirmPhone] = useState(firmSettings.firmPhone);
  const [firmAddress, setFirmAddress] = useState(firmSettings.firmAddress);
  const [logoInitials, setLogoInitials] = useState(firmSettings.logoInitials);
  const [logoDataUrl, setLogoDataUrl] = useState(firmSettings.logoDataUrl || '');

  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFirmName(firmSettings.firmName);
    setFirmPhone(firmSettings.firmPhone);
    setFirmAddress(firmSettings.firmAddress);
    setLogoInitials(firmSettings.logoInitials);
    setLogoDataUrl(firmSettings.logoDataUrl || '');
  }, [firmSettings]);

  const handleSaveFirm = async () => {
    setBusy(true);
    try {
      await saveFirmSettings({
        firmName,
        firmPhone,
        firmAddress,
        logoInitials,
        logoDataUrl,
      });
      setSettingsMsg('Firm details updated for header and A4 print receipts.');
    } catch (err) {
      setSettingsMsg(
        err instanceof Error ? err.message : 'Unable to save firm details.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressLogoImage(file);
      setLogoDataUrl(compressed);
      await saveFirmSettings({
        firmName,
        firmPhone,
        firmAddress,
        logoInitials,
        logoDataUrl: compressed,
      });
      setSettingsMsg('Circular outline logo updated for app header and A4 receipts.');
    } catch (err) {
      setSettingsMsg(
        err instanceof Error ? err.message : 'Could not load the selected logo.'
      );
    }
  };

  const handleResetLogo = async () => {
    setLogoDataUrl('');
    await saveFirmSettings({
      firmName,
      firmPhone,
      firmAddress,
      logoInitials: logoInitials || 'MB',
      logoDataUrl: '',
    });
    setSettingsMsg('MB circular outline logo restored for app icon and A4 receipts.');
  };

  const handleSignIn = async () => {
    setBusy(true);
    setSyncMsg(null);
    try {
      await signInWithGoogle();
      setSyncMsg('Signed in with Google. Real-time Firestore cloud sync active.');
    } catch (err) {
      setSyncMsg(
        err instanceof Error ? err.message : 'Sign-in could not be completed.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutUser();
      setSyncMsg('Signed out safely. Offline cache preserved.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncLocal = async () => {
    setBusy(true);
    try {
      const { synced } = await syncLocalToCloud();
      setSyncMsg(`Synced ${synced} booking record(s) to Cloud Firestore.`);
    } catch (err) {
      setSyncMsg(
        err instanceof Error ? err.message : 'Sync failed. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="no-print flex-1 max-w-5xl w-full mx-auto px-page-margin py-gutter-lg flex flex-col gap-section">
      {/* FIRM DETAILS EDITOR */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <header className="border-b border-light-outline-variant pb-gutter-sm">
          <h1 className="font-headline text-headline-lg text-light-primary">
            Firm Details &amp; Logo
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Changes apply to the booking header and all printed A4 receipts
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <FirmLogo
            initials={logoInitials}
            logoDataUrl={logoDataUrl}
            size="lg"
          />
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Circular Outline Logo
            </span>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded border border-light-outline text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  upload
                </span>
                <span>Change Logo</span>
              </button>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={handleResetLogo}
                  className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm hover:bg-light-surface-container transition-colors duration-state-change"
                >
                  <span>Use MB Monogram</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Firm Name
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.firmName}
              value={firmName}
              onChange={(e) => setFirmName(e.target.value)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-body text-body-lg text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Firm Phone Number
            </span>
            <input
              type="tel"
              maxLength={FIELD_LIMITS.firmPhone}
              value={firmPhone}
              onChange={(e) => setFirmPhone(e.target.value)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs md:col-span-2">
            <span className="font-label text-label-lg text-light-on-surface">
              Firm Address
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.firmAddress}
              value={firmAddress}
              onChange={(e) => setFirmAddress(e.target.value)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-body text-body-lg text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>
        </div>

        {settingsMsg && (
          <div
            role="status"
            className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-low border border-light-tertiary text-light-tertiary font-label text-label-lg"
          >
            {settingsMsg}
          </div>
        )}

        <div>
          <button
            type="button"
            disabled={busy}
            onClick={handleSaveFirm}
            className="min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60"
          >
            Save Firm Details
          </button>
        </div>
      </section>

      {/* FIREBASE AUTH & REAL-TIME SYNC */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <header className="border-b border-light-outline-variant pb-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-md text-light-primary">
              Authorized Staff Account &amp; Cloud Sync
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Firebase Cloud Firestore · Persistent offline storage enabled
            </p>
          </div>
          <span className="px-gutter-sm py-1 rounded-full bg-light-surface-container-low border border-light-tertiary font-label text-label-sm text-light-tertiary">
            {user
              ? cloudSynced
                ? 'Connected · Real-time Sync'
                : 'Connected · Syncing'
              : 'Offline Cache Active'}
          </span>
        </header>

        {user ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Authorized Email
                </span>
                <div className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low font-body text-body-lg text-light-on-surface flex items-center">
                  {user.email || 'Authorized Google Account'}
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Staff Name
                </span>
                <div className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low font-body text-body-lg text-light-on-surface flex items-center">
                  {user.displayName || 'Mahinder Banquet Desk'}
                </div>
              </div>
            </div>

            {syncMsg && (
              <div
                role="status"
                className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-low border border-light-tertiary text-light-tertiary font-label text-label-lg"
              >
                {syncMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-xs">
              <label className="inline-flex items-center gap-gutter-xs font-body text-body-md text-light-on-surface">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="rounded border-light-outline text-light-primary focus:ring-light-primary"
                />
                <span>Remember login session on this tablet</span>
              </label>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSyncLocal}
                  className="min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-state-change"
                >
                  Sync Local Records ({bookings.length})
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOut}
                  className="min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-error text-light-error font-label text-label-sm hover:bg-light-error-container/30 transition-colors duration-state-change"
                >
                  Logout
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-md text-light-on-surface">
              Sign in with your authorized Google account to sync bookings, firm
              details, and receipts across tablets in real time. All bookings
              entered offline remain safely cached on this device.
            </p>

            {syncMsg && (
              <div
                role="status"
                className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-low border border-light-tertiary text-light-tertiary font-label text-label-lg"
              >
                {syncMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <label className="inline-flex items-center gap-gutter-xs font-body text-body-md text-light-on-surface">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="rounded border-light-outline text-light-primary focus:ring-light-primary"
                />
                <span>Remember login session on this tablet</span>
              </label>

              <button
                type="button"
                disabled={busy}
                onClick={handleSignIn}
                className="inline-flex items-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  login
                </span>
                <span>Sign in with Google for Cloud Sync</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
