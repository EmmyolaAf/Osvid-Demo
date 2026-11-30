// app/(live)/blog/page.tsx
import { Metadata } from "next";
import { getBlogPosts } from "@/lib/server/storefront";
import PageHeader from "@/components/reusables/PageHeader";
import BlogIndexClient from "@/components/reusables/blog/BlogIndexClient";

export const metadata: Metadata = {
  title: "Chemical Insights & Blog | OSVID CHEMICALS LTD.",
  description:
    "Technical articles, application guides, and expert chemical insights from OSVID CHEMICALS LTD.",
};

export const revalidate = 300;

export default async function BlogPage() {
  const result = await getBlogPosts();
  const allPosts = result.success ? result.data : [];

  return (
    <main className="min-h-screen bg-slate-50/50">
      <PageHeader
        title="Technical Chemical Blog & Insights"
        description="Learn industry best practices for surface excellence, epoxy application, and chemical safety."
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
