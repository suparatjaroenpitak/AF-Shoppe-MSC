import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await prisma.article
    .findUnique({ where: { slug } })
    .catch(() => null);

  if (!article) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <span className="text-xs font-bold uppercase tracking-wider text-cyan-500">
        {article.category}
      </span>
      <h1 className="text-3xl font-extrabold leading-tight">{article.title}</h1>
      {article.excerpt && (
        <p className="text-base text-slate-500 dark:text-slate-400">{article.excerpt}</p>
      )}
      <div className="surface-card rounded-2xl p-6 whitespace-pre-wrap text-sm leading-relaxed">
        {article.content}
      </div>
    </article>
  );
}
