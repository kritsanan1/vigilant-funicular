/**
 * In-memory multi-tenant data store + Thai clinic seed data.
 *
 * Every query is scoped by `clinicId` (the tenant) — this mirrors the
 * row-level tenant isolation the spec enforces in PostgreSQL
 * (docs/specs/tech-stack.md "Multi-Tenancy"). Swapping this module for a
 * Prisma-backed repository later requires no changes in calling code.
 *
 * The store lives on `globalThis` so it survives Next.js dev HMR reloads.
 */
import { BadRequestError, ConflictError, NotFoundError } from "./errors";
import { todayIsoDate } from "../format";
import type {
  Actor,
  Appointment,
  AppointmentDetail,
  AppointmentStatus,
  AppointmentType,
  AuditEntry,
  BloodType,
  Clinic,
  ConsentChannel,
  DashboardStats,
  Encounter,
  EncounterDetail,
  Gender,
  InventoryCategory,
  InventoryItem,
  Invoice,
  InvoiceDetail,
  InvoiceItem,
  Patient,
  PaymentMethod,
  Prescription,
  Provider,
  Vitals,
} from "./types";

// ---------------------------------------------------------------------------
// Input types (API payloads)
// ---------------------------------------------------------------------------

export interface CreatePatientInput {
  thaiName: string;
  englishName?: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  email?: string;
  thaiId?: string;
  bloodType?: BloodType;
  allergies?: string[];
  chronicConditions?: string[];
  notes?: string;
  marketingConsent?: boolean;
  consentChannel?: ConsentChannel;
}

export type UpdatePatientInput = Partial<CreatePatientInput> & { archived?: boolean };

export interface CreateAppointmentInput {
  patientId: string;
  providerId: string;
  startTime: string;
  endTime: string;
  type: AppointmentType;
  notes?: string;
}

export interface CreateEncounterInput {
  patientId: string;
  providerId: string;
  appointmentId?: string;
  chiefComplaint: string;
  diagnosisCode: string;
  diagnosisText: string;
  vitals?: Vitals;
  treatment: string;
  prescriptions?: Prescription[];
  followUpAt?: string;
}

export interface CreateInvoiceInput {
  patientId: string;
  encounterId?: string;
  items: InvoiceItem[];
  discount?: number;
  dueInDays?: number;
}

export interface PayInvoiceInput {
  paymentMethod: PaymentMethod;
}

export interface AdjustInventoryInput {
  quantity: number;
  reason?: string;
}

// ---------------------------------------------------------------------------
// Seed data helpers
// ---------------------------------------------------------------------------

interface Db {
  clinics: Clinic[];
  providers: Provider[];
  patients: Patient[];
  appointments: Appointment[];
  encounters: Encounter[];
  invoices: Invoice[];
  inventory: InventoryItem[];
  audit: AuditEntry[];
  counters: Record<string, number>;
}

const SEED_NOW = new Date();

/** ISO instant at `dayOffset` days from today, given UTC hour/minute. */
function at(dayOffset: number, hour: number, minute = 0): string {
  return new Date(
    Date.UTC(
      SEED_NOW.getUTCFullYear(),
      SEED_NOW.getUTCMonth(),
      SEED_NOW.getUTCDate() + dayOffset,
      hour,
      minute,
      0,
    ),
  ).toISOString();
}

/** ISO date (YYYY-MM-DD) `dayOffset` days from today. */
function dateOnly(dayOffset: number): string {
  return todayIsoDate(
    new Date(
      Date.UTC(
        SEED_NOW.getUTCFullYear(),
        SEED_NOW.getUTCMonth(),
        SEED_NOW.getUTCDate() + dayOffset,
      ),
    ),
  );
}

/** Thai VAT rate used on all invoices (7%). */
export const THAI_VAT_RATE = 0.07;

/** Compute subtotal / vat / total from line items and a discount. */
function computeTotals(items: InvoiceItem[], discount: number) {
  const subtotal = Math.round(
    items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0) * 100,
  ) / 100;
  const taxable = subtotal - discount;
  const vatAmount = Math.round(taxable * THAI_VAT_RATE * 100) / 100;
  return { subtotal, vatAmount, total: Math.round((taxable + vatAmount) * 100) / 100 };
}

const VAT_ID_SUKHUMVIT = "0105561234567";
const VAT_ID_CHIANGMAI = "0205577654321";

function seedDb(): Db {
  const clinics: Clinic[] = [
    {
      id: "clinic_sukhumvit",
      slug: "sukhumvit",
      name: "Sukhumvit Medical Clinic",
      thaiName: "คลินิกเมดิคอล สุขุมวิท",
      address: "123 สุขุมวิท 31 แขวงคลองตันเหนือ เขตวัฒนา กรุงเทพฯ 10110",
      phone: "02-123-4567",
      email: "contact@sukhumvit-clinic.co.th",
      vatId: VAT_ID_SUKHUMVIT,
      timezone: "Asia/Bangkok",
      currency: "THB",
      plan: "PRO",
      clerkOrgId: "org_demo_sukhumvit",
    },
    {
      id: "clinic_chiangmai",
      slug: "chiangmai",
      name: "Chiang Mai Family Care",
      thaiName: "คลินิกครอบครัวเชียงใหม่",
      address: "45 ถนนห้วยแก้ว ตำบลสุเอ็ด เชียงใหม่ 50200",
      phone: "053-222-333",
      email: "hello@cmfamilycare.co.th",
      vatId: VAT_ID_CHIANGMAI,
      timezone: "Asia/Bangkok",
      currency: "THB",
      plan: "STARTER",
      clerkOrgId: "org_demo_chiangmai",
    },
  ];

  const providers: Provider[] = [
    { id: "prov_001", clinicId: "clinic_sukhumvit", name: "พญ.อริสา เชนวานิช (Dr. Arisa Chen)", role: "ADMIN", specialty: "อายุรกรรม (Internal Medicine)", licenseNo: "DR-45231" },
    { id: "prov_002", clinicId: "clinic_sukhumvit", name: "นพ.สมชาย วงศ์สุข (Dr. Somchai Wongsakul)", role: "DOCTOR", specialty: "กุมารเวชศาสตร์ (Pediatrics)", licenseNo: "DR-39876" },
    { id: "prov_003", clinicId: "clinic_sukhumvit", name: "พย.นิรันดร์ ไพบูลย์ (Nurse Niran Phaiboon)", role: "NURSE", licenseNo: "RN-12045" },
    { id: "prov_004", clinicId: "clinic_sukhumvit", name: "ภญ.กัญญา ทองดี (Pharm. Kanya Thongdee)", role: "PHARMACIST", licenseNo: "PH-5521" },
    { id: "prov_101", clinicId: "clinic_chiangmai", name: "พญ.พลอย รัตนกร (Dr. Ploy Rattanakorn)", role: "ADMIN", specialty: "เวชศาสตร์ครอบครัว", licenseNo: "DR-51220" },
    { id: "prov_102", clinicId: "clinic_chiangmai", name: "พย.สมหญิง ใจงาม (Nurse Somjing Jai-ngam)", role: "NURSE", licenseNo: "RN-20411" },
  ];

  const consent = (marketing: boolean, dayOffset: number, channel: ConsentChannel) => ({
    marketing,
    consentedAt: at(dayOffset, 9, 0),
    channel,
  });

  const patients: Patient[] = [
    { id: "pat_001", clinicId: "clinic_sukhumvit", hn: "HN-00001", thaiName: "สมชาย ใจดี", englishName: "Somchai Jaidee", dateOfBirth: "1968-05-14", gender: "MALE", phone: "081-234-5678", thaiId: "3101201234567", bloodType: "O", allergies: ["Penicillin (เพนิซิลลิน)"], chronicConditions: ["HTN (ความดันโลหิตสูง)"], notes: "ติดต่อผ่านบุตรชายเมื่อฉุกเฉิน", pdpaConsent: consent(false, -120, "PAPER"), archived: false, createdAt: at(-120, 9, 12), updatedAt: at(-3, 10, 5) },
    { id: "pat_002", clinicId: "clinic_sukhumvit", hn: "HN-00002", thaiName: "มาลี ศรีสุข", englishName: "Malee Srisuk", dateOfBirth: "1975-11-02", gender: "FEMALE", phone: "082-345-6789", thaiId: "3751102345678", bloodType: "AB", allergies: [], chronicConditions: ["T2DM (เบาหวานชนิดที่ 2)", "HTN"], notes: "คุมระดับน้ำตาลทุก 3 เดือน", pdpaConsent: consent(true, -120, "WEB"), archived: false, createdAt: at(-120, 10, 30), updatedAt: at(-7, 11, 15) },
    { id: "pat_003", clinicId: "clinic_sukhumvit", hn: "HN-00003", thaiName: "ปกรณ์ วงศ์สุวรรณ", englishName: "Pakorn Wongsuwan", dateOfBirth: "1990-03-21", gender: "MALE", phone: "089-111-2222", bloodType: "A", allergies: [], chronicConditions: [], pdpaConsent: consent(false, -95, "WEB"), archived: false, createdAt: at(-95, 13, 45), updatedAt: at(-95, 13, 45) },
    { id: "pat_004", clinicId: "clinic_sukhumvit", hn: "HN-00004", thaiName: "สุนิสา ทองดี", englishName: "Sunisa Thongdee", dateOfBirth: "1985-07-09", gender: "FEMALE", phone: "086-222-3333", bloodType: "B", allergies: ["Sulfa drugs"], chronicConditions: [], pdpaConsent: consent(false, -95, "PAPER"), archived: false, createdAt: at(-95, 14, 20), updatedAt: at(-9, 16, 0) },
    { id: "pat_005", clinicId: "clinic_sukhumvit", hn: "HN-00005", thaiName: "ธนกฤต มั่นคง", dateOfBirth: "2016-12-24", gender: "MALE", phone: "084-555-6666", bloodType: "O", allergies: [], chronicConditions: ["Asthma (โรคหืด)"], notes: "ผู้ปกครอง: คุณแม่ (ธนาวรรณ)", pdpaConsent: consent(false, -60, "PAPER"), archived: false, createdAt: at(-60, 9, 5), updatedAt: at(-13, 10, 40) },
    { id: "pat_006", clinicId: "clinic_sukhumvit", hn: "HN-00006", thaiName: "อรทัย พรมมี", englishName: "Orathai Phrommee", dateOfBirth: "1993-04-18", gender: "FEMALE", phone: "087-777-8888", bloodType: "A", allergies: [], chronicConditions: [], pdpaConsent: consent(false, -60, "WEB"), archived: false, createdAt: at(-60, 15, 10), updatedAt: at(-2, 10, 55) },
    { id: "pat_007", clinicId: "clinic_sukhumvit", hn: "HN-00007", thaiName: "วิโรจน์ เจริญสุข", englishName: "Wiroj Charoensuk", dateOfBirth: "1960-01-30", gender: "MALE", phone: "081-999-0000", thaiId: "3600130456789", bloodType: "O", allergies: [], chronicConditions: ["HTN", "Hyperlipidemia (ไขมันในเลือดสูง)"], pdpaConsent: consent(true, -45, "PAPER"), archived: false, createdAt: at(-45, 8, 40), updatedAt: at(-4, 14, 30) },
    { id: "pat_008", clinicId: "clinic_sukhumvit", hn: "HN-00008", thaiName: "พิมพ์ชนก สายบัว", dateOfBirth: "1998-08-11", gender: "FEMALE", phone: "082-444-5555", bloodType: "B", allergies: [], chronicConditions: [], pdpaConsent: consent(false, -30, "MOBILE"), archived: false, createdAt: at(-30, 11, 25), updatedAt: at(-30, 11, 25) },
    { id: "pat_009", clinicId: "clinic_sukhumvit", hn: "HN-00009", thaiName: "ณัฐวุฒิ กล้าหาญ", englishName: "Nattawut Klahan", dateOfBirth: "1988-02-27", gender: "MALE", phone: "090-123-4567", bloodType: "A", allergies: ["Aspirin"], chronicConditions: [], pdpaConsent: consent(false, -14, "WEB"), archived: false, createdAt: at(-14, 16, 15), updatedAt: at(-11, 15, 35) },
    { id: "pat_010", clinicId: "clinic_sukhumvit", hn: "HN-00010", thaiName: "กัญญาณัฐ ผลดี", dateOfBirth: "2001-06-15", gender: "FEMALE", phone: "092-345-6789", bloodType: "O", allergies: [], chronicConditions: [], pdpaConsent: consent(false, -6, "WEB"), archived: false, createdAt: at(-6, 10, 5), updatedAt: at(-5, 12, 0) },
    { id: "pat_011", clinicId: "clinic_sukhumvit", hn: "HN-00011", thaiName: "ธีรภัทร ชูเกียรติ", englishName: "Theerapat Chukiat", dateOfBirth: "1972-09-05", gender: "MALE", phone: "083-666-7777", bloodType: "AB", allergies: [], chronicConditions: ["Gout (โรคเกาต์)"], pdpaConsent: consent(false, 0, "KIOSK"), archived: false, createdAt: at(0, 8, 15), updatedAt: at(0, 8, 15) },
    { id: "pat_012", clinicId: "clinic_sukhumvit", hn: "HN-00012", thaiName: "สายฝน เย็นใจ", dateOfBirth: "1955-03-03", gender: "FEMALE", phone: "085-888-9999", bloodType: "A", allergies: [], chronicConditions: ["Osteoporosis (กระดูกพรุน)"], notes: "ติดตามผล Bone density ประจำปี", pdpaConsent: consent(true, -75, "PAPER"), archived: false, createdAt: at(-75, 9, 50), updatedAt: at(-10, 9, 20) },
    { id: "pat_101", clinicId: "clinic_chiangmai", hn: "HN-00001", thaiName: "เจนจิรา บุญมาก", dateOfBirth: "1980-10-12", gender: "FEMALE", phone: "088-222-1111", bloodType: "O", allergies: [], chronicConditions: [], pdpaConsent: consent(false, -40, "PAPER"), archived: false, createdAt: at(-40, 10, 0), updatedAt: at(-40, 10, 0) },
    { id: "pat_102", clinicId: "clinic_chiangmai", hn: "HN-00002", thaiName: "ปรเมศวร์ ดวงดี", dateOfBirth: "1969-06-08", gender: "MALE", phone: "089-333-2222", bloodType: "B", allergies: ["Ibuprofen"], chronicConditions: ["HTN"], pdpaConsent: consent(false, -25, "WEB"), archived: false, createdAt: at(-25, 14, 30), updatedAt: at(-25, 14, 30) },
    { id: "pat_103", clinicId: "clinic_chiangmai", hn: "HN-00003", thaiName: "นภา แสงทอง", dateOfBirth: "1995-02-14", gender: "FEMALE", phone: "095-444-5555", bloodType: "A", allergies: [], chronicConditions: [], pdpaConsent: consent(false, -12, "MOBILE"), archived: false, createdAt: at(-12, 9, 40), updatedAt: at(-12, 9, 40) },
    { id: "pat_104", clinicId: "clinic_chiangmai", hn: "HN-00004", thaiName: "กิตติภพ ชัยมงคล", dateOfBirth: "2011-11-20", gender: "MALE", phone: "086-777-8888", bloodType: "O", allergies: [], chronicConditions: [], notes: "ผู้ปกครอง: คุณพ่อ (กิตติ)", pdpaConsent: consent(false, -5, "PAPER"), archived: false, createdAt: at(-5, 11, 0), updatedAt: at(-5, 11, 0) },
  ];

  const appointments: Appointment[] = [
    // Today's board (Sukhumvit) — a realistic mix of statuses
    { id: "apt_t01", clinicId: "clinic_sukhumvit", patientId: "pat_012", providerId: "prov_001", startTime: at(0, 8, 0), endTime: at(0, 8, 30), status: "NO_SHOW", type: "FOLLOW_UP", notes: "ไม่มาตามนัด โทรติดตามแล้ว", createdAt: at(-3, 9, 0), updatedAt: at(0, 8, 40) },
    { id: "apt_t02", clinicId: "clinic_sukhumvit", patientId: "pat_001", providerId: "prov_001", startTime: at(0, 9, 0), endTime: at(0, 9, 30), status: "COMPLETED", type: "CONSULTATION", createdAt: at(-4, 10, 0), updatedAt: at(0, 9, 35) },
    { id: "apt_t03", clinicId: "clinic_sukhumvit", patientId: "pat_005", providerId: "prov_002", startTime: at(0, 9, 30), endTime: at(0, 10, 0), status: "COMPLETED", type: "FOLLOW_UP", notes: "ติดตามอาการหืด", createdAt: at(-6, 11, 0), updatedAt: at(0, 10, 10) },
    { id: "apt_t04", clinicId: "clinic_sukhumvit", patientId: "pat_007", providerId: "prov_001", startTime: at(0, 10, 0), endTime: at(0, 10, 30), status: "COMPLETED", type: "FOLLOW_UP", createdAt: at(-10, 9, 30), updatedAt: at(0, 10, 40) },
    { id: "apt_t05", clinicId: "clinic_sukhumvit", patientId: "pat_002", providerId: "prov_001", startTime: at(0, 10, 30), endTime: at(0, 11, 0), status: "IN_PROGRESS", type: "CONSULTATION", notes: "ตรวจ HbA1c", createdAt: at(-7, 13, 0), updatedAt: at(0, 10, 35) },
    { id: "apt_t06", clinicId: "clinic_sukhumvit", patientId: "pat_009", providerId: "prov_002", startTime: at(0, 11, 0), endTime: at(0, 11, 30), status: "ARRIVED", type: "PROCEDURE", notes: "เปลี่ยนแผลและเย็บแผล", createdAt: at(-2, 15, 0), updatedAt: at(0, 10, 50) },
    { id: "apt_t07", clinicId: "clinic_sukhumvit", patientId: "pat_006", providerId: "prov_001", startTime: at(0, 13, 0), endTime: at(0, 13, 30), status: "CONFIRMED", type: "TELEHEALTH", notes: "Telehealth ผ่านวิดีโอคอล", createdAt: at(-5, 9, 0), updatedAt: at(-1, 12, 0) },
    { id: "apt_t08", clinicId: "clinic_sukhumvit", patientId: "pat_010", providerId: "prov_001", startTime: at(0, 14, 0), endTime: at(0, 14, 45), status: "SCHEDULED", type: "CONSULTATION", createdAt: at(-1, 16, 20), updatedAt: at(-1, 16, 20) },
    { id: "apt_t09", clinicId: "clinic_sukhumvit", patientId: "pat_003", providerId: "prov_002", startTime: at(0, 15, 0), endTime: at(0, 15, 30), status: "SCHEDULED", type: "VACCINATION", notes: "วัคซีนไข้หวัดใหญ่", createdAt: at(-2, 10, 0), updatedAt: at(-2, 10, 0) },
    { id: "apt_t10", clinicId: "clinic_sukhumvit", patientId: "pat_004", providerId: "prov_001", startTime: at(0, 16, 0), endTime: at(0, 16, 30), status: "CANCELLED", type: "CONSULTATION", notes: "ผู้ป่วยขอเลื่อนนัด", createdAt: at(-8, 9, 0), updatedAt: at(0, 7, 30) },
    // Tomorrow
    { id: "apt_f01", clinicId: "clinic_sukhumvit", patientId: "pat_012", providerId: "prov_001", startTime: at(1, 9, 0), endTime: at(1, 9, 30), status: "SCHEDULED", type: "FOLLOW_UP", createdAt: at(0, 8, 45), updatedAt: at(0, 8, 45) },
    { id: "apt_f02", clinicId: "clinic_sukhumvit", patientId: "pat_011", providerId: "prov_001", startTime: at(1, 10, 0), endTime: at(1, 10, 30), status: "CONFIRMED", type: "CONSULTATION", notes: "ผู้ป่วยใหม่", createdAt: at(0, 8, 20), updatedAt: at(0, 9, 0) },
    // Past two weeks (completed — drive encounters + revenue)
    { id: "apt_p01", clinicId: "clinic_sukhumvit", patientId: "pat_003", providerId: "prov_001", startTime: at(-1, 10, 0), endTime: at(-1, 10, 30), status: "COMPLETED", type: "CONSULTATION", createdAt: at(-5, 9, 0), updatedAt: at(-1, 10, 35) },
    { id: "apt_p02", clinicId: "clinic_sukhumvit", patientId: "pat_006", providerId: "prov_001", startTime: at(-2, 10, 30), endTime: at(-2, 11, 15), status: "COMPLETED", type: "CONSULTATION", createdAt: at(-6, 9, 0), updatedAt: at(-2, 11, 20) },
    { id: "apt_p03", clinicId: "clinic_sukhumvit", patientId: "pat_001", providerId: "prov_001", startTime: at(-3, 9, 30), endTime: at(-3, 10, 0), status: "COMPLETED", type: "CONSULTATION", createdAt: at(-7, 9, 0), updatedAt: at(-3, 10, 5) },
    { id: "apt_p04", clinicId: "clinic_sukhumvit", patientId: "pat_007", providerId: "prov_001", startTime: at(-4, 14, 0), endTime: at(-4, 14, 30), status: "COMPLETED", type: "FOLLOW_UP", createdAt: at(-9, 9, 0), updatedAt: at(-4, 14, 35) },
    { id: "apt_p05", clinicId: "clinic_sukhumvit", patientId: "pat_010", providerId: "prov_002", startTime: at(-5, 11, 0), endTime: at(-5, 11, 30), status: "COMPLETED", type: "CONSULTATION", createdAt: at(-8, 10, 0), updatedAt: at(-5, 11, 40) },
    { id: "apt_p06", clinicId: "clinic_sukhumvit", patientId: "pat_002", providerId: "prov_001", startTime: at(-7, 9, 0), endTime: at(-7, 9, 45), status: "COMPLETED", type: "FOLLOW_UP", createdAt: at(-12, 9, 0), updatedAt: at(-7, 9, 50) },
    { id: "apt_p07", clinicId: "clinic_sukhumvit", patientId: "pat_004", providerId: "prov_001", startTime: at(-9, 15, 30), endTime: at(-9, 16, 30), status: "COMPLETED", type: "PROCEDURE", createdAt: at(-13, 9, 0), updatedAt: at(-9, 16, 40) },
    { id: "apt_p08", clinicId: "clinic_sukhumvit", patientId: "pat_009", providerId: "prov_002", startTime: at(-11, 13, 0), endTime: at(-11, 13, 30), status: "COMPLETED", type: "CONSULTATION", createdAt: at(-14, 9, 0), updatedAt: at(-11, 13, 35) },
    { id: "apt_p09", clinicId: "clinic_sukhumvit", patientId: "pat_005", providerId: "prov_002", startTime: at(-13, 10, 0), endTime: at(-13, 10, 45), status: "COMPLETED", type: "FOLLOW_UP", createdAt: at(-16, 9, 0), updatedAt: at(-13, 10, 50) },
    // Chiang Mai (second tenant)
    { id: "apt_c01", clinicId: "clinic_chiangmai", patientId: "pat_101", providerId: "prov_101", startTime: at(0, 9, 0), endTime: at(0, 9, 30), status: "COMPLETED", type: "CONSULTATION", createdAt: at(-3, 9, 0), updatedAt: at(0, 9, 35) },
    { id: "apt_c02", clinicId: "clinic_chiangmai", patientId: "pat_102", providerId: "prov_101", startTime: at(0, 10, 30), endTime: at(0, 11, 0), status: "ARRIVED", type: "FOLLOW_UP", createdAt: at(-2, 9, 0), updatedAt: at(0, 10, 20) },
    { id: "apt_c03", clinicId: "clinic_chiangmai", patientId: "pat_104", providerId: "prov_101", startTime: at(0, 13, 0), endTime: at(0, 13, 30), status: "SCHEDULED", type: "VACCINATION", createdAt: at(-1, 9, 0), updatedAt: at(-1, 9, 0) },
    { id: "apt_c04", clinicId: "clinic_chiangmai", patientId: "pat_103", providerId: "prov_101", startTime: at(-6, 14, 0), endTime: at(-6, 14, 30), status: "COMPLETED", type: "CONSULTATION", createdAt: at(-8, 9, 0), updatedAt: at(-6, 14, 35) },
  ];

  const rx = (drug: string, dosage: string, frequency: string, durationDays: number): Prescription => ({ drug, dosage, frequency, durationDays });

  const encounters: Encounter[] = [
    { id: "enc_001", clinicId: "clinic_sukhumvit", patientId: "pat_001", providerId: "prov_001", appointmentId: "apt_t02", chiefComplaint: "ไอ น้ำมูก 2 วัน", diagnosisCode: "J06.9", diagnosisText: "Acute upper respiratory infection (หวัดเฉียบพลัน)", vitals: { bloodPressure: "135/85", pulse: 82, temperatureC: 37.6, weightKg: 72 }, treatment: "พักผ่อน ดื่มน้ำมาก ยาลดไข้ ตามอาการ", prescriptions: [rx("Paracetamol 500mg", "1 tablet", "ทุก 6 ชม. เมื่อมีไข้", 5)], followUpAt: at(7, 9, 0), createdAt: at(0, 9, 20) },
    { id: "enc_002", clinicId: "clinic_sukhumvit", patientId: "pat_007", providerId: "prov_001", appointmentId: "apt_t04", chiefComplaint: "มาตรวจความดันตามนัด", diagnosisCode: "I10", diagnosisText: "Essential hypertension (ความดันโลหิตสูง)", vitals: { bloodPressure: "142/90", pulse: 76, weightKg: 78 }, treatment: "ปรับเพิ่ม Amlodipine 5mg ทุกเช้า ลดเค็ม ออกกำลังกาย", prescriptions: [rx("Amlodipine 5mg", "1 tablet", "1 ครั้ง หลังอาหารเช้า", 30)], followUpAt: at(30, 10, 0), createdAt: at(0, 10, 25) },
    { id: "enc_003", clinicId: "clinic_sukhumvit", patientId: "pat_003", providerId: "prov_001", appointmentId: "apt_p01", chiefComplaint: "ตรวจสุขภาพประจำปี", diagnosisCode: "Z00.0", diagnosisText: "General medical examination (ตรวจสุขภาพทั่วไป)", vitals: { bloodPressure: "120/78", pulse: 68, temperatureC: 36.8, weightKg: 70, heightCm: 175 }, treatment: "ผลตรวจปกติ แนะนำออกกำลังกาย 150 นาที/สัปดาห์", prescriptions: [], createdAt: at(-1, 10, 20) },
    { id: "enc_004", clinicId: "clinic_sukhumvit", patientId: "pat_006", providerId: "prov_001", appointmentId: "apt_p02", chiefComplaint: "ปวดหลังส่วนล่าง 1 สัปดาห์", diagnosisCode: "M54.5", diagnosisText: "Low back pain (ปวดหลังส่วนล่าง)", vitals: { bloodPressure: "110/70", pulse: 72, weightKg: 55 }, treatment: "กายภาพบำบัด 30 นาที ยาบรรเทาปวด พักจากยกของหนัก", prescriptions: [rx("Diclofenac gel", "ทาบริเวณหลัง", "วันละ 3 ครั้ง", 7)], followUpAt: at(14, 10, 30), createdAt: at(-2, 11, 0) },
    { id: "enc_005", clinicId: "clinic_sukhumvit", patientId: "pat_001", providerId: "prov_001", appointmentId: "apt_p03", chiefComplaint: "ไข้ ไอ มีเสมหะ", diagnosisCode: "J20.9", diagnosisText: "Acute bronchitis (หลอดลมอักเสบเฉียบพลัน)", vitals: { bloodPressure: "130/82", pulse: 88, temperatureC: 38.1, weightKg: 71.5 }, treatment: "ยาลดไข้ ยากัดเสมหะ เพิ่มน้ำอุ่น", prescriptions: [rx("Paracetamol 500mg", "1 tablet", "ทุก 6 ชม.", 5), rx("Guaifenesin syrup", "10 ml", "วันละ 3 ครั้ง", 5)], createdAt: at(-3, 9, 55) },
    { id: "enc_006", clinicId: "clinic_sukhumvit", patientId: "pat_007", providerId: "prov_001", appointmentId: "apt_p04", chiefComplaint: "ติดตามความดัน/ไขมัน", diagnosisCode: "E78.5", diagnosisText: "Hyperlipidemia (ไขมันในเลือดสูง)", vitals: { bloodPressure: "138/88", pulse: 74, weightKg: 77 }, treatment: "LDL 142 mg/dL เริ่ม Simvastatin 10mg คุมอาหาร", prescriptions: [rx("Simvastatin 10mg", "1 tablet", "ก่อนนอน", 30)], followUpAt: at(30, 14, 0), createdAt: at(-4, 14, 25) },
    { id: "enc_007", clinicId: "clinic_sukhumvit", patientId: "pat_010", providerId: "prov_002", appointmentId: "apt_p05", chiefComplaint: "เจ็บคอ ไข้ 2 วัน", diagnosisCode: "J03.9", diagnosisText: "Acute tonsillitis (ทอนซิลอักเสบ)", vitals: { temperatureC: 38.5, pulse: 96, weightKg: 52 }, treatment: "ยาปฏิชีวนะ 5 วัน ยาลดไข้ บ้วนปากน้ำเกลือ", prescriptions: [rx("Amoxicillin 500mg", "1 capsule", "วันละ 3 ครั้ง หลังอาหาร", 5), rx("Paracetamol 500mg", "1 tablet", "ทุก 6 ชม.", 5)], followUpAt: at(5, 11, 0), createdAt: at(-5, 11, 25) },
    { id: "enc_008", clinicId: "clinic_sukhumvit", patientId: "pat_002", providerId: "prov_001", appointmentId: "apt_p06", chiefComplaint: "คุมเบาหวานตามนัด", diagnosisCode: "E11.9", diagnosisText: "Type 2 diabetes mellitus (เบาหวานชนิดที่ 2)", vitals: { bloodPressure: "128/80", pulse: 78, weightKg: 64 }, treatment: "HbA1c 6.8% ระดับดี แนะนำคุมอาหารต่อเนื่อง ตรวจตา ปีละครั้ง", prescriptions: [rx("Metformin 500mg", "1 tablet", "วันละ 2 ครั้ง พร้อมอาหาร", 90)], followUpAt: at(90, 9, 0), createdAt: at(-7, 9, 40) },
    { id: "enc_009", clinicId: "clinic_sukhumvit", patientId: "pat_004", providerId: "prov_001", appointmentId: "apt_p07", chiefComplaint: "ท้องเสีย อาเจียน 1 วัน", diagnosisCode: "A09", diagnosisText: "Gastroenteritis (อาหารเป็นพิษ/ลำไส้อักเสบ)", vitals: { bloodPressure: "105/68", pulse: 102, temperatureC: 37.9, weightKg: 50 }, treatment: "ให้น้ำเกลือ IV 500ml ยาลดการบีบตัวของลำไส้ พักอาหาร 1 มื้อ", prescriptions: [rx("ORS powder", "1 sachet ต่อน้ำ 200ml", "ทุกครั้งที่ถ่าย", 3)], createdAt: at(-9, 16, 20) },
    { id: "enc_010", clinicId: "clinic_sukhumvit", patientId: "pat_009", providerId: "prov_002", appointmentId: "apt_p08", chiefComplaint: "ปวดข้อหัวแม่เท้า", diagnosisCode: "M10.9", diagnosisText: "Gout (โรคเกาต์)", vitals: { bloodPressure: "126/82", pulse: 80, weightKg: 88 }, treatment: "Uric acid 8.2 mg/dL งานเลี้ยงสุรา แนะนำลดเบียร์/เครื่องใน ยาลดกรดยูริก", prescriptions: [rx("Allopurinol 100mg", "1 tablet", "1 ครั้ง หลังอาหารเช้า", 30)], followUpAt: at(30, 13, 0), createdAt: at(-11, 13, 25) },
    { id: "enc_011", clinicId: "clinic_sukhumvit", patientId: "pat_005", providerId: "prov_002", appointmentId: "apt_p09", chiefComplaint: "หอบหืดตอนกลางคืน", diagnosisCode: "J45.9", diagnosisText: "Asthma (โรคหืด)", vitals: { pulse: 94, temperatureC: 36.9, weightKg: 24, heightCm: 118 }, treatment: "สอนใช้ยาพ่น คุมสิ่งกระตุ้น สังเกตอาการหอบหลังออกกำลังกาย", prescriptions: [rx("Salbutamol inhaler", "2 puffs", "เมื่อมีอาการหอบ", 30)], followUpAt: at(30, 10, 0), createdAt: at(-13, 10, 40) },
    { id: "enc_012", clinicId: "clinic_sukhumvit", patientId: "pat_012", providerId: "prov_001", chiefComplaint: "ปวดหลัง ข้อสะโพก", diagnosisCode: "M81.0", diagnosisText: "Osteoporosis (กระดูกพรุน)", vitals: { bloodPressure: "132/78", pulse: 70, weightKg: 48, heightCm: 150 }, treatment: "ผล BMD T-score -2.8 เริ่ม Calcium+VitD แนะนำยกของเบา เดินออกกำลังกาย", prescriptions: [rx("Calcium carbonate + Vit D", "1 tablet", "วันละ 2 ครั้ง", 60)], followUpAt: at(60, 9, 0), createdAt: at(-10, 9, 15) },
    { id: "enc_101", clinicId: "clinic_chiangmai", patientId: "pat_101", providerId: "prov_101", appointmentId: "apt_c01", chiefComplaint: "ตรวจสุขภาพทั่วไป", diagnosisCode: "Z00.0", diagnosisText: "General medical examination", vitals: { bloodPressure: "118/74", pulse: 70, weightKg: 58 }, treatment: "ผลปกติ", prescriptions: [], createdAt: at(0, 9, 20) },
    { id: "enc_102", clinicId: "clinic_chiangmai", patientId: "pat_103", providerId: "prov_101", appointmentId: "apt_c04", chiefComplaint: "ปวดศีรษะ ครั้งคราว", diagnosisCode: "G44.2", diagnosisText: "Tension-type headache (ปวดศีรษะจากความเครียด)", vitals: { bloodPressure: "110/70", pulse: 72 }, treatment: "ยาบรรเทาปวด พักผ่อนให้เพียงพอ ลดคาเฟอีน", prescriptions: [rx("Paracetamol 500mg", "1 tablet", "เมื่อมีอาการ", 10)], createdAt: at(-6, 14, 25) },
  ];

  const invoice = (
    id: string,
    patientId: string,
    encounterId: string | undefined,
    items: InvoiceItem[],
    discount: number,
    status: Invoice["status"],
    paymentMethod: PaymentMethod | undefined,
    issuedDay: number,
    paidDay: number | undefined,
    dueDay: number,
  ): Invoice => {
    const { subtotal, vatAmount, total } = computeTotals(items, discount);
    return {
      id,
      clinicId: "clinic_sukhumvit",
      number: "",
      patientId,
      encounterId,
      items,
      subtotal,
      discount,
      vatRate: THAI_VAT_RATE,
      vatAmount,
      total,
      status,
      paymentMethod,
      paidAt: paidDay === undefined ? undefined : at(paidDay, 17, 0),
      issuedAt: at(issuedDay, 16, 30),
      dueAt: at(dueDay, 23, 59),
    };
  };

  const invoices: Invoice[] = [
    invoice("inv_001", "pat_003", "enc_003", [{ description: "ตรวจสุขภาพทั่วไป (Health checkup)", quantity: 1, unitPrice: 2500 }, { description: "ชุดตรวจเลือด CBC + Lipid panel", quantity: 1, unitPrice: 900 }], 200, "PAID", "PROMPTPAY_QR", -1, -1, 13),
    invoice("inv_002", "pat_006", "enc_004", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "กายภาพบำบัด (Physiotherapy)", quantity: 1, unitPrice: 800 }], 0, "PAID", "CASH", -2, -2, 12),
    invoice("inv_003", "pat_001", "enc_005", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ค่ายา (Paracetamol, Guaifenesin)", quantity: 1, unitPrice: 120 }], 0, "PAID", "PROMPTPAY_QR", -3, -3, 11),
    invoice("inv_004", "pat_007", "enc_006", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ค่ายา (Simvastatin)", quantity: 1, unitPrice: 260 }], 0, "PAID", "CARD", -4, -4, 10),
    invoice("inv_005", "pat_010", "enc_007", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ค่ายา (Amoxicillin, Paracetamol)", quantity: 1, unitPrice: 350 }], 0, "PAID", "CASH", -5, -5, 9),
    invoice("inv_006", "pat_002", "enc_008", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ตรวจ HbA1c", quantity: 1, unitPrice: 350 }, { description: "ค่ายา (Metformin)", quantity: 1, unitPrice: 420 }], 0, "PAID", "INSURANCE", -7, -7, 7),
    invoice("inv_007", "pat_004", "enc_009", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ค่ายาน้ำเกลือ IV 500ml", quantity: 1, unitPrice: 600 }, { description: "ค่ายา (ORS)", quantity: 1, unitPrice: 180 }], 0, "PAID", "CARD", -9, -9, 5),
    invoice("inv_008", "pat_009", "enc_010", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ตรวจ Uric acid", quantity: 1, unitPrice: 250 }, { description: "ค่ายา (Allopurinol)", quantity: 1, unitPrice: 300 }], 100, "PAID", "BANK_TRANSFER", -11, -11, 3),
    invoice("inv_009", "pat_005", "enc_011", [{ description: "ค่าตรวจเด็ก (Pediatric consult)", quantity: 1, unitPrice: 600 }, { description: "ค่ายาพ่น Salbutamol", quantity: 1, unitPrice: 450 }], 0, "PAID", "PROMPTPAY_QR", -13, -13, 1),
    invoice("inv_010", "pat_001", "enc_001", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ค่ายา (Paracetamol)", quantity: 1, unitPrice: 150 }], 0, "PAID", "PROMPTPAY_QR", 0, 0, 14),
    invoice("inv_011", "pat_007", "enc_002", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ค่ายา (Amlodipine)", quantity: 1, unitPrice: 320 }], 0, "ISSUED", undefined, 0, undefined, 14),
    invoice("inv_012", "pat_012", "enc_012", [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "ตรวจ BMD (Bone density)", quantity: 1, unitPrice: 1800 }, { description: "ค่ายา (Calcium + Vit D)", quantity: 1, unitPrice: 380 }], 0, "OVERDUE", undefined, -30, undefined, -16),
    invoice("inv_013", "pat_008", undefined, [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }, { description: "วัคซีน HPV (เข็มที่ 1)", quantity: 1, unitPrice: 1600 }], 0, "OVERDUE", undefined, -20, undefined, -6),
    invoice("inv_014", "pat_004", undefined, [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 500 }], 0, "VOID", undefined, -6, undefined, 8),
    // Chiang Mai tenant
    {
      id: "inv_101", clinicId: "clinic_chiangmai", number: "", patientId: "pat_103", encounterId: "enc_102",
      items: [{ description: "ค่าตรวจและปรึกษาแพทย์", quantity: 1, unitPrice: 400 }, { description: "ค่ายา", quantity: 1, unitPrice: 90 }],
      subtotal: 490, discount: 0, vatRate: THAI_VAT_RATE, vatAmount: 34.3, total: 524.3,
      status: "PAID", paymentMethod: "CASH", paidAt: at(-6, 16, 0), issuedAt: at(-6, 15, 30), dueAt: at(8, 23, 59),
    },
    {
      id: "inv_102", clinicId: "clinic_chiangmai", number: "", patientId: "pat_101", encounterId: "enc_101",
      items: [{ description: "ตรวจสุขภาพทั่วไป", quantity: 1, unitPrice: 800 }],
      subtotal: 800, discount: 0, vatRate: THAI_VAT_RATE, vatAmount: 56, total: 856,
      status: "ISSUED", issuedAt: at(0, 9, 40), dueAt: at(14, 23, 59),
    },
  ];

  // Assign invoice numbers per clinic (INV-YYYYMM-###)
  const perClinicSeq: Record<string, number> = {};
  for (const inv of invoices) {
    const seq = (perClinicSeq[inv.clinicId] = (perClinicSeq[inv.clinicId] ?? 0) + 1);
    const ym = inv.issuedAt.slice(0, 7).replace("-", "");
    inv.number = `INV-${ym}-${String(seq).padStart(3, "0")}`;
  }

  const inventory: InventoryItem[] = [
    { id: "itm_001", clinicId: "clinic_sukhumvit", name: "Paracetamol 500mg (กล่อง 100 เม็ด)", category: "MEDICATION", unit: "กล่อง", quantity: 45, reorderLevel: 20, unitCost: 85, expiryDate: dateOnly(240), lotNumber: "PC-2401", updatedAt: at(-2, 10, 0) },
    { id: "itm_002", clinicId: "clinic_sukhumvit", name: "Amoxicillin 500mg (กล่อง 30 แคปซูล)", category: "MEDICATION", unit: "กล่อง", quantity: 30, reorderLevel: 15, unitCost: 240, expiryDate: dateOnly(180), lotNumber: "AM-1187", updatedAt: at(-4, 9, 30) },
    { id: "itm_003", clinicId: "clinic_sukhumvit", name: "Oseltamivir 75mg (กล่อง 10 แคปซูล)", category: "MEDICATION", unit: "กล่อง", quantity: 8, reorderLevel: 10, unitCost: 950, expiryDate: dateOnly(150), lotNumber: "OS-0932", updatedAt: at(-1, 14, 20) },
    { id: "itm_004", clinicId: "clinic_sukhumvit", name: "Metformin 500mg (กล่อง 60 เม็ด)", category: "MEDICATION", unit: "กล่อง", quantity: 60, reorderLevel: 25, unitCost: 190, expiryDate: dateOnly(300), lotNumber: "MF-2210", updatedAt: at(-7, 11, 0) },
    { id: "itm_005", clinicId: "clinic_sukhumvit", name: "Amlodipine 5mg (กล่อง 30 เม็ด)", category: "MEDICATION", unit: "กล่อง", quantity: 40, reorderLevel: 20, unitCost: 160, expiryDate: dateOnly(270), lotNumber: "AD-3345", updatedAt: at(-4, 9, 45) },
    { id: "itm_006", clinicId: "clinic_sukhumvit", name: "Insulin glargine 100U/ml (ขวด)", category: "MEDICATION", unit: "ขวด", quantity: 12, reorderLevel: 10, unitCost: 850, expiryDate: dateOnly(120), lotNumber: "IG-7781", updatedAt: at(-6, 10, 15) },
    { id: "itm_007", clinicId: "clinic_sukhumvit", name: "สารละลายเกลือแร่ ORS (ซอง)", category: "SUPPLY", unit: "ซอง", quantity: 80, reorderLevel: 40, unitCost: 60, updatedAt: at(-9, 15, 0) },
    { id: "itm_008", clinicId: "clinic_sukhumvit", name: "Normal saline 0.9% 500ml (ขวด)", category: "SUPPLY", unit: "ขวด", quantity: 55, reorderLevel: 30, unitCost: 45, expiryDate: dateOnly(400), lotNumber: "NS-5510", updatedAt: at(-9, 15, 10) },
    { id: "itm_009", clinicId: "clinic_sukhumvit", name: "ถุงมือ Nitrile ขนาด M (กล่อง 100 ชิ้น)", category: "SUPPLY", unit: "กล่อง", quantity: 150, reorderLevel: 200, unitCost: 220, updatedAt: at(-3, 13, 30) },
    { id: "itm_010", clinicId: "clinic_sukhumvit", name: "กระบอกฉีดยา 5ml (กล่อง 100 ชิ้น)", category: "SUPPLY", unit: "กล่อง", quantity: 70, reorderLevel: 30, unitCost: 95, updatedAt: at(-12, 10, 0) },
    { id: "itm_011", clinicId: "clinic_sukhumvit", name: "หน้ากากอนามัย (กล่อง 50 ชิ้น)", category: "SUPPLY", unit: "กล่อง", quantity: 40, reorderLevel: 25, unitCost: 120, updatedAt: at(-5, 16, 0) },
    { id: "itm_012", clinicId: "clinic_sukhumvit", name: "เครื่องวัดความดันดิจิทัล (เครื่อง)", category: "EQUIPMENT", unit: "เครื่อง", quantity: 3, reorderLevel: 1, unitCost: 2400, updatedAt: at(-20, 9, 0) },
    { id: "itm_013", clinicId: "clinic_sukhumvit", name: "กระดาษรองเตียงตรวจ (ม้วน)", category: "SUPPLY", unit: "ม้วน", quantity: 25, reorderLevel: 15, unitCost: 35, updatedAt: at(-8, 11, 30) },
    { id: "itm_101", clinicId: "clinic_chiangmai", name: "Paracetamol 500mg (กล่อง 100 เม็ด)", category: "MEDICATION", unit: "กล่อง", quantity: 22, reorderLevel: 10, unitCost: 85, expiryDate: dateOnly(210), lotNumber: "PC-2401", updatedAt: at(-5, 9, 0) },
    { id: "itm_102", clinicId: "clinic_chiangmai", name: "ถุงมือ Nitrile ขนาด M (กล่อง 100 ชิ้น)", category: "SUPPLY", unit: "กล่อง", quantity: 12, reorderLevel: 15, unitCost: 220, updatedAt: at(-5, 9, 10) },
  ];

  const audit: AuditEntry[] = [
    { id: "aud_001", clinicId: "clinic_sukhumvit", actorId: "prov_001", actorName: "พญ.อริสา เชนวานิช", action: "ENCOUNTER_CREATE", resource: "encounter", resourceId: "enc_001", summary: "บันทึกใบบันทึกการรักษา HN-00001 (J06.9)", at: at(0, 9, 22) },
    { id: "aud_002", clinicId: "clinic_sukhumvit", actorId: "prov_003", actorName: "พย.นิรันดร์ ไพบูลย์", action: "APPOINTMENT_STATUS_UPDATE", resource: "appointment", resourceId: "apt_t06", summary: "ผู้ป่วยเดินทางถึงคลินิก (ARRIVED)", at: at(0, 10, 50) },
    { id: "aud_003", clinicId: "clinic_sukhumvit", actorId: "prov_001", actorName: "พญ.อริสา เชนวานิช", action: "INVOICE_MARK_PAID", resource: "invoice", resourceId: "inv_010", summary: "รับชำระผ่าน PromptPay QR", at: at(0, 9, 40) },
    { id: "aud_004", clinicId: "clinic_sukhumvit", actorId: "prov_004", actorName: "ภญ.กัญญา ทองดี", action: "INVENTORY_ADJUST", resource: "inventory", resourceId: "itm_003", summary: "จ่ายยา Oseltamivir 2 กล่อง เหลือ 8 (ต่ำกว่าจุดสั่งซื้อ)", at: at(-1, 14, 22) },
  ];

  return {
    clinics, providers, patients, appointments, encounters, invoices, inventory, audit,
    counters: {
      clinic_sukhumvit: invoices.filter((i) => i.clinicId === "clinic_sukhumvit").length,
      clinic_chiangmai: invoices.filter((i) => i.clinicId === "clinic_chiangmai").length,
    },
  };
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

function countBy<T extends string>(values: T[]): Array<{ value: T; count: number }> {
  const map = new Map<T, number>();
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
  return [...map.entries()].map(([value, count]) => ({ value, count }));
}

export interface AppointmentFilters {
  date?: string;
  from?: string;
  to?: string;
  status?: AppointmentStatus;
  patientId?: string;
  providerId?: string;
}

export interface PatientFilters {
  search?: string;
  includeArchived?: boolean;
}

export class ClinicStore {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  // -- Tenants ---------------------------------------------------------------

  getClinicById(id: string): Clinic | undefined {
    return this.db.clinics.find((c) => c.id === id);
  }

  getClinicBySlug(slug: string): Clinic {
    const clinic = this.db.clinics.find((c) => c.slug === slug);
    if (!clinic) throw new NotFoundError(`Clinic "${slug}" not found`);
    return clinic;
  }

  getClinicByClerkOrgId(orgId: string): Clinic | undefined {
    return this.db.clinics.find((c) => c.clerkOrgId === orgId);
  }

  listProviders(clinicId: string): Provider[] {
    return this.db.providers
      .filter((p) => p.clinicId === clinicId)
      .sort((a, b) => a.name.localeCompare(b.name, "th"));
  }

  // -- Audit -----------------------------------------------------------------

  private recordAudit(
    clinicId: string,
    actor: Actor,
    action: string,
    resource: string,
    resourceId: string | undefined,
    summary: string,
  ): void {
    this.db.audit.unshift({
      id: this.nextId("aud"),
      clinicId,
      actorId: actor.id,
      actorName: actor.name,
      action,
      resource,
      resourceId,
      summary,
      at: new Date().toISOString(),
    });
  }

  listAudit(clinicId: string, limit = 25): AuditEntry[] {
    // Latest first: audit entries are appended chronologically, so take the
    // tail of the list and reverse it for display.
    return this.db.audit
      .filter((a) => a.clinicId === clinicId)
      .slice(-limit)
      .reverse();
  }

  // -- Patients ----------------------------------------------------------------

  listPatients(clinicId: string, filters: PatientFilters = {}): Patient[] {
    const search = filters.search?.trim().toLowerCase();
    return this.db.patients
      .filter((p) => p.clinicId === clinicId)
      .filter((p) => (filters.includeArchived ? true : !p.archived))
      .filter((p) => {
        if (!search) return true;
        return [p.hn, p.thaiName, p.englishName ?? "", p.phone]
          .join(" ")
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => a.hn.localeCompare(b.hn));
  }

  getPatient(clinicId: string, id: string): Patient {
    const patient = this.db.patients.find((p) => p.clinicId === clinicId && p.id === id);
    if (!patient) throw new NotFoundError("Patient not found in this clinic");
    return patient;
  }

  createPatient(clinicId: string, input: CreatePatientInput, actor: Actor): Patient {
    if (!input.thaiName?.trim()) throw new BadRequestError("thaiName is required");
    if (!input.dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(input.dateOfBirth))
      throw new BadRequestError("dateOfBirth must be an ISO date (YYYY-MM-DD)");
    if (!input.phone?.trim()) throw new BadRequestError("phone is required");
    if (input.thaiId && !/^\d{13}$/.test(input.thaiId))
      throw new BadRequestError("thaiId must be 13 digits");

    const now = new Date().toISOString();
    const seq = this.db.patients.filter((p) => p.clinicId === clinicId).length + 1;
    const patient: Patient = {
      id: this.nextId("pat"),
      clinicId,
      hn: `HN-${String(seq).padStart(5, "0")}`,
      thaiName: input.thaiName.trim(),
      englishName: input.englishName?.trim() || undefined,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender ?? "OTHER",
      phone: input.phone.trim(),
      email: input.email?.trim() || undefined,
      thaiId: input.thaiId,
      bloodType: input.bloodType,
      allergies: input.allergies ?? [],
      chronicConditions: input.chronicConditions ?? [],
      notes: input.notes?.trim() || undefined,
      pdpaConsent: {
        marketing: input.marketingConsent ?? false,
        consentedAt: now,
        channel: input.consentChannel ?? "WEB",
      },
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    this.db.patients.push(patient);
    this.recordAudit(clinicId, actor, "PATIENT_CREATE", "patient", patient.id, `ลงทะเบียนผู้ป่วยใหม่ ${patient.hn} ${patient.thaiName}`);
    return patient;
  }

  updatePatient(clinicId: string, id: string, patch: UpdatePatientInput, actor: Actor): Patient {
    const patient = this.getPatient(clinicId, id);
    if (patch.thaiName !== undefined) patient.thaiName = patch.thaiName.trim();
    if (patch.englishName !== undefined) patient.englishName = patch.englishName.trim() || undefined;
    if (patch.dateOfBirth !== undefined) patient.dateOfBirth = patch.dateOfBirth;
    if (patch.gender !== undefined) patient.gender = patch.gender;
    if (patch.phone !== undefined) patient.phone = patch.phone.trim();
    if (patch.email !== undefined) patient.email = patch.email.trim() || undefined;
    if (patch.thaiId !== undefined) patient.thaiId = patch.thaiId;
    if (patch.bloodType !== undefined) patient.bloodType = patch.bloodType;
    if (patch.allergies !== undefined) patient.allergies = patch.allergies;
    if (patch.chronicConditions !== undefined) patient.chronicConditions = patch.chronicConditions;
    if (patch.notes !== undefined) patient.notes = patch.notes.trim() || undefined;
    if (patch.marketingConsent !== undefined) {
      patient.pdpaConsent = {
        marketing: patch.marketingConsent,
        consentedAt: new Date().toISOString(),
        channel: patch.consentChannel ?? "WEB",
      };
    }
    if (patch.archived !== undefined) patient.archived = patch.archived;
    patient.updatedAt = new Date().toISOString();
    this.recordAudit(clinicId, actor, "PATIENT_UPDATE", "patient", patient.id, `แก้ไขข้อมูลผู้ป่วย ${patient.hn} (${patient.thaiName})`);
    return patient;
  }

  // -- Appointments --------------------------------------------------------------

  listAppointments(clinicId: string, filters: AppointmentFilters = {}): AppointmentDetail[] {
    const rows = this.db.appointments
      .filter((a) => a.clinicId === clinicId)
      .filter((a) => (filters.date ? a.startTime.slice(0, 10) === filters.date : true))
      .filter((a) => (filters.from ? a.startTime >= filters.from : true))
      .filter((a) => (filters.to ? a.startTime < filters.to : true))
      .filter((a) => (filters.status ? a.status === filters.status : true))
      .filter((a) => (filters.patientId ? a.patientId === filters.patientId : true))
      .filter((a) => (filters.providerId ? a.providerId === filters.providerId : true))
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((a) => this.toAppointmentDetail(clinicId, a));
    return rows;
  }

  getAppointment(clinicId: string, id: string): AppointmentDetail {
    const appt = this.db.appointments.find((a) => a.clinicId === clinicId && a.id === id);
    if (!appt) throw new NotFoundError("Appointment not found in this clinic");
    return this.toAppointmentDetail(clinicId, appt);
  }

  createAppointment(clinicId: string, input: CreateAppointmentInput, actor: Actor): AppointmentDetail {
    if (!input.patientId || !input.providerId) throw new BadRequestError("patientId and providerId are required");
    if (!input.startTime || !input.endTime) throw new BadRequestError("startTime and endTime are required");
    const start = new Date(input.startTime);
    const end = new Date(input.endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()))
      throw new BadRequestError("startTime/endTime must be valid ISO-8601 dates");
    if (end <= start) throw new BadRequestError("endTime must be after startTime");

    this.getPatient(clinicId, input.patientId);
    const provider = this.db.providers.find((p) => p.clinicId === clinicId && p.id === input.providerId);
    if (!provider) throw new NotFoundError("Provider not found in this clinic");

    const clash = this.db.appointments.some(
      (a) =>
        a.clinicId === clinicId &&
        a.providerId === input.providerId &&
        a.status !== "CANCELLED" &&
        a.startTime < input.endTime &&
        input.startTime < a.endTime,
    );
    if (clash)
      throw new ConflictError("This provider already has an appointment overlapping that time slot");

    const now = new Date().toISOString();
    const appointment: Appointment = {
      id: this.nextId("apt"),
      clinicId,
      patientId: input.patientId,
      providerId: input.providerId,
      startTime: input.startTime,
      endTime: input.endTime,
      status: "SCHEDULED",
      type: input.type ?? "CONSULTATION",
      notes: input.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    this.db.appointments.push(appointment);
    this.recordAudit(clinicId, actor, "APPOINTMENT_CREATE", "appointment", appointment.id, `นัดหมายใหม่ ${appointment.startTime.slice(0, 16).replace("T", " ")} UTC`);
    return this.toAppointmentDetail(clinicId, appointment);
  }

  updateAppointmentStatus(
    clinicId: string,
    id: string,
    status: AppointmentStatus,
    actor: Actor,
  ): AppointmentDetail {
    const appt = this.db.appointments.find((a) => a.clinicId === clinicId && a.id === id);
    if (!appt) throw new NotFoundError("Appointment not found in this clinic");
    appt.status = status;
    appt.updatedAt = new Date().toISOString();
    this.recordAudit(clinicId, actor, "APPOINTMENT_STATUS_UPDATE", "appointment", appt.id, `เปลี่ยนสถานะนัดหมายเป็น ${status}`);
    return this.toAppointmentDetail(clinicId, appt);
  }

  // -- Encounters ----------------------------------------------------------------

  listEncounters(clinicId: string, patientId?: string): EncounterDetail[] {
    return this.db.encounters
      .filter((e) => e.clinicId === clinicId)
      .filter((e) => (patientId ? e.patientId === patientId : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((e) => this.toEncounterDetail(clinicId, e));
  }

  getEncounter(clinicId: string, id: string): EncounterDetail {
    const enc = this.db.encounters.find((e) => e.clinicId === clinicId && e.id === id);
    if (!enc) throw new NotFoundError("Encounter not found in this clinic");
    return this.toEncounterDetail(clinicId, enc);
  }

  createEncounter(clinicId: string, input: CreateEncounterInput, actor: Actor): EncounterDetail {
    if (!input.patientId || !input.providerId) throw new BadRequestError("patientId and providerId are required");
    if (!input.chiefComplaint?.trim()) throw new BadRequestError("chiefComplaint is required");
    if (!input.diagnosisCode?.trim()) throw new BadRequestError("diagnosisCode (ICD-10) is required");
    if (!input.treatment?.trim()) throw new BadRequestError("treatment is required");
    this.getPatient(clinicId, input.patientId);
    const provider = this.db.providers.find((p) => p.clinicId === clinicId && p.id === input.providerId);
    if (!provider) throw new NotFoundError("Provider not found in this clinic");

    const encounter: Encounter = {
      id: this.nextId("enc"),
      clinicId,
      patientId: input.patientId,
      providerId: input.providerId,
      appointmentId: input.appointmentId,
      chiefComplaint: input.chiefComplaint.trim(),
      diagnosisCode: input.diagnosisCode.trim().toUpperCase(),
      diagnosisText: input.diagnosisText?.trim() ?? "",
      vitals: input.vitals,
      treatment: input.treatment.trim(),
      prescriptions: input.prescriptions ?? [],
      followUpAt: input.followUpAt,
      createdAt: new Date().toISOString(),
    };
    this.db.encounters.push(encounter);
    if (encounter.appointmentId) {
      const appt = this.db.appointments.find((a) => a.id === encounter.appointmentId && a.clinicId === clinicId);
      if (appt) {
        appt.status = "COMPLETED";
        appt.updatedAt = new Date().toISOString();
      }
    }
    this.recordAudit(clinicId, actor, "ENCOUNTER_CREATE", "encounter", encounter.id, `บันทึกการรักษา ${encounter.diagnosisCode} (${encounter.chiefComplaint})`);
    return this.toEncounterDetail(clinicId, encounter);
  }

  // -- Invoices --------------------------------------------------------------------

  listInvoices(clinicId: string, filters: { status?: Invoice["status"]; patientId?: string } = {}): InvoiceDetail[] {
    return this.db.invoices
      .filter((i) => i.clinicId === clinicId)
      .filter((i) => (filters.status ? i.status === filters.status : true))
      .filter((i) => (filters.patientId ? i.patientId === filters.patientId : true))
      .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
      .map((i) => this.toInvoiceDetail(clinicId, i));
  }

  getInvoice(clinicId: string, id: string): InvoiceDetail {
    const inv = this.db.invoices.find((i) => i.clinicId === clinicId && i.id === id);
    if (!inv) throw new NotFoundError("Invoice not found in this clinic");
    return this.toInvoiceDetail(clinicId, inv);
  }

  createInvoice(clinicId: string, input: CreateInvoiceInput, actor: Actor): InvoiceDetail {
    if (!input.patientId) throw new BadRequestError("patientId is required");
    if (!Array.isArray(input.items) || input.items.length === 0)
      throw new BadRequestError("At least one invoice item is required");
    for (const item of input.items) {
      if (!item.description?.trim()) throw new BadRequestError("Invoice items need a description");
      if (!Number.isFinite(item.quantity) || item.quantity <= 0)
        throw new BadRequestError("Invoice item quantity must be positive");
      if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0)
        throw new BadRequestError("Invoice item unitPrice must be >= 0");
    }
    this.getPatient(clinicId, input.patientId);

    const items = input.items.map((i) => ({ ...i, description: i.description.trim() }));
    const discount = input.discount ?? 0;
    if (discount < 0 || discount > items.reduce((s, i) => s + i.quantity * i.unitPrice, 0))
      throw new BadRequestError("discount must be between 0 and the items subtotal");
    const { subtotal, vatAmount, total } = computeTotals(items, discount);

    const now = new Date();
    const seq = (this.db.counters[clinicId] = (this.db.counters[clinicId] ?? 0) + 1);
    const ym = now.toISOString().slice(0, 7).replace("-", "");
    const dueInDays = input.dueInDays ?? 14;
    const invoice: Invoice = {
      id: this.nextId("inv"),
      clinicId,
      number: `INV-${ym}-${String(seq).padStart(3, "0")}`,
      patientId: input.patientId,
      encounterId: input.encounterId,
      items,
      subtotal,
      discount,
      vatRate: THAI_VAT_RATE,
      vatAmount,
      total,
      status: "ISSUED",
      issuedAt: now.toISOString(),
      dueAt: new Date(now.getTime() + dueInDays * 86_400_000).toISOString(),
    };
    this.db.invoices.push(invoice);
    this.recordAudit(clinicId, actor, "INVOICE_CREATE", "invoice", invoice.id, `ออกใบแจ้งหนี้ ${invoice.number} ยอดรวม ${total.toFixed(2)} บาท`);
    return this.toInvoiceDetail(clinicId, invoice);
  }

  markInvoicePaid(clinicId: string, id: string, input: PayInvoiceInput, actor: Actor): InvoiceDetail {
    const inv = this.db.invoices.find((i) => i.clinicId === clinicId && i.id === id);
    if (!inv) throw new NotFoundError("Invoice not found in this clinic");
    if (inv.status === "PAID") throw new ConflictError("Invoice is already paid");
    if (inv.status === "VOID") throw new ConflictError("Invoice is void and cannot be paid");
    if (!input.paymentMethod) throw new BadRequestError("paymentMethod is required");
    inv.status = "PAID";
    inv.paymentMethod = input.paymentMethod;
    inv.paidAt = new Date().toISOString();
    this.recordAudit(clinicId, actor, "INVOICE_MARK_PAID", "invoice", inv.id, `รับชำระ ${inv.number} ผ่าน ${input.paymentMethod}`);
    return this.toInvoiceDetail(clinicId, inv);
  }

  voidInvoice(clinicId: string, id: string, actor: Actor): InvoiceDetail {
    const inv = this.db.invoices.find((i) => i.clinicId === clinicId && i.id === id);
    if (!inv) throw new NotFoundError("Invoice not found in this clinic");
    if (inv.status === "PAID") throw new ConflictError("Paid invoices cannot be voided");
    inv.status = "VOID";
    this.recordAudit(clinicId, actor, "INVOICE_VOID", "invoice", inv.id, `ยกเลิกใบแจ้งหนี้ ${inv.number}`);
    return this.toInvoiceDetail(clinicId, inv);
  }

  // -- Inventory ---------------------------------------------------------------------

  listInventory(clinicId: string, category?: InventoryCategory): InventoryItem[] {
    return this.db.inventory
      .filter((i) => i.clinicId === clinicId)
      .filter((i) => (category ? i.category === category : true))
      .sort((a, b) => a.name.localeCompare(b.name, "th"));
  }

  adjustInventory(clinicId: string, id: string, input: AdjustInventoryInput, actor: Actor): InventoryItem {
    const item = this.db.inventory.find((i) => i.clinicId === clinicId && i.id === id);
    if (!item) throw new NotFoundError("Inventory item not found in this clinic");
    if (!Number.isFinite(input.quantity) || input.quantity < 0)
      throw new BadRequestError("quantity must be a non-negative number");
    item.quantity = input.quantity;
    item.updatedAt = new Date().toISOString();
    this.recordAudit(
      clinicId,
      actor,
      "INVENTORY_ADJUST",
      "inventory",
      item.id,
      `ปรับคลัง ${item.name} → ${item.quantity} ${item.unit}${input.reason ? ` (${input.reason})` : ""}`,
    );
    return item;
  }

  // -- Dashboard stats ------------------------------------------------------------------

  getDashboardStats(clinicId: string, now = new Date()): DashboardStats {
    const today = todayIsoDate(now);
    const month = today.slice(0, 7);

    const appts = this.db.appointments.filter((a) => a.clinicId === clinicId);
    const todays = appts.filter((a) => a.startTime.slice(0, 10) === today);
    const statusOrder: AppointmentStatus[] = [
      "SCHEDULED", "CONFIRMED", "ARRIVED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW",
    ];
    const todayByStatus = statusOrder
      .map((status) => ({ status, count: todays.filter((a) => a.status === status).length }))
      .filter((s) => s.count > 0);

    const patients = this.db.patients.filter((p) => p.clinicId === clinicId && !p.archived);
    const invoices = this.db.invoices.filter((i) => i.clinicId === clinicId);
    const paid = invoices.filter((i) => i.status === "PAID" && i.paidAt);

    const revenueThisMonth = paid
      .filter((i) => i.paidAt!.slice(0, 7) === month)
      .reduce((sum, i) => sum + i.total, 0);

    const outstandingAmount = invoices
      .filter((i) => i.status === "ISSUED" || i.status === "PARTIALLY_PAID" || i.status === "OVERDUE")
      .reduce((sum, i) => sum + i.total, 0);

    const overdueCount = invoices.filter((i) => i.status === "OVERDUE").length;

    const revenueByDay = Array.from({ length: 14 }, (_, idx) => {
      const dayOffset = idx - 13;
      const date = todayIsoDate(new Date(now.getTime() + dayOffset * 86_400_000));
      const amount = paid
        .filter((i) => i.paidAt!.slice(0, 10) === date)
        .reduce((sum, i) => sum + i.total, 0);
      return { date, amount: Math.round(amount * 100) / 100 };
    });

    const appointmentMix = countBy(appts.map((a) => a.status))
      .sort((a, b) => b.count - a.count)
      .map(({ value, count }) => ({ status: value, count }));

    const diagnosisMap = new Map<string, { code: string; text: string; count: number }>();
    for (const e of this.db.encounters.filter((x) => x.clinicId === clinicId)) {
      const key = e.diagnosisCode;
      const existing = diagnosisMap.get(key);
      if (existing) existing.count += 1;
      else diagnosisMap.set(key, { code: e.diagnosisCode, text: e.diagnosisText, count: 1 });
    }
    const topDiagnoses = [...diagnosisMap.values()].sort((a, b) => b.count - a.count).slice(0, 5);

    const lowStock = this.db.inventory
      .filter((i) => i.clinicId === clinicId && i.quantity <= i.reorderLevel)
      .map(({ id, name, quantity, reorderLevel, unit }) => ({ id, name, quantity, reorderLevel, unit }));

    return {
      todayAppointments: todays.length,
      todayByStatus,
      activePatients: patients.length,
      newPatientsThisMonth: patients.filter((p) => p.createdAt.slice(0, 7) === month).length,
      revenueThisMonth: Math.round(revenueThisMonth * 100) / 100,
      outstandingAmount: Math.round(outstandingAmount * 100) / 100,
      overdueCount,
      revenueByDay,
      appointmentMix,
      topDiagnoses,
      lowStock,
    };
  }

  // -- Internals -----------------------------------------------------------------------

  private nextId(prefix: string): string {
    const key = `id:${prefix}`;
    this.db.counters[key] = (this.db.counters[key] ?? 0) + 1;
    return `${prefix}_${String(this.db.counters[key]).padStart(4, "0")}`;
  }

  private toAppointmentDetail(clinicId: string, a: Appointment): AppointmentDetail {
    const patient = this.db.patients.find((p) => p.clinicId === clinicId && p.id === a.patientId);
    const provider = this.db.providers.find((p) => p.id === a.providerId);
    return {
      ...a,
      patientName: patient?.thaiName ?? "Unknown",
      patientHn: patient?.hn ?? "—",
      providerName: provider?.name ?? "Unknown",
    };
  }

  private toEncounterDetail(clinicId: string, e: Encounter): EncounterDetail {
    const patient = this.db.patients.find((p) => p.clinicId === clinicId && p.id === e.patientId);
    const provider = this.db.providers.find((p) => p.id === e.providerId);
    return {
      ...e,
      patientName: patient?.thaiName ?? "Unknown",
      patientHn: patient?.hn ?? "—",
      providerName: provider?.name ?? "Unknown",
    };
  }

  private toInvoiceDetail(clinicId: string, i: Invoice): InvoiceDetail {
    const patient = this.db.patients.find((p) => p.clinicId === clinicId && p.id === i.patientId);
    return { ...i, patientName: patient?.thaiName ?? "Unknown", patientHn: patient?.hn ?? "—" };
  }
}

// ---------------------------------------------------------------------------
// Singleton on globalThis (survives dev HMR)
// ---------------------------------------------------------------------------

const globalStore = globalThis as typeof globalThis & { __clinicflowDb?: Db };

export const store = new ClinicStore(globalStore.__clinicflowDb ?? seedDb());
globalStore.__clinicflowDb = (store as unknown as { db: Db }).db;
