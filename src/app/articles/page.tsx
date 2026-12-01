import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;

export default async function ArticlesPage() {
  const articles = await prisma.article
    .findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
    })
    .catch(() => []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl md:text-3xl font-extrabold">บทความ IT & คู่มือเลือกซื้อคอมพิวเตอร์</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {articles.map((art) => (
          <Link
            key={art.id}
            href={`/articles/${art.slug}`}
            className="surface-card rounded-2xl p-6 hover:border-blue-500 transition space-y-2"
          >
            <span className="text-xs font-semibold text-cyan-500">{art.category}</span>
            <h2 className="text-lg font-bold">{art.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{art.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
