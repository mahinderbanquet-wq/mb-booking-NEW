import React, { useMemo, useRef, useState } from 'react';
import { useDesk } from '../context/DeskContext';
import { BookingRecord } from '../types';
import {
  bookingsToCsv,
  toFullMonthDate,
  triggerFileDownload,
} from '../utils/dateAndFormat';

interface BookingHistoryViewProps {
  onNewBooking: () => void;
  onEditBooking: (booking: BookingRecord) => void;
  onReprintBooking: (booking: BookingRecord) => void;
}

export function BookingHistoryView({
  onNewBooking,
  onEditBooking,
  onReprintBooking,
}: BookingHistoryViewProps) {
  const { bookings, deleteBooking, importBookings } = useDesk();
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<BookingRecord | null>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return bookings;
    return bookings.filter((b) => {
      const fullDate = toFullMonthDate(b.eventDate).toLowerCase();
      return (
        b.customerName.toLowerCase().includes(q) ||
        b.mobileNumber.toLowerCase().includes(q) ||
        b.receiptNumber.toLowerCase().includes(q) ||
        fullDate.includes(q) ||
        (b.eventDate || '').toLowerCase().includes(q) ||
        (b.eventType || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, searchQuery]);

  const handleExportJson = async () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'Mahinder Banquet Booking & Receipt Desk',
        records: bookings,
      },
      null,
      2
    );
    const stamp = new Date().toISOString().slice(0, 10);
    if (!await triggerFileDownload(
      payload,
      `mahinder-banquet-backup-${stamp}.json`,
      'application/json'
    ).catch(e => { setBackupMsg(String(e)); return false; })) return;
    setBackupMsg(
      `JSON backup downloaded with ${bookings.length} booking records (no duplicates).`
    );
  };

  const handleExportCsv = async () => {
    const csv = bookingsToCsv(bookings);
    const stamp = new Date().toISOString().slice(0, 10);
    if (!await triggerFileDownload(csv, `mahinder-banquet-register-${stamp}.csv`, 'text/csv').catch(e => { setBackupMsg(String(e)); return false; })) return;
    setBackupMsg(
      `CSV booking register exported (${bookings.length} records).`
    );
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.records)
        ? parsed.records
        : null;

      if (!list) {
        setBackupMsg('Invalid backup file format. Expected JSON booking records.');
        return;
      }

      const { added, skipped } = await importBookings(list);
      setBackupMsg(
        `Restore complete: ${added} new record(s) imported, ${skipped} duplicate/invalid entry(s) skipped.`
      );
    } catch {
      setBackupMsg('Could not read the selected JSON backup file.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteBooking(pendingDelete.id);
    setPendingDelete(null);
  };

  return (
    <main className="no-print flex-1 max-w-5xl w-full mx-auto px-page-margin py-gutter-lg flex flex-col gap-section">
      {/* SEARCH & FILTER BAR */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h1 className="font-headline text-headline-lg text-light-primary">
              Booking History
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Search by Customer Name, Mobile Number, Receipt Number, or Event Date
            </p>
          </div>
          <button
            type="button"
            onClick={onNewBooking}
            className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add
            </span>
            <span>New Booking</span>
          </button>
        </div>

        <div className="relative flex items-center">
          <span
            className="material-symbols-outlined text-[20px] text-light-on-surface-variant absolute left-3 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, mobile, receipt no (MB-2026-1042), or date (12 December 26)..."
            className="w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-body text-body-lg text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </div>
      </section>

      {/* BOOKING RECORDS LIST */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Saved Bookings
          </h2>
          <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <p className="text-light-on-surface-variant font-body text-body-lg">
              {searchQuery
                ? 'No matching bookings found.'
                : 'No bookings saved yet.'}
            </p>
            <button
              type="button"
              onClick={onNewBooking}
              className="min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors duration-state-change"
            >
              Create First Booking
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {filtered.map((b) => {
              const evFull = toFullMonthDate(b.eventDate);
              return (
                <article
                  key={b.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <header className="flex items-start justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
                    <div>
                      <div className="font-mono text-label-sm text-light-primary font-bold tabular-nums">
                        {b.receiptNumber}
                      </div>
                      <h3 className="font-title text-title-lg text-light-on-surface">
                        {b.customerName}
                      </h3>
                      <div className="font-mono text-body-md text-light-on-surface-variant tabular-nums">
                        {b.mobileNumber}
                      </div>
                    </div>
                    <span className="px-gutter-sm py-1 rounded bg-light-surface-container text-light-primary font-label text-label-sm shrink-0">
                      {b.bookingType}
                    </span>
                  </header>

                  <div className="grid grid-cols-2 gap-gutter-sm font-body text-body-md">
                    <div>
                      <div className="font-label text-label-sm text-light-on-surface-variant">
                        Event Date
                      </div>
                      <div className="font-bold text-light-on-surface">
                        {evFull}
                      </div>
                    </div>
                    <div>
                      <div className="font-label text-label-sm text-light-on-surface-variant">
                        Function
                      </div>
                      <div className="text-light-on-surface">
                        {b.eventType} ({b.pax} PAX)
                      </div>
                    </div>
                    <div>
                      <div className="font-label text-label-sm text-light-on-surface-variant">
                        Banquet Charges
                      </div>
                      <div className="font-mono tabular-nums text-light-on-surface">
                        {b.banquetCharges}
                      </div>
                    </div>
                    <div>
                      <div className="font-label text-label-sm text-light-on-surface-variant">
                        Advance
                      </div>
                      <div className="font-mono tabular-nums text-light-tertiary font-bold">
                        {b.advanceAmount || '—'}
                      </div>
                    </div>
                  </div>

                  <footer className="flex flex-wrap items-center gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
                    <button
                      type="button"
                      onClick={() => onEditBooking(b)}
                      className="min-h-[38px] px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors duration-state-change"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onReprintBooking(b)}
                      className="min-h-[38px] px-gutter-md py-gutter-xs rounded border border-light-outline text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-state-change"
                    >
                      Reprint
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(b)}
                      className="min-h-[38px] px-gutter-md py-gutter-xs rounded border border-light-error text-light-error font-label text-label-sm ml-auto hover:bg-light-error-container/30 transition-colors duration-state-change"
                    >
                      Delete
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* BACKUP & RESTORE */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <header className="border-b border-light-outline-variant pb-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-primary">
            Backup &amp; Restore
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Duplicate-safe JSON backup, restore, and CSV spreadsheet export
          </p>
        </header>

        {backupMsg && (
          <div
            role="status"
            className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-low border border-light-tertiary text-light-tertiary font-label text-label-lg"
          >
            {backupMsg}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileImport}
          className="hidden"
        />

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              backup
            </span>
            <span>Export Backup (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              restore
            </span>
            <span>Import &amp; Restore Backup</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-tertiary text-light-on-tertiary font-label text-label-lg hover:bg-light-tertiary-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              table_view
            </span>
            <span>Export CSV</span>
          </button>
        </div>
      </section>

      {/* DELETE CONFIRMATION MODAL */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete Booking"
          className="fixed inset-0 z-50 bg-light-on-surface/60 flex items-center justify-center p-gutter-md"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline rounded-md max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md">
            <h3 className="font-headline text-headline-md text-light-error">
              Confirm Delete Booking
            </h3>
            <p className="font-body text-body-md text-light-on-surface">
              Are you sure you want to permanently delete receipt{' '}
              <span className="font-mono font-bold">
                {pendingDelete.receiptNumber}
              </span>{' '}
              for {pendingDelete.customerName}?
            </p>
            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline text-light-on-surface font-label text-label-lg hover:bg-light-surface-container"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-error text-light-on-error font-label text-label-lg"
              >
                Delete Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
