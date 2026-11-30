"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { BlogPost } from "@/types";
import {
  subscribeToBlogPosts,
  saveBlogPostToDb,
  deleteBlogPostFromDb,
  toggleBlogPostStatusInDb,
} from "@/lib/firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import BlogFormModal from "@/components/dashboard/blogs/BlogFormModal";
import BlogDetailModal from "@/components/dashboard/blogs/BlogDetailModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  BookOpen,
  Plus,
  Search,
  Grid3X3,
  List,
  Eye,
  Edit,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Clock4,
  Calendar,
  Sparkles,
  Filter,
  Loader2,
  Tag,
  User,
} from "lucide-react";
import { toast } from "sonner";

export default function BlogsDashboardPage() {
  const { user, userProfile, isAdmin } = useAuth();

  // State
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "scheduled" | "draft">("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [blogToEdit, setBlogToEdit] = useState<BlogPost | null>(null);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedBlogForDetail, setSelectedBlogForDetail] = useState<BlogPost | null>(null);

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [blogToDelete, setBlogToDelete] = useState<BlogPost | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 1. Real-time Firestore subscription (Zero-cache instant updates)
  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = subscribeToBlogPosts(
      (realtimePosts) => {
        setBlogs(realtimePosts);
        setIsLoading(false);
      },
      (err) => {
        console.warn("Could not subscribe to blog posts:", err);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // 2. Filtered & Sorted blogs
  const filteredBlogs = useMemo(() => {
    const now = new Date();
    return blogs.filter((b) => {
      const isScheduled = Boolean(b.scheduledPublishDate && new Date(b.scheduledPublishDate) > now);
      const isPublished = b.isActive !== false && !isScheduled;
      const isDraft = b.isActive === false;

      // Status filter
      if (statusFilter === "published" && !isPublished) return false;
      if (statusFilter === "scheduled" && !isScheduled) return false;
      if (statusFilter === "draft" && !isDraft) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = (b.title || "").toLowerCase().includes(q);
        const matchSlug = (b.slug || "").toLowerCase().includes(q);
        const matchExcerpt = (b.excerpt || "").toLowerCase().includes(q);
        const matchAuthor = (b.author?.name || "").toLowerCase().includes(q);
        const matchCategory = (b.category || "").toLowerCase().includes(q);
        const matchTags = Array.isArray(b.tags) && b.tags.some((t) => t.toLowerCase().includes(q));
        return matchTitle || matchSlug || matchExcerpt || matchAuthor || matchCategory || matchTags;
      }

      return true;
    });
  }, [blogs, statusFilter, searchQuery]);

  // Stats calculation
  const stats = useMemo(() => {
    const now = new Date();
    let published = 0;
    let scheduled = 0;
    let drafts = 0;

    blogs.forEach((b) => {
      const isSched = Boolean(b.scheduledPublishDate && new Date(b.scheduledPublishDate) > now);
      if (isSched) {
        scheduled++;
      } else if (b.isActive !== false) {
        published++;
      } else {
        drafts++;
      }
    });

    return { total: blogs.length, published, scheduled, drafts };
  }, [blogs]);

  // Actions
  const handleOpenCreate = () => {
    setBlogToEdit(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (blog: BlogPost) => {
    setBlogToEdit(blog);
    setIsFormModalOpen(true);
  };

  const handleOpenDetail = (blog: BlogPost) => {
    setSelectedBlogForDetail(blog);
    setIsDetailModalOpen(true);
  };

  const handlePromptDelete = (blog: BlogPost) => {
    setBlogToDelete(blog);
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!blogToDelete) return;
    setIsDeleting(true);
    try {
      const id = blogToDelete.id || (blogToDelete as any)._id;
      const res = await deleteBlogPostFromDb(id);
      if (res.success) {
        toast.success("Blog article deleted successfully.");
        setIsDeleteConfirmOpen(false);
        setBlogToDelete(null);
      } else {
        toast.error(res.error || "Failed to delete article.");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("An error occurred while deleting.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (blog: BlogPost) => {
    try {
      const id = blog.id || (blog as any)._id;
      const res = await toggleBlogPostStatusInDb(id, blog.isActive !== false);
      if (res.success) {
        toast.success(
          blog.isActive !== false
            ? `Article "${blog.title}" set to Draft.`
            : `Article "${blog.title}" published active.`
        );
      } else {
        toast.error(res.error || "Failed to update status.");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to update status.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-orange-100 text-orange-600">
              <BookOpen size={20} />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Blog &amp; Knowledge Management
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Create, schedule, edit, and publish technical guides, chemistry updates, and customer education articles with real-time zero-cache synchronization.
          </p>
        </div>

        <Button
          onClick={handleOpenCreate}
          className="h-11 px-5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-orange-600/20 cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>Write New Article</span>
        </Button>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Total Articles
            </span>
            <span className="text-2xl font-black text-slate-900">{stats.total}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
            <BookOpen size={20} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block mb-1">
              Live &amp; Published
            </span>
            <span className="text-2xl font-black text-emerald-700">{stats.published}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block mb-1">
              Timed / Scheduled
            </span>
            <span className="text-2xl font-black text-amber-700">{stats.scheduled}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Clock4 size={20} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Drafts (Hidden)
            </span>
            <span className="text-2xl font-black text-slate-700">{stats.drafts}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-500">
            <AlertCircle size={20} />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles by title, slug, excerpt, author, tag, or category..."
            className="w-full h-10 pl-10 pr-4 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-900 bg-white"
          />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {(["all", "published", "scheduled", "draft"] as const).map((filterKey) => (
              <button
                key={filterKey}
                onClick={() => setStatusFilter(filterKey)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                  statusFilter === filterKey
                    ? "bg-white text-orange-600 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {filterKey}
              </button>
            ))}
          </div>

          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === "grid" ? "bg-white text-orange-600 shadow-xs" : "text-slate-400 hover:text-slate-700"
              }`}
              title="Grid View"
            >
              <Grid3X3 size={16} />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === "table" ? "bg-white text-orange-600 shadow-xs" : "text-slate-400 hover:text-slate-700"
              }`}
              title="Table View"
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center space-y-3">
          <Loader2 className="animate-spin h-8 w-8 text-orange-600 mx-auto" />
          <p className="text-xs font-bold text-slate-600">Connecting to real-time live database...</p>
        </div>
      ) : filteredBlogs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center mx-auto">
            <BookOpen size={28} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900">No Blog Articles Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery || statusFilter !== "all"
                ? "No articles matched your active search and filter criteria."
                : "You have not published any blog articles yet. Click below to write your first article."}
            </p>
          </div>
          {searchQuery || statusFilter !== "all" ? (
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className="text-xs rounded-xl"
            >
              Clear Search &amp; Filters
            </Button>
          ) : (
            <Button
              onClick={handleOpenCreate}
              className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold"
            >
              Write First Article
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBlogs.map((blog) => {
            const isSched = Boolean(
              blog.scheduledPublishDate && new Date(blog.scheduledPublishDate) > new Date()
            );
            const isLive = blog.isActive !== false && !isSched;

            return (
              <div
                key={blog.id || (blog as any)._id}
                className="group flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-orange-500/40 transition-all overflow-hidden"
              >
                {/* Cover Image Frame */}
                <div className="relative w-full h-48 bg-slate-100 overflow-hidden">
                  <Image
                    src={blog.featuredImage || "/images/placeholder.webp"}
                    alt={blog.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/95 text-slate-900 shadow-sm backdrop-blur-xs">
                      {blog.category || "Chemical Applications"}
                    </span>
                  </div>

                  <div className="absolute top-3 right-3">
                    {isSched ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white shadow-sm flex items-center gap-1">
                        <Clock4 size={10} /> Scheduled
                      </span>
                    ) : isLive ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-sm flex items-center gap-1">
                        <CheckCircle2 size={10} /> Published
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-700 text-white shadow-sm">
                        Draft
                      </span>
                    )}
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-5 flex flex-col flex-1 space-y-3">
                  <h3 className="text-base font-extrabold text-slate-900 line-clamp-2 leading-snug group-hover:text-orange-600 transition-colors">
                    {blog.title}
                  </h3>

                  {blog.excerpt && (
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {blog.excerpt}
                    </p>
                  )}

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700 truncate max-w-[140px]">
                      {blog.author?.name || "OSVID Team"}
                    </span>
                    <span>
                      {blog.publishDate
                        ? new Date(blog.publishDate).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "Draft"}
                    </span>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-2 flex items-center gap-1.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(blog)}
                      className="p-2 rounded-xl text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                      title="View Article Details"
                    >
                      <Eye size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(blog)}
                      className="p-2 rounded-xl text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                      title="Edit Article"
                    >
                      <Edit size={16} />
                    </button>

                    <Link
                      href={`/blog/${blog.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                      title="View on Live Website"
                    >
                      <ExternalLink size={16} />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(blog)}
                      className={`ml-auto px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        blog.isActive !== false
                          ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                      title={blog.isActive !== false ? "Disable (Set to Draft)" : "Enable (Publish)"}
                    >
                      {blog.isActive !== false ? "Draft" : "Publish"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePromptDelete(blog)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete Article"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Article</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Author</th>
                  <th className="py-3.5 px-4">Timing &amp; Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredBlogs.map((blog) => {
                  const isSched = Boolean(
                    blog.scheduledPublishDate && new Date(blog.scheduledPublishDate) > new Date()
                  );
                  const isLive = blog.isActive !== false && !isSched;

                  return (
                    <tr
                      key={blog.id || (blog as any)._id}
                      className="hover:bg-slate-50/60 transition-colors group"
                    >
                      {/* Title & Thumbnail */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            <Image
                              src={blog.featuredImage || "/images/placeholder.webp"}
                              alt={blog.title}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 max-w-xs sm:max-w-md">
                            <span className="font-extrabold text-slate-900 block truncate group-hover:text-orange-600 transition-colors">
                              {blog.title}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono truncate block">
                              /blog/{blog.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4">
                        <span className="inline-block px-2.5 py-0.5 rounded-lg bg-orange-50 border border-orange-200/60 text-orange-900 font-semibold text-[11px]">
                          {blog.category || "Chemical Applications"}
                        </span>
                      </td>

                      {/* Author */}
                      <td className="py-3 px-4">
                        <span className="font-medium text-slate-700">
                          {blog.author?.name || "OSVID Team"}
                        </span>
                      </td>

                      {/* Date & Timing */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <span className="block text-slate-700 font-medium">
                            {blog.publishDate
                              ? new Date(blog.publishDate).toLocaleDateString()
                              : "—"}
                          </span>
                          {isSched && (
                            <span className="block text-[10px] font-bold text-amber-700 flex items-center gap-1">
                              <Clock4 size={10} />
                              {new Date(blog.scheduledPublishDate!).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {isSched ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
                            <Clock4 size={11} /> Scheduled
                          </span>
                        ) : isLive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900">
                            <CheckCircle2 size={11} /> Published
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                            Draft
                          </span>
                        )}
                      </td>

                      {/* Action buttons */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(blog)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                            title="View Details"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(blog)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Edit size={15} />
                          </button>
                          <Link
                            href={`/blog/${blog.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                            title="Preview on Website"
                          >
                            <ExternalLink size={15} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(blog)}
                            className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                            title="Toggle Status"
                          >
                            {blog.isActive !== false ? "Draft" : "Publish"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePromptDelete(blog)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Blog Form Modal (Create / Edit) */}
      <BlogFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        blogToEdit={blogToEdit}
        onSave={saveBlogPostToDb}
      />

      {/* Blog Detail Modal */}
      <BlogDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        blog={selectedBlogForDetail}
        onEdit={(blog) => handleOpenEdit(blog)}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="w-[90vw] sm:max-w-[450px] rounded-3xl p-6 bg-white border border-slate-200 shadow-2xl">
          <DialogHeader className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-1">
              <Trash2 size={24} />
            </div>
            <DialogTitle className="text-lg font-black text-slate-900 text-center">
              Delete Blog Article?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 text-center">
              Are you sure you want to permanently delete &ldquo;{blogToDelete?.title}&rdquo;? This will immediately remove it from the live website database. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-4 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteConfirmOpen(false)}
              disabled={isDeleting}
              className="flex-1 rounded-xl text-xs font-bold border-slate-300"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="flex-1 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white gap-1.5"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="animate-spin h-3.5 w-3.5" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 size={14} />
                  <span>Delete Article</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
