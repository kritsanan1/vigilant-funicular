/**
 * Thai/English display labels + value arrays shared by server components
 * (badges, tables) and client components (form selects). Client-safe: no
 * imports from the data layer.
 */
import type {
  AppointmentStatus,
  AppointmentType,
  BloodType,
  ClinicPlan,
  ConsentChannel,
  Gender,
  InventoryCategory,
  InvoiceStatus,
  PaymentMethod,
  StaffRole,
} from "./domain/types";

// -- Value arrays (used by forms + API validation) --------------------------

export const APPOINTMENT_STATUSES = [
  "SCHEDULED",
  "CONFIRMED",
  "ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const satisfies readonly AppointmentStatus[];

export const APPOINTMENT_TYPES = [
  "CONSULTATION",
  "FOLLOW_UP",
  "VACCINATION",
  "PROCEDURE",
  "TELEHEALTH",
] as const satisfies readonly AppointmentType[];

export const INVOICE_STATUSES = [
  "DRAFT",
  "ISSUED",
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
  "VOID",
] as const satisfies readonly InvoiceStatus[];

export const PAYMENT_METHODS = [
  "CASH",
  "PROMPTPAY_QR",
  "CARD",
  "BANK_TRANSFER",
  "INSURANCE",
] as const satisfies readonly PaymentMethod[];

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const satisfies readonly Gender[];

export const BLOOD_TYPES = ["A", "B", "AB", "O"] as const satisfies readonly BloodType[];

export const CONSENT_CHANNELS = ["WEB", "PAPER", "KIOSK", "MOBILE"] as const satisfies readonly ConsentChannel[];

export const INVENTORY_CATEGORIES = [
  "MEDICATION",
  "SUPPLY",
  "EQUIPMENT",
] as const satisfies readonly InventoryCategory[];

// -- Labels -------------------------------------------------------------------

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  SCHEDULED: "นัดหมาย",
  CONFIRMED: "ยืนยันแล้ว",
  ARRIVED: "มาถึง",
  IN_PROGRESS: "กำลังตรวจ",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิก",
  NO_SHOW: "ไม่มาตามนัด",
};

export const APPOINTMENT_STATUS_CLASSES: Record<AppointmentStatus, string> = {
  SCHEDULED: "bg-slate-100 text-slate-700",
  CONFIRMED: "bg-sky-100 text-sky-700",
  ARRIVED: "bg-amber-100 text-amber-700",
  IN_PROGRESS: "bg-violet-100 text-violet-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-gray-100 text-gray-500",
  NO_SHOW: "bg-rose-100 text-rose-700",
};

export const APPOINTMENT_TYPE_LABELS: Record<AppointmentType, string> = {
  CONSULTATION: "ตรวจทั่วไป",
  FOLLOW_UP: "ติดตามการรักษา",
  VACCINATION: "วัคซีน",
  PROCEDURE: "หัตถการ",
  TELEHEALTH: "Telehealth",
};

export const APPOINTMENT_TYPE_CLASSES: Record<AppointmentType, string> = {
  CONSULTATION: "bg-sky-50 text-sky-700",
  FOLLOW_UP: "bg-slate-100 text-slate-600",
  VACCINATION: "bg-emerald-50 text-emerald-700",
  PROCEDURE: "bg-violet-50 text-violet-700",
  TELEHEALTH: "bg-indigo-50 text-indigo-700",
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  DRAFT: "ฉบับร่าง",
  ISSUED: "ออกใบแจ้งหนี้",
  PARTIALLY_PAID: "ชำระบางส่วน",
  PAID: "ชำระแล้ว",
  OVERDUE: "เกินกำหนด",
  VOID: "ยกเลิก",
};

export const INVOICE_STATUS_CLASSES: Record<InvoiceStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  ISSUED: "bg-sky-100 text-sky-700",
  PARTIALLY_PAID: "bg-amber-100 text-amber-700",
  PAID: "bg-emerald-100 text-emerald-700",
  OVERDUE: "bg-rose-100 text-rose-700",
  VOID: "bg-gray-100 text-gray-500",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "เงินสด",
  PROMPTPAY_QR: "PromptPay QR",
  CARD: "บัตรเครดิต/เดบิต",
  BANK_TRANSFER: "โอนเงิน",
  INSURANCE: "ประกัน/บริษัท",
};

export const PAYMENT_METHOD_CLASSES: Record<PaymentMethod, string> = {
  CASH: "bg-emerald-50 text-emerald-700",
  PROMPTPAY_QR: "bg-primary-50 text-primary-700",
  CARD: "bg-indigo-50 text-indigo-700",
  BANK_TRANSFER: "bg-sky-50 text-sky-700",
  INSURANCE: "bg-violet-50 text-violet-700",
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: "ชาย",
  FEMALE: "หญิง",
  OTHER: "อื่น ๆ",
};

export const BLOOD_TYPE_LABELS: Record<BloodType, string> = {
  A: "A",
  B: "B",
  AB: "AB",
  O: "O",
};

export const CONSENT_CHANNEL_LABELS: Record<ConsentChannel, string> = {
  WEB: "เว็บไซต์",
  PAPER: "ใบยินยอม",
  KIOSK: "Kiosk",
  MOBILE: "มือถือ",
};

export const INVENTORY_CATEGORY_LABELS: Record<InventoryCategory, string> = {
  MEDICATION: "ยา",
  SUPPLY: "เวชภัณฑ์",
  EQUIPMENT: "อุปกรณ์",
};

export const INVENTORY_CATEGORY_CLASSES: Record<InventoryCategory, string> = {
  MEDICATION: "bg-primary-50 text-primary-700",
  SUPPLY: "bg-amber-50 text-amber-700",
  EQUIPMENT: "bg-slate-100 text-slate-600",
};

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  ADMIN: "ผู้ดูแลระบบ",
  DOCTOR: "แพทย์",
  NURSE: "พยาบาล",
  RECEPTIONIST: "ต้อนรับ/แร็บชัน",
  PHARMACIST: "เภสัชกร",
};

export const CLINIC_PLAN_LABELS: Record<ClinicPlan, string> = {
  STARTER: "Starter",
  PRO: "Pro",
  ENTERPRISE: "Enterprise",
};
