"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Service } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  ExternalLink,
  Edit,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Tag,
  Briefcase,
  Layers,
  ArrowRight,
} from "lucide-react";

interface ServiceDetailModalProps {
  service: Service | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
}

export default function ServiceDetailModal({
  service,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: ServiceDetailModalProps) {
  if (!service) return null;

  const isActive = service.isActive !== false;
  const features = Array.isArray(service.features) ? service.features : [];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[90vw] sm:w-full sm:max-w-[60vw] max-h-[92vh] overflow-y-auto p-0 rounded-3xl bg-white border border-slate-200 shadow-2xl">
        {/* Banner with Image */}
        <div className="relative w-full h-56 sm:h-72 bg-slate-900 overflow-hidden">
          <Image
            src={service.image || "/images/placeholder.webp"}
            alt={service.title}
            fill
            className="object-cover opacity-85"
            sizes="(max-width: 768px) 100vw, 60vw"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors z-20 cursor-pointer"
          >
            <X size={18} />
          </button>

          {/* Top badges */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-orange-600/90 text-white text-[11px] font-black uppercase tracking-wider backdrop-blur-md shadow-sm">
              Priority #{service.priority || 1}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider backdrop-blur-md shadow-sm ${
                isActive
                  ? "bg-emerald-600/90 text-white"
                  : "bg-slate-700/90 text-slate-200"
              }`}
            >
              {isActive ? "Live on Storefront" : "Draft / Inactive"}
            </span>
          </div>

          {/* Title and metadata on hero bottom */}
          <div className="absolute bottom-4 left-4 right-4 z-10">
            <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight drop-shadow-md">
              {service.title}
            </h2>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs font-mono text-orange-300 font-semibold bg-orange-950/60 px-2 py-0.5 rounded-lg border border-orange-500/20">
                /services/{service.slug}
              </span>
              {service.createdAt && (
                <span className="text-[11px] text-slate-300 flex items-center gap-1 font-medium">
                  <Calendar size={12} /> Created: {new Date(service.createdAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Card Summary Quote Callout */}
          {service.shortDescription && (
            <div className="bg-orange-50/70 border-l-4 border-orange-500 p-4 rounded-r-2xl">
              <p className="text-xs font-black uppercase tracking-wider text-orange-900 mb-1">
                Card Preview Summary
              </p>
              <p className="text-sm text-slate-800 leading-relaxed font-medium">
                {service.shortDescription}
              </p>
            </div>
          )}

          {/* Full Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
              Full Technical Description
            </h3>
            <div className="bg-slate-50/60 p-5 rounded-2xl border border-slate-100 prose prose-slate max-w-none text-sm text-slate-700 leading-relaxed whitespace-pre-line font-normal">
              {service.description}
            </div>
          </div>

          {/* Features / Deliverables list */}
          {features.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Key Deliverables &amp; Technical Scope
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {features.map((feat, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs font-medium text-slate-800"
                  >
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 bg-slate-50/95 backdrop-blur-md px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3 rounded-b-3xl">
          <div className="flex items-center gap-2">
            <Link
              href={`/services/${service.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-orange-600 transition-colors px-3 py-2 rounded-xl hover:bg-slate-200/50"
            >
              <ExternalLink size={14} /> View Live Page
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(service)}
              className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 font-bold text-xs h-9 px-3 gap-1.5 cursor-pointer"
            >
              <Trash2 size={14} /> Delete
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onClose();
                onEdit(service);
              }}
              className="rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs h-9 px-4 gap-1.5 shadow-md shadow-orange-900/20 cursor-pointer"
            >
              <Edit size={14} /> Edit Service
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
