export interface CompanyBranch {
  id: string;
  name: string;
  tag: string;
  address: string;
  city: string;
  state: string;
  hours: string;
  isPickupCenter: boolean;
  isHeadOffice?: boolean;
}

const companyData = {
  name: "OSVID Chemicals Ltd | Your Trusted Partner for Surface Excellence",
  address: "KM 41 Lagos-Badagry Expressway, Badagry, Lagos, Nigeria",
  phone: "08143959711",
  email: "info@osvidcompany.com",
  website: "https://osvidcompany.com",
  whatsapp: "09121090303",
  socialMedia: {
    facebook: "osvidcompany",
    instagram: "@osvidcompany",
    linkedin: "osvidcompany",
    twitter: "osvidcompany",
  },
  chatLink: "https://wa.me/2349121090303",
  description:
    "Build stronger with OSVID Chemicals Ltd. Trusted experts in adhesives, sealants, surface finishing, epoxy flooring, and custom chemical solutions in Nigeria.",
  keywords: [
    "OSVID Chemicals",
    "construction chemicals Nigeria",
    "adhesives and sealants supplier",
    "surface finishing Nigeria",
    "epoxy flooring services",
    "industrial solvents Nigeria",
    "OEM adhesives Nigeria",
  ],
  branches: [
    {
      id: "badagry-branch",
      name: "BADAGRY, LAGOS BRANCH",
      tag: "Head Office & Blending Facility / Main Pickup Center",
      address: "KM 41 Lagos-Badagry Expressway, Badagry, Lagos.",
      city: "Badagry",
      state: "Lagos State",
      hours: "Mon - Fri: 8:00 AM - 5:00 PM | Sat: 9:00 AM - 2:00 PM",
      isPickupCenter: true,
      isHeadOffice: true,
    },
    {
      id: "orile-outlet",
      name: "ORILE OUTLET",
      tag: "Commercial Outlet & Pickup Hub",
      address: "29 Alhaji Raimi Gbaja street, Marble line, Coker Market, by Odunade Building materials Market, Lagos.",
      city: "Coker / Orile",
      state: "Lagos State",
      hours: "Mon - Sat: 8:00 AM - 5:30 PM",
      isPickupCenter: true,
      isHeadOffice: false,
    },
    {
      id: "ojota-outlet",
      name: "OJOTA CHEMICAL MARKET, MINI OUTLET",
      tag: "Chemical Market Mini Outlet & Pickup Hub",
      address: "Shop 6 @ No. 3 Baale lane Off Agbadebo street chemical market, ojota, Lagos state.",
      city: "Ojota",
      state: "Lagos State",
      hours: "Mon - Sat: 8:00 AM - 5:00 PM",
      isPickupCenter: true,
      isHeadOffice: false,
    },
    {
      id: "anambra-outlet",
      name: "ANAMBRA OUTLET",
      tag: "Regional Building Materials Outlet & Pickup Hub",
      address: "Shop U60 Building Materials international, Market, Ogidi/Onitsha, Anambra state.",
      city: "Ogidi / Onitsha",
      state: "Anambra State",
      hours: "Mon - Sat: 8:00 AM - 5:00 PM",
      isPickupCenter: true,
      isHeadOffice: false,
    },
  ] as CompanyBranch[],
  openGraph: {
    title: "OSVID Chemicals Ltd | Your Trusted Partner for Surface Excellence",
    description:
      "Premium adhesives, sealants, epoxy flooring, and chemical solutions crafted for Nigeria’s builders, manufacturers, and homeowners. OSVID: Progress You Can Trust.",
    type: "website",
    locale: "en_NG",
    url: "https://osvidcompany.vercel.app", // Replace with actual domain when live
    siteName: "OSVID Chemicals Ltd",
    images: [
      {
        url: "https://osvidcompany.vercel.app/images/team-1.webp", // Replace with your Open Graph image URL
        width: 1200,
        height: 630,
        alt: "OSVID Chemicals Ltd Products and Surface Finishing",
      },
    ],
  },

  coreValues: [
    {
      id: "quality",
      label: "Quality Without Compromise",
      description:
        "Only products we trust, tested for strength, finish, and durability.",
    },
    {
      id: "integrity",
      label: "Integrity First",
      description:
        "Built on honesty, transparency, and ethical practices at every level.",
    },
    {
      id: "innovation",
      label: "Innovation",
      description:
        "We continuously refine our formulations for evolving challenges.",
    },
    {
      id: "customer",
      label: "Customer-Centric",
      description:
        "Every solution is designed around your success, not just our product line.",
    },
  ],
};

export default companyData;
