"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  DEFAULT_PICKUP_LOCATIONS,
  PickupLocationRecord,
  subscribeToPickupLocations,
  savePickupLocationToDb,
  deletePickupLocationFromDb,
} from "@/lib/firebase/firestore";
import { normalizeManagerPermissions } from "@/types/auth";
import {
  MapPin,
  Plus,
  Edit,
  Trash2,
  Clock,
  Phone,
  Loader2,
  Store,
  CheckCircle,
  XCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export default function PickupLocationsDashboardPage() {
  const { userProfile, isAdmin, isSuperAdmin } = useAuth();
  const [locations, setLocations] = useState<PickupLocationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<PickupLocationRecord | null>(null);
  const [form, setForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    phone: "",
    businessHours: "",
    isActive: true,
  });

  const perms = userProfile?.permissions
    ? normalizeManagerPermissions(userProfile.permissions)
    : undefined;
  const canEditLocations =
    isAdmin ||
    isSuperAdmin ||
    Boolean(perms?.canManageOrders) ||
    Boolean(perms?.canManageWebsite);
  const canDeleteLocations = isAdmin || isSuperAdmin;

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToPickupLocations(
      (items) => {
        setLocations(items);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const openAddModal = () => {
    setEditingLocation(null);
    setForm({
      name: "",
      address: "",
      city: "",
      state: "",
      phone: "",
      businessHours: "Mon-Sat: 8am-5pm",
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (loc: PickupLocationRecord) => {
    setEditingLocation(loc);
    setForm({
      name: loc.name || "",
      address: loc.address || "",
      city: loc.city || "",
      state: loc.state || "",
      phone: loc.phone || "",
      businessHours: loc.businessHours || "",
      isActive: loc.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditLocations) {
      toast.error("You do not have permission to manage pickup locations.");
      return;
    }
    if (!form.name.trim() || !form.address.trim()) {
      toast.error("Location name and full street address are required.");
      return;
    }

    try {
      setSaving(true);
      const res = await savePickupLocationToDb({
        id: editingLocation?.id,
        name: form.name.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        phone: form.phone.trim(),
        businessHours: form.businessHours.trim(),
        isActive: form.isActive,
        createdAt: editingLocation?.createdAt,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to save pickup location.");
        return;
      }

      toast.success(
        editingLocation
          ? `Updated pickup location "${res.data?.name}".`
          : `Added pickup location "${res.data?.name}".`
      );
      setIsModalOpen(false);
      setEditingLocation(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save pickup location.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (loc: PickupLocationRecord) => {
    if (!canEditLocations) {
      toast.error("You do not have permission to update pickup locations.");
      return;
    }
    const nextActive = loc.isActive === false;
    const res = await savePickupLocationToDb({
      ...loc,
      isActive: nextActive,
    });
    if (!res.success) {
      toast.error(res.error || "Failed to update status.");
      return;
    }
    toast.success(
      `"${loc.name}" is now ${nextActive ? "active on checkout" : "hidden from checkout"}.`
    );
  };

  const handleDelete = async (loc: PickupLocationRecord) => {
    if (!canDeleteLocations) {
      toast.error("Only administrators can delete pickup locations.");
      return;
    }
    if (!confirm(`Delete pickup location "${loc.name}"? Customers will no longer see it at checkout.`)) {
      return;
    }
    const res = await deletePickupLocationFromDb(loc.id);
    if (!res.success) {
      toast.error(res.error || "Failed to delete pickup location.");
      return;
    }
    toast.success(`Deleted "${loc.name}".`);
  };

  const handleSeedDefaults = async () => {
    if (!canEditLocations) return;
    try {
      setSeeding(true);
      for (const hub of DEFAULT_PICKUP_LOCATIONS) {
        await savePickupLocationToDb(hub);
      }
      toast.success("Loaded the 4 official company pickup hubs into Firestore.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to load default pickup hubs.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
            <MapPin size={22} />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Pickup Locations
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Add, edit, or toggle official pickup addresses shown to customers during checkout
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {locations.length === 0 && canEditLocations && (
            <Button
              variant="outline"
              onClick={handleSeedDefaults}
              disabled={seeding}
              className="rounded-xl text-xs font-bold h-10 px-4 border-slate-300"
            >
              {seeding ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-1.5 text-orange-600" />
              )}
              Restore Default 4 Hubs
            </Button>
          )}
          {canEditLocations && (
            <Button
              onClick={openAddModal}
              className="bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md shadow-orange-600/20 flex items-center gap-2 h-10 px-4 text-xs"
            >
              <Plus size={16} />
              <span>Add Pickup Location</span>
            </Button>
          )}
        </div>
      </div>

      {/* Locations Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-orange-600 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">
            Loading pickup hubs from Firestore...
          </p>
        </div>
      ) : locations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center px-4">
          <Store className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            No custom pickup locations configured yet
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
            Restore the 4 default company pickup addresses to edit them here, or add a brand-new pickup branch.
          </p>
          {canEditLocations && (
            <div className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                onClick={handleSeedDefaults}
                disabled={seeding}
                className="rounded-xl text-xs font-bold"
              >
                Restore Default 4 Hubs
              </Button>
              <Button
                onClick={openAddModal}
                className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold"
              >
                <Plus size={14} className="mr-1.5" />
                Add Pickup Location
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {locations.map((loc) => {
            const isActive = loc.isActive !== false;
            return (
              <div
                key={loc.id}
                className={`bg-white rounded-2xl border p-5 shadow-sm transition-all flex flex-col justify-between gap-4 ${
                  isActive ? "border-slate-200" : "border-slate-200/70 opacity-75 bg-slate-50"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive
                            ? "bg-orange-100 text-orange-600"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        <Store size={18} />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900 leading-snug">
                          {loc.name}
                        </h3>
                        {(loc.city || loc.state) && (
                          <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {[loc.city, loc.state].filter(Boolean).join(", ")}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleActive(loc)}
                      disabled={!canEditLocations}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                        isActive
                          ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                          : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                      }`}
                      title="Click to toggle visibility on checkout"
                    >
                      {isActive ? (
                        <>
                          <CheckCircle size={12} />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <XCircle size={12} />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                    <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
                    <span>{loc.address}</span>
                  </p>

                  <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                    {loc.businessHours && (
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-slate-400" />
                        {loc.businessHours}
                      </span>
                    )}
                    {loc.phone && (
                      <span className="flex items-center gap-1.5">
                        <Phone size={13} className="text-slate-400" />
                        {loc.phone}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  {canEditLocations && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(loc)}
                      className="rounded-xl text-xs font-semibold h-8 px-3"
                    >
                      <Edit size={13} className="mr-1.5" />
                      Edit Address
                    </Button>
                  )}
                  {canDeleteLocations && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(loc)}
                      className="rounded-xl text-xs font-semibold h-8 px-3 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 size={13} className="mr-1.5" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => {
          setIsModalOpen(open);
          if (!open) setEditingLocation(null);
        }}
      >
        <DialogContent className="sm:max-w-lg bg-white rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-orange-600" />
              {editingLocation ? "Edit Pickup Location" : "Add New Pickup Location"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 mt-2">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Branch / Outlet Name <span className="text-rose-500">*</span>
              </label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. IKEJA WAREHOUSE & PICKUP HUB"
                required
                className="rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Full Street Address <span className="text-rose-500">*</span>
              </label>
              <textarea
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="e.g. Plot 14 Oba Akran Avenue, Ikeja, Lagos State"
                required
                rows={3}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  City / Area
                </label>
                <Input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Ikeja"
                  className="rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  State
                </label>
                <Input
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  placeholder="e.g. Lagos"
                  className="rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Business Hours
                </label>
                <Input
                  value={form.businessHours}
                  onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
                  placeholder="e.g. Mon-Sat: 8am-5pm"
                  className="rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Contact Phone
                </label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="e.g. +234 800 000 0000"
                  className="rounded-xl text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500"
              />
              <span className="text-xs font-semibold text-slate-700">
                Visible to customers at checkout (Active)
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold px-5"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : editingLocation ? (
                  "Save Changes"
                ) : (
                  "Create Location"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
