"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { BlogPost } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Calendar,
  Clock,
  User,
  Tag as TagIcon,
  ExternalLink,
  Edit,
  CheckCircle2,
  Clock4,
  AlertTriangle,
  X,
} from "lucide-react";

interface BlogDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  blog: BlogPost | null;
  onEdit: (blog: BlogPost) => void;
}

export default function BlogDetailModal({
  isOpen,
  onClose,
  blog,
  onEdit,
}: BlogDetailModalProps) {
  if (!blog) return null;

  const isScheduled = Boolean(
    blog.scheduledPublishDate && new Date(blog.scheduledPublishDate) > new Date()
  );
  const isLive = blog.isActive !== false && !isScheduled;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[90vw] sm:max-w-[60vw] max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 bg-white border border-slate-200 shadow-2xl">
        <DialogHeader className="space-y-2 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-100 text-orange-900 text-xs font-bold uppercase tracking-wider">
              {blog.category || "General Insights"}
            </span>

            {isScheduled ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                <Clock4 size={12} />
                Scheduled for {new Date(blog.scheduledPublishDate!).toLocaleDateString()}
              </span>
            ) : isLive ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">
                <CheckCircle2 size={12} />
                Live &amp; Published
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                <AlertTriangle size={12} />
                Draft / Inactive
              </span>
            )}
          </div>

          <DialogTitle className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
            {blog.title}
          </DialogTitle>

          <DialogDescription className="text-xs text-slate-500 font-mono">
            Slug: /blog/{blog.slug}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-3">
          {/* Cover image if available */}
          {blog.featuredImage && (
            <div className="relative w-full h-56 sm:h-72 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <Image
                src={blog.featuredImage}
                alt={blog.title}
                fill
                className="object-cover"
              />
            </div>
          )}

          {/* Meta Info Bar */}
          <div className="flex flex-wrap items-center gap-4 py-3 px-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <div className="flex items-center gap-1.5">
              <User size={14} className="text-slate-400" />
              <span className="font-semibold text-slate-800">
                {blog.author?.name || "OSVID Technical Team"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={14} className="text-slate-400" />
              <span>
                {blog.publishDate
                  ? new Date(blog.publishDate).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })
                  : "Draft"}
              </span>
            </div>
            {blog.readTime && (
              <div className="flex items-center gap-1.5">
                <Clock size={14} className="text-slate-400" />
                <span>{blog.readTime}</span>
              </div>
            )}
          </div>

          {/* Excerpt */}
          {blog.excerpt && (
            <div className="space-y-1">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Summary / Excerpt
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 font-medium italic p-3 rounded-xl bg-orange-50/50 border border-orange-200/60">
                &ldquo;{blog.excerpt}&rdquo;
              </p>
            </div>
          )}

          {/* Full Content */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
              Article Body
            </h4>
            <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line p-4 rounded-2xl bg-slate-50 border border-slate-200 max-h-72 overflow-y-auto">
              {typeof blog.content === "string"
                ? blog.content
                : JSON.stringify(blog.content, null, 2)}
            </div>
          </div>

          {/* Tags */}
          {Array.isArray(blog.tags) && blog.tags.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <TagIcon size={12} />
                <span>Tags</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {blog.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <DialogFooter className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5 items-center justify-between">
          <Link
            href={`/blog/${blog.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto"
          >
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto h-11 border-slate-300 text-slate-700 font-bold rounded-xl text-xs gap-1.5 cursor-pointer"
            >
              <ExternalLink size={14} />
              <span>Preview Live Article</span>
            </Button>
          </Link>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 sm:flex-initial h-11 border-slate-300 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
            >
              Close
            </Button>
            <Button
              type="button"
              onClick={() => {
                onClose();
                onEdit(blog);
              }}
              className="flex-1 sm:flex-initial h-11 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs gap-1.5 shadow-md shadow-orange-600/20 cursor-pointer"
            >
              <Edit size={14} />
              <span>Edit Article</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
