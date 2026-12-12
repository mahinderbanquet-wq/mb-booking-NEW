export type BookingType = 'AC' | 'Non-AC';
export type PrintCopyMode = 'customer' | 'banquet' | 'both';
export type AppTab = 'entry' | 'history' | 'settings' | 'receipt';

export interface FirmSettings {
  firmName: string;
  firmAddress: string;
  firmPhone: string;
  logoInitials: string;
  logoDataUrl?: string;
}

export interface BookingRecord {
  id: string;
  receiptNumber: string;
  bookingDate: string; // DD/MM/YY
  bookingDateIso?: string; // YYYY-MM-DD for date picker convenience
  customerName: string;
  mobileNumber: string;
  customerAddress: string;
  eventDate: string; // YYYY-MM-DD
  eventType: string;
  pax: string;
  bookingType: BookingType;
  banquetCharges: string;
  approxEstimate: string;
  advanceAmount: string;
  notes: string;
  firmName: string;
  firmAddress: string;
  firmPhone: string;
  logoInitials?: string;
  logoDataUrl?: string;
  updatedAtMs?: number;
}

// Blueprint volumetric constraints (synchronized with firebase-blueprint.json & firestore.rules)
export const FIELD_LIMITS = {
  id: 128,
  receiptNumber: 64,
  bookingDate: 32,
  customerName: 160,
  mobileNumber: 40,
  customerAddress: 350,
  eventDate: 32,
  eventType: 160,
  pax: 20,
  banquetCharges: 40,
  approxEstimate: 40,
  advanceAmount: 40,
  notes: 1000,
  firmName: 160,
  firmAddress: 300,
  firmPhone: 100,
  logoInitials: 6,
  logoDataUrl: 60000,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const DEFAULT_FIRM_SETTINGS: FirmSettings = {
  firmName: 'Mahinder Banquet',
  firmAddress: 'Plot 14, GT Karnal Road, Near Model Town Crossing, Delhi - 110009',
  firmPhone: '+91 98110 45290, 011-27458821',
  logoInitials: 'MB',
  logoDataUrl: '',
};

export const DEFAULT_BOOKINGS: BookingRecord[] = [
  {
    id: 'bk_1',
    receiptNumber: 'MB-2026-1042',
    bookingDate: '12/12/26',
    bookingDateIso: '2026-12-12',
    customerName: 'Rajesh Kumar Sharma',
    mobileNumber: '+91 98765 43210',
    customerAddress: 'B-42, Gujranwala Town Part II, New Delhi - 110009',
    eventDate: '2026-12-12',
    eventType: 'Wedding Reception',
    pax: '350',
    bookingType: 'AC',
    banquetCharges: '₹51,000',
    approxEstimate: '₹2,45,000',
    advanceAmount: '₹50,000',
    notes: 'Main stage floral backdrop requested by 5:00 PM; pure vegetarian catering counter near lawn entrance.',
    firmName: DEFAULT_FIRM_SETTINGS.firmName,
    firmAddress: DEFAULT_FIRM_SETTINGS.firmAddress,
    firmPhone: DEFAULT_FIRM_SETTINGS.firmPhone,
    updatedAtMs: 1797116400000,
  },
  {
    id: 'bk_2',
    receiptNumber: 'MB-2026-1043',
    bookingDate: '14/12/26',
    bookingDateIso: '2026-12-14',
    customerName: 'Sunita Verma',
    mobileNumber: '+91 98102 77341',
    customerAddress: 'C-18, Ashok Vihar Phase I, Delhi - 110052',
    eventDate: '2027-01-05',
    eventType: 'Ring Ceremony',
    pax: '200',
    bookingType: 'AC',
    banquetCharges: '₹35,000',
    approxEstimate: '₹1,40,000',
    advanceAmount: '₹25,000',
    notes: 'Evening ceremony slot; DJ setup inside main hall.',
    firmName: DEFAULT_FIRM_SETTINGS.firmName,
    firmAddress: DEFAULT_FIRM_SETTINGS.firmAddress,
    firmPhone: DEFAULT_FIRM_SETTINGS.firmPhone,
    updatedAtMs: 1797289200000,
  },
  {
    id: 'bk_3',
    receiptNumber: 'MB-2026-1044',
    bookingDate: '16/12/26',
    bookingDateIso: '2026-12-16',
    customerName: 'Harpreet Singh Gill',
    mobileNumber: '+91 99114 60822',
    customerAddress: 'A-77, Derawal Nagar, Model Town, Delhi - 110009',
    eventDate: '2027-02-18',
    eventType: 'Sagan & Cocktail',
    pax: '420',
    bookingType: 'AC',
    banquetCharges: '₹51,000',
    approxEstimate: '₹3,10,000',
    advanceAmount: '₹60,000',
    notes: 'Valet parking assistance for 80 cars; live chaat counters.',
    firmName: DEFAULT_FIRM_SETTINGS.firmName,
    firmAddress: DEFAULT_FIRM_SETTINGS.firmAddress,
    firmPhone: DEFAULT_FIRM_SETTINGS.firmPhone,
    updatedAtMs: 1797462000000,
  },
  {
    id: 'bk_4',
    receiptNumber: 'MB-2026-1045',
    bookingDate: '18/12/26',
    bookingDateIso: '2026-12-18',
    customerName: 'Manoj Aggarwal',
    mobileNumber: '+91 97170 33915',
    customerAddress: 'D-12, Shalimar Bagh, New Delhi - 110088',
    eventDate: '2027-11-25',
    eventType: 'Silver Jubilee Dinner',
    pax: '180',
    bookingType: 'Non-AC',
    banquetCharges: '₹35,000',
    approxEstimate: '₹1,15,000',
    advanceAmount: '₹20,000',
    notes: 'Lawn seating with family dining arrangement.',
    firmName: DEFAULT_FIRM_SETTINGS.firmName,
    firmAddress: DEFAULT_FIRM_SETTINGS.firmAddress,
    firmPhone: DEFAULT_FIRM_SETTINGS.firmPhone,
    updatedAtMs: 1797634800000,
  },
];
