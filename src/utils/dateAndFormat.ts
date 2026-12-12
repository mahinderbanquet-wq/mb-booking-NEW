import { DeskNative, isAndroid } from '../android';
import { BookingRecord } from '../types';

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function toNumericalShort(iso: string): string {
  if (!iso) return '12/12/26';
  if (iso.includes('/')) return iso;
  if (!iso.includes('-')) return iso;
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y.slice(-2)}`;
}

export function shortDateToIso(shortOrIso: string): string {
  if (!shortOrIso) return '2026-12-12';
  if (shortOrIso.includes('-') && shortOrIso.length === 10) return shortOrIso;
  if (shortOrIso.includes('/')) {
    const [d, m, y] = shortOrIso.split('/');
    if (d && m && y) {
      const fullYear = y.length === 2 ? `20${y}` : y;
      return `${fullYear}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
  }
  return '2026-12-12';
}

export function toFullMonthDate(isoOrShort: string): string {
  if (!isoOrShort) return '12 December 26';
  if (isoOrShort.includes('/')) {
    const parts = isoOrShort.split('/');
    if (parts.length === 3) {
      const dd = parts[0].padStart(2, '0');
      const mmIdx = parseInt(parts[1], 10) - 1;
      const yy = parts[2].slice(-2);
      return `${dd} ${MONTHS[mmIdx] || 'December'} ${yy}`;
    }
  }
  if (isoOrShort.includes('-')) {
    const parts = isoOrShort.split('-');
    if (parts.length === 3) {
      const yy = parts[0].slice(-2);
      const mmIdx = parseInt(parts[1], 10) - 1;
      const dd = parts[2].padStart(2, '0');
      return `${dd} ${MONTHS[mmIdx] || 'December'} ${yy}`;
    }
  }
  return isoOrShort;
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `bk_${Date.now()}`;
}

export function clampStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

export function bookingsToCsv(bookings: BookingRecord[]): string {
  const headers = [
    'Receipt Number',
    'Booking Date',
    'Customer Name',
    'Mobile Number',
    'Customer Address',
    'Event Date',
    'Event Type',
    'PAX',
    'Booking Type',
    'Banquet Charges',
    'Approx Estimate',
    'Advance Amount',
    'Notes',
  ];

  const escapeCsv = (value: string) => {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = bookings.map((b) =>
    [
      b.receiptNumber,
      b.bookingDate,
      b.customerName,
      b.mobileNumber,
      b.customerAddress,
      toFullMonthDate(b.eventDate),
      b.eventType,
      b.pax,
      b.bookingType,
      b.banquetCharges,
      b.approxEstimate,
      b.advanceAmount,
      b.notes,
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export async function triggerFileDownload(content: string, filename: string, mimeType: string) {
  if (isAndroid) return (await DeskNative.exportFile({content, filename, mimeType})).saved;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}
