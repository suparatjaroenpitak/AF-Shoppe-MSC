import React from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Link2,
  Upload,
  RefreshCw,
  BarChart3,
  ShieldCheck,
} from "lucide-react";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/import", label: "Import & Bulk CSV/Excel", icon: Upload },
  { href: "/admin/affiliate-links", label: "Affiliate Link Generator", icon: Link2 },
  { href: "/admin/sync", label: "Shopee API & Sync Jobs", icon: RefreshCw },
  { href: "/admin/analytics", label: "Analytics & Commissions", icon: BarChart3 },
  { href: "/products", label: "View Storefront", icon: Package },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3">
          <div className="surface-card rounded-2xl p-4 space-y-4 sticky top-24">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <ShieldCheck className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm font-bold">MSC Admin Console</p>
                <p className="text-[11px] text-slate-500">Shopee Affiliate Operations</p>
              </div>
            </div>
            <nav className="flex flex-col gap-1">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold hover:bg-blue-600/10 hover:text-blue-500 transition"
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>
        <div className="lg:col-span-9 space-y-6">{children}</div>
      </div>
    </div>
  );
}
