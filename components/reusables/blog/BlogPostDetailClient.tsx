"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { BlogPost } from "@/types";
import { subscribeToBlogPosts } from "@/lib/firebase/firestore";
import { getBlogPosts as getClientBlogPosts } from "@/lib/firebase/storefront";
import ContentViewer from "@/components/ContentViwer";
import {
  ArrowLeft,
  Calendar,
  User,
  Tag,
  Clock,
  BookOpen,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ListChecks,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface BlogPostDetailClientProps {
  initialPost: BlogPost | null;
  initialAllPosts: BlogPost[];
  slug: string;
}

const DEFAULT_BLOG_IMAGES = [
  "/images/ceramic-flooring.jpg",
  "/images/epoxy-resin.jpg",
  "/images/why-osvid.webp",
  "/images/about-page.jpg",
];

interface ParsedSection {
  id: string;
  heading?: string;
  paragraphs: string[];
  bullets: string[];
  isCallout?: boolean;
}

function parsePlainBlogContent(raw: string): ParsedSection[] {
  const normalized = (raw || "").replace(/—/g, " - ").trim();
  if (!normalized) return [];

  const blocks = normalized.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const sections: ParsedSection[] = [];
  let current: ParsedSection = { id: "section-intro", paragraphs: [], bullets: [] };

  blocks.forEach((block, idx) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    const firstLine = lines[0];
    const isNumberedHeading = /^\d+\.\s+/.test(firstLine) && firstLine.length < 110;
    const isMarkdownHeading = /^#{1,3}\s+/.test(firstLine);
    const isCalloutHeading = /^(conclusion|summary|application recommendations|key takeaways)\s*:/i.test(firstLine);

    if (isNumberedHeading || isMarkdownHeading || isCalloutHeading) {
      if (current.heading || current.paragraphs.length > 0 || current.bullets.length > 0) {
        sections.push(current);
      }
      const cleanHeading = firstLine.replace(/^#{1,3}\s+/, "").replace(/:$/, "");
      current = {
        id: `section-${idx}-${cleanHeading.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32)}`,
        heading: cleanHeading,
        paragraphs: [],
        bullets: [],
        isCallout: isCalloutHeading,
      };
      lines.slice(1).forEach((line) => {
        if (/^[-•*]\s+/.test(line)) {
          current.bullets.push(line.replace(/^[-•*]\s+/, ""));
        } else {
          current.paragraphs.push(line);
        }
      });
    } else {
      lines.forEach((line) => {
        if (/^[-•*]\s+/.test(line)) {
          current.bullets.push(line.replace(/^[-•*]\s+/, ""));
        } else {
          current.paragraphs.push(line);
        }
      });
    }
  });

  if (current.heading || current.paragraphs.length > 0 || current.bullets.length > 0) {
    sections.push(current);
  }

  return sections;
}

export default function BlogPostDetailClient({
  initialPost,
  initialAllPosts,
  slug,
}: BlogPostDetailClientProps) {
  const [post, setPost] = useState<BlogPost | null>(initialPost);
  const [allPosts, setAllPosts] = useState<BlogPost[]>(initialAllPosts);
  const [loading, setLoading] = useState<boolean>(!initialPost);

  useEffect(() => {
    let active = true;

    if (!initialPost) {
      getClientBlogPosts()
        .then((res) => {
          if (!active) return;
          if (res.success && Array.isArray(res.data)) {
            setAllPosts(res.data);
            const matched = res.data.find((p) => p.slug === slug || p.id === slug) || null;
            setPost(matched);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    const unsubscribe = subscribeToBlogPosts((realtimeList) => {
      if (!active) return;
      const now = new Date();
      const live = realtimeList.filter((p) => {
        if (p.isActive === false || p.published === false || p.isPublished === false) return false;
        if (p.scheduledPublishDate && new Date(p.scheduledPublishDate) > now) return false;
        return true;
      });
      if (live.length > 0) {
        setAllPosts(live);
      }

      const current = realtimeList.find(
        (p) => p.slug === slug || p.id === slug || (initialPost?.id && p.id === initialPost.id)
      );
      if (current) {
        setPost(current);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [slug, initialPost?.id, initialPost]);

  const galleryImages = useMemo(() => {
    if (!post) return [];
    const imgs: string[] = [];
    if (Array.isArray(post.galleryImages)) {
      post.galleryImages.forEach((u) => {
        if (u && !imgs.includes(u)) imgs.push(u);
      });
    }
    DEFAULT_BLOG_IMAGES.forEach((fallback) => {
      if (imgs.length < 2 && fallback !== post.featuredImage && !imgs.includes(fallback)) {
        imgs.push(fallback);
      }
    });
    return imgs.slice(0, 2);
  }, [post]);

  if (loading) {
    return (
      <section className="min-h-[70vh] flex flex-col items-center justify-center p-8 text-center">
        <Loader2 className="w-10 h-10 text-osvid-orange animate-spin mb-4" />
        <h2 className="text-lg font-bold text-slate-900">Loading Technical Article...</h2>
        <p className="text-xs text-slate-500 mt-1">Fetching full article from database</p>
      </section>
    );
  }

  if (!post) {
    return (
      <section className="min-h-[70vh] flex items-center justify-center py-20 px-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h1 className="text-xl font-black text-slate-900 mb-2">Article Not Found</h1>
          <p className="text-xs text-slate-600 mb-6">
            The blog post you requested does not exist or may have been updated.
          </p>
          <Link href="/blog">
            <Button className="bg-osvid-orange hover:bg-orange-600 text-white rounded-xl text-xs font-semibold gap-2">
              <ArrowLeft size={16} />
              Return to Blog Index
            </Button>
          </Link>
        </div>
      </section>
    );
  }

  const recentPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 5);

  let contentNodes: any[] = [];
  if (post.content) {
    if (typeof post.content === "string") {
      try {
        const parsed = JSON.parse(post.content);
        if (parsed && (Array.isArray(parsed.nodes) || Array.isArray(parsed))) {
          contentNodes = parsed.nodes || parsed;
        }
      } catch {
        contentNodes = [];
      }
    } else if (typeof post.content === "object" && Array.isArray((post.content as any).nodes)) {
      contentNodes = (post.content as any).nodes;
    }
  }

  const rawTextContent = typeof post.content === "string" ? post.content : post.excerpt || "";
  const isHtmlContent = /<[a-z][\s\S]*>/i.test(rawTextContent);
  const parsedSections = !contentNodes.length && !isHtmlContent ? parsePlainBlogContent(rawTextContent) : [];
  const tocSections = parsedSections.filter((s) => Boolean(s.heading));
  const wordCount = rawTextContent.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  const computedReadTime = post.readTime || Math.max(3, Math.ceil(wordCount / 180));

  return (
    <>
      {/* Top Breadcrumb Strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/" className="hover:text-osvid-orange font-medium">
              Home
            </Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-osvid-orange font-medium">
              Blog
            </Link>
            <span>/</span>
            <span className="font-bold text-slate-900 truncate max-w-[240px] sm:max-w-md">
              {post.title}
            </span>
          </div>

          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 font-bold text-osvid-orange hover:text-orange-700 shrink-0"
          >
            <ArrowLeft size={14} />
            <span>All Articles</span>
          </Link>
        </div>
      </div>

      {/* Hero Banner */}
      <section
        className="relative bg-cover bg-center py-20 md:py-28"
        style={{
          backgroundImage: `url(${post.featuredImage || "/images/placeholder.webp"})`,
          backgroundColor: "#0f172a",
        }}
      >
        <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center text-white">
          <div className="max-w-3xl mx-auto">
            {post.category && (
              <span className="inline-block px-3.5 py-1 rounded-full bg-osvid-lime font-bold text-xs uppercase tracking-wider mb-3">
                {post.category}
              </span>
            )}
            <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight mb-4">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="text-sm md:text-base text-slate-200 leading-relaxed max-w-2xl mx-auto">
                {post.excerpt}
              </p>
            )}

            <div className="text-xs text-slate-300 mt-6 flex justify-center items-center flex-wrap gap-4 font-medium">
              <span className="flex items-center gap-1.5">
                <User size={14} className="text-orange-400" />
                {post.author?.name || "OSVID Technical Team"}
                {post.author?.role ? ` (${post.author.role})` : ""}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Calendar size={14} className="text-orange-400" />
                {post.publishDate
                  ? new Date(post.publishDate).toLocaleDateString("en-NG", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "Published"}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Clock size={14} className="text-orange-400" />
                {computedReadTime} min read
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-10">
          <article className="w-full lg:w-2/3 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-8">
            {/* Featured Image Showcase inside article */}
            {post.featuredImage && (
              <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <Image
                  src={post.featuredImage}
                  alt={post.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  priority
                  className="object-cover"
                />
              </div>
            )}

            {/* Quick Summary / Breakdown Box */}
            {tocSections.length > 0 && (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-900">
                  <ListChecks size={16} className="text-osvid-orange" />
                  <span>In This Technical Guide</span>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {tocSections.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className="flex items-center gap-2 text-slate-700 hover:text-osvid-orange font-semibold transition-colors"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-osvid-lime shrink-0" />
                        <span className="line-clamp-1">{sec.heading}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Body Content */}
            {contentNodes.length > 0 ? (
              <div className="prose prose-slate max-w-none text-slate-700 leading-relaxed text-sm sm:text-base">
                <ContentViewer nodes={contentNodes} />
              </div>
            ) : isHtmlContent ? (
              <div
                className="prose prose-slate max-w-none text-slate-700 leading-relaxed text-sm sm:text-base"
                dangerouslySetInnerHTML={{ __html: rawTextContent.replace(/—/g, " - ") }}
              />
            ) : (
              <div className="space-y-8">
                {parsedSections.map((section, idx) => (
                  <React.Fragment key={section.id}>
                    <div
                      id={section.id}
                      className={
                        section.isCallout
                          ? "p-6 rounded-2xl bg-orange-50/80 border border-orange-200/90 space-y-3"
                          : "space-y-4"
                      }
                    >
                      {section.heading && (
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                          {section.heading}
                        </h2>
                      )}

                      {section.paragraphs.map((p, pIdx) => (
                        <p
                          key={pIdx}
                          className="text-sm sm:text-base text-slate-700 leading-relaxed"
                        >
                          {p}
                        </p>
                      ))}

                      {section.bullets.length > 0 && (
                        <ul className="space-y-2.5 pt-1">
                          {section.bullets.map((b, bIdx) => (
                            <li
                              key={bIdx}
                              className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700 bg-slate-50/80 p-3 rounded-xl border border-slate-200/60"
                            >
                              <CheckCircle2
                                size={17}
                                className="text-osvid-lime mt-0.5 shrink-0"
                              />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Interleave visual showcase image after section 1 */}
                    {idx === 1 && galleryImages.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
                        {galleryImages.map((imgUrl, gIdx) => (
                          <div
                            key={`${imgUrl}-${gIdx}`}
                            className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
                          >
                            <Image
                              src={imgUrl}
                              alt={`${post.title} visual illustration ${gIdx + 1}`}
                              fill
                              sizes="(max-width: 640px) 100vw, 33vw"
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="pt-6 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                <Tag size={14} className="text-osvid-orange" />
                {post.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </article>

          {/* Sidebar */}
          <aside className="w-full lg:w-1/3 space-y-6">
            {/* Author Card */}
            <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-orange-50 text-osvid-orange flex items-center justify-center font-black">
                  <BookOpen size={20} />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                    Written By
                  </p>
                  <p className="text-sm font-extrabold text-slate-900">
                    {post.author?.name || "OSVID Technical Team"}
                  </p>
                  {post.author?.role && (
                    <p className="text-xs text-slate-500">{post.author.role}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Related Articles */}
            <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-osvid-orange">
                Related Technical Articles
              </h3>
              {recentPosts.length > 0 ? (
                <ul className="divide-y divide-slate-100 text-xs">
                  {recentPosts.map((rp) => (
                    <li key={rp.slug || rp.id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        href={`/blog/${rp.slug}`}
                        className="group block space-y-1"
                      >
                        <h4 className="font-bold text-slate-800 group-hover:text-osvid-orange transition-colors line-clamp-2 leading-snug">
                          {rp.title}
                        </h4>
                        <span className="text-[11px] text-slate-400 block">
                          {rp.category || "Article"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">More articles coming soon.</p>
              )}
            </div>

            {/* Need Products CTA */}
            <div className="p-6 bg-slate-900 text-white rounded-3xl border border-slate-800 shadow-md space-y-3">
              <h3 className="text-base font-extrabold">
                Looking for Verified Industrial Supplies?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Explore our full catalog of industrial coatings, adhesives, sealants, and utility solutions.
              </p>
              <Link href="/shop" className="block pt-1">
                <Button className="w-full h-10 bg-osvid-orange hover:bg-orange-600 text-white font-bold rounded-xl text-xs cursor-pointer">
                  Browse Industrial Store
                </Button>
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
