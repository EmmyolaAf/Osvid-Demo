export interface HeroContent {
  badge: string;
  titlePrimary: string;
  titleSecondary: string;
  description: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  consultationButtonText: string;
}

export interface AnnouncementContent {
  enabled: boolean;
  text: string;
  linkText?: string;
  linkUrl?: string;
}

export interface AboutSummaryContent {
  heading: string;
  subheading: string;
  description: string;
  yearsOfExperience: string;
  productsDelivered: string;
  satisfactionRate: string;
  spinningBadgeText?: string;
  spinningBadgeNumber?: string;
  spinningBadgeLabel?: string;
}

export interface ContactInfoContent {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  businessHours: string;
}

export interface ElementStyleOverride {
  text?: string;
  html?: string;
  textColor?: string;
  backgroundColor?: string;
  borderRadius?: string;
  fontSize?: string;
  fontWeight?: string;
  padding?: string;
  selector?: string;
  originalText?: string;
  tagName?: string;
  page?: string;
}

export interface ContentChangeLog {
  id: string;
  timestamp: string;
  expiresAt: string; // 7 days from timestamp
  author: string;
  page: string;
  summary: string;
  changes: Record<string, ElementStyleOverride>;
  previousSnapshot?: Record<string, ElementStyleOverride>;
}

export interface SiteContent {
  hero: HeroContent;
  announcement: AnnouncementContent;
  aboutSummary: AboutSummaryContent;
  contactInfo: ContactInfoContent;
  elements?: Record<string, ElementStyleOverride>;
  lastUpdated: string;
  updatedBy?: string;
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero: {
    badge: "Industrial & Utility Solutions",
    titlePrimary: "Engineered for Performance.",
    titleSecondary: "Built for Reliability & Utility Excellence.",
    description: "OSVID delivers high-grade industrial supplies, engineering materials, facility utility products, and certified commercial formulations manufactured to the highest global safety and quality standards.",
    primaryButtonText: "Explore Industrial Catalog",
    primaryButtonLink: "/shop",
    secondaryButtonText: "Speak with Technical Specialist",
    secondaryButtonLink: "/contact",
    consultationButtonText: "Book Technical Consultation",
  },
  announcement: {
    enabled: true,
    text: "🚀 Free delivery on bulk industrial orders across Lagos & nationwide dispatch available!",
    linkText: "Order Now",
    linkUrl: "/shop",
  },
  aboutSummary: {
    heading: "Leading the Industrial & Utility Solutions Sector",
    subheading: "Versatile Solutions for Industrial, Commercial & Facility Growth",
    description: "With years of engineering, manufacturing, and supply excellence, OSVID delivers reliable raw materials, high-performance surface systems, and versatile utility solutions.",
    yearsOfExperience: "4+",
    productsDelivered: "50,000+",
    satisfactionRate: "99.8%",
    spinningBadgeText: "OSVID • YEARS OF INDUSTRIAL EXCELLENCE • ",
    spinningBadgeNumber: "4+",
    spinningBadgeLabel: "Years",
  },
  contactInfo: {
    phone: "+234 814 395 9711",
    whatsapp: "+234 912 109 0303",
    email: "info@osvidcompany.com",
    address: "KM 41 Lagos-Badagry Expressway, Badagry, Lagos, Nigeria",
    businessHours: "Mon - Sat: 8:00 AM - 6:00 PM",
  },
  elements: {
    "hero-badge": {
      text: "Industrial & Domestic Chemical Solutions",
      textColor: "#fdba74",
      backgroundColor: "rgba(255, 255, 255, 0.1)",
      borderRadius: "9999px",
    },
    "hero-title-primary": {
      text: "Engineered for Performance.",
      textColor: "#fb923c",
    },
    "hero-title-secondary": {
      text: "Trusted for Surface Excellence.",
      textColor: "#ffffff",
    },
    "hero-description": {
      text: "OSVID Chemicals delivers high-grade specialty chemicals, car care solutions, and industrial formulations manufactured to the highest global safety and quality standards.",
      textColor: "rgba(255, 255, 255, 0.9)",
    },
    "hero-primary-btn": {
      text: "Explore Chemical Catalog",
      textColor: "#ffffff",
      backgroundColor: "#ea580c",
      borderRadius: "8px",
    },
    "hero-secondary-btn": {
      text: "Speak with Chemical Specialist",
      textColor: "#ffffff",
      backgroundColor: "rgba(255, 255, 255, 0.1)",
      borderRadius: "8px",
    },
  },
  lastUpdated: new Date().toISOString(),
};
