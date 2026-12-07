"use client";

import React from "react";
import { usePathname } from "next/navigation";
import ServiceDetailClient from "@/components/reusables/services/ServiceDetailClient";

export default function ServiceFallbackViewPage() {
  const pathname = usePathname() || "";
  const slug = pathname.replace(/^\/services\/?/, "").split("/")[0] || "";

  return (
    <ServiceDetailClient
      initialService={null}
      initialAllServices={[]}
      slug={decodeURIComponent(slug)}
    />
  );
}
