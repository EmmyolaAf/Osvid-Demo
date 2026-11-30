// app/(live)/blog/[slug]/page.tsx
import { Metadata } from "next";
import Link from "next/link";
import { getBlogPostBySlug, getBlogPosts } from "@/lib/server/storefront";
import BlogPostDetailClient from "@/components/reusables/blog/BlogPostDetailClient";
import BlogSection from "@/components/reusables/sections/BlogSection.server";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getBlogPostBySlug(slug);

  if (!result.success || !result.data) {
    return {
      title: "Post Not Found | OSVID CHEMICALS LTD. Blog",
      description: "Technical chemical formulations and surface engineering insights.",
    };
  }

  const post = result.data;

  return {
    title: `${post.title} | OSVID CHEMICALS LTD. Blog`,
    description:
      post.excerpt ||
      "Technical chemical insights, application standards, and industry recommendations.",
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

  if (!postResult.success || !postResult.data) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center py-20 px-4">
        <div className="max-w-md w-full bg-slate-50 border border-slate-200 rounded-3xl p-8 text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h1 className="text-xl font-black text-slate-900 mb-2">
            Article Not Found
          </h1>
          <p className="text-xs text-slate-600 mb-6">
            The blog post you requested does not exist or may have been updated.
          </p>
          <Link href="/blog">
            <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold gap-2">
              <ArrowLeft size={16} />
              Return to Blog Index
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  const post = postResult.data;
  const allPosts = allPostsResult.success ? allPostsResult.data : [];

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
