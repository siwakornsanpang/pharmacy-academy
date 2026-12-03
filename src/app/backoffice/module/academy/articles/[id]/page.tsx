"use client";

import { useParams } from "next/navigation";
import { ArticleEditor } from "@/components/article-editor";
import { Page, PageHeader } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function EditArticlePage() {
  const { id } = useParams<{ id: string }>();
  const [articles] = useStore("articles");
  const a = articles.find((x) => x.id === id);
  if (!a) return <Page><PageHeader title="ไม่พบบทความ" crumbs={[{ label: "บทความ", href: "/backoffice/module/academy/articles" }]} /></Page>;
  return <ArticleEditor key={a.id} initial={a} isNew={false} />;
}
