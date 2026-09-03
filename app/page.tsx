import Link from "next/link";
import { SectionHeading } from "./components/ui";
import { CLERK_CLIENT_ENABLED } from "@/lib/clerk";

const FEATURES = [
  {
    icon: "🗓️",
    title: "จัดการนัดหมาย",
    description:
      "ตารางนัดแพทย์แบบเรียลไทม์ ตรวจจับการนัดทับซ้อนอัตโนมัติ พร้อมสถานะครบทุกขั้นตอนตั้งแต่นัดหมายจนเสร็จสิ้น",
  },
  {
    icon: "👤",
    title: "ทะเบียนผู้ป่วย + EMR",
    description:
      "ประวัติผู้ป่วย ประวัติการแพ้ยา โรคเรื้อรัง และบันทึกการรักษาตามรหัส ICD-10 พร้อมใบสั่งยาและนัดติดตาม",
  },
  {
    icon: "🧾",
    title: "ใบแจ้งหนี้ภาษีไทย",
    description:
      "ออกใบแจ้งหนี้อัตโนมัติ เลขที่ต่อเนื่องต่อคลินิก คำนวณ VAT 7% รับชำระผ่าน PromptPay QR บัตรเครดิต เงินสด และประกัน",
  },
  {
    icon: "📦",
    title: "คลังยาและเวชภัณฑ์",
    description:
      "ติดตามสต็อกยา เวชภัณฑ์ และอุปกรณ์ พร้อมแจ้งเตือนสินค้าใกล้หมดและบันทึกทุกการเบิก-เติม",
  },
  {
    icon: "📊",
    title: "แดชบอร์ดวิเคราะห์",
    description:
      "ภาพรวมรายได้ นัดหมายวันนี้ อัตราการมาตามนัด และการวินิจฉัยยอดนิยม ในหน้าเดียว",
  },
  {
    icon: "🔒",
    title: "ปฏิบัติตาม PDPA",
    description:
      "บันทึกความยินยอมการใช้ข้อมูล ปกปิดเลขบัตรประชาชนอัตโนมัติ และเก็บ audit trail ทุกการแก้ไขข้อมูล",
  },
] as const;

const PLANS = [
  {
    name: "Starter",
    price: "฿0",
    period: "/เดือน",
    tagline: "สำหรับคลินิกที่เพิ่งเริ่มต้น",
    features: [
      "ผู้ป่วยสูงสุด 500 ราย",
      "ผู้ใช้ 2 บัญชี",
      "นัดหมาย + EMR พื้นฐาน",
      "ใบแจ้งหนี้ VAT 7%",
    ],
    highlighted: false,
  },
  {
    name: "Pro",
    price: "฿1,490",
    period: "/เดือน",
    tagline: "สำหรับคลินิกที่กำลังเติบโต",
    features: [
      "ผู้ป่วยไม่จำกัด",
      "ผู้ใช้ 15 บัญชี",
      "คลังยา + แดชบอร์ดวิเคราะห์",
      "PromptPay QR + ประกัน",
      "สนับสนุนผ่านทีมงาน",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "ติดต่อเรา",
    period: "",
    tagline: "สำหรับเครือข่ายคลินิก",
    features: [
      "หลายสาขาในระบบเดียว",
      "SSO + สิทธิ์ใช้งานแบบละเอียด",
      "SLA 99.9% + ข้อมูลแยกต่อสาขา",
      "Onboarding เฉพาะทาง",
    ],
    highlighted: false,
  },
] as const;

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      {/* -- Header ---------------------------------------------------------- */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="flex size-9 items-center justify-center rounded-xl bg-primary-600 text-sm font-bold text-white"
            >
              CF
            </span>
            <div className="leading-tight">
              <p className="text-base font-bold text-gray-900">ClinicFlow</p>
              <p className="text-xs text-gray-500">ระบบบริหารคลินิกครบวงจร</p>
            </div>
          </div>
          <nav className="hidden items-center gap-6 text-sm font-medium text-gray-600 md:flex">
            <a href="#features" className="hover:text-gray-900">ฟีเจอร์</a>
            <a href="#why" className="hover:text-gray-900">ทำไม ClinicFlow</a>
            <a href="#pricing" className="hover:text-gray-900">ราคา</a>
          </nav>
          <div className="flex items-center gap-2">
            {CLERK_CLIENT_ENABLED ? (
              <Link
                href="/sign-in"
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                เข้าสู่ระบบ
              </Link>
            ) : null}
            <Link
              href="/dashboard"
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-700"
            >
              ทดลองใช้ฟรี
            </Link>
          </div>
        </div>
      </header>

      {/* -- Hero ------------------------------------------------------------ */}
      <section className="bg-grid relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
              <span aria-hidden>🇹🇭</span> ออกแบบสำหรับคลินิกในประเทศไทย
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
              บริหารคลินิกของคุณ
              <span className="text-primary-600"> ได้ทุกอย่างในที่เดียว</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-600">
              ระบบ SaaS จัดการผู้ป่วย นัดหมาย บันทึกการรักษา ใบแจ้งหนี้ VAT 7%
              และคลังยา — ปลอดภัยตามมาตรฐาน PDPA พร้อมใช้งานได้ทันที
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/dashboard"
                className="rounded-xl bg-primary-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-primary-700"
              >
                เข้าสู่ระบบสาธิต
              </Link>
              <a
                href="#features"
                className="rounded-xl border border-gray-300 bg-white px-6 py-3 text-base font-semibold text-gray-700 hover:bg-gray-50"
              >
                ดูฟีเจอร์ทั้งหมด
              </a>
            </div>
            <dl className="mx-auto mt-12 grid max-w-2xl grid-cols-3 gap-4">
              {[
                ["2", "คลินิกในระบบสาธิต"],
                ["7", "สถานะนัดหมาย"],
                ["7%", "VAT คำนวณอัตโนมัติ"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-xl border border-gray-200 bg-white/80 p-4 backdrop-blur"
                >
                  <dt className="text-2xl font-bold text-gray-900">{value}</dt>
                  <dd className="mt-1 text-xs text-gray-500">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* -- Features -------------------------------------------------------- */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="ฟีเจอร์หลัก"
          title="ครบทุกงานหลังบ้านคลินิก"
          description="ตั้งแต่เคาน์เตอร์ต้อนรับจนถึงงบการเงิน — ลดงานซ้ำซ้อน และวางใจได้เรื่องความปลอดภัยของข้อมูลผู้ป่วย"
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <span className="text-3xl" aria-hidden>
                {f.icon}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* -- Why ------------------------------------------------------------- */}
      <section id="why" className="border-y border-gray-100 bg-gray-50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <SectionHeading
            eyebrow="สถาปัตยกรรม"
            title="ทำไม ClinicFlow จึงต่างจากโปรแกรมสำเร็จรูป"
            description="สร้างบนสถาปัตยกรรม SaaS สมัยใหม่ แยกข้อมูลต่อคลินิก (multi-tenant) พร้อมขยายระบบได้ตามการเติบโต"
          />
          <div className="grid gap-8 lg:grid-cols-2">
            <ul className="space-y-4">
              {[
                ["แยกข้อมูลต่อคลินิก", "ข้อมูลผู้ป่วยของแต่ละคลินิกแยกจากกันสนิท ไม่ปะปนระหว่างผู้เช่า (tenant isolation)"],
                ["Audit trail ครบทุกการแก้ไข", "ทุกการเพิ่ม/แก้ไขข้อมูลผู้ป่วยและการเงินถูกบันทึกผู้ทำและเวลาไว้ตรวจสอบย้อนหลังได้"],
                ["PDPA by design", "เก็บสิทธิ์ความยินยอบ ปกปิดเลขบัตรประชาชนในหน้ารายการ และเก็บข้อมูลน้อยที่จำเป็น"],
                ["พร้อมขยายระบบ", "โครงสร้างโค้ดรองรับการย้ายไป PostgreSQL + Prisma และแยกบริการตามความจำเป็น"],
              ].map(([title, body]) => (
                <li key={title} className="flex gap-3">
                  <span
                    aria-hidden
                    className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700"
                  >
                    ✓
                  </span>
                  <div>
                    <p className="font-semibold text-gray-900">{title}</p>
                    <p className="mt-1 text-sm text-gray-600">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
              <p className="text-sm font-semibold text-gray-500 uppercase">ตัวอย่างหน้าจอ</p>
              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">นัดหมายวันนี้ · 10 รายการ</p>
                  <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-gray-100">
                    <div className="bg-slate-400" style={{ width: "30%" }} />
                    <div className="bg-sky-400" style={{ width: "20%" }} />
                    <div className="bg-emerald-400" style={{ width: "40%" }} />
                    <div className="bg-rose-400" style={{ width: "10%" }} />
                  </div>
                  <p className="mt-2 text-xs text-gray-400">
                    สถานะ: นัดหมาย · ยืนยันแล้ว · เสร็จสิ้น · ไม่มาตามนัด
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">รายได้ 14 วันล่าสุด</p>
                  <div className="mt-3 flex h-16 items-end gap-1">
                    {[35, 50, 42, 65, 58, 80, 72, 90, 64, 78, 85, 95, 70, 88].map(
                      (h, i) => (
                        <div
                          key={i}
                          className="w-full rounded-t bg-primary-500/70"
                          style={{ height: `${h}%` }}
                        />
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* -- Pricing --------------------------------------------------------- */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="แพ็กเกจ"
          title="ราคาที่โปร่งใส ไม่มีค่าธรรมเนียมซ่อน"
          description="เริ่มฟรีแล้วขยับแพ็กเกจเมื่อคลินิกโต — ยกเลิกได้ทุกเมื่อ"
        />
        <div className="grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={
                plan.highlighted
                  ? "relative rounded-2xl border-2 border-primary-500 bg-white p-6 shadow-lg"
                  : "rounded-2xl border border-gray-200 bg-white p-6 shadow-xs"
              }
            >
              {plan.highlighted ? (
                <span className="absolute -top-3 left-6 rounded-full bg-primary-600 px-3 py-1 text-xs font-semibold text-white">
                  ยอดนิยม
                </span>
              ) : null}
              <h3 className="text-lg font-semibold text-gray-900">{plan.name}</h3>
              <p className="mt-1 text-sm text-gray-500">{plan.tagline}</p>
              <p className="mt-4">
                <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                <span className="text-sm text-gray-500">{plan.period}</span>
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-gray-600">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-primary-600" aria-hidden>✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/dashboard"
                className={
                  plan.highlighted
                    ? "mt-6 block rounded-xl bg-primary-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-primary-700"
                    : "mt-6 block rounded-xl border border-gray-300 px-4 py-2.5 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50"
                }
              >
                เริ่มต้นใช้งาน
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* -- Footer ---------------------------------------------------------- */}
      <footer className="border-t border-gray-100 bg-gray-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className="flex size-7 items-center justify-center rounded-lg bg-primary-600 text-xs font-bold text-white"
              >
                CF
              </span>
              <p className="text-sm font-semibold text-gray-900">ClinicFlow</p>
            </div>
            <p className="text-xs text-gray-500">
              © {new Date().getUTCFullYear()} ClinicFlow · ตัวอย่างระบบสาธิตสำหรับการพัฒนา
              · ปฏิบัติตาม PDPA
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
