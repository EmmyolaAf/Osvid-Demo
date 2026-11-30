"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Service } from "@/types";
import {
  subscribeToServices,
  saveServiceToDb,
  deleteServiceFromDb,
  toggleServiceStatusInDb,
} from "@/lib/firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import ServiceFormModal from "@/components/dashboard/services/ServiceFormModal";
import ServiceDetailModal from "@/components/dashboard/services/ServiceDetailModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Briefcase,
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
  Layers,
  Sparkles,
  ArrowUpDown,
  Filter,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

export default function ServicesDashboardPage() {
  const { user, userProfile, isAdmin } = useAuth();

  // State
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<Service | null>(null);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedServiceForDetail, setSelectedServiceForDetail] = useState<Service | null>(null);

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 1. Real-time Firestore subscription
  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = subscribeToServices(
      (realtimeServices) => {
        setServices(realtimeServices);
        setIsLoading(false);
      },
      (err) => {
        console.warn("Could not subscribe to services:", err);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // 2. Filtered & Sorted services
  const filteredServices = useMemo(() => {
    return services
      .filter((s) => {
        // Status filter
        if (statusFilter === "active" && s.isActive === false) return false;
        if (statusFilter === "inactive" && s.isActive !== false) return false;

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = (s.title || "").toLowerCase().includes(q);
          const matchSlug = (s.slug || "").toLowerCase().includes(q);
          const matchShort = (s.shortDescription || "").toLowerCase().includes(q);
          const matchDesc = (s.description || "").toLowerCase().includes(q);
          const matchFeatures = Array.isArray(s.features) && s.features.some((f) => f.toLowerCase().includes(q));
          return matchTitle || matchSlug || matchShort || matchDesc || matchFeatures;
        }

        return true;
      })
      .sort((a, b) => (Number(a.priority) || 999) - (Number(b.priority) || 999));
  }, [services, searchQuery, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    const total = services.length;
    const active = services.filter((s) => s.isActive !== false).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [services]);

  // Handlers
  const handleCreateNew = () => {
    setServiceToEdit(null);
    setIsFormModalOpen(true);
  };

  const handleEdit = (service: Service) => {
    setServiceToEdit(service);
    setIsFormModalOpen(true);
  };

  const handleViewDetails = (service: Service) => {
    setSelectedServiceForDetail(service);
    setIsDetailModalOpen(true);
  };

  const handleOpenDelete = (service: Service) => {
    setServiceToDelete(service);
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!serviceToDelete) return;
    const id = serviceToDelete._id || serviceToDelete.id;
    if (!id) return;

    setIsDeleting(true);
    try {
      const res = await deleteServiceFromDb(id);
      if (res.success) {
        toast.success(`Service "${serviceToDelete.title}" deleted.`);
        setIsDeleteConfirmOpen(false);
        setServiceToDelete(null);
        if (selectedServiceForDetail?._id === id) {
          setIsDetailModalOpen(false);
          setSelectedServiceForDetail(null);
        }
      } else {
        toast.error(res.error || "Failed to delete service.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete service.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (service: Service) => {
    const id = service._id || service.id;
    if (!id) return;
    const current = service.isActive !== false;
    try {
      const res = await toggleServiceStatusInDb(id, current);
      if (res.success) {
        toast.success(`Service is now ${!current ? "Live" : "Hidden"}.`);
      } else {
        toast.error(res.error || "Failed to update status.");
      }
    } catch (err: any) {
      toast.error("Error toggling status.");
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Services &amp; Offerings
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-orange-100 text-orange-800 border border-orange-200">
              {stats.total} Total
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Create, update, and manage the chemical application services rendered by OSVID Chemicals.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/services"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:text-orange-600 transition-colors shadow-sm"
          >
            <ExternalLink size={14} /> View Storefront Page
          </Link>

          <Button
            onClick={handleCreateNew}
            className="rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs h-10 px-4 gap-1.5 shadow-md shadow-orange-900/20 cursor-pointer"
          >
            <Plus size={16} /> Add New Service
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Total Services</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.total}</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Catalogue offerings</p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-700 flex items-center justify-center border border-slate-100">
            <Briefcase size={22} />
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-emerald-600">Live on Storefront</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.active}</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Visible to customers</p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <CheckCircle2 size={22} />
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Drafts / Inactive</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.inactive}</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Hidden from website</p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-500 flex items-center justify-center border border-slate-100">
            <AlertCircle size={22} />
          </span>
        </div>
      </div>

      {/* Search, Filter & View Controls */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search services by title, slug, or keywords..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-orange-500 outline-none font-medium text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Status filter tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === "all" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
              }`}
            >
              All ({stats.total})
            </button>
            <button
              onClick={() => setStatusFilter("active")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === "active" ? "bg-white text-emerald-700 shadow-xs" : "hover:text-slate-900"
              }`}
            >
              Active ({stats.active})
            </button>
            <button
              onClick={() => setStatusFilter("inactive")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === "inactive" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
              }`}
            >
              Inactive ({stats.inactive})
            </button>
          </div>

          {/* View toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-slate-600">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === "grid" ? "bg-white text-orange-600 shadow-xs" : "hover:text-slate-900"
              }`}
              title="Grid View (Cards)"
              aria-label="Grid view"
            >
              <Grid3X3 size={16} />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === "table" ? "bg-white text-orange-600 shadow-xs" : "hover:text-slate-900"
              }`}
              title="Table View (List)"
              aria-label="Table view"
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Services List Content */}
      {isLoading ? (
        <div className="bg-white rounded-3xl p-16 text-center border border-slate-200">
          <Loader2 size={32} className="animate-spin text-orange-600 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-700">Loading services catalogue...</p>
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 text-center border border-slate-200/80 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-4 border border-orange-100">
            <Briefcase size={28} />
          </div>
          <h3 className="text-lg font-black text-slate-900">No Services Found</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1 mb-6">
            {searchQuery
              ? `No services match your search "${searchQuery}". Try clearing your filters.`
              : "No services have been configured yet. Add your first service offering to display it on the website."}
          </p>
          {searchQuery ? (
            <Button
              variant="outline"
              onClick={() => setSearchQuery("")}
              className="rounded-xl border-slate-300 font-bold text-xs"
            >
              Clear Search Query
            </Button>
          ) : (
            <Button
              onClick={handleCreateNew}
              className="rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs px-5 shadow-md shadow-orange-900/20"
            >
              <Plus size={16} /> Add First Service
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        /* ======================================================== */
        /* 1. GRID / CARD VIEW                                      */
        /* ======================================================== */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => {
            const isActive = service.isActive !== false;
            const previewText = service.shortDescription || service.description || "";
            const features = Array.isArray(service.features) ? service.features : [];

            return (
              <div
                key={service._id || service.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
              >
                {/* Image Section */}
                <div
                  className="relative w-full h-48 bg-slate-100 overflow-hidden cursor-pointer"
                  onClick={() => handleViewDetails(service)}
                >
                  <Image
                    src={service.image || "/images/placeholder.webp"}
                    alt={service.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/20" />

                  {/* Priority & Status Badges */}
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-black uppercase tracking-wider backdrop-blur-md">
                      #{service.priority || 1}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleStatus(service);
                      }}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md transition-all cursor-pointer ${
                        isActive
                          ? "bg-emerald-600/90 text-white hover:bg-emerald-700"
                          : "bg-slate-700/90 text-slate-200 hover:bg-slate-800"
                      }`}
                    >
                      {isActive ? "Active" : "Hidden"}
                    </button>
                  </div>

                  {/* Title overlay on bottom of image */}
                  <div className="absolute bottom-3 left-3 right-3">
                    <h3 className="text-base font-black text-white leading-tight drop-shadow-sm">
                      {service.title}
                    </h3>
                    <span className="text-[10px] font-mono text-orange-200 font-medium">
                      /services/{service.slug}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 mb-3 font-normal">
                      {previewText}
                    </p>

                    {/* Features chips */}
                    {features.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {features.slice(0, 3).map((feat, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium truncate max-w-[150px]"
                          >
                            {feat}
                          </span>
                        ))}
                        {features.length > 3 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-orange-50 text-orange-700 text-[10px] font-bold">
                            +{features.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewDetails(service)}
                      className="rounded-xl border-slate-200 text-slate-700 hover:text-orange-600 text-xs font-bold h-8 px-3 gap-1 cursor-pointer"
                    >
                      <Eye size={13} /> View
                    </Button>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEdit(service)}
                        className="rounded-xl text-slate-600 hover:text-orange-600 hover:bg-orange-50 text-xs font-bold h-8 px-2.5 gap-1 cursor-pointer"
                      >
                        <Edit size={13} /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenDelete(service)}
                        className="rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 text-xs font-bold h-8 px-2 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ======================================================== */
        /* 2. TABLE VIEW                                            */
        /* ======================================================== */
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-black uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 w-16">Rank</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Card Preview</th>
                  <th className="py-3 px-4 w-28">Status</th>
                  <th className="py-3 px-4 text-right w-40">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredServices.map((service) => {
                  const isActive = service.isActive !== false;
                  return (
                    <tr
                      key={service._id || service.id}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-500">
                        #{service.priority || 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            <Image
                              src={service.image || "/images/placeholder.webp"}
                              alt={service.title}
                              fill
                              className="object-cover"
                              sizes="48px"
                            />
                          </div>
                          <div className="min-w-0">
                            <p
                              className="font-bold text-slate-900 hover:text-orange-600 cursor-pointer truncate max-w-xs"
                              onClick={() => handleViewDetails(service)}
                            >
                              {service.title}
                            </p>
                            <p className="font-mono text-[11px] text-slate-400">
                              /services/{service.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                        {service.shortDescription || service.description}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(service)}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {isActive ? "Active" : "Hidden"}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleViewDetails(service)}
                            className="h-8 w-8 p-0 rounded-lg text-slate-600 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                            title="View details"
                          >
                            <Eye size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(service)}
                            className="h-8 w-8 p-0 rounded-lg text-slate-600 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                            title="Edit service"
                          >
                            <Edit size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenDelete(service)}
                            className="h-8 w-8 p-0 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete service"
                          >
                            <Trash2 size={14} />
                          </Button>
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

      {/* Service Form Modal (Create / Edit) */}
      <ServiceFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setServiceToEdit(null);
        }}
        serviceToEdit={serviceToEdit}
        onSave={saveServiceToDb}
      />

      {/* Service Detail Modal */}
      <ServiceDetailModal
        service={selectedServiceForDetail}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedServiceForDetail(null);
        }}
        onEdit={(serv) => {
          setIsDetailModalOpen(false);
          handleEdit(serv);
        }}
        onDelete={(serv) => {
          setIsDetailModalOpen(false);
          handleOpenDelete(serv);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="w-[90vw] sm:w-full sm:max-w-md p-6 rounded-3xl bg-white border border-slate-200 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-3 border border-red-100">
              <Trash2 size={22} />
            </div>
            <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
              Delete Service Offering?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 font-medium leading-relaxed">
              Are you sure you want to delete &quot;{serviceToDelete?.title}&quot;? This will immediately remove it from the public services catalog on the website.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4 flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setIsDeleteConfirmOpen(false)}
              className="rounded-xl border-slate-300 font-bold text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs gap-1.5 shadow-md shadow-red-900/20"
            >
              {isDeleting ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Deleting...
                </>
              ) : (
                "Yes, Delete Service"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
