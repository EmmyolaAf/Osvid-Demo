// app/(live)/blog/[slug]/page.tsx
import { Metadata } from "next";
import { getBlogPostBySlug, getBlogPosts } from "@/lib/server/storefront";
import BlogPostDetailClient from "@/components/reusables/blog/BlogPostDetailClient";
import BlogSection from "@/components/reusables/sections/BlogSection.server";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const res = await getBlogPosts();
  const list = res.success && Array.isArray(res.data) ? res.data : [];
  return list.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getBlogPostBySlug(slug);

  if (!result.success || !result.data) {
    return {
      title: "Technical Article | OSVID LTD Blog",
      description: "Technical industrial insights, materials, and surface engineering guides.",
    };
  }

  const post = result.data;

  return {
    title: `${post.title} | OSVID LTD Blog`,
    description:
      post.excerpt ||
      "Technical industrial insights, application standards, and engineering recommendations.",
    openGraph: {
      title: post.title,
      description: post.excerpt || "",
      images: post.featuredImage ? [{ url: post.featuredImage }] : [],
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const [postResult, allPostsResult] = await Promise.all([
    getBlogPostBySlug(slug),
    getBlogPosts(),
  ]);

  const allPosts = allPostsResult.success ? allPostsResult.data : [];
  const post =
    (postResult.success && postResult.data) ||
    allPosts.find((p) => p.slug === slug || p.id === slug) ||
    null;

  return (
    <main className="min-h-screen bg-slate-50/50">
      <BlogPostDetailClient
        initialPost={post}
        initialAllPosts={allPosts}
        slug={slug}
      />
      <BlogSection />
    </main>
  );
}
