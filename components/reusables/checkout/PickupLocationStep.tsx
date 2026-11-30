// components/checkout/PickupLocationStep.tsx
"use client";

import { useState } from "react";
import { MapPin, Check, Loader2, Store, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCheckout } from "@/providers/CheckoutProvider";

export function PickupLocationStep() {
  const {
    checkoutData,
    updateCheckoutData,
    goToNextStep,
    goToPrevStep,
    pickupLocations,
    isLoadingLocations,
  } = useCheckout();

  const [selectedId, setSelectedId] = useState(
    checkoutData.pickupLocationId || ""
  );

  const handleSelect = (id: string) => {
    setSelectedId(id);
    updateCheckoutData({ pickupLocationId: id });
  };

  const handleContinue = () => {
    if (!selectedId) return;
    goToNextStep();
  };

  if (isLoadingLocations) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-orange-600" />
        <p className="text-sm text-slate-500 font-medium">Loading official pickup hubs...</p>
      </div>
    );
  }

  if (!pickupLocations?.length) {
    return (
      <div className="text-center py-12 space-y-4">
        <MapPin className="h-12 w-12 text-gray-400 mx-auto" />
        <h3 className="text-xl font-bold">No pickup centers available</h3>
        <p className="text-gray-600 mb-6">
          We couldn&apos;t load any pickup hubs at this moment.
        </p>
        <Button onClick={goToPrevStep} variant="outline">
          Go Back
        </Button>
      </div>
    );
  }

  const selectedLocation = pickupLocations.find((loc) => loc.id === selectedId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Select Official Pickup Hub</h2>
        <p className="text-gray-600 text-sm mt-1">
          Select any of our company outlets or factory depots to pick up your order directly at zero delivery fee.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pickupLocations.map((location) => {
          const isSelected = selectedId === location.id;
          return (
            <div
              key={location.id}
              onClick={() => handleSelect(location.id)}
              className={`p-4 sm:p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                isSelected
                  ? "border-orange-600 bg-orange-50/60 shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`size-10 rounded-xl grid place-items-center shrink-0 ${
                    isSelected
                      ? "bg-orange-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Store className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-slate-900 leading-snug">
                      {location.name}
                    </h3>
                    {isSelected && (
                      <span className="shrink-0 size-5 rounded-full bg-orange-600 text-white grid place-items-center">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {location.address}
                  </p>

                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 mt-3 pt-2.5 border-t border-slate-100">
                    <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span>{location.businessHours || "Mon-Sat: 8:00 AM - 5:00 PM"}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedLocation && (
        <div className="p-4 bg-orange-50/80 border border-orange-200 rounded-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-orange-600 shrink-0" />
            <div>
              <p className="text-xs text-orange-800 font-bold">Selected Pickup Destination:</p>
              <p className="text-xs font-semibold text-slate-800 mt-0.5">
                {selectedLocation.name} - {selectedLocation.address}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={goToPrevStep} className="rounded-xl text-xs font-semibold">
          Back
        </Button>
        <Button
          onClick={handleContinue}
          disabled={!selectedId}
          className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold px-6"
        >
          Continue to Summary
        </Button>
      </div>
    </div>
  );
}
