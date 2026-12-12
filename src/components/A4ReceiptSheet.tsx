import { printReceipt } from '../android';
import { BookingRecord, PrintCopyMode } from '../types';
import { toFullMonthDate } from '../utils/dateAndFormat';
import { FirmLogo } from './FirmLogo';

interface A4ReceiptPageProps {
  data: BookingRecord;
  copyLabel: 'Customer Copy' | 'Banquet Copy';
  firmLogoInitials?: string;
  firmLogoDataUrl?: string;
}

export function A4ReceiptPage({
  data,
  copyLabel,
  firmLogoInitials = 'MB',
  firmLogoDataUrl,
}: A4ReceiptPageProps) {
  const formattedEventDate = toFullMonthDate(data.eventDate);
  const initials = data.logoInitials || firmLogoInitials || 'MB';
  const logoSrc = data.logoDataUrl ?? firmLogoDataUrl;

  return (
    <article className="a4-sheet bg-print-paper border border-print-ink text-print-ink">
      <div>
        {/* RECEIPT HEADER */}
        <header className="mb-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex items-start gap-gutter-md">
              <FirmLogo
                initials={initials}
                logoDataUrl={logoSrc}
                size="lg"
                monochrome
              />
              <div>
                <h1 className="font-headline text-display-lg-mobile text-print-ink leading-tight">
                  {data.firmName}
                </h1>
                <p className="font-body text-body-md text-print-ink mt-gutter-xs">
                  {data.firmAddress}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="inline-block border-2 border-print-ink px-gutter-md py-gutter-xs font-label text-label-lg uppercase tracking-wider text-print-ink">
                {copyLabel}
              </div>
            </div>
          </div>

          <hr className="border-t border-print-ink my-gutter-sm" />

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm font-body text-body-md text-print-ink">
            <div>
              <span className="font-label text-label-lg">Phone: </span>
              <span className="font-mono text-mono-md tabular-nums">
                {data.firmPhone}
              </span>
            </div>
            <div className="flex items-center gap-gutter-lg">
              <div>
                <span className="font-label text-label-lg">Booking Date: </span>
                <span className="font-mono text-mono-md tabular-nums">
                  {data.bookingDate}
                </span>
              </div>
              <div>
                <span className="font-label text-label-lg">Receipt No: </span>
                <span className="font-mono text-mono-md tabular-nums font-bold">
                  {data.receiptNumber}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* FIRST BOX: CLIENT DETAILS */}
        <section className="mb-gutter-md">
          <h2 className="font-label text-label-lg uppercase tracking-wider text-print-ink mb-gutter-xs">
            Client Details
          </h2>
          <table className="w-full border-collapse border border-print-ink text-left">
            <thead>
              <tr className="border-b border-print-ink">
                <th
                  scope="col"
                  className="w-1/3 px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink"
                >
                  Particulars
                </th>
                <th
                  scope="col"
                  className="w-2/3 px-gutter-md py-gutter-sm font-label text-label-lg text-print-ink"
                >
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-print-ink">
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Customer Name
                </td>
                <td className="px-gutter-md py-gutter-sm font-body text-body-lg text-print-ink">
                  {data.customerName}
                </td>
              </tr>
              <tr className="border-b border-print-ink">
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Mobile Number
                </td>
                <td className="px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums text-print-ink">
                  {data.mobileNumber}
                </td>
              </tr>
              <tr>
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Customer Address
                </td>
                <td className="px-gutter-md py-gutter-sm font-body text-body-md text-print-ink">
                  {data.customerAddress || '—'}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* SECOND BOX: EVENT DETAILS */}
        <section className="mb-gutter-md">
          <h2 className="font-label text-label-lg uppercase tracking-wider text-print-ink mb-gutter-xs">
            Event Details
          </h2>
          <table className="w-full border-collapse border border-print-ink text-left">
            <thead>
              <tr className="border-b border-print-ink">
                <th
                  scope="col"
                  className="w-1/3 px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink"
                >
                  Particulars
                </th>
                <th
                  scope="col"
                  className="w-2/3 px-gutter-md py-gutter-sm font-label text-label-lg text-print-ink"
                >
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-print-ink">
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Event Date
                </td>
                <td className="px-gutter-md py-gutter-sm font-body text-body-lg font-bold text-print-ink">
                  {formattedEventDate}
                </td>
              </tr>
              <tr className="border-b border-print-ink">
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Event Type
                </td>
                <td className="px-gutter-md py-gutter-sm font-body text-body-lg text-print-ink">
                  {data.eventType}
                </td>
              </tr>
              <tr className="border-b border-print-ink">
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Number of Persons
                </td>
                <td className="px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums text-print-ink">
                  {data.pax} PAX
                </td>
              </tr>
              <tr>
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Booking Type
                </td>
                <td className="px-gutter-md py-gutter-sm font-body text-body-lg text-print-ink">
                  {data.bookingType}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* THIRD BOX: BANQUET DETAILS */}
        <section className="mb-gutter-md">
          <h2 className="font-label text-label-lg uppercase tracking-wider text-print-ink mb-gutter-xs">
            Banquet Details
          </h2>
          <table className="w-full border-collapse border border-print-ink text-left">
            <thead>
              <tr className="border-b border-print-ink">
                <th
                  scope="col"
                  className="w-1/3 px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink"
                >
                  Particulars
                </th>
                <th
                  scope="col"
                  className="w-2/3 px-gutter-md py-gutter-sm font-label text-label-lg text-print-ink"
                >
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-print-ink">
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Banquet Charges
                </td>
                <td className="px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums font-bold text-print-ink">
                  {data.banquetCharges}
                </td>
              </tr>
              <tr className="border-b border-print-ink">
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Approx Estimate
                </td>
                <td className="px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums text-print-ink">
                  {data.approxEstimate || '—'}
                </td>
              </tr>
              <tr>
                <td className="px-gutter-md py-gutter-sm border-r border-print-ink font-label text-label-lg text-print-ink">
                  Advance Booking Amount
                </td>
                <td className="px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums font-bold text-print-ink">
                  {data.advanceAmount || '—'}
                </td>
              </tr>
            </tbody>
          </table>

          {data.notes && data.notes.trim() ? (
            <div className="mt-gutter-md border border-print-ink px-gutter-md py-gutter-sm">
              <div className="font-label text-label-sm uppercase tracking-wider text-print-ink mb-gutter-xs">
                Special Instructions / Notes
              </div>
              <p className="font-body text-body-md text-print-ink leading-relaxed">
                {data.notes}
              </p>
            </div>
          ) : null}
        </section>
      </div>

      {/* UNDERTAKING, CUSTOMER SIGNATURE & FOOTER */}
      <div className="pt-gutter-md">
        <div className="border-t border-print-ink pt-gutter-md mb-gutter-lg">
          <p className="font-body text-body-lg text-print-ink mb-gutter-xl">
            I hereby undertake that I will follow all the rules and regulations.
          </p>
          <div className="grid grid-cols-2 gap-gutter-xl pt-gutter-md">
            <div>
              <div className="h-10 border-b border-print-ink mb-gutter-xs flex items-end pb-1">
                <span className="font-body text-body-md text-print-ink">
                  {data.customerName}
                </span>
              </div>
              <div className="font-label text-label-lg text-print-ink">
                Customer Name
              </div>
            </div>
            <div>
              <div className="h-10 border-b border-print-ink mb-gutter-xs" />
              <div className="font-label text-label-lg text-print-ink">
                Customer Signature
              </div>
            </div>
          </div>
        </div>

        <footer className="border-t border-print-ink pt-gutter-sm text-center">
          <p className="font-body text-body-md font-bold text-print-ink">
            Terms and conditions are mentioned on backside.
          </p>
        </footer>
      </div>
    </article>
  );
}

interface A4PrintPreviewModalProps {
  isOpen: boolean;
  mode: PrintCopyMode;
  onModeChange: (mode: PrintCopyMode) => void;
  data: BookingRecord;
  firmLogoInitials?: string;
  firmLogoDataUrl?: string;
  onClose: () => void;
  onOpenFullA4View: () => void;
}

export function A4PrintPreviewModal({
  isOpen,
  mode,
  onModeChange,
  data,
  firmLogoInitials,
  firmLogoDataUrl,
  onClose,
  onOpenFullA4View,
}: A4PrintPreviewModalProps) {
  if (!isOpen) return null;

  const subtitle =
    mode === 'both'
      ? 'Page 1: Customer Copy · Page 2: Banquet Copy (210 × 297 mm)'
      : mode === 'banquet'
      ? 'Banquet Copy · Single A4 Page (210 × 297 mm)'
      : 'Customer Copy · Single A4 Page (210 × 297 mm)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="A4 Print Preview"
      className="print-only-container fixed inset-0 z-50 bg-light-on-surface/70 flex items-center justify-center p-gutter-md overflow-y-auto"
    >
      <div className="print-only-container bg-light-surface-container-lowest rounded-md max-w-4xl w-full max-h-[92vh] flex flex-col border border-light-outline">
        <header className="no-print px-gutter-lg py-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h3 className="font-headline text-headline-md text-light-primary">
              A4 Print Preview (210 × 297 mm)
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
              {(
                [
                  { id: 'customer', label: 'Customer Copy' },
                  { id: 'banquet', label: 'Banquet Copy' },
                  { id: 'both', label: 'Both Copies' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onModeChange(opt.id)}
                  className={`px-gutter-sm py-gutter-xs font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ${
                    mode === opt.id
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenFullA4View}
              className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded border border-light-outline text-light-on-surface font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                open_in_full
              </span>
              <span>Full A4 Sheet</span>
            </button>

            <button
              type="button"
              onClick={() => printReceipt()}
              className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded bg-light-tertiary text-light-on-tertiary font-label text-label-sm hover:bg-light-tertiary-container whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                print
              </span>
              <span>Print / Save PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="w-10 h-10 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </header>

        <div className="print-only-container p-gutter-lg overflow-y-auto flex flex-col items-center gap-gutter-lg bg-light-surface-dim">
          {(mode === 'customer' || mode === 'both') && (
            <A4ReceiptPage
              data={data}
              copyLabel="Customer Copy"
              firmLogoInitials={firmLogoInitials}
              firmLogoDataUrl={firmLogoDataUrl}
            />
          )}
          {(mode === 'banquet' || mode === 'both') && (
            <A4ReceiptPage
              data={data}
              copyLabel="Banquet Copy"
              firmLogoInitials={firmLogoInitials}
              firmLogoDataUrl={firmLogoDataUrl}
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface A4PrintReceiptViewProps {
  data: BookingRecord;
  mode: PrintCopyMode;
  onModeChange: (mode: PrintCopyMode) => void;
  firmLogoInitials?: string;
  firmLogoDataUrl?: string;
  onBackToEntry: () => void;
}

export function A4PrintReceiptView({
  data,
  mode,
  onModeChange,
  firmLogoInitials,
  firmLogoDataUrl,
  onBackToEntry,
}: A4PrintReceiptViewProps) {
  const modeBadge =
    mode === 'both'
      ? '2 A4 Pages · Page 1 Customer + Page 2 Banquet'
      : mode === 'banquet'
      ? '1 A4 Page · Banquet Copy'
      : '1 A4 Page · Customer Copy';

  return (
    <div className="flex-1 w-full py-gutter-lg px-page-margin flex flex-col items-center gap-gutter-md">
      {/* Interactive Print Mode Switcher (Hidden when printing) */}
      <div className="no-print w-full max-w-[794px] bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onBackToEntry}
            className="inline-flex items-center gap-gutter-xs min-h-[38px] px-gutter-sm py-gutter-xs rounded border border-light-outline text-light-on-surface font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Desk</span>
          </button>
          <span className="font-label text-label-lg text-light-on-surface">
            A4 Print Mode (210 × 297 mm):
          </span>
          <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
            {(
              [
                { id: 'customer', label: 'Customer Copy' },
                { id: 'banquet', label: 'Banquet Copy' },
                { id: 'both', label: 'Both Copies (2 Pages)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onModeChange(opt.id)}
                className={`px-gutter-md py-gutter-xs font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ${
                  mode === opt.id
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span className="font-mono text-label-sm text-light-tertiary bg-light-surface-container-low px-gutter-sm py-gutter-xs rounded border border-light-outline-variant">
            {modeBadge}
          </span>
          <button
            type="button"
            onClick={() => printReceipt()}
            className="inline-flex items-center gap-gutter-xs min-h-[38px] px-gutter-md py-gutter-xs rounded bg-light-tertiary text-light-on-tertiary font-label text-label-sm hover:bg-light-tertiary-container whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              print
            </span>
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Printable A4 Pages Container */}
      <div className="flex flex-col items-center gap-gutter-lg overflow-x-auto w-full">
        {(mode === 'customer' || mode === 'both') && (
          <A4ReceiptPage
            data={data}
            copyLabel="Customer Copy"
            firmLogoInitials={firmLogoInitials}
            firmLogoDataUrl={firmLogoDataUrl}
          />
        )}
        {(mode === 'banquet' || mode === 'both') && (
          <A4ReceiptPage
            data={data}
            copyLabel="Banquet Copy"
            firmLogoInitials={firmLogoInitials}
            firmLogoDataUrl={firmLogoDataUrl}
          />
        )}
      </div>
    </div>
  );
}
