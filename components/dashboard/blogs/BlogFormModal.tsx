"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { BlogPost } from "@/types";
import { uploadCatalogueImage, validateMediaFile } from "@/lib/firebase/storage";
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
  Upload,
  Link as LinkIcon,
  Plus,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Calendar,
  Clock,
  User,
  Tag as TagIcon,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

interface BlogFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  blogToEdit?: BlogPost | null;
  onSave: (blogData: {
    id?: string;
    _id?: string;
    title: string;
    slug?: string;
    excerpt?: string;
    content: string;
    featuredImage?: string;
    galleryImages?: string[];
    category?: string;
    tags?: string[];
    author?: {
      name: string;
      avatar?: string;
      role?: string;
    };
    readTime?: string;
    isActive?: boolean;
    publishDate?: string;
    scheduledPublishDate?: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

const CATEGORY_OPTIONS = [
  "Industrial Flooring",
  "Construction & Utility",
  "Surface Coating & Finishing",
  "Epoxy Flooring Systems",
  "Adhesives & Sealants",
  "Industrial Maintenance",
  "Custom Formulation",
  "Safety & Compliance",
  "General Industry Insights",
];

export default function BlogFormModal({
  isOpen,
  onClose,
  blogToEdit,
  onSave,
}: BlogFormModalProps) {
  const isEditing = Boolean(blogToEdit);

  // Form State
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [featuredImage, setFeaturedImage] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [category, setCategory] = useState("Industrial Flooring");
  const [authorName, setAuthorName] = useState("OSVID Technical Team");
  const [authorRole, setAuthorRole] = useState("Surface & Industrial Engineering");
  const [readTime, setReadTime] = useState("4 min read");
  const [isActive, setIsActive] = useState(true);

  // Scheduling State
  const [publishMode, setPublishMode] = useState<"now" | "schedule">("now");
  const [scheduledDateTime, setScheduledDateTime] = useState("");

  // Tags State
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  // Media upload state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageInputMode, setImageInputMode] = useState<"upload" | "url">("upload");

  // Populate form on edit
  useEffect(() => {
    if (blogToEdit) {
      setTitle(blogToEdit.title || "");
      setSlug(blogToEdit.slug || "");
      setExcerpt(blogToEdit.excerpt || "");
      setContent(
        typeof blogToEdit.content === "string"
          ? blogToEdit.content
          : JSON.stringify(blogToEdit.content, null, 2)
      );
      setFeaturedImage(blogToEdit.featuredImage || "");
      setGalleryImages(Array.isArray(blogToEdit.galleryImages) ? blogToEdit.galleryImages : []);
      setCategory(blogToEdit.category || "Industrial Flooring");
      setAuthorName(blogToEdit.author?.name || "OSVID Technical Team");
      setAuthorRole(blogToEdit.author?.role || "");
      setReadTime(
        blogToEdit.readTime
          ? `${blogToEdit.readTime} min read`
          : "4 min read"
      );
      setIsActive(blogToEdit.isActive !== false);
      setTags(Array.isArray(blogToEdit.tags) ? blogToEdit.tags : []);

      if (blogToEdit.scheduledPublishDate) {
        setPublishMode("schedule");
        try {
          const d = new Date(blogToEdit.scheduledPublishDate);
          setScheduledDateTime(d.toISOString().slice(0, 16));
        } catch {
          setScheduledDateTime("");
        }
      } else {
        setPublishMode("now");
        setScheduledDateTime("");
      }
    } else {
      // Reset form
      setTitle("");
      setSlug("");
      setExcerpt("");
      setContent("");
      setFeaturedImage("");
      setGalleryImages([]);
      setGalleryUrlInput("");
      setCategory("Industrial Flooring");
      setAuthorName("OSVID Technical Team");
      setAuthorRole("Surface & Industrial Engineering");
      setReadTime("4 min read");
      setIsActive(true);
      setTags([]);
      setPublishMode("now");
      setScheduledDateTime("");
    }
  }, [blogToEdit, isOpen]);

  // Auto-calculate read time when content changes
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    const words = val.trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 180));
    setReadTime(`${minutes} min read`);
  };

  // Auto-generate slug from title
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTitle(val);
    if (!isEditing) {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      setSlug(generated);
    }
  };

  // Add Tag
  const handleAddTag = () => {
    const trimmed = tagInput.trim().replace(/^#/, "");
    if (!trimmed) return;
    if (!tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
    }
    setTagInput("");
  };

  const handleRemoveTag = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  // Handle direct file upload
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateMediaFile(file);

    if (!validation.valid) {
      toast.error(validation.error || "Invalid image file");
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);

    try {
      const uploadRes = await uploadCatalogueImage(
        file,
        "blog",
        (progress: number) => setUploadProgress(progress)
      );

      if (uploadRes.success && uploadRes.downloadUrl) {
        setFeaturedImage(uploadRes.downloadUrl);
        toast.success("Cover image uploaded successfully!");
      } else {
        toast.error(uploadRes.error || "Failed to upload image");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("An error occurred during image upload.");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleGalleryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateMediaFile(file);
    if (!validation.valid) {
      toast.error(validation.error || "Invalid image file");
      return;
    }

    setIsUploadingGallery(true);
    try {
      const uploadRes = await uploadCatalogueImage(file, "blog");
      if (uploadRes.success && uploadRes.downloadUrl) {
        setGalleryImages((prev) => [...prev, uploadRes.downloadUrl!]);
        toast.success("Showcase image added to article gallery!");
      } else {
        toast.error(uploadRes.error || "Failed to upload gallery image");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred during gallery image upload.");
    } finally {
      setIsUploadingGallery(false);
    }
  };

  const handleAddGalleryUrl = () => {
    const trimmed = galleryUrlInput.trim();
    if (!trimmed) return;
    if (!galleryImages.includes(trimmed)) {
      setGalleryImages((prev) => [...prev, trimmed]);
    }
    setGalleryUrlInput("");
  };

  const handleInsertStructuredTemplate = () => {
    const template = `Introduction overview explaining why this technical topic matters for industrial and commercial operations.

1. Core Technical Principles
Explain the key material or engineering fundamentals here in clear detail.

2. Performance & Application Breakdown
- Key Advantage 1: Describe measurable strength, durability, or efficiency benefits.
- Key Advantage 2: Explain installation, curing, or operational considerations.
- Key Advantage 3: Highlight safety, cost-effectiveness, or lifecycle value.

3. Best Practices & Preparation Guidelines
Detail step-by-step preparation, environmental checks, and quality control recommendations.

Conclusion:
Summarize the final specification recommendation and next steps for project engineers or procurement teams.`;

    const nextContent = content.trim() ? `${content.trim()}\n\n${template}` : template;
    setContent(nextContent);
    const words = nextContent.trim().split(/\s+/).filter(Boolean).length;
    setReadTime(`${Math.max(1, Math.ceil(words / 180))} min read`);
    toast.success("Structured article breakdown template inserted!");
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Please provide an article title.");
      return;
    }

    if (!content.trim()) {
      toast.error("Please enter the blog article content.");
      return;
    }

    if (publishMode === "schedule" && !scheduledDateTime) {
      toast.error("Please select a scheduled date and time.");
      return;
    }

    setIsSubmitting(true);

    try {
      const scheduledIso =
        publishMode === "schedule" && scheduledDateTime
          ? new Date(scheduledDateTime).toISOString()
          : undefined;

      const res = await onSave({
        id: blogToEdit?.id || (blogToEdit as any)?._id,
        _id: blogToEdit?.id || (blogToEdit as any)?._id,
        title: title.trim(),
        slug: slug.trim(),
        excerpt: excerpt.trim(),
        content: content.trim(),
        featuredImage: featuredImage.trim(),
        galleryImages,
        category: category.trim(),
        tags,
        author: {
          name: authorName.trim() || "OSVID Technical Team",
          role: authorRole.trim() || undefined,
        },
        readTime: readTime.trim() || "4 min read",
        isActive,
        publishDate: blogToEdit?.publishDate
          ? typeof blogToEdit.publishDate === "string"
            ? blogToEdit.publishDate
            : blogToEdit.publishDate.toISOString()
          : new Date().toISOString(),
        scheduledPublishDate: scheduledIso,
      });

      if (res.success) {
        toast.success(
          isEditing
            ? "Blog article updated successfully!"
            : publishMode === "schedule"
            ? "Blog article scheduled successfully!"
            : "Blog article published successfully!"
        );
        onClose();
      } else {
        toast.error(res.error || "Failed to save blog article.");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("An unexpected error occurred while saving.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[90vw] sm:max-w-[60vw] max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 bg-white border border-slate-200 shadow-2xl">
        <DialogHeader className="space-y-1.5 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-orange-100 text-orange-600">
              <BookOpen size={18} />
            </span>
            <div>
              <DialogTitle className="text-xl font-black text-slate-900">
                {isEditing ? "Edit Blog Article" : "Create New Blog Article"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                {isEditing
                  ? "Update article copy, publication schedule, author, and featured media."
                  : "Publish educational guides, technical articles, and application manuals to the live platform."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-3">
          {/* Article Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>Article Title *</span>
              <span className="text-[11px] text-slate-400 font-normal">
                {title.length}/120 characters
              </span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={handleTitleChange}
              placeholder="e.g. Best Practices for Epoxy Floor Preparation in High-Traffic Facilities"
              className="w-full h-11 px-3.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
            />
          </div>

          {/* URL Slug & Category Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">
                URL Slug (web link)
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden bg-slate-50 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/20">
                <span className="px-3 text-[11px] text-slate-400 font-mono">/blog/</span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, ""))}
                  placeholder="epoxy-floor-preparation"
                  className="w-full h-10 px-2 text-xs font-mono bg-transparent text-slate-800 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Short Excerpt */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>Short Summary / Excerpt</span>
              <span className="text-[11px] text-slate-400 font-normal">
                {excerpt.length}/250 characters
              </span>
            </label>
            <textarea
              rows={2}
              maxLength={250}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Brief summary that appears on blog cards and Google search previews..."
              className="w-full p-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
            />
          </div>

          {/* Featured Cover Image */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                Featured Cover Image
              </label>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px]">
                <button
                  type="button"
                  onClick={() => setImageInputMode("upload")}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    imageInputMode === "upload"
                      ? "bg-white text-orange-600 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setImageInputMode("url")}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    imageInputMode === "url"
                      ? "bg-white text-orange-600 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Direct URL
                </button>
              </div>
            </div>

            {imageInputMode === "upload" ? (
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-4 text-center hover:bg-slate-50 transition-colors">
                <input
                  type="file"
                  id="blog-image-file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageFileChange}
                  disabled={isUploading}
                  className="hidden"
                />
                <label
                  htmlFor="blog-image-file"
                  className="flex flex-col items-center justify-center cursor-pointer space-y-1.5"
                >
                  {isUploading ? (
                    <div className="flex items-center gap-2 text-xs text-orange-600 font-bold">
                      <Loader2 className="animate-spin h-5 w-5" />
                      <span>Uploading ({uploadProgress}%)...</span>
                    </div>
                  ) : (
                    <>
                      <Upload className="h-6 w-6 text-slate-400" />
                      <span className="text-xs font-bold text-slate-700">
                        Click to select cover image
                      </span>
                      <span className="text-[11px] text-slate-400">
                        PNG, JPG, WebP up to 5MB
                      </span>
                    </>
                  )}
                </label>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <LinkIcon className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="url"
                    value={featuredImage}
                    onChange={(e) => setFeaturedImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full h-10 pl-9 pr-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
                  />
                </div>
              </div>
            )}

            {/* Preview Thumbnail */}
            {featuredImage && (
              <div className="relative w-full h-32 rounded-xl overflow-hidden border border-slate-200 mt-2 bg-slate-100 group">
                <Image
                  src={featuredImage}
                  alt="Cover Preview"
                  fill
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => setFeaturedImage("")}
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors cursor-pointer"
                  title="Remove image"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Additional Showcase / Inline Gallery Images */}
          <div className="space-y-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                Article Showcase Images (Displayed Inside Full Article)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer">
                <Upload size={12} />
                <span>{isUploadingGallery ? "Uploading..." : "Upload Image"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingGallery}
                  onChange={handleGalleryImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={galleryUrlInput}
                onChange={(e) => setGalleryUrlInput(e.target.value)}
                placeholder="Or paste additional image URL (https://...)"
                className="flex-1 h-9 px-3 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
              <Button
                type="button"
                onClick={handleAddGalleryUrl}
                className="h-9 px-3.5 rounded-xl text-xs font-bold bg-osvid-lime hover:bg-[#4d6d03] text-white cursor-pointer"
              >
                <Plus size={14} className="mr-1" /> Add
              </Button>
            </div>

            {galleryImages.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {galleryImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 bg-white group"
                  >
                    <Image src={imgUrl} alt={`Gallery ${idx + 1}`} fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                      title="Remove gallery image"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Author & Read Time */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <User size={13} className="text-slate-400" />
                <span>Author Name</span>
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="OSVID Technical Team"
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles size={13} className="text-slate-400" />
                <span>Author Role / Dept</span>
              </label>
              <input
                type="text"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="Surface Engineering Division"
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Clock size={13} className="text-slate-400" />
                <span>Read Time</span>
              </label>
              <input
                type="text"
                value={readTime}
                onChange={(e) => setReadTime(e.target.value)}
                placeholder="4 min read"
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
              />
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <TagIcon size={13} className="text-slate-400" />
              <span>Article Tags</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Type tag and press Enter (e.g. epoxy, sealants, construction)..."
                className="flex-1 h-10 px-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
              />
              <Button
                type="button"
                onClick={handleAddTag}
                className="h-10 px-4 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
              >
                Add Tag
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-orange-900 text-xs font-semibold"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(idx)}
                      className="text-orange-500 hover:text-orange-800 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Article Full Content */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                Full Article Content (Detailed Breakdown) *
              </label>
              <button
                type="button"
                onClick={handleInsertStructuredTemplate}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-800 text-[11px] font-bold cursor-pointer transition-colors"
              >
                <Sparkles size={12} />
                <span>Insert Structured Breakdown Template</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Tip: Start sections with <code className="bg-slate-100 px-1 rounded">1. Section Title</code>, use <code className="bg-slate-100 px-1 rounded">- bullet</code> for key points, and end with <code className="bg-slate-100 px-1 rounded">Conclusion:</code> for an automatic Table of Contents &amp; callout box.
            </p>
            <textarea
              required
              rows={12}
              value={content}
              onChange={handleContentChange}
              placeholder="Write the full detailed article here. Use numbered sections (1. Title), bullet points (- Point), and blank lines between paragraphs..."
              className="w-full p-3.5 text-xs font-normal leading-relaxed rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-900 bg-white"
            />
          </div>

          {/* Timing & Publication Scheduling Section */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Calendar size={14} className="text-orange-600" />
              Publishing Schedule &amp; Timing
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                  publishMode === "now"
                    ? "bg-white border-orange-500 ring-2 ring-orange-500/10 shadow-xs"
                    : "bg-white/60 border-slate-200 text-slate-600 hover:bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="publishMode"
                  checked={publishMode === "now"}
                  onChange={() => setPublishMode("now")}
                  className="mt-0.5 text-orange-600 focus:ring-orange-500"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-900">
                    Publish Immediately
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Article goes live across the site right after saving.
                  </span>
                </div>
              </label>

              <label
                className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                  publishMode === "schedule"
                    ? "bg-white border-orange-500 ring-2 ring-orange-500/10 shadow-xs"
                    : "bg-white/60 border-slate-200 text-slate-600 hover:bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="publishMode"
                  checked={publishMode === "schedule"}
                  onChange={() => setPublishMode("schedule")}
                  className="mt-0.5 text-orange-600 focus:ring-orange-500"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-900">
                    Schedule for Later
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Specify exact future date and time for publication.
                  </span>
                </div>
              </label>
            </div>

            {publishMode === "schedule" && (
              <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Clock size={13} className="text-orange-600" />
                  <span>Release Date &amp; Time *</span>
                </label>
                <input
                  type="datetime-local"
                  required={publishMode === "schedule"}
                  value={scheduledDateTime}
                  onChange={(e) => setScheduledDateTime(e.target.value)}
                  className="w-full sm:w-72 h-10 px-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-slate-900 bg-white"
                />
                <p className="text-[11px] text-slate-500">
                  This post will remain marked as &quot;Scheduled&quot; and will become visible to website visitors on the chosen time.
                </p>
              </div>
            )}
          </div>

          {/* Active / Draft Status Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div>
              <span className="block text-xs font-bold text-slate-900">
                Article Status: {isActive ? "Active (Enabled)" : "Draft (Disabled)"}
              </span>
              <span className="text-[11px] text-slate-500">
                Disabled articles are hidden from all website visitors.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsActive(!isActive)}
              className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-200 ease-in-out ${
                isActive ? "bg-emerald-600 justify-end" : "bg-slate-300 justify-start"
              }`}
            >
              <div className="bg-white w-4 h-4 rounded-full shadow-md transform" />
            </button>
          </div>

          {/* Modal Footer Actions */}
          <DialogFooter className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto h-11 border-slate-300 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="w-full sm:w-auto h-11 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs gap-2 shadow-md shadow-orange-600/20 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4" />
                  <span>Saving Article...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>{isEditing ? "Save Changes" : "Save & Publish Article"}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
