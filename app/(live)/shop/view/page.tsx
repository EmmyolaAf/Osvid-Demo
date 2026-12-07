"use client";

import React from "react";
import { usePathname } from "next/navigation";
import ProductDetailsView from "@/app/(live)/shop/[slug]/ProductDetailsView";

export default function ProductFallbackViewPage() {
  const pathname = usePathname() || "";
  const slug = pathname.replace(/^\/shop\/?/, "").split("/")[0] || "";

  return (
    <ProductDetailsView
      initialProduct={null}
      slug={decodeURIComponent(slug)}
    />
  );
}
