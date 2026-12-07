export interface ServiceCategory {
  id: number;
  title: string;
  shortDescription: string;
  description: string;
  slug: string;
  image: string;
  galleryImages: string[];
  features: string[];
  processSteps: Array<{ title: string; description: string }>;
  specifications: Array<{ label: string; value: string }>;
}

export const services: ServiceCategory[] = [
  {
    id: 1,
    title: "Surface Coating, Installation & Finishing",
    shortDescription:
      "Full-scale on-site surface coating, industrial epoxy flooring, sealant polishing, and protective finishing for concrete floors, brick walls, marble, and tiles.",
    description: `<p>OSVID LTD delivers end-to-end surface coating, industrial floor installation, and protective finishing for warehouses, manufacturing plants, commercial complexes, showrooms, and residential developments across Nigeria.</p>
<p>Our certified field application engineers handle every stage from mechanical substrate preparation (diamond grinding, moisture vapor testing, and crack bridging) to multi-coat primer, high-build epoxy or polyurethane resin application, and high-gloss or matte protective sealing.</p>
<p>Whether you need seamless chemical-resistant factory flooring, anti-dust concrete densification, decorative 3D/metallic epoxy, or weatherproof brick and stone sealing, our systems are engineered for heavy forklift traffic, abrasion resistance, hygiene compliance, and long-term visual appeal.</p>`,
    slug: "surface-coating",
    image: "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cOrARyhwX5YhBq3gjWcTuUDKedVMHr9sRpFiSA",
    galleryImages: [
      "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cOrARyhwX5YhBq3gjWcTuUDKedVMHr9sRpFiSA",
      "/images/ceramic-flooring.jpg",
      "/images/epoxy-resin.jpg",
      "/images/why-osvid.webp",
    ],
    features: [
      "Diamond grinding & mechanical concrete surface preparation (CSP 3-4)",
      "Heavy-duty epoxy, polyurethane & anti-slip industrial floor systems",
      "Gloss & matte protective sealant polishing for brick, marble, and tiles",
      "Moisture vapor barrier priming & expansion joint sealing",
      "Chemical, oil, solvent & high-traffic abrasion resistance",
      "Post-installation cure inspection & durability warranty",
    ],
    processSteps: [
      {
        title: "01. Substrate Audit & Moisture Testing",
        description:
          "We inspect slab flatness, compressive strength, existing coatings, and concrete moisture vapor levels before selecting the ideal primer and resin thickness.",
      },
      {
        title: "02. Mechanical Surface Preparation",
        description:
          "Dust-controlled diamond grinding, crack routing, and epoxy mortar patching open the concrete pores to guarantee maximum mechanical adhesion.",
      },
      {
        title: "03. Multi-Layer Coating & Finishing",
        description:
          "Our team applies penetrating epoxy primers, self-leveling body coats or decorative quartz/metallic layers, and UV-stable polyurethane topcoats.",
      },
      {
        title: "04. Cure Verification & Handover",
        description:
          "Dry-film thickness, gloss uniformity, and slip-resistance checks are verified before handing over the finished floor with care guidelines.",
      },
    ],
    specifications: [
      { label: "Applicable Substrates", value: "Concrete slabs, terrazzo, brick walls, marble, porcelain & industrial tiles" },
      { label: "Coating Thickness", value: "300 microns (sealers) up to 3-5 mm (heavy-duty self-leveling screed)" },
      { label: "Compressive Strength", value: "> 60 MPa (heavy forklift & warehouse pallet-jack rated)" },
      { label: "Return to Service", value: "Foot traffic in 24 hours; full mechanical/chemical cure in 5-7 days" },
      { label: "Mobilization", value: "Nationwide field crews available across Lagos, Onitsha, Abuja & Port Harcourt" },
    ],
  },
  {
    id: 2,
    title: "Bulk Supply & Wholesale Distribution",
    shortDescription:
      "Reliable large-scale supply and scheduled freight distribution of industrial materials, construction supplies, coatings, and utility consumables nationwide.",
    description: `<p>OSVID LTD operates a high-capacity wholesale supply and distribution network built for general contractors, civil engineering firms, factories, estate developers, and regional distributors across Nigeria.</p>
<p>With direct factory sourcing and strategic outlet hubs in Lagos (Badagry, Orile, Ojota) and Anambra (Ogidi/Onitsha), we maintain deep inventory across bulk drums, 20L/25L pails, IBC totes, and palletized bagged materials so your project never stalls waiting for stock.</p>
<p>Commercial buyers benefit from volume-tiered wholesale pricing, points-based rebate tiers, formal proforma invoicing, and coordinated site deliveries tailored to your construction or production schedule.</p>`,
    slug: "bulk-supply",
    image: "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cOQO5DfmsoP58UmVxD62qybavgGp9OzRN17sdn",
    galleryImages: [
      "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cOQO5DfmsoP58UmVxD62qybavgGp9OzRN17sdn",
      "/images/about-page.jpg",
      "/images/why-osvid.webp",
      "/images/team-1.webp",
    ],
    features: [
      "Direct factory-tier wholesale & volume rebate pricing",
      "Scheduled nationwide freight & dedicated site drops",
      "Multi-branch pickup hubs in Lagos & Anambra State",
      "Bulk packaging in 25L pails, 200L drums & 1,000L IBC totes",
      "Formal proforma quotes, waybills & batch Certificates of Analysis",
      "Dedicated B2B account coordinator for recurring orders",
    ],
    processSteps: [
      {
        title: "01. RFQ Submission & Volume Pricing",
        description:
          "Share your Bill of Quantities (BOQ) or recurring monthly volume requirements and receive a formal wholesale proforma quote within hours.",
      },
      {
        title: "02. Batch Reservation & Quality Check",
        description:
          "Required quantities are allocated from our warehouse with batch traceability, sealed packaging inspection, and safety documentation.",
      },
      {
        title: "03. Dispatch or Hub Pickup",
        description:
          "Choose tracked nationwide truck delivery directly to your site or zero-fee pickup from our Badagry, Orile, Ojota, or Onitsha branches.",
      },
      {
        title: "04. Ongoing Replenishment & Rebates",
        description:
          "Automatic points accumulation and volume tier discounts reward repeat commercial orders across all product lines.",
      },
    ],
    specifications: [
      { label: "Packaging Formats", value: "5L, 20L, 25L pails, 200L steel/HDPE drums, 25kg bags & 1,000L IBCs" },
      { label: "Dispatch Lead Time", value: "Same-day pickup; 24-72 hours nationwide freight dispatch" },
      { label: "Pickup Outlets", value: "Badagry, Orile Coker Market, Ojota Market (Lagos) & Ogidi/Onitsha (Anambra)" },
      { label: "Documentation", value: "Proforma Invoice, Commercial Waybill, TDS & MSDS upon request" },
      { label: "Minimum Wholesale Order", value: "Flexible MOQs with automatic tier & points discounts" },
    ],
  },
  {
    id: 3,
    title: "Custom Industrial & Technical Formulation",
    shortDescription:
      "Bespoke formulation and blending of specialized adhesives, sealants, protective coatings, and industrial solutions engineered to your exact specifications.",
    description: `<p>Standard off-the-shelf products do not always fit specialized manufacturing lines, extreme climate conditions, or unique substrate combinations. OSVID LTD partners with industrial plants, construction firms, and utility operators to engineer custom-blended formulations.</p>
<p>Our technical laboratory adjusts viscosity, open working time, curing speed, solids content, chemical resistance, and color pigmentation to match your exact production equipment and performance benchmarks.</p>
<p>Every custom batch undergoes strict laboratory quality control, bench-scale pilot trials, and jobsite validation before full-scale commercial production.</p>`,
    slug: "custom-chemical-formulation",
    image: "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cO4RKqBRo29zDEJLNn8fWc20MAoOjeY4mvTK3i",
    galleryImages: [
      "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cO4RKqBRo29zDEJLNn8fWc20MAoOjeY4mvTK3i",
      "/images/epoxy-resin.jpg",
      "/images/about-section.webp",
      "/images/why-osvid.webp",
    ],
    features: [
      "Tailored viscosity, open time & cure-speed calibration",
      "Custom pigment matching & UV/thermal stability upgrades",
      "Bench-scale lab samples & field trial validation",
      "Batch-to-batch QC testing & Certificate of Analysis",
      "Raw material optimization for cost-efficiency at scale",
      "Full confidentiality & proprietary formula protection",
    ],
    processSteps: [
      {
        title: "01. Technical Discovery & Requirement Brief",
        description:
          "We document your target substrates, operating temperatures, cure window, application method, and unit cost targets.",
      },
      {
        title: "02. Lab Formulation & Sample Prototyping",
        description:
          "Our R&D specialists develop and test candidate blends in-house, delivering lab samples for your engineering team to evaluate.",
      },
      {
        title: "03. Pilot Production & Field Validation",
        description:
          "Once approved, we run a controlled pilot batch to confirm real-world performance under your actual site or factory conditions.",
      },
      {
        title: "04. Commercial Scale-Up & QC Lock",
        description:
          "Approved specifications are locked into repeatable manufacturing SOPs for consistent ongoing supply.",
      },
    ],
    specifications: [
      { label: "Product Categories", value: "Adhesives, sealants, resin coatings, concrete admixtures & surface treatments" },
      { label: "Sample Turnaround", value: "5-10 business days for custom lab prototype samples" },
      { label: "Quality Control", value: "Viscosity, specific gravity, pH, pot life & adhesion pull-off verification" },
      { label: "Batch Scalability", value: "Pilot runs from 100L/kg up to multi-tonne industrial runs" },
      { label: "Compliance", value: "Full TDS & MSDS documentation generated for every custom blend" },
    ],
  },
  {
    id: 4,
    title: "OEM (Private Label Manufacturing)",
    shortDescription:
      "Launch or scale your own branded adhesive, sealant, coating, or industrial supply line with our confidential turnkey OEM manufacturing and packaging service.",
    description: `<p>Building a trusted building-materials or industrial supply brand does not require investing millions into factory machinery and laboratory infrastructure. OSVID LTD provides confidential OEM (Original Equipment Manufacturing) and private-label production for distributors, hardware chains, and entrepreneurs.</p>
<p>We handle raw material sourcing, precision blending, automated filling into buckets, cartridges, tins, or bags, custom label application, and batch coding under your brand name.</p>
<p>Backed by strict Non-Disclosure Agreements (NDAs) and consistent factory quality assurance, you can focus on sales and distribution while we guarantee reliable product performance in every container.</p>`,
    slug: "oem-manufacturing",
    image: "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cOvTIJnrSOIWUTC0ndipjHQJEw3rFD8KS1BMxf",
    galleryImages: [
      "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cOvTIJnrSOIWUTC0ndipjHQJEw3rFD8KS1BMxf",
      "/images/about-page.jpg",
      "/images/ceramic-flooring.jpg",
      "/images/team-2.webp",
    ],
    features: [
      "Confidential manufacturing under signed NDA",
      "Turnkey blending, filling, sealing & custom labeling",
      "Flexible container sizes (1L, 4L, 5L, 20L, 25kg & drums)",
      "Proven high-performance base formulations ready to brand",
      "Consistent batch quality & shelf-life stability",
      "Fast replenishment cycles to keep your stockists supplied",
    ],
    processSteps: [
      {
        title: "01. Brand & Product Selection",
        description:
          "Choose from our proven industrial formulations or customize performance tiers and packaging sizes for your target market.",
      },
      {
        title: "02. Packaging & Label Integration",
        description:
          "Your brand artwork, barcodes, safety instructions, and batch templates are finalized and approved for print.",
      },
      {
        title: "03. Contract Blending & Filling",
        description:
          "We manufacture, QC-test, fill, seal, and label your branded stock on our production lines.",
      },
      {
        title: "04. Delivery to Your Warehouse",
        description:
          "Finished palletized goods are dispatched directly to your distribution center or collected at our facility.",
      },
    ],
    specifications: [
      { label: "Confidentiality", value: "Mutual Non-Disclosure Agreement (NDA) & brand exclusivity protection" },
      { label: "Packaging Options", value: "HDPE pails, metal tins, cartridges, laminated sacks & steel drums" },
      { label: "Production Lead Time", value: "7-14 business days after artwork & deposit confirmation" },
      { label: "Quality Assurance", value: "Retained batch samples & full QC inspection per production run" },
      { label: "Target Partners", value: "Building material brands, hardware distributors & regional wholesalers" },
    ],
  },
  {
    id: 5,
    title: "Technical Consultation & Field Support",
    shortDescription:
      "Expert engineering guidance on product selection, surface preparation, dosage calibration, failure diagnostics, and crew training before, during, and after projects.",
    description: `<p>Even the highest-grade industrial material can underperform if applied over an unprepared substrate or mixed at the wrong ratio. OSVID LTD's Technical Consultation &amp; Field Support service ensures your engineers, site supervisors, and applicators get it right the first time.</p>
<p>We provide pre-project substrate assessments, product specification matching, concrete trial-mix guidance, on-site crew demonstrations, and root-cause diagnostics for existing surface or adhesion issues.</p>
<p>Our goal is to eliminate costly rework, optimize material consumption per square meter, and extend the service life of every structure and facility you build.</p>`,
    slug: "technical-support",
    image: "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cO7MHjcU5aHJ8vfQEFC4bnsLWtRNGdUci5B1kM",
    galleryImages: [
      "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cO7MHjcU5aHJ8vfQEFC4bnsLWtRNGdUci5B1kM",
      "/images/team-1.webp",
      "/images/why-osvid.webp",
      "/images/about-section.webp",
    ],
    features: [
      "On-site substrate & moisture diagnostics before application",
      "Accurate coverage & Bill of Quantities (BOQ) estimation",
      "Hands-on application training for site contractors & crews",
      "Concrete admixture trial-batch compatibility support",
      "Root-cause failure troubleshooting & remediation plans",
      "Direct phone, WhatsApp & on-site engineer access",
    ],
    processSteps: [
      {
        title: "01. Project Diagnostic & Brief",
        description:
          "Share drawings, photos, or site challenges with our technical desk for rapid engineering review.",
      },
      {
        title: "02. On-Site Inspection & Testing",
        description:
          "Where needed, our field specialist visits your site to assess substrate porosity, moisture, and environmental exposure.",
      },
      {
        title: "03. Specification & Crew Briefing",
        description:
          "We issue step-by-step method statements, mixing ratios, and hands-on applicator guidance to your team.",
      },
      {
        title: "04. Follow-Up & Performance Review",
        description:
          "We stay available through curing and commissioning to verify results and support future maintenance.",
      },
    ],
    specifications: [
      { label: "Support Channels", value: "On-site visits, phone/video engineering desk & WhatsApp technical support" },
      { label: "Deliverables", value: "Method statements, BOQ material estimates & remediation reports" },
      { label: "Response SLA", value: "Same-day remote advisory; 24-48 hour site visit scheduling in Lagos & Anambra" },
      { label: "Ideal For", value: "Contractors, facility managers, architects, civil engineers & plant operators" },
      { label: "Training Scope", value: "Surface prep, epoxy mixing/pouring, waterproofing & thin-set installation" },
    ],
  },
];

export default services;
