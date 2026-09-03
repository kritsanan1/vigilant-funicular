/**
 * Domain types for ClinicFlow.
 *
 * The shape of these models intentionally mirrors the Prisma schema proposed
 * in docs/specs/tech-stack.md so the in-memory repository (lib/domain/store.ts)
 * can later be swapped for PostgreSQL + Prisma without touching calling code.
 * See docs/ARCHITECTURE.md for the migration path.
 *
 * All dates are stored as ISO-8601 strings so they can cross the server/client
 * boundary without serialization issues.
 */

// ---------------------------------------------------------------------------
// Enums (mirror the AppointmentStatus enum from the spec's Prisma schema)
// ---------------------------------------------------------------------------

export type AppointmentStatus =
  | "SCHEDULED"
  | "CONFIRMED"
  | "ARRIVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type AppointmentType =
  | "CONSULTATION"
  | "FOLLOW_UP"
  | "VACCINATION"
  | "PROCEDURE"
  | "TELEHEALTH";

export type InvoiceStatus =
  | "DRAFT"
  | "ISSUED"
  | "PARTIALLY_PAID"
  | "PAID"
  | "OVERDUE"
  | "VOID";

export type PaymentMethod =
  | "CASH"
  | "PROMPTPAY_QR"
  | "CARD"
  | "BANK_TRANSFER"
  | "INSURANCE";

export type StaffRole =
  | "ADMIN"
  | "DOCTOR"
  | "NURSE"
  | "RECEPTIONIST"
  | "PHARMACIST";

export type Gender = "MALE" | "FEMALE" | "OTHER";

export type BloodType = "A" | "B" | "AB" | "O";

export type ConsentChannel = "WEB" | "PAPER" | "KIOSK" | "MOBILE";

export type InventoryCategory = "MEDICATION" | "SUPPLY" | "EQUIPMENT";

export type ClinicPlan = "STARTER" | "PRO" | "ENTERPRISE";

// ---------------------------------------------------------------------------
// Tenant
// ---------------------------------------------------------------------------

/** A clinic is a tenant. In production this maps 1:1 to a Clerk Organization. */
export interface Clinic {
  id: string;
  slug: string;
  name: string;
  thaiName: string;
  address: string;
  phone: string;
  email: string;
  /** Thai VAT registration number (13 digits, used on invoices). */
  vatId: string;
  timezone: string;
  currency: "THB";
  plan: ClinicPlan;
  /** Clerk organization id, set when the tenant is provisioned via webhook. */
  clerkOrgId?: string;
}

export interface Provider {
  id: string;
  clinicId: string;
  name: string;
  role: StaffRole;
  specialty?: string;
  licenseNo?: string;
}

// ---------------------------------------------------------------------------
// Patients (PDPA: consent + minimised identifiers)
// ---------------------------------------------------------------------------

export interface PdpaConsent {
  /** Consent to marketing / appointment reminders communication. */
  marketing: boolean;
  consentedAt: string;
  channel: ConsentChannel;
}

export interface Patient {
  id: string;
  clinicId: string;
  /** Hospital number, unique per clinic (e.g. HN-00042). */
  hn: string;
  thaiName: string;
  englishName?: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  email?: string;
  /** Thai national id (13 digits). Masked in list views per PDPA. */
  thaiId?: string;
  bloodType?: BloodType;
  allergies: string[];
  chronicConditions: string[];
  notes?: string;
  pdpaConsent: PdpaConsent;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Scheduling
// ---------------------------------------------------------------------------

export interface Appointment {
  id: string;
  clinicId: string;
  patientId: string;
  providerId: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  type: AppointmentType;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Clinical records (EMR)
// ---------------------------------------------------------------------------

export interface Vitals {
  bloodPressure?: string;
  pulse?: number;
  temperatureC?: number;
  weightKg?: number;
  heightCm?: number;
}

export interface Prescription {
  drug: string;
  dosage: string;
  frequency: string;
  durationDays: number;
}

export interface Encounter {
  id: string;
  clinicId: string;
  patientId: string;
  providerId: string;
  appointmentId?: string;
  chiefComplaint: string;
  /** ICD-10 code, e.g. J06.9 */
  diagnosisCode: string;
  diagnosisText: string;
  vitals?: Vitals;
  treatment: string;
  prescriptions: Prescription[];
  followUpAt?: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Billing
// ---------------------------------------------------------------------------

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  clinicId: string;
  number: string;
  patientId: string;
  encounterId?: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  vatRate: number;
  vatAmount: number;
  total: number;
  status: InvoiceStatus;
  paymentMethod?: PaymentMethod;
  paidAt?: string;
  issuedAt: string;
  dueAt: string;
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export interface InventoryItem {
  id: string;
  clinicId: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  quantity: number;
  reorderLevel: number;
  unitCost: number;
  expiryDate?: string;
  lotNumber?: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Audit trail (PDPA requirement: every mutation is recorded)
// ---------------------------------------------------------------------------

export interface AuditEntry {
  id: string;
  clinicId: string;
  actorId: string;
  actorName: string;
  action: string;
  resource: string;
  resourceId?: string;
  summary: string;
  at: string;
}

/** The acting user for a request (from Clerk or the demo session). */
export interface Actor {
  id: string;
  name: string;
  role: StaffRole;
}

// ---------------------------------------------------------------------------
// Joined DTOs returned by repository queries
// ---------------------------------------------------------------------------

export interface AppointmentDetail extends Appointment {
  patientName: string;
  patientHn: string;
  providerName: string;
}

export interface EncounterDetail extends Encounter {
  patientName: string;
  patientHn: string;
  providerName: string;
}

export interface InvoiceDetail extends Invoice {
  patientName: string;
  patientHn: string;
}

// ---------------------------------------------------------------------------
// Dashboard statistics
// ---------------------------------------------------------------------------

export interface RevenuePoint {
  date: string;
  amount: number;
}

export interface DashboardStats {
  todayAppointments: number;
  todayByStatus: Array<{ status: AppointmentStatus; count: number }>;
  activePatients: number;
  newPatientsThisMonth: number;
  revenueThisMonth: number;
  outstandingAmount: number;
  overdueCount: number;
  revenueByDay: RevenuePoint[];
  appointmentMix: Array<{ status: AppointmentStatus; count: number }>;
  topDiagnoses: Array<{ code: string; text: string; count: number }>;
  lowStock: Array<{
    id: string;
    name: string;
    quantity: number;
    reorderLevel: number;
    unit: string;
  }>;
}
