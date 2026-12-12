import { printReceipt } from './android';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import {
  A4PrintPreviewModal,
  A4PrintReceiptView,
} from './components/A4ReceiptSheet';
import { AppHeader } from './components/AppHeader';
import { BookingEntryView } from './components/BookingEntryView';
import { BookingHistoryView } from './components/BookingHistoryView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirmSettingsView } from './components/FirmSettingsView';
import { DeskProvider, useDesk } from './context/DeskContext';
import { AppTab, BookingRecord, PrintCopyMode } from './types';

function DeskShell() {
  const {
    activeDraft,
    firmSettings,
    loadBookingIntoEntry,
    resetDraftForNewBooking,
  } = useDesk();

  const [activeTab, setActiveTab] = useState<AppTab>('entry');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [printMode, setPrintMode] = useState<PrintCopyMode>('customer');

  const receiptPayload: BookingRecord = {
    ...activeDraft,
    firmName: firmSettings.firmName,
    firmAddress: firmSettings.firmAddress,
    firmPhone: firmSettings.firmPhone,
    logoInitials: firmSettings.logoInitials,
    logoDataUrl: firmSettings.logoDataUrl,
  };

  const handleOpenPreview = (mode: PrintCopyMode, autoPrint = false) => {
    setPrintMode(mode);
    setPreviewOpen(true);
    if (autoPrint) {
      window.setTimeout(() => {
        printReceipt();
      }, 150);
    }
  };

  const handleNewBookingFromHistory = () => {
    resetDraftForNewBooking();
    setActiveTab('entry');
  };

  const handleEditBooking = (booking: BookingRecord) => {
    loadBookingIntoEntry(booking);
    setActiveTab('entry');
  };

  const handleReprintBooking = (booking: BookingRecord) => {
    loadBookingIntoEntry(booking);
    setPrintMode('customer');
    setPreviewOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <AppHeader activeTab={activeTab} onNavigate={setActiveTab} />

      {activeTab === 'entry' && (
        <BookingEntryView onOpenPreview={handleOpenPreview} />
      )}

      {activeTab === 'history' && (
        <BookingHistoryView
          onNewBooking={handleNewBookingFromHistory}
          onEditBooking={handleEditBooking}
          onReprintBooking={handleReprintBooking}
        />
      )}

      {activeTab === 'settings' && <FirmSettingsView />}

      {activeTab === 'receipt' && (
        <A4PrintReceiptView
          data={receiptPayload}
          mode={printMode}
          onModeChange={setPrintMode}
          firmLogoInitials={firmSettings.logoInitials}
          firmLogoDataUrl={firmSettings.logoDataUrl}
          onBackToEntry={() => setActiveTab('entry')}
        />
      )}

      <A4PrintPreviewModal
        isOpen={previewOpen}
        mode={printMode}
        onModeChange={setPrintMode}
        data={receiptPayload}
        firmLogoInitials={firmSettings.logoInitials}
        firmLogoDataUrl={firmSettings.logoDataUrl}
        onClose={() => setPreviewOpen(false)}
        onOpenFullA4View={() => {
          setPreviewOpen(false);
          setActiveTab('receipt');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DeskProvider>
        <DeskShell />
      </DeskProvider>
    </ErrorBoundary>
  );
}
