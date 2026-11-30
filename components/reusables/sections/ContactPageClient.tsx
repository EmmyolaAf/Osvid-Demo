"use client";

import React, { useState } from "react";
import ContactForm from "@/components/reusables/forms/ContactForm";
import QuoteRequestModal from "@/components/reusables/forms/QuoteRequestModal";
import companyData from "@/data/company";
import {
  FileSpreadsheet,
  ArrowRight,
  ShieldCheck,
  Building2,
  Phone,
  Mail,
  Clock,
  MapPin,
  Store,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ContactPageClient() {
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

  return (
    <>
      {/* Commercial RFQ Highlight Hero Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-8 mb-8 sm:mb-12 shadow-md border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-osvid-lime font-bold text-xs uppercase tracking-wider">
            <FileSpreadsheet className="w-4 h-4" /> B2B Industrial & Commercial Procurement
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Need Bulk Orders, Industrial Supplies, or Custom Formulations?
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Get instant proforma quotes with negotiated factory pricing, volume rebates, and dedicated freight to industrial locations nationwide.
          </p>
        </div>

        <Button
          onClick={() => setIsQuoteModalOpen(true)}
          className="bg-osvid-lime hover:bg-[#4d6d03] text-white font-semibold px-5 py-2.5 h-11 sm:h-12 rounded-xl text-xs sm:text-sm shrink-0 shadow-md shadow-osvid-lime/30 flex items-center gap-2 cursor-pointer transition-all"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Request Wholesale RFQ Quote</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Grid: Contact Form & Primary Info */}
      <div className="grid md:grid-cols-2 gap-10 sm:gap-12 mb-16">
        {/* Left Side: General Inquiries Form */}
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight">
              Send Us a Message
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              Have technical inquiries, product questions, or need guidance? Our technical specialists are on standby.
            </p>
          </div>

          <ContactForm />
        </div>

        {/* Right Side: Primary Info & Quick Navigation */}
        <div className="flex flex-col gap-8 bg-slate-50/80 p-6 sm:p-8 rounded-2xl border border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-orange-600" /> Head Office & Industrial Facility
            </h3>
            <p className="text-gray-700 text-sm font-semibold">BADAGRY, LAGOS BRANCH</p>
            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed mt-1">{companyData.address}</p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <Phone className="w-5 h-5 text-orange-600" /> Commercial Coordinates
            </h3>
            <p className="text-gray-600 text-sm">
              <strong className="text-slate-800">Direct Phone:</strong>{" "}
              <a href={`tel:${companyData.phone}`} className="hover:text-orange-600 font-medium">
                {companyData.phone}
              </a>
            </p>
            <p className="text-gray-600 text-sm mt-1">
              <strong className="text-slate-800">WhatsApp Dispatch:</strong>{" "}
              <a href={companyData.chatLink} target="_blank" rel="noopener noreferrer" className="hover:text-orange-600 font-medium">
                {companyData.whatsapp}
              </a>
            </p>
            <p className="text-gray-600 text-sm mt-1">
              <strong className="text-slate-800">Inquiry Email:</strong>{" "}
              <a href={`mailto:${companyData.email}`} className="hover:text-orange-600 font-medium">
                {companyData.email}
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <Clock className="w-5 h-5 text-orange-600" /> Operating & Dispatch Hours
            </h3>
            <p className="text-gray-600 text-sm">Monday - Friday: 8:00 AM - 5:00 PM</p>
            <p className="text-gray-600 text-sm mt-0.5">Saturday: 9:00 AM - 2:00 PM</p>
            <p className="text-gray-500 text-xs mt-0.5">Sunday: Closed for facility maintenance</p>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center gap-3 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Licensed industrial solutions, technical engineering & utility provider in Nigeria.</span>
          </div>
        </div>
      </div>

      {/* Dedicated Section: Company Branches & Official Pickup Centers */}
      <section className="border-t border-slate-200 pt-12 sm:pt-16">
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold uppercase tracking-wider mb-3">
            Company Outlets & Pickup Centers
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Our Branches & Official Order Pickup Hubs
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            All our branch outlets double down as official order pickup hubs. Place your order online or over the phone and collect directly at zero shipping fee.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {companyData.branches.map((branch) => (
            <div
              key={branch.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all hover:border-orange-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="size-9 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 grid place-items-center shrink-0">
                      <Store className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900 leading-snug">
                        {branch.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-orange-600 uppercase tracking-wide">
                        {branch.tag}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Pickup Hub</span>
                  </span>
                </div>

                <div className="space-y-3 mt-4 text-xs sm:text-sm text-slate-600">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <p className="leading-relaxed font-medium text-slate-700">
                      {branch.address}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-xs text-slate-500 font-medium">
                      {branch.hours}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {branch.state}
                </span>
                <a
                  href={`https://wa.me/2349121090303?text=${encodeURIComponent(`Hello OSVID, I would like to inquire about picking up products at your ${branch.name}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700"
                >
                  <span>Inquire / Schedule Pickup</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <QuoteRequestModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
      />
    </>
  );
}
