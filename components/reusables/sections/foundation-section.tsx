"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { useState, useEffect } from "react";
import {
  FaCheckCircle,
  FaCogs,
  FaHandshake,
  FaShieldAlt,
} from "react-icons/fa";
import { RevealAnimationWrapper } from "../custom-animation-wrapper";
import { getSiteContent } from "@/lib/firebase/content";
import { SiteContent, DEFAULT_SITE_CONTENT } from "@/types/content";
import SpinningExperienceBadge from "./SpinningExperienceBadge";

export default function FoundationSection() {
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);

  useEffect(() => {
    getSiteContent().then(setSiteContent);

    const handleUpdate = (e: any) => {
      if (e.detail) setSiteContent(e.detail);
    };
    window.addEventListener("osvid_content_updated", handleUpdate);
    return () => window.removeEventListener("osvid_content_updated", handleUpdate);
  }, []);

  const badgeText =
    siteContent.aboutSummary?.spinningBadgeText ||
    "OSVID • YEARS OF INDUSTRIAL EXCELLENCE • ";
  const badgeNumber =
    siteContent.aboutSummary?.spinningBadgeNumber ||
    siteContent.aboutSummary?.yearsOfExperience ||
    "3+";
  const badgeLabel = siteContent.aboutSummary?.spinningBadgeLabel || "Years";

  return (
    <section className="relative py-16 md:py-20 bg-gradient-to-br from-yellow-50 to-white overflow-hidden">
      {/* Background Elements */}
      <div
        className="absolute top-0 left-0 w-full h-full z-0"
        aria-hidden="true"
      >
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-orange-200/20 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute -bottom-40 -right-40 w-[700px] h-[700px] bg-orange-100/10 rounded-full blur-[100px] animate-pulse delay-1000" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row items-center gap-12 xl:gap-16">
          {/* Image Column */}
          <div className="w-full lg:w-1/2 relative">
            <div className="relative h-[480px] sm:h-[540px] lg:h-[600px] rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 group">
              <Image
                fill
                loading="lazy"
                quality={90}
                src="/images/about-section.webp"
                alt="OSVID team working on construction and chemical projects"
                className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />

              {/* Gradient overlay for contrast */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

              {/* Experience Badge - strictly within the square container */}
              <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 z-20">
                <SpinningExperienceBadge
                  circularText={badgeText}
                  centerNumber={badgeNumber}
                  centerLabel={badgeLabel}
                />
              </div>
            </div>
          </div>

          {/* Content Column */}
          <div className="w-full lg:w-1/2 space-y-8">
            <RevealAnimationWrapper trigger="scroll" index={0.4}>
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-100 rounded-full">
                  <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                  <span className="text-sm font-medium text-orange-800 uppercase tracking-wider">
                    About OSVID LTD
                  </span>
                </div>

                <h2 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight">
                  Building Trust Through{" "}
                  <span className="text-orange-500">Quality &amp; Utility</span>
                </h2>

                <p className="text-lg text-gray-600 leading-relaxed">
                  At{" "}
                  <strong className="text-gray-800">
                    OSVID LTD
                  </strong>
                  , we don&apos;t just supply products - we deliver
                  <strong className="text-gray-800"> confidence</strong>. Our
                  journey from pioneering surface formulations to expanding across
                  industrial supplies and facility utility solutions reflects our commitment to excellence in
                  every solution we provide.
                </p>
              </div>
            </RevealAnimationWrapper>

            <RevealAnimationWrapper trigger="scroll" index={0.5}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    icon: <FaShieldAlt className="text-orange-500 text-xl" />,
                    title: "Certified-Grade Products",
                    description:
                      "Rigorously tested materials that exceed industry standards for performance and longevity.",
                  },
                  {
                    icon: <FaCogs className="text-orange-500 text-xl" />,
                    title: "Technical Expertise",
                    description:
                      "On-demand support from our team of formulation specialists and application experts.",
                  },
                  {
                    icon: <FaHandshake className="text-orange-500 text-xl" />,
                    title: "Trusted Nationwide",
                    description:
                      "Preferred supplier for leading construction firms and engineering projects across Nigeria.",
                  },
                  {
                    icon: <FaCheckCircle className="text-orange-500 text-xl" />,
                    title: "Quality Commitment",
                    description:
                      "We stand behind every product with comprehensive warranties and guarantees.",
                  },
                ].map((item, index) => (
                  <div
                    key={index}
                    className="p-6 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 border border-gray-100"
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-orange-50 rounded-lg">
                        {item.icon}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-2">
                          {item.title}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </RevealAnimationWrapper>

            <RevealAnimationWrapper trigger="scroll" index={0.6}>
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row gap-4 pt-2">
                  <Button
                    asChild
                    className="h-11 sm:h-12 px-5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl text-xs sm:text-sm hover:shadow-md transition-all"
                  >
                    <Link href="/about">
                      Learn More <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    asChild
                    className="h-11 sm:h-12 px-5 border-osvid-lime text-osvid-lime hover:bg-osvid-lime/10 rounded-xl text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Link href="/contact">Contact Our Experts</Link>
                  </Button>
                </div>
              </div>
            </RevealAnimationWrapper>
          </div>
        </div>
      </div>
    </section>
  );
}
