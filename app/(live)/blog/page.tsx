// app/(live)/blog/page.tsx
import { Metadata } from "next";
import { getBlogPosts } from "@/lib/server/storefront";
import PageHeader from "@/components/reusables/PageHeader";
import BlogIndexClient from "@/components/reusables/blog/BlogIndexClient";

export const metadata: Metadata = {
  title: "Industrial & Technical Blog | OSVID LTD",
  description:
    "Technical guides, engineering best practices, and expert industrial and utility insights from OSVID LTD.",
};

export const revalidate = 300;

export default async function BlogPage() {
  const result = await getBlogPosts();
  const allPosts = result.success ? result.data : [];

  return (
    <main className="min-h-screen bg-slate-50/50">
      <PageHeader
        title="Industrial & Technical Insights"
        description="Learn industry best practices for surface excellence, epoxy application, facility maintenance, and industrial engineering."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
        ]}
      />

      <section className="py-12 md:py-16">
        <BlogIndexClient initialPosts={allPosts} />
      </section>
    </main>
  );
}
