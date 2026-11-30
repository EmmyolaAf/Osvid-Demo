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
  name: "OSVID LTD | Industrial & Utility Solutions",
  brandName: "OSVID LTD",
  tagline: "Your Trusted Partner for Industrial Supplies, Surface Excellence & Utility Solutions",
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
    "Build stronger and operate with confidence with OSVID LTD. Trusted leaders in industrial supplies, commercial utility solutions, surface engineering, adhesives, sealants, epoxy systems, and specialized manufacturing solutions in Nigeria.",
  keywords: [
    "OSVID LTD",
    "OSVID",
    "industrial solutions Nigeria",
    "utility solutions Nigeria",
    "industrial supplies Nigeria",
    "commercial adhesives and sealants",
    "surface finishing Nigeria",
    "epoxy flooring services",
    "industrial raw materials Nigeria",
    "OEM manufacturing Nigeria",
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
      tag: "Commercial Mini Outlet & Pickup Hub",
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
      tag: "Regional Building Materials & Utility Outlet / Pickup Hub",
      address: "Shop U60 Building Materials international, Market, Ogidi/Onitsha, Anambra state.",
      city: "Ogidi / Onitsha",
      state: "Anambra State",
      hours: "Mon - Sat: 8:00 AM - 5:00 PM",
      isPickupCenter: true,
      isHeadOffice: false,
    },
  ] as CompanyBranch[],
  openGraph: {
    title: "OSVID LTD | Industrial & Utility Solutions",
    description:
      "Premium industrial supplies, surface engineering products, and utility solutions crafted for Nigeria's builders, contractors, and industries. Progress You Can Trust.",
    type: "website",
    locale: "en_NG",
    url: "https://osvid.web.app",
    siteName: "OSVID LTD",
    images: [
      {
        url: "https://osvid.web.app/images/team-1.webp",
        width: 1200,
        height: 630,
        alt: "OSVID LTD Industrial & Utility Solutions",
      },
    ],
  },

  coreValues: [
    {
      id: "quality",
      label: "Quality Without Compromise",
      description:
        "Only materials and solutions we trust, tested for strength, finish, and durability.",
    },
    {
      id: "integrity",
      label: "Integrity First",
      description:
        "Built on honesty, transparency, and ethical practices at every level.",
    },
    {
      id: "innovation",
      label: "Innovation & Versatility",
      description:
        "We continuously innovate and expand our product lines to solve evolving industrial and utility challenges.",
    },
    {
      id: "customer",
      label: "Customer-Centric",
      description:
        "Every solution is designed around your project success, operational uptime, and business growth.",
    },
  ],
};

export default companyData;
