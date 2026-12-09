import { NextResponse } from "next/server";
import { COMPANY_PICKUP_LOCATIONS } from "@/providers/CheckoutProvider";
import { adminDb } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snap = await adminDb.collection("pickup_locations").get();
    if (!snap.empty) {
      const locations = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name || "",
            address: data.address || "",
            city: data.city || "",
            state: data.state || "",
            phone: data.phone || "",
            businessHours: data.businessHours || "",
            isActive: data.isActive !== false,
          };
        })
        .filter((loc) => loc.isActive !== false)
        .sort((a, b) => a.name.localeCompare(b.name));

      return NextResponse.json(locations, {
        headers: {
          "Cache-Control": "no-store",
        },
      });
    }
  } catch (err) {
    console.warn("GET /api/pickup-locations Firestore fallback:", err);
  }

  return NextResponse.json(COMPANY_PICKUP_LOCATIONS, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
