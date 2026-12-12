import { useState } from 'react';
import { useDesk } from '../context/DeskContext';
import { BookingType, FIELD_LIMITS, PrintCopyMode } from '../types';
import {
  shortDateToIso,
  toFullMonthDate,
  toNumericalShort,
} from '../utils/dateAndFormat';
import { FirmLogo } from './FirmLogo';

interface BookingEntryViewProps {
  onOpenPreview: (mode: PrintCopyMode, autoPrint?: boolean) => void;
}

export function BookingEntryView({ onOpenPreview }: BookingEntryViewProps) {
  const {
    firmSettings,
    activeDraft,
    setActiveDraft,
    saveBooking,
    resetDraftForNewBooking,
    editingBookingId,
  } = useDesk();

  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const bookingDateIso =
    activeDraft.bookingDateIso || shortDateToIso(activeDraft.bookingDate);
  const bookingDateShort = toNumericalShort(bookingDateIso);
  const eventDateIso = activeDraft.eventDate || '2026-12-12';

  const updateField = <K extends keyof typeof activeDraft>(
    key: K,
    value: (typeof activeDraft)[K]
  ) => {
    setActiveDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleBookingDateChange = (iso: string) => {
    setActiveDraft((prev) => ({
      ...prev,
      bookingDateIso: iso,
      bookingDate: toNumericalShort(iso),
    }));
  };

  const handleSave = async () => {
    if (!activeDraft.customerName.trim()) {
      setStatusBanner({
        type: 'error',
        text: 'Please enter the Customer Name before saving.',
      });
      return;
    }
    if (!activeDraft.receiptNumber.trim()) {
      setStatusBanner({
        type: 'error',
        text: 'Please enter a Receipt Number before saving.',
      });
      return;
    }

    setSaving(true);
    try {
      const saved = await saveBooking({
        ...activeDraft,
        bookingDate: bookingDateShort,
      });
      setStatusBanner({
        type: 'success',
        text: `Saved booking ${saved.receiptNumber} for ${saved.customerName} (${toFullMonthDate(saved.eventDate)}).`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to save booking. Local copy retained.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerPdf = async () => {
    await saveBooking({
      ...activeDraft,
      bookingDate: bookingDateShort,
    });
    setStatusBanner({
      type: 'success',
      text: `A4 PDF ready for ${activeDraft.receiptNumber} (${toFullMonthDate(eventDateIso)}). Opening print dialog.`,
    });
    onOpenPreview('customer', true);
  };

  return (
    <main className="no-print flex-1 max-w-5xl w-full mx-auto px-page-margin py-gutter-lg flex flex-col gap-section">
      {/* FIRM DETAILS & HEADER CARD */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <FirmLogo
              initials={firmSettings.logoInitials}
              logoDataUrl={firmSettings.logoDataUrl}
              size="lg"
            />
            <div>
              <h1 className="font-headline text-display-lg-mobile text-light-primary leading-tight">
                {firmSettings.firmName}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs">
                {firmSettings.firmAddress}
              </p>
              <hr className="border-t border-light-outline-variant my-gutter-sm" />
              <p className="font-body text-body-md text-light-on-surface">
                <span className="font-label text-label-lg">Phone: </span>
                <span className="font-mono text-mono-md tabular-nums">
                  {firmSettings.firmPhone}
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md md:w-80 shrink-0">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Booking Date (DD/MM/YY)
              </span>
              <div className="relative flex items-center">
                <input
                  type="date"
                  value={bookingDateIso}
                  onChange={(e) => handleBookingDateChange(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-sm py-gutter-xs rounded border border-light-outline bg-light-surface-container-lowest font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                {bookingDateShort}
              </span>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Receipt Number
              </span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.receiptNumber}
                value={activeDraft.receiptNumber}
                onChange={(e) => updateField('receiptNumber', e.target.value)}
                className="w-full min-h-[44px] px-gutter-sm py-gutter-xs rounded border border-light-outline bg-light-surface-container-lowest font-mono text-mono-md tabular-nums text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Manually editable
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* SECTION 1: CLIENT DETAILS */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-primary">
            1. Client Details
          </h2>
          <div className="flex items-center gap-gutter-sm">
            {editingBookingId && (
              <button
                type="button"
                onClick={() => {
                  resetDraftForNewBooking();
                  setStatusBanner(null);
                }}
                className="px-gutter-sm py-gutter-xs rounded border border-light-outline text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-state-change"
              >
                New Blank Form
              </button>
            )}
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Printed in First Box
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Customer Name
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.customerName}
              value={activeDraft.customerName}
              onChange={(e) => updateField('customerName', e.target.value)}
              placeholder="Enter customer full name"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-body text-body-lg text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Mobile Number
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={FIELD_LIMITS.mobileNumber}
              value={activeDraft.mobileNumber}
              onChange={(e) => updateField('mobileNumber', e.target.value)}
              placeholder="Enter 10-digit mobile number"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-mono text-mono-md tabular-nums text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs md:col-span-2">
            <span className="font-label text-label-lg text-light-on-surface">
              Customer Address
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.customerAddress}
              value={activeDraft.customerAddress}
              onChange={(e) => updateField('customerAddress', e.target.value)}
              placeholder="Enter complete residential address"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-body text-body-lg text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>
        </div>
      </section>

      {/* SECTION 2: EVENT DETAILS */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-light-primary">
            2. Event Details
          </h2>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Printed in Second Box
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Event Date (Entry: DD/MM/YY)
            </span>
            <input
              type="date"
              value={eventDateIso}
              onChange={(e) => updateField('eventDate', e.target.value)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
            <div className="flex items-center justify-between text-label-sm">
              <span className="font-mono text-light-on-surface-variant tabular-nums">
                Entry: {toNumericalShort(eventDateIso)}
              </span>
              <span className="font-label text-light-tertiary">
                Receipt: {toFullMonthDate(eventDateIso)}
              </span>
            </div>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Event Type / Function Name
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.eventType}
              value={activeDraft.eventType}
              onChange={(e) => updateField('eventType', e.target.value)}
              placeholder="e.g., Wedding Reception, Ring Ceremony"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-body text-body-lg text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Number of Persons / PAX
            </span>
            <input
              type="number"
              inputMode="numeric"
              value={activeDraft.pax}
              onChange={(e) =>
                updateField('pax', e.target.value.slice(0, FIELD_LIMITS.pax))
              }
              placeholder="e.g., 350"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-mono text-mono-md tabular-nums text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Booking Type
            </span>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {(['AC', 'Non-AC'] as BookingType[]).map((type) => {
                const isSelected = activeDraft.bookingType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => updateField('bookingType', type)}
                    className={`min-h-[44px] rounded border font-label text-label-lg transition-colors duration-state-change ${
                      isSelected
                        ? 'border-light-primary bg-light-primary text-light-on-primary'
                        : 'border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: BANQUET DETAILS */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <header className="border-b border-light-outline-variant pb-gutter-sm flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-light-primary">
            3. Banquet Details
          </h2>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Printed in Third Box
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Banquet Charges
            </span>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {['₹35,000', '₹51,000'].map((amt) => {
                const isSelected = activeDraft.banquetCharges === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => updateField('banquetCharges', amt)}
                    className={`min-h-[44px] rounded border font-mono text-mono-md transition-colors duration-state-change ${
                      isSelected
                        ? 'border-light-primary bg-light-primary text-light-on-primary'
                        : 'border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    {amt}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Approx Estimate
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.approxEstimate}
              value={activeDraft.approxEstimate}
              onChange={(e) => updateField('approxEstimate', e.target.value)}
              placeholder="₹0"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-mono text-mono-md tabular-nums text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Advance Booking Amount
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.advanceAmount}
              value={activeDraft.advanceAmount}
              onChange={(e) => updateField('advanceAmount', e.target.value)}
              placeholder="₹0"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-mono text-mono-md tabular-nums text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs md:col-span-3">
            <span className="font-label text-label-lg text-light-on-surface">
              Special Instructions / Notes
            </span>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.notes}
              value={activeDraft.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Optional instructions printed below Banquet Details..."
              className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>
        </div>
      </section>

      {/* ACTION BAR: SAVE & PRINT OPTIONS */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        {statusBanner && (
          <div
            role="status"
            className={`px-gutter-md py-gutter-sm rounded border font-label text-label-lg flex items-center gap-gutter-sm ${
              statusBanner.type === 'error'
                ? 'bg-light-error-container border-light-error text-light-error'
                : 'bg-light-surface-container-low border-light-tertiary text-light-tertiary'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {statusBanner.type === 'error' ? 'error' : 'check_circle'}
            </span>
            <span>{statusBanner.text}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              save
            </span>
            <span>{saving ? 'Saving...' : 'Save Booking'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPreview('customer', false)}
            className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest text-light-primary font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              visibility
            </span>
            <span>Print Preview</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPreview('customer', true)}
            className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              print
            </span>
            <span>Print Customer Copy</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPreview('banquet', true)}
            className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              print
            </span>
            <span>Print Banquet Copy</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPreview('both', true)}
            className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              content_copy
            </span>
            <span>Print Both Copies</span>
          </button>

          <button
            type="button"
            onClick={handleTriggerPdf}
            className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-tertiary text-light-on-tertiary font-label text-label-lg hover:bg-light-tertiary-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              picture_as_pdf
            </span>
            <span>Save as PDF</span>
          </button>
        </div>
      </section>
    </main>
  );
}
