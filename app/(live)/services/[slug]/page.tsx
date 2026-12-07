import { Metadata } from "next";
import { getServices, getServiceBySlug } from "@/lib/server/storefront";
import { Service } from "@/types";
import ServiceDetailClient from "@/components/reusables/services/ServiceDetailClient";

interface ServiceDetailPageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const res = await getServices();
  const list = res.success && Array.isArray(res.data) ? res.data : [];
  return list.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: ServiceDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getServiceBySlug(slug);

  if (!result.success || !result.data) {
    return {
      title: "Industrial Service | OSVID LTD",
      description: "Industrial supplies, technical application and utility solutions by OSVID LTD.",
    };
  }

  const service = result.data;

  return {
    title: `${service.title} | OSVID LTD Services`,
    description: service.shortDescription
      ? service.shortDescription.substring(0, 160)
      : service.description
      ? service.description.substring(0, 160).replace(/<[^>]*>?/gm, "") + "..."
      : `Learn more about ${service.title} specialized industrial and utility services.`,
    openGraph: {
      images: service.image ? [service.image] : [],
    },
  };
}

export default async function ServiceDetailPage({
  params,
}: ServiceDetailPageProps) {
  const { slug } = await params;

  const [allServicesRes, serviceRes] = await Promise.all([
    getServices(),
    getServiceBySlug(slug),
  ]);

  const allServices: Service[] = allServicesRes.success ? allServicesRes.data : [];
  const matchedFromList = allServices.find((s) => s.slug === slug || s._id === slug) || null;
  const service = (serviceRes.success && serviceRes.data) || matchedFromList;

  return (
    <ServiceDetailClient
      initialService={service}
      initialAllServices={allServices}
      slug={slug}
    />
  );
}
