"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const NAV_ITEMS: Array<{ href: string; label: string; exact?: boolean }> = [
  { href: "/dashboard", label: "ภาพรวม", exact: true },
  { href: "/dashboard/appointments", label: "นัดหมาย" },
  { href: "/dashboard/patients", label: "ผู้ป่วย" },
  { href: "/dashboard/encounters", label: "การรักษา (EMR)" },
  { href: "/dashboard/billing", label: "ใบแจ้งหนี้" },
  { href: "/dashboard/inventory", label: "คลังยา/เวชภัณฑ์" },
  { href: "/dashboard/settings", label: "ตั้งค่าคลินิก" },
];

/**
 * Dashboard sidebar. Horizontal scroll bar on mobile, vertical rail on lg+.
 * Client component because active-link highlighting needs usePathname().
 */
export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="เมนูแดชบอร์ด"
      className="flex gap-1 overflow-x-auto border-b border-gray-200 bg-white px-4 py-2 lg:w-60 lg:shrink-0 lg:flex-col lg:overflow-visible lg:border-r lg:border-b-0 lg:px-3 lg:py-6"
    >
      {NAV_ITEMS.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
              active
                ? "bg-primary-50 text-primary-700"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
