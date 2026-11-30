import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';

const sa = JSON.parse(fs.readFileSync('./firebase-service-account.json', 'utf8'));
initializeApp({ credential: cert(sa) });
const db = getFirestore();

const blogsData = [
  {
    id: "blog_industrial_floor_coating",
    title: "Selecting the Right Industrial Floor Coating: Epoxy vs Polyurethane",
    slug: "selecting-right-industrial-floor-coating-epoxy-vs-polyurethane",
    excerpt: "A comprehensive chemical and mechanical comparison between heavy-duty epoxy coatings and flexible polyurethane systems for manufacturing environments.",
    content: `When specifying seamless industrial resin flooring for factories, warehouses, and processing plants, chemical engineers and facility managers primarily choose between epoxy and polyurethane (PU) polymer systems.

1. Chemical Structure & Cross-Linking Density
Epoxy systems cure through polyaddition reactions between bisphenol-A/F epoxy resins and amine crosslinkers. The resulting three-dimensional network delivers exceptional compressive strength (often exceeding 60 MPa) and outstanding resistance to alkaline reagents, petroleum fuels, and mineral solvents.

Polyurethane systems are formulated via the reaction of polyols with aliphatic or aromatic polyisocyanates. Their molecular architecture provides superior elasticity, UV stability, and tolerance to thermal cyclic shocks (such as steam washing in food processing units).

2. Mechanical Performance Comparison
- Compressive Strength: Epoxy resin systems offer higher rigidity, making them optimal for heavy forklift traffic and high static loading zones.
- Impact & Abrasion Resistance: Flexible polyurethane absorbs impact energy more effectively, preventing micro-fractures when heavy tools or metal drums are dropped.
- Thermal Resistance: Epoxy performs reliably up to 60°C; specialized PU systems remain dimensionally stable up to 120°C.

3. Substrate Preparation Best Practices
Regardless of system choice, mechanical surface preparation to CSP 3-4 (Concrete Surface Profile) via captive shot blasting or diamond grinding is mandatory. Concrete moisture vapor emission must be verified below 4% before primer application.

Conclusion:
Choose high-solids epoxy for dry packaging zones, battery charging bays, and heavy logistics facilities. Choose polyurethane for cold storage, washdown areas, and environments with wide temperature swings.`,
    featuredImage: "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cOrARyhwX5YhBq3gjWcTuUDKedVMHr9sRpFiSA",
    category: "Industrial Flooring",
    tags: ["Epoxy", "Polyurethane", "Industrial Flooring", "Surface Prep"],
    author: {
      name: "Dr. O. Adeleke",
      role: "Chief Technical Chemist",
    },
    readTime: 5,
    priority: 1,
    isActive: true,
    published: true,
    isPublished: true,
    scheduledPublishDate: "",
    publishDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "blog_concrete_admixtures",
    title: "Concrete Admixtures Explained: Accelerators, Retarders, and Plasticizers",
    slug: "concrete-admixtures-accelerators-retarders-plasticizers",
    excerpt: "How modern chemical admixtures optimize slump, water-cement ratios, compressive strength, and cure timelines under tropical conditions.",
    content: `Modern high-performance concrete relies heavily on chemical admixtures to control setting time, workability, and long-term durability, especially under tropical climate conditions where rapid ambient evaporation accelerates initial set.

1. Superplasticizers (High-Range Water Reducers)
Polycarboxylate ether (PCE) superplasticizers disperse cement flocculations through steric hindrance rather than simple electrostatic repulsion. This allows up to a 30% reduction in mixing water while maintaining a fluid slump, directly driving 28-day compressive strengths upwards of 50 MPa.

2. Set-Retarding Admixtures
In hot weather concreting, premature hydration of tricalcium aluminate (C3A) causes loss of workability during transport. Hydroxycarboxylic acid retarders form transient complexes on clinker surfaces, extending workability windows by 2 to 4 hours without sacrificing ultimate structural integrity.

3. Accelerating Admixtures
Non-chloride nitrate-based accelerators stimulate the early hydration of tricalcium silicate (C3S). They enable accelerated demolding in precast operations and speed up construction cycles in commercial high-rise construction.

Application Recommendations:
Always run laboratory trial batches using the exact jobsite cement and aggregate sourcing to verify chemical compatibility and prevent delayed setting or excessive air entrainment.`,
    featuredImage: "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cO4RKqBRo29zDEJLNn8fWc20MAoOjeY4mvTK3i",
    category: "Concrete Technology",
    tags: ["Concrete", "Admixtures", "Construction", "Engineering"],
    author: {
      name: "Engr. Victor S.",
      role: "Senior Chemical Applications Lead",
    },
    readTime: 6,
    priority: 2,
    isActive: true,
    published: true,
    isPublished: true,
    scheduledPublishDate: "",
    publishDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "blog_polymer_modified_mortars",
    title: "Preventing Tile Delamination: The Chemistry of Polymer-Modified Thin-Set Mortars",
    slug: "preventing-tile-delamination-polymer-modified-mortars",
    excerpt: "Why standard cement mortars fail on vitreous porcelain tiles and how redispersible polymer powders deliver superior shear bond strength.",
    content: `Tile debonding and hollow sounds beneath large-format tiles remain among the most frequent and costly failures in commercial building construction. The root cause almost always traces back to using unmodified sand-cement mortar on low-porosity vitrified substrates.

1. The Porosity Paradox
Traditional ceramic tiles possessed water absorption rates of 6% to 10%, allowing cement paste to penetrate capillary pores and achieve mechanical interlock. In contrast, modern porcelain and sintered stone tiles exhibit water absorption rates below 0.5%, rendering purely mechanical adhesion ineffective.

2. Mechanism of Polymer Modification
By compounding cement mortars with redispersible vinyl acetate-ethylene (VAE) copolymer powders, a continuous polymer membrane forms throughout the curing cement matrix. As hydration progresses, polymer films bridge microscopic micro-fissures and create chemical adhesion bonds with the impervious underside of porcelain tiles.

3. Advantages of C2TE S1 Classification
- Deformability: Mitigates differential thermal expansion between concrete substrates and dense floor tiles.
- Extended Open Time: Provides 30 minutes of working time in high ambient temperatures without skinning over.
- Non-Slip Viscosity: Prevents vertical sag when fixing heavy wall cladding.

Conclusion:
Always specify polymer-fortified, classification-certified tile adhesives to ensure long-term structural integrity and zero delamination warranty claims.`,
    featuredImage: "https://oc0zbmw1i8.ufs.sh/f/zhN3yTMP32cOvTIJnrSOIWUTC0ndipjHQJEw3rFD8KS1BMxf",
    category: "Adhesives & Sealants",
    tags: ["Tile Adhesives", "Polymer Chemistry", "Thin-Set", "Quality Control"],
    author: {
      name: "OSVID Technical Team",
      role: "R&D Department",
    },
    readTime: 4,
    priority: 3,
    isActive: true,
    published: true,
    isPublished: true,
    scheduledPublishDate: "",
    publishDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

async function run() {
  console.log("Seeding blog posts into Firestore...");
  const batch = db.batch();
  for (const b of blogsData) {
    const docRef = db.collection("blog_posts").doc(b.id);
    batch.set(docRef, b, { merge: true });
  }
  await batch.commit();
  console.log(`Successfully seeded ${blogsData.length} blog posts into Firestore collection 'blog_posts'!`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Failed to seed blogs:", err);
  process.exit(1);
});
