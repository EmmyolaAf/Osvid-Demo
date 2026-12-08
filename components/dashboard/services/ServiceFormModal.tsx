"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Service } from "@/types";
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
  Briefcase,
  Layers,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

interface ServiceFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceToEdit?: Service | null;
  onSave: (serviceData: {
    id?: string;
    _id?: string;
    title: string;
    slug: string;
    description: string;
    shortDescription?: string;
    image?: string;
    galleryImages?: string[];
    priority?: number;
    isActive?: boolean;
    features?: string[];
    processSteps?: Array<{ title: string; description: string }>;
    specifications?: Array<{ label: string; value: string }>;
  }) => Promise<{ success: boolean; error?: string }>;
}

export default function ServiceFormModal({
  isOpen,
  onClose,
  serviceToEdit,
  onSave,
}: ServiceFormModalProps) {
  const isEditing = Boolean(serviceToEdit);

  // Form State
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [priority, setPriority] = useState<number>(1);
  const [isActive, setIsActive] = useState(true);
  const [features, setFeatures] = useState<string[]>([]);
  const [featureInput, setFeatureInput] = useState("");
  const [processSteps, setProcessSteps] = useState<Array<{ title: string; description: string }>>([]);
  const [specifications, setSpecifications] = useState<Array<{ label: string; value: string }>>([]);

  // Media upload state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageInputMode, setImageInputMode] = useState<"upload" | "url">("upload");

  // Populate form on edit
  useEffect(() => {
    if (serviceToEdit) {
      setTitle(serviceToEdit.title || "");
      setSlug(serviceToEdit.slug || "");
      setShortDescription(serviceToEdit.shortDescription || "");
      setDescription(serviceToEdit.description || "");
      setImage(serviceToEdit.image || "");
      setGalleryImages(Array.isArray(serviceToEdit.galleryImages) ? serviceToEdit.galleryImages : []);
      setPriority(Number(serviceToEdit.priority) || 1);
      setIsActive(serviceToEdit.isActive !== false);
      setFeatures(Array.isArray(serviceToEdit.features) ? serviceToEdit.features : []);
      setProcessSteps(Array.isArray(serviceToEdit.processSteps) ? serviceToEdit.processSteps : []);
      setSpecifications(Array.isArray(serviceToEdit.specifications) ? serviceToEdit.specifications : []);
    } else {
      // Reset form
      setTitle("");
      setSlug("");
      setShortDescription("");
      setDescription("");
      setImage("");
      setGalleryImages([]);
      setGalleryUrlInput("");
      setPriority(1);
      setIsActive(true);
      setFeatures([]);
      setProcessSteps([]);
      setSpecifications([]);
    }
  }, [serviceToEdit, isOpen]);

  // Auto-generate slug from title if user hasn't explicitly customized it
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTitle(val);
    if (!isEditing) {
      const autoSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      setSlug(autoSlug);
    }
  };

  // Image Upload handler
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const validation = validateMediaFile(file);
    if (!validation.valid) {
      toast.error(validation.error || "Invalid image file");
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(10);

      const result = await uploadCatalogueImage(file, "services");
      if (!result.success || !result.downloadUrl) {
        toast.error(result.error || "Failed to upload image. You can attach a link instead.");
        return;
      }

      setImage(result.downloadUrl);
      toast.success("Service image uploaded successfully!");
    } catch (err: any) {
      toast.error(err?.message || "Image upload encountered an error.");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Feature tag handlers
  const handleAddFeature = () => {
    const trimmed = featureInput.trim();
    if (!trimmed) return;
    if (features.includes(trimmed)) {
      toast.error("This feature is already added.");
      return;
    }
    setFeatures([...features, trimmed]);
    setFeatureInput("");
  };

  const handleRemoveFeature = (idxToRemove: number) => {
    setFeatures(features.filter((_, idx) => idx !== idxToRemove));
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateMediaFile(file);
    if (!validation.valid) {
      toast.error(validation.error || "Invalid image file");
      return;
    }
    try {
      setIsUploadingGallery(true);
      const res = await uploadCatalogueImage(file, "services");
      if (res.success && res.downloadUrl) {
        setGalleryImages((prev) => [...prev, res.downloadUrl!]);
        toast.success("Showcase image added to service gallery!");
      } else {
        toast.error(res.error || "Failed to upload gallery image.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Gallery upload error.");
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

  const handleInsertDefaultProcessSteps = () => {
    setProcessSteps([
      {
        title: "01. Technical Assessment & Site Inspection",
        description: "Evaluate site conditions, substrate requirements, and project timeline.",
      },
      {
        title: "02. Specification & Material Preparation",
        description: "Prepare verified industrial materials and surface prep tooling.",
      },
      {
        title: "03. Precision Execution & Supervision",
        description: "Certified OSVID specialists execute with strict quality checkpoints.",
      },
      {
        title: "04. Testing, Cure Verification & Handover",
        description: "Final quality inspection and formal client handover with support.",
      },
    ]);
    toast.success("Default 4-step execution breakdown loaded!");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Service title is required.");
      return;
    }

    if (!description.trim() && !shortDescription.trim()) {
      toast.error("Please provide at least a short description of the service.");
      return;
    }

    const cleanSlug = slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");

    setIsSubmitting(true);
    try {
      const res = await onSave({
        id: serviceToEdit?._id || serviceToEdit?.id,
        _id: serviceToEdit?._id,
        title: title.trim(),
        slug: cleanSlug,
        shortDescription: shortDescription.trim() || description.trim().slice(0, 160),
        description: description.trim() || shortDescription.trim(),
        image: image.trim() || "/images/placeholder.webp",
        galleryImages,
        priority: Number(priority) || 1,
        isActive,
        features,
        processSteps: processSteps.filter((s) => s.title.trim() || s.description.trim()),
        specifications: specifications.filter((sp) => sp.label.trim() && sp.value.trim()),
      });

      if (res.success) {
        toast.success(isEditing ? "Service updated successfully!" : "New service created successfully!");
        onClose();
      } else {
        toast.error(res.error || "Failed to save service.");
      }
    } catch (err: any) {
      toast.error(err?.message || "An unexpected error occurred while saving.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[90vw] sm:w-full sm:max-w-[60vw] max-h-[92vh] overflow-y-auto p-0 rounded-3xl bg-white border border-slate-200 shadow-2xl">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100 shrink-0">
                <Briefcase size={20} />
              </span>
              <div>
                <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
                  {isEditing ? "Edit Service Offering" : "Add New Service Offering"}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 font-medium">
                  {isEditing
                    ? "Update details, media, and priority for this service."
                    : "Create a new commercial chemical service offering for your storefront."}
                </DialogDescription>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Form Body */}
          <div className="p-6 sm:p-8 space-y-6">
            {/* Title & Slug Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  Service Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={handleTitleChange}
                  placeholder="e.g. Surface Coating, Installation & Finishing"
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-medium text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  URL Slug <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                  placeholder="e.g. surface-coating"
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-mono text-slate-900 outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">Live URL: /services/{slug || "slug"}</p>
              </div>
            </div>

            {/* Priority & Status Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  Display Order Priority
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={priority}
                  onChange={(e) => setPriority(Number(e.target.value) || 1)}
                  className="w-full px-4 py-2 text-sm rounded-xl border border-slate-200 bg-white font-medium text-slate-900 focus:border-orange-500 outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">Lower numbers appear first on the services page.</p>
              </div>

              <div className="flex flex-col justify-center">
                <span className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                  Publication Status
                </span>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-5 h-5 rounded-lg border-slate-300 text-orange-600 focus:ring-orange-500 transition-colors"
                  />
                  <span className="text-sm font-bold text-slate-800">
                    {isActive ? (
                      <span className="text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 size={16} className="text-emerald-500" /> Live & Visible on Storefront
                      </span>
                    ) : (
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <AlertCircle size={16} /> Inactive (Hidden from visitors)
                      </span>
                    )}
                  </span>
                </label>
              </div>
            </div>

            {/* Short Description (for Cards) */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                Card Short Description (Preview Summary)
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="A concise 1-2 sentence overview shown on the main services catalog card..."
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-medium text-slate-900 outline-none resize-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                This appears on the front-end catalog card on /services.
              </p>
            </div>

            {/* Detailed Description */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                Full Service Description (Detail Page Content) <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Comprehensive technical details, chemical application procedures, specifications, and project scope..."
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-medium text-slate-900 outline-none leading-relaxed"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Displayed when visitors click &quot;Explore Service&quot; to view the dedicated service detail page.
              </p>
            </div>

            {/* Service Image (Cloud Upload or URL) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                  Service Feature Image
                </label>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setImageInputMode("upload")}
                    className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      imageInputMode === "upload"
                        ? "bg-orange-100 text-orange-700 border border-orange-200"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Upload Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageInputMode("url")}
                    className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      imageInputMode === "url"
                        ? "bg-orange-100 text-orange-700 border border-orange-200"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Image URL
                  </button>
                </div>
              </div>

              {imageInputMode === "upload" ? (
                <div className="border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-2xl p-6 text-center transition-colors bg-slate-50/40">
                  <input
                    type="file"
                    id="service-image-upload"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageFileChange}
                    className="hidden"
                    disabled={isUploading}
                  />
                  <label
                    htmlFor="service-image-upload"
                    className="flex flex-col items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
                      {isUploading ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
                    </span>
                    <p className="text-xs font-bold text-slate-800">
                      {isUploading ? "Uploading to Cloud Storage..." : "Click to browse image or drag here"}
                    </p>
                    <p className="text-[11px] text-slate-400">PNG, JPG, or WebP up to 5MB</p>
                  </label>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <LinkIcon size={16} />
                    </span>
                    <input
                      type="url"
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      placeholder="https://images.example.com/services/epoxy.webp"
                      className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-orange-500 outline-none font-medium"
                    />
                  </div>
                </div>
              )}

              {/* Image Preview Thumbnail */}
              {image && (
                <div className="relative w-full h-40 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                  <Image
                    src={image}
                    alt="Service Preview"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                  <div className="absolute top-2 right-2 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-black/60 text-white text-[10px] font-bold backdrop-blur-sm">
                      Active Thumbnail
                    </span>
                    <button
                      type="button"
                      onClick={() => setImage("")}
                      className="p-1 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors shadow-sm cursor-pointer"
                      title="Remove image"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Key Features / Highlights (Dynamic Tag List) */}
            <div className="space-y-3">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                Key Deliverables &amp; Technical Capabilities
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddFeature();
                    }
                  }}
                  placeholder="e.g. Factory-grade chemical warranty, Anti-slip floor finishing..."
                  className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-orange-500 outline-none font-medium"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddFeature}
                  className="rounded-xl border-slate-300 font-bold text-xs gap-1.5 h-10 px-4 cursor-pointer"
                >
                  <Plus size={15} /> Add
                </Button>
              </div>

              {features.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {features.map((feat, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-orange-50 border border-orange-100 text-orange-950 text-xs font-medium"
                    >
                      <span>{feat}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(idx)}
                        className="text-orange-400 hover:text-orange-700 transition-colors cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Service Showcase Gallery Images */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Service Gallery Images (Optional Showcase)
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer">
                  <Upload size={12} />
                  <span>{isUploadingGallery ? "Uploading..." : "Upload Image"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingGallery}
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={galleryUrlInput}
                  onChange={(e) => setGalleryUrlInput(e.target.value)}
                  placeholder="Or paste gallery image URL (https://...)"
                  className="flex-1 h-9 px-3 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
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
                      className="relative aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 bg-white"
                    >
                      <Image src={imgUrl} alt={`Service Gallery ${idx + 1}`} fill className="object-cover" />
                      <button
                        type="button"
                        onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                        title="Remove image"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step-by-Step Execution Process */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Step-by-Step Execution Breakdown (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleInsertDefaultProcessSteps}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-800 text-[11px] font-bold cursor-pointer"
                  >
                    <Sparkles size={12} /> Load 4-Step Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setProcessSteps((prev) => [...prev, { title: "", description: "" }])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Plus size={12} /> Add Step
                  </button>
                </div>
              </div>
              {processSteps.map((step, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) =>
                        setProcessSteps((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s))
                        )
                      }
                      placeholder={`Step ${idx + 1} Title`}
                      className="flex-1 h-8 px-3 text-xs font-bold rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setProcessSteps((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      title="Remove step"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={step.description}
                    onChange={(e) =>
                      setProcessSteps((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, description: e.target.value } : s))
                      )
                    }
                    placeholder="Explain what happens during this step..."
                    className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:border-orange-500 outline-none"
                  />
                </div>
              ))}
            </div>

            {/* Technical Specifications */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Technical Specifications Table (Optional)
                </label>
                <button
                  type="button"
                  onClick={() => setSpecifications((prev) => [...prev, { label: "", value: "" }])}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                >
                  <Plus size={12} /> Add Spec Row
                </button>
              </div>
              {specifications.map((spec, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={spec.label}
                    onChange={(e) =>
                      setSpecifications((prev) =>
                        prev.map((sp, i) => (i === idx ? { ...sp, label: e.target.value } : sp))
                      )
                    }
                    placeholder="Label (e.g. Turnaround)"
                    className="w-1/3 h-9 px-3 text-xs font-bold rounded-lg border border-slate-200 bg-white focus:border-orange-500 outline-none"
                  />
                  <input
                    type="text"
                    value={spec.value}
                    onChange={(e) =>
                      setSpecifications((prev) =>
                        prev.map((sp, i) => (i === idx ? { ...sp, value: e.target.value } : sp))
                      )
                    }
                    placeholder="Value (e.g. 24-72 hours nationwide)"
                    className="flex-1 h-9 px-3 text-xs rounded-lg border border-slate-200 bg-white focus:border-orange-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecifications((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                    title="Remove specification"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-slate-50/95 backdrop-blur-md px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-3 rounded-b-3xl">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border-slate-300 font-bold text-xs h-10 px-5 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs h-10 px-6 gap-2 shadow-lg shadow-orange-900/20 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : isEditing ? (
                "Update Service"
              ) : (
                "Create Service"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
