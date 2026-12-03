"use client";

import { useState } from "react";
import { ArticleEditor, emptyArticle } from "@/components/article-editor";

export default function NewArticlePage() {
  const [initial] = useState(emptyArticle);
  return <ArticleEditor initial={initial} isNew />;
}
