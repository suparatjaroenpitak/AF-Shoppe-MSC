"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Cpu,
  Search,
  GitCompareArrows,
  Heart,
  Wrench,
  Sun,
  Moon,
  ShieldCheck,
  Menu,
  X,
  Globe,
} from "lucide-react";
import { useMscStore } from "@/hooks/use-store";
import { formatThb } from "@/lib/serialize";

interface SuggestionItem {
  id: string;
  slug: string;
  name: string;
  price: number | null;
  categoryName: string;
}

export function Navbar() {
  const router = useRouter();
  const locale = useMscStore((s) => s.locale);
  const setLocale = useMscStore((s) => s.setLocale);
  const theme = useMscStore((s) => s.theme);
  const toggleTheme = useMscStore((s) => s.toggleTheme);
  const compareCount = useMscStore((s) => s.compareIds.length);
  const wishlistCount = useMscStore((s) => s.wishlistIds.length);
  const addRecentSearch = useMscStore((s) => s.addRecentSearch);

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/autocomplete?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as { suggestions?: SuggestionItem[] };
        setSuggestions(data.suggestions ?? []);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    addRecentSearch(cleaned);
    setShowDropdown(false);
    router.push(`/search?q=${encodeURIComponent(cleaned)}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B1120]/90 backdrop-blur-md">
      {/* Top Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-600/30">
            <Cpu className="h-6 w-6" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight">
              MSC <span className="text-blue-600 dark:text-cyan-400">Computer</span>
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Shopee Affiliate IT Store
            </span>
          </div>
        </Link>

        {/* Search Bar */}
        <div ref={searchRef} className="relative flex-1 max-w-2xl hidden md:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              placeholder={
                locale === "th"
                  ? "ค้นหา CPU, การ์ดจอ RTX, โน้ตบุ๊ก Gaming, SSD, Monitor..."
                  : "Search CPU, RTX GPU, Gaming Notebook, SSD, Monitor..."
              }
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/90 py-2.5 pl-10 pr-24 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {locale === "th" ? "ค้นหา" : "Search"}
            </button>
          </form>

          {showDropdown && suggestions.length > 0 && (
            <div className="surface-card absolute left-0 right-0 top-full mt-1.5 overflow-hidden rounded-xl shadow-2xl">
              {suggestions.map((s) => (
                <Link
                  key={s.id}
                  href={`/products/${s.slug}`}
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="text-xs text-slate-500">{s.categoryName}</p>
                  </div>
                  <span className="shrink-0 font-semibold text-blue-600 dark:text-cyan-400">
                    {formatThb(s.price)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/pc-builder"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 px-3 py-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/25"
          >
            <Wrench className="h-4 w-4" />
            <span>{locale === "th" ? "จัดสเปกคอม" : "PC Builder"}</span>
          </Link>

          <Link
            href="/compare"
            title="เปรียบเทียบสินค้า"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <GitCompareArrows className="h-5 w-5" />
            {compareCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-cyan-500 px-1 text-[10px] font-bold text-slate-950">
                {compareCount}
              </span>
            )}
          </Link>

          <Link
            href="/wishlist"
            title="รายการโปรด"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setLocale(locale === "th" ? "en" : "th")}
            title="Switch Language"
            className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Globe className="h-4 w-4" />
            <span>{locale.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/admin"
            title="Admin Dashboard"
            className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ShieldCheck className="h-4 w-4 text-blue-500" />
            <span>Admin</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Category & Quick Links Bar */}
      <nav className="hidden md:block border-t border-slate-200/70 dark:border-slate-800/70 bg-slate-50/70 dark:bg-[#0D1528]/80">
        <div className="mx-auto flex max-w-7xl items-center gap-5 overflow-x-auto px-4 py-2 text-xs font-medium">
          <Link href="/products" className="hover:text-blue-500 whitespace-nowrap">
            {locale === "th" ? "สินค้าทั้งหมด" : "All Products"}
          </Link>
          <Link href="/categories/gaming-notebook" className="hover:text-blue-500 whitespace-nowrap">
            Gaming Notebook
          </Link>
          <Link href="/categories/notebook" className="hover:text-blue-500 whitespace-nowrap">
            Notebook
          </Link>
          <Link href="/categories/gpu" className="hover:text-blue-500 whitespace-nowrap">
            GPU / การ์ดจอ
          </Link>
          <Link href="/categories/cpu" className="hover:text-blue-500 whitespace-nowrap">
            CPU
          </Link>
          <Link href="/categories/monitor" className="hover:text-blue-500 whitespace-nowrap">
            Monitor
          </Link>
          <Link href="/flash-sale" className="text-orange-500 font-semibold whitespace-nowrap">
            Flash Sale
          </Link>
          <Link href="/best-sellers" className="hover:text-blue-500 whitespace-nowrap">
            {locale === "th" ? "สินค้าขายดี" : "Best Sellers"}
          </Link>
          <Link href="/brands" className="hover:text-blue-500 whitespace-nowrap">
            {locale === "th" ? "แบรนด์ทั้งหมด" : "Brands"}
          </Link>
          <Link href="/articles" className="hover:text-blue-500 whitespace-nowrap">
            {locale === "th" ? "บทความ IT" : "IT Articles"}
          </Link>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-white dark:bg-[#0B1120]">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาสินค้า IT..."
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              ค้นหา
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Link href="/products" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">สินค้าทั้งหมด</Link>
            <Link href="/pc-builder" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-cyan-500 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">จัดสเปกคอม</Link>
            <Link href="/compare" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">เปรียบเทียบสินค้า</Link>
            <Link href="/flash-sale" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-orange-500 hover:bg-slate-100 dark:hover:bg-slate-800">Flash Sale</Link>
            <Link href="/articles" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">บทความ IT</Link>
            <Link href="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">Admin Dashboard</Link>
          </div>
        </div>
      )}
    </header>
  );
}
