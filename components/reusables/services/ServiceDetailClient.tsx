"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Layers,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Wrench,
  AlertCircle,
} from "lucide-react";
import { Service } from "@/types";
import companyData from "@/data/company";
import { subscribeToServices } from "@/lib/firebase/firestore";
import { getServices as getClientServices } from "@/lib/firebase/storefront";
import { Button } from "@/components/ui/button";
import ServiceCategoryCard from "@/components/reusables/cards/ServiceCategoryCard";
import CTASection from "@/components/reusables/sections/cta";
import QuoteRequestModal from "@/components/reusables/forms/QuoteRequestModal";

interface ServiceDetailClientProps {
  initialService: Service | null;
  initialAllServices: Service[];
  slug: string;
}

const DEFAULT_GALLERY_IMAGES = [
  "/images/ceramic-flooring.jpg",
  "/images/epoxy-resin.jpg",
  "/images/about-page.jpg",
  "/images/why-osvid.webp",
];

function buildProcessSteps(service: Service): Array<{ title: string; description: string }> {
  if (Array.isArray(service.processSteps) && service.processSteps.length > 0) {
    return service.processSteps;
  }

  return [
    {
      title: "01. Technical Assessment & Site Inspection",
      description: `Our engineering team conducts a thorough evaluation of your site conditions, substrate moisture, load requirements, and operational schedule before specifying ${service.title}.`,
    },
    {
      title: "02. Specification & Material Preparation",
      description:
        "We prepare industrial-grade materials, batch-verified formulations, and surface prep tooling tailored to your exact project environment and compliance standards.",
    },
    {
      title: "03. Precision Execution & On-Site Supervision",
      description:
        "Certified OSVID technicians execute the installation, supply, or treatment under strict quality control checkpoints for uniform thickness, bonding, and finish.",
    },
    {
      title: "04. Testing, Cure Verification & Handover",
      description:
        "Final adhesion, finish, and operational readiness checks are completed before formal sign-off, accompanied by maintenance guidelines and after-sales support.",
    },
  ];
}

function buildFeaturesList(service: Service): string[] {
  if (Array.isArray(service.features) && service.features.length > 0) {
    return service.features;
  }

  return [
    "Industrial-grade materials & batch quality assurance",
    "Experienced technical & field application specialists",
    "Minimal operational downtime & scheduled execution",
    "Comprehensive substrate preparation & testing",
    "Dedicated technical support & post-project warranty",
    "Scalable for commercial, warehouse, and industrial sites",
  ];
}

function buildSpecifications(service: Service): Array<{ label: string; value: string }> {
  if (Array.isArray(service.specifications) && service.specifications.length > 0) {
    return service.specifications;
  }

  return [
    { label: "Service Category", value: service.title },
    { label: "Delivery Coverage", value: "Nationwide across Nigeria (Lagos, Onitsha, Abuja & Regional Sites)" },
    { label: "Quality Standard", value: "ASTM / ISO-aligned industrial & utility execution protocols" },
    { label: "Turnaround Window", value: "Rapid mobilization within 24–72 hours of project confirmation" },
    { label: "Technical Consultation", value: "On-site inspection, sample testing & formal BOQ / RFQ quote" },
  ];
}

export default function ServiceDetailClient({
  initialService,
  initialAllServices,
  slug,
}: ServiceDetailClientProps) {
  const [allServices, setAllServices] = useState<Service[]>(initialAllServices);
  const [service, setService] = useState<Service | null>(initialService);
  const [loading, setLoading] = useState<boolean>(!initialService);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

  useEffect(() => {
    let active = true;

    if (!initialService) {
      getClientServices()
        .then((res) => {
          if (!active) return;
          if (res.success && Array.isArray(res.data)) {
            setAllServices(res.data);
            const matched = res.data.find((s) => s.slug === slug || s._id === slug) || null;
            setService(matched);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    const unsubscribe = subscribeToServices((realtimeList) => {
      if (!active) return;
      const liveServices = realtimeList.filter(
        (s) => s.isActive !== false && s.published !== false && s.isPublished !== false
      );
      if (liveServices.length > 0) {
        setAllServices(liveServices);
        const matched = liveServices.find(
          (s) => s.slug === slug || s._id === slug || (initialService?._id && s._id === initialService._id)
        );
        if (matched) {
          setService(matched);
        }
      }
      setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [slug, initialService]);

  const galleryImages = useMemo(() => {
    if (!service) return [];
    const list: string[] = [];
    if (service.image) list.push(service.image);
    if (Array.isArray(service.galleryImages)) {
      service.galleryImages.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    DEFAULT_GALLERY_IMAGES.forEach((fallbackImg) => {
      if (list.length < 4 && !list.includes(fallbackImg)) {
        list.push(fallbackImg);
      }
    });
    return list.slice(0, 4);
  }, [service]);

  if (loading) {
    return (
      <main className="min-h-[70vh] flex flex-col items-center justify-center p-8 text-center">
        <Loader2 className="w-10 h-10 text-osvid-orange animate-spin mb-4" />
        <h2 className="text-lg font-bold text-slate-900">Loading Service Details...</h2>
        <p className="text-xs text-slate-500 mt-1">Fetching full technical breakdown from database</p>
      </main>
    );
  }

  if (!service) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center py-20 px-4">
        <div className="max-w-md w-full bg-slate-50 border border-slate-200 rounded-3xl p-8 text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h1 className="text-xl font-black text-slate-900 mb-2">Service Not Found</h1>
          <p className="text-xs text-slate-600 mb-6">
            The industrial service you requested does not exist or may have been updated.
          </p>
          <Link href="/services">
            <Button className="bg-osvid-orange hover:bg-orange-600 text-white rounded-xl text-xs font-semibold gap-2">
              <ArrowLeft size={16} />
              Return to All Services
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  const currentIndex = allServices.findIndex((s) => s.slug === service.slug || s._id === service._id);
  const prevService = currentIndex > 0 ? allServices[currentIndex - 1] : null;
  const nextService =
    currentIndex >= 0 && currentIndex < allServices.length - 1
      ? allServices[currentIndex + 1]
      : null;
  const relatedServices = allServices.filter((s) => s.slug !== service.slug).slice(0, 3);

  const heroImageUrl = service.image || "/images/bgs/default-service-hero.jpg";
  const processSteps = buildProcessSteps(service);
  const features = buildFeaturesList(service);
  const specifications = buildSpecifications(service);

  const cleanDescription = (service.description || service.shortDescription || "")
    .replace(/—/g, " - ")
    .replace(/\s*\*\s*/g, " • ");

  const waMessage = encodeURIComponent(
    `Hello OSVID LTD, I would like a detailed consultation and quotation for your "${service.title}" service.`
  );

  return (
    <main className="min-h-screen bg-slate-50/50">
      {/* Top Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/" className="hover:text-osvid-orange font-medium">
              Home
            </Link>
            <span>/</span>
            <Link href="/services" className="hover:text-osvid-orange font-medium">
              Services
            </Link>
            <span>/</span>
            <span className="font-bold text-slate-900 truncate max-w-[240px] sm:max-w-none">
              {service.title}
            </span>
          </div>

          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 font-bold text-osvid-orange hover:text-orange-700 shrink-0"
          >
            <ArrowLeft size={14} />
            <span>All Services</span>
          </Link>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto py-8 md:py-12 px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-10">
        {/* Left Sidebar */}
        <aside className="w-full lg:w-80 xl:w-96 space-y-6 shrink-0 order-2 lg:order-1">
          <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <h2 className="text-xs font-black text-osvid-orange uppercase tracking-wider mb-4">
              Our Industrial Services
            </h2>
            <ul className="space-y-1.5">
              {allServices.map((sidebarService) => (
                <li key={sidebarService._id}>
                  <Link
                    href={`/services/${sidebarService.slug}`}
                    className={`block px-4 py-3 rounded-2xl font-bold text-sm transition-all duration-200 ${
                      sidebarService.slug === service.slug
                        ? "bg-osvid-orange text-white shadow-md shadow-orange-600/20"
                        : "text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                    }`}
                  >
                    {sidebarService.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Consultation Card */}
          <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-md space-y-4 sticky top-24">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-osvid-lime/20 text-lime-300 text-[11px] font-bold uppercase tracking-wider">
              <Wrench size={12} />
              Technical Desk
            </div>
            <h3 className="text-lg font-extrabold leading-snug">
              Need On-Site Inspection or Custom Quote?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Speak directly with our certified project engineers for site assessments, BOQ estimation, and scheduling.
            </p>

            <div className="space-y-2.5 pt-1 text-xs">
              <a
                href={`tel:${companyData.phone}`}
                className="flex items-center gap-2.5 text-slate-200 hover:text-orange-400 font-medium transition-colors"
              >
                <Phone size={14} className="text-osvid-orange shrink-0" />
                <span>{companyData.phone}</span>
              </a>
              <a
                href={`mailto:${companyData.email}`}
                className="flex items-center gap-2.5 text-slate-200 hover:text-orange-400 font-medium transition-colors truncate"
              >
                <Mail size={14} className="text-osvid-orange shrink-0" />
                <span className="truncate">{companyData.email}</span>
              </a>
            </div>

            <div className="pt-2 space-y-2">
              <Button
                type="button"
                onClick={() => setIsQuoteModalOpen(true)}
                className="w-full h-11 bg-osvid-orange hover:bg-orange-600 text-white font-bold rounded-xl text-xs gap-2 cursor-pointer"
              >
                <FileSpreadsheet size={15} />
                <span>Request Service Quote</span>
              </Button>
              <a
                href={`https://wa.me/2349121090303?text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-10 bg-transparent border-slate-700 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Chat with Engineer on WhatsApp
                </Button>
              </a>
            </div>
          </div>
        </aside>

        {/* Main Detailed Content Area */}
        <div className="flex-1 min-w-0 space-y-8 order-1 lg:order-2">
          {/* Hero Banner */}
          <section className="relative h-72 sm:h-88 md:h-[420px] rounded-3xl overflow-hidden flex items-end shadow-lg">
            <Image
              src={heroImageUrl}
              alt={service.title}
              fill
              sizes="(max-width: 1024px) 100vw, 65vw"
              priority
              className="object-cover w-full h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20" />

            <div className="relative z-10 p-6 sm:p-10 max-w-3xl space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-osvid-lime text-white text-xs font-bold uppercase tracking-wider">
                <Sparkles size={12} />
                Industrial &amp; Utility Service
              </span>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white leading-tight drop-shadow-sm">
                {service.title}
              </h1>
              {service.shortDescription && (
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-3">
                  {service.shortDescription}
                </p>
              )}
            </div>
          </section>

          {/* 1. Detailed Service Overview */}
          <section className="bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-osvid-orange flex items-center justify-center shrink-0">
                <Layers size={18} />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Comprehensive Service Overview
                </h2>
                <p className="text-xs text-slate-500">
                  Technical scope, materials, and industrial application standards
                </p>
              </div>
            </div>

            <article className="prose prose-slate max-w-none leading-relaxed text-slate-700 text-sm sm:text-base">
              <div dangerouslySetInnerHTML={{ __html: cleanDescription }} />
            </article>
          </section>

          {/* 2. Step-by-Step Execution Breakdown */}
          <section className="bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-lime-50 text-osvid-lime flex items-center justify-center shrink-0">
                <ClipboardCheck size={18} />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Step-by-Step Project Execution Breakdown
                </h2>
                <p className="text-xs text-slate-500">
                  How OSVID LTD plans, executes, and verifies every stage of delivery
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {processSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 hover:border-orange-300 transition-colors space-y-2"
                >
                  <h3 className="text-sm font-extrabold text-slate-900">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Visual Showcase Gallery */}
          {galleryImages.length > 0 && (
            <section className="bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    Field Execution &amp; Visual Showcase
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real application environments, surface finishes, and technical setups
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {galleryImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 group"
                  >
                    <Image
                      src={imgUrl}
                      alt={`${service.title} visual showcase ${idx + 1}`}
                      fill
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 4. Key Deliverables & Quality Standards */}
          <section className="bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck size={18} />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Key Deliverables &amp; Technical Specifications
                </h2>
                <p className="text-xs text-slate-500">
                  Guaranteed standards included with every {service.title} engagement
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {features.map((feat, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/60"
                >
                  <CheckCircle2 size={16} className="text-emerald-600 mt-0.5 shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-slate-800">{feat}</span>
                </div>
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <table className="w-full text-xs sm:text-sm text-left">
                <tbody className="divide-y divide-slate-100">
                  {specifications.map((spec, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? "bg-slate-50/70" : "bg-white"}>
                      <td className="px-5 py-3.5 font-bold text-slate-900 w-1/3">{spec.label}</td>
                      <td className="px-5 py-3.5 text-slate-700">{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Service Stepper Navigation */}
            <div className="flex justify-between items-center pt-6 border-t border-slate-200 text-xs font-bold">
              {prevService ? (
                <Link
                  href={`/services/${prevService.slug}`}
                  className="group flex items-center gap-2 text-osvid-orange hover:text-orange-700"
                >
                  <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                  <span>{prevService.title}</span>
                </Link>
              ) : (
                <div />
              )}

              {nextService && (
                <Link
                  href={`/services/${nextService.slug}`}
                  className="group flex items-center gap-2 text-osvid-orange hover:text-orange-700 ml-auto"
                >
                  <span>{nextService.title}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Related Services */}
      {relatedServices.length > 0 && (
        <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl font-black text-slate-900">Other Industrial Services</h2>
            <p className="text-xs text-slate-500 mt-1">
              Explore our complementary surface treatments, bulk supply, and utility engineering capabilities.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedServices.map((relatedService, index) => (
              <ServiceCategoryCard
                key={relatedService._id}
                index={index + 1}
                service={relatedService}
              />
            ))}
          </div>
        </section>
      )}

      <CTASection
        heading="Ready for Your Industrial or Utility Project?"
        subheading="Consult with our senior technical engineers today for tailored specifications and quotes."
      />

      <QuoteRequestModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
      />
    </main>
  );
}
