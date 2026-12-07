"use client";

import React from "react";
import { usePathname } from "next/navigation";
import BlogPostDetailClient from "@/components/reusables/blog/BlogPostDetailClient";

export default function BlogFallbackViewPage() {
  const pathname = usePathname() || "";
  const slug = pathname.replace(/^\/blog\/?/, "").split("/")[0] || "";

  return (
    <main className="min-h-screen bg-slate-50/50">
      <BlogPostDetailClient
        initialPost={null}
        initialAllPosts={[]}
        slug={decodeURIComponent(slug)}
      />
    </main>
  );
}
