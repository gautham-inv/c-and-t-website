/**
 * Careers content — single source of truth for the /careers page and the
 * per-role /careers/[slug] description pages. Mirrors the pattern in
 * lib/company.ts: typed arrays edited here, read directly by the components.
 *
 * Openings below are PLACEHOLDER roles — edit titles/copy freely, or swap this
 * array for a Sanity `jobOpening` query when the CMS wiring lands site-wide.
 */

export const CAREERS_INTRO =
  "At C&T we are united by a single vision: smart engineering that lasts. With teams across India, the UAE and Canada, our architects and engineers deliver architectural and MEP design, BIM and CFD work on some of the most demanding projects in the world. Grow with a practice that has been building since 2011.";

/** The "why join us" reasons grid — numbered 01–06, editorial style. */
export type Reason = { title: string; body: string };

export const REASONS: Reason[] = [
  {
    title: "Exceptional career growth",
    body: "A fast track across architectural and MEP design, BIM and commissioning. We invest in the people who grow alongside the practice.",
  },
  {
    title: "Inspiring leadership",
    body: "Work under industry veterans who mentor directly, so every project deepens your craft as an engineer.",
  },
  {
    title: "Global exposure",
    body: "Offices in India, the UAE and Canada collaborate on one delivery model, so you work on international projects from day one.",
  },
  {
    title: "Landmark projects",
    body: "Airports, high-rise towers, refineries and data centres: the kind of work that defines skylines and careers.",
  },
  {
    title: "Exposure across sectors",
    body: "From airports, data centres and high-rise towers to refineries, hospitals and malls, you work across a genuinely broad range of sectors, widening your engineering range with every project.",
  },
  {
    title: "An inclusive culture",
    body: "A genuinely multicultural team across three continents, diverse, principled, and stronger for it.",
  },
];

/** A single open position. `slug` drives the /careers/[slug] route. */
export type Opening = {
  slug: string;
  title: string;
  team:
    | "Buildings & Infrastructure"
    | "Oil & Gas"
    | "BIM"
    | "Corporate";
  location: string;
  type: "Full-time" | "Contract" | "Internship";
  experience: string;
  /** One-line teaser shown on the card. */
  summary: string;
  /** Opening paragraph on the description page. */
  about: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave?: string[];
};

export const OPENINGS: Opening[] = [
  {
    slug: "electrical-lv-bim-modeler",
    title: "Electrical & LV BIM Modeler",
    team: "BIM",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "5+ years",
    summary:
      "Develop accurate 3D BIM models for electrical and low-voltage systems in Revit, up to LOD 500 including cOBie.",
    about:
      "An Electrical & LV (Low Voltage) BIM Modeler with 5 years of experience in developing accurate 3D BIM models for electrical and low-voltage systems using Autodesk Revit. Experienced in modeling power distribution, lighting, cable trays, conduits, earthing & lightning protection, containments, fire alarm, CCTV, access control, public address, structured cabling, and other ELV systems. Skilled in preparing coordinated shop drawings, installation details, and builder's work drawings while ensuring compliance with project specifications and international standards. Proficient in BIM coordination using Navisworks for clash detection and resolving multidisciplinary coordination issues. Experienced in quantity take-offs, model updates, and delivering high-quality BIM documentation throughout various stages of project execution. The modeller is expected to have experience in BIM modelling up to LOD 500 including cOBie asset management.",
    responsibilities: [
      "Develop accurate 3D BIM models for electrical and LV systems in Autodesk Revit.",
      "Model power distribution, lighting, cable trays, conduits, earthing & lightning protection, containments, fire alarm, CCTV, access control, public address, structured cabling and other ELV systems.",
      "Prepare coordinated shop drawings, installation details and builder's work drawings to project specifications and international standards.",
      "Run BIM coordination in Navisworks for clash detection and resolve multidisciplinary issues.",
      "Deliver quantity take-offs, model updates and high-quality BIM documentation across project stages.",
    ],
    requirements: [
      "5+ years of electrical/LV BIM modelling experience.",
      "Proficiency in Autodesk Revit and Navisworks.",
      "Experience modelling up to LOD 500 including cOBie asset management.",
    ],
    niceToHave: ["Middle East project experience."],
  },
  {
    slug: "hvac-bim-modeler",
    title: "Mechanical (HVAC) BIM Modeler",
    team: "BIM",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "5+ years",
    summary:
      "Create and coordinate detailed 3D HVAC BIM models in Revit, up to LOD 500 including cOBie.",
    about:
      "A Mechanical (HVAC) BIM Modeler with 5 years of experience in creating and coordinating detailed 3D BIM models for heating, ventilation, and air conditioning systems using Autodesk Revit. Skilled in modeling ductwork, chilled water piping, refrigerant piping, equipment, smoke management, supports, and accessories in accordance with project specifications and industry standards. Experienced in preparing coordinated shop drawings, fabrication drawings, builder's work drawings, and as-built models. Proficient in BIM coordination using Navisworks for clash detection and multidisciplinary coordination with architectural, structural, electrical, and plumbing teams. Familiar with quantity take-offs, model quality control, and BIM standards, ensuring accurate and timely project deliverables throughout all phases of construction. The modeller is expected to have experience in BIM modelling up to LOD 500 including cOBie asset management.",
    responsibilities: [
      "Create and coordinate detailed 3D HVAC BIM models in Autodesk Revit.",
      "Model ductwork, chilled water piping, refrigerant piping, equipment, smoke management, supports and accessories.",
      "Prepare coordinated shop drawings, fabrication drawings, builder's work drawings and as-built models.",
      "Run BIM coordination in Navisworks for clash detection with architectural, structural, electrical and plumbing teams.",
      "Manage quantity take-offs, model quality control and BIM standards across all phases of construction.",
    ],
    requirements: [
      "5+ years of HVAC BIM modelling experience.",
      "Proficiency in Autodesk Revit and Navisworks.",
      "Experience modelling up to LOD 500 including cOBie asset management.",
    ],
    niceToHave: ["Middle East project experience."],
  },
  {
    slug: "phe-firefighting-bim-modeler",
    title: "Mechanical (PHE & Firefighting) BIM Modeler",
    team: "BIM",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "5+ years",
    summary:
      "Develop and coordinate 3D BIM models for public health and firefighting systems, up to LOD 500 including cOBie.",
    about:
      "A Mechanical (PHE & Firefighting) BIM Modeler with 5 years of experience in developing and coordinating detailed 3D BIM models for public health engineering (water supply, drainage, STPs, WTPs etc.) and firefighting systems using Autodesk Revit. Skilled in modeling domestic water supply, drainage, sanitary, stormwater, irrigation, and firefighting systems, including sprinkler networks, hydrants, hose reels, and fire pumps. Experienced in preparing coordinated shop drawings, installation details, builder's work drawings, and as-built models in accordance with project specifications and applicable codes and standards. Proficient in BIM coordination using Navisworks for clash detection and multidisciplinary coordination with architectural, structural, mechanical, and other MEP teams. Familiar with quantity take-offs, model quality control, and BIM standards, ensuring accurate and timely project deliverables throughout all phases of construction. The modeller is expected to have experience in BIM modelling up to LOD 500 including cOBie asset management.",
    responsibilities: [
      "Develop and coordinate 3D BIM models for public health engineering (water supply, drainage, STPs, WTPs) and firefighting systems in Revit.",
      "Model domestic water supply, drainage, sanitary, stormwater, irrigation, and firefighting systems including sprinkler networks, hydrants, hose reels and fire pumps.",
      "Prepare coordinated shop drawings, installation details, builder's work drawings and as-built models to applicable codes and standards.",
      "Run BIM coordination in Navisworks for clash detection with architectural, structural, mechanical and other MEP teams.",
      "Manage quantity take-offs, model quality control and BIM standards across all phases of construction.",
    ],
    requirements: [
      "5+ years of PHE/firefighting BIM modelling experience.",
      "Proficiency in Autodesk Revit and Navisworks.",
      "Experience modelling up to LOD 500 including cOBie asset management.",
    ],
    niceToHave: ["Middle East project experience."],
  },
  {
    slug: "bim-coordinator",
    title: "BIM Coordinator",
    team: "BIM",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "5+ years",
    summary:
      "Manage and coordinate multidisciplinary BIM projects across architecture, structure, MEP and infrastructure.",
    about:
      "A BIM Coordinator with 5 years of experience in managing and coordinating multidisciplinary BIM projects across architectural, structural, MEP, and infrastructure disciplines. Skilled in developing and maintaining BIM execution plans (BEP), ensuring compliance with project BIM standards, and coordinating models using Autodesk Revit and Navisworks. Experienced in clash detection, model validation, issue tracking, and facilitating coordination meetings to resolve design conflicts efficiently. Proficient in preparing federated models, generating coordinated shop drawings, monitoring model quality, and supporting project teams throughout design and construction phases. Strong understanding of BIM workflows, project documentation, quantity take-offs, and collaboration with clients, consultants, and contractors to deliver accurate, coordinated, and high-quality project outcomes within schedule.",
    responsibilities: [
      "Develop and maintain BIM execution plans (BEP) and enforce project BIM standards.",
      "Coordinate models in Autodesk Revit and Navisworks; run clash detection, model validation and issue tracking.",
      "Facilitate coordination meetings to resolve design conflicts efficiently.",
      "Prepare federated models, generate coordinated shop drawings and monitor model quality.",
      "Collaborate with clients, consultants and contractors throughout design and construction phases.",
    ],
    requirements: [
      "5+ years coordinating multidisciplinary BIM projects.",
      "Proficiency in Autodesk Revit and Navisworks.",
      "Strong understanding of BIM workflows, BEPs and project documentation.",
    ],
    niceToHave: ["Middle East project experience."],
  },
  {
    slug: "electrical-cad-draftsman",
    title: "Electrical CAD Draftsman",
    team: "Buildings & Infrastructure",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "3+ years",
    summary:
      "Prepare detailed electrical drawings in AutoCAD for commercial, residential, industrial, Middle East and O&G projects.",
    about:
      "An Electrical CAD Draftsman with 3 years of experience in preparing detailed electrical drawings for commercial, residential, industrial, Middle East and Oil & Gas projects using AutoCAD. Skilled in developing power layouts, lighting layouts, cable routing plans, single-line diagrams (SLDs), panel schedules, earthing and lightning protection layouts, and electrical details in accordance with project specifications and applicable standards. Experienced in revising drawings based on design changes, coordinating with electrical engineers and other disciplines, and ensuring accuracy, quality, and timely delivery of project documentation. Familiar with preparing design drawings, shop drawings, as-built drawings, quantity take-offs, and maintaining drawing registers throughout the project lifecycle.",
    responsibilities: [
      "Develop power layouts, lighting layouts, cable routing plans, single-line diagrams (SLDs) and panel schedules in AutoCAD.",
      "Prepare earthing and lightning protection layouts and electrical details to specifications and standards.",
      "Revise drawings for design changes and coordinate with electrical engineers and other disciplines.",
      "Prepare design, shop and as-built drawings, quantity take-offs and maintain drawing registers.",
    ],
    requirements: [
      "3+ years as an electrical CAD draftsman.",
      "Proficiency in AutoCAD.",
      "Experience across commercial, residential, industrial, Middle East and O&G projects.",
    ],
    niceToHave: ["Middle East project experience."],
  },
  {
    slug: "hvac-cad-draftsman",
    title: "HVAC CAD Draftsman",
    team: "Buildings & Infrastructure",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "3+ years",
    summary:
      "Prepare detailed HVAC drawings in AutoCAD for commercial, residential, industrial, Middle East and O&G projects.",
    about:
      "An HVAC CAD Draftsman with 3 years of experience in preparing detailed HVAC drawings for commercial, residential, industrial, Middle East and Oil & Gas projects using AutoCAD. Skilled in developing ductwork layouts, chilled water piping layouts, refrigerant piping drawings, ventilation plans, equipment layouts, sections, and detailed installation drawings in accordance with project specifications and applicable standards. Experienced in preparing shop drawings, builder's work drawings, as-built drawings, and coordinating with HVAC engineers and other disciplines to incorporate design revisions. Familiar with quantity take-offs, drawing documentation, and ensuring accurate, high-quality, and timely project deliverables throughout all phases of project execution.",
    responsibilities: [
      "Develop ductwork layouts, chilled water and refrigerant piping drawings, ventilation plans and equipment layouts in AutoCAD.",
      "Prepare sections and detailed installation drawings to specifications and standards.",
      "Prepare shop drawings, builder's work drawings and as-built drawings.",
      "Coordinate with HVAC engineers and other disciplines to incorporate design revisions.",
      "Manage quantity take-offs and drawing documentation across all phases.",
    ],
    requirements: [
      "3+ years as an HVAC CAD draftsman.",
      "Proficiency in AutoCAD.",
      "Experience across commercial, residential, industrial, Middle East and O&G projects.",
    ],
    niceToHave: ["Middle East project experience."],
  },
  {
    slug: "plumbing-firefighting-draftsman",
    title: "Plumbing and Firefighting Draftsman",
    team: "Buildings & Infrastructure",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "3+ years",
    summary:
      "Prepare detailed plumbing and firefighting drawings in AutoCAD for commercial, residential, industrial, Middle East and O&G projects.",
    about:
      "A Plumbing & Firefighting Draftsman with 3 years of experience in preparing detailed plumbing and firefighting drawings for commercial, residential, industrial, Middle East and Oil & Gas projects using AutoCAD. Skilled in developing domestic water supply, drainage, sanitary, stormwater, and firefighting layouts, including sprinkler systems, hydrant networks, hose reels, fire pumps, and associated piping. Experienced in preparing shop drawings, builder's work drawings, installation details, and as-built drawings in accordance with project specifications and applicable codes and standards. Proficient in coordinating with design engineers and other disciplines to incorporate design revisions, ensuring accurate, high-quality, and timely project documentation throughout all phases of project execution.",
    responsibilities: [
      "Develop domestic water supply, drainage, sanitary, stormwater and firefighting layouts in AutoCAD.",
      "Draft sprinkler systems, hydrant networks, hose reels, fire pumps and associated piping.",
      "Prepare shop drawings, builder's work drawings, installation details and as-built drawings to codes and standards.",
      "Coordinate with design engineers and other disciplines to incorporate design revisions.",
    ],
    requirements: [
      "3+ years as a plumbing/firefighting draftsman.",
      "Proficiency in AutoCAD.",
      "Experience across commercial, residential, industrial, Middle East and O&G projects.",
    ],
    niceToHave: ["Middle East project experience."],
  },
  {
    slug: "electrical-lv-design-engineer",
    title: "Electrical & LV Design Engineer",
    team: "Buildings & Infrastructure",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "3+ years",
    summary:
      "Design electrical and LV/ELV systems for commercial, residential and industrial projects; Middle East experience preferred.",
    about:
      "An Electrical & LV Design Engineer with 3 years of experience in the design and engineering of electrical and low-voltage (LV/ELV) systems for commercial, residential, and industrial projects. Skilled in designing power distribution, lighting, earthing, lightning protection, cable sizing, voltage drop calculations, and load schedules. Experienced in designing ELV systems including fire alarm, CCTV, access control, public address, structured cabling, and telephone systems in accordance with project specifications and international standards. Proficient in AutoCAD and review of Revit drawings for preparing design drawings, single-line diagrams, layouts, and coordinated BIM models. Familiar with electrical calculations, BOQ preparation, technical documentation, and multidisciplinary coordination to deliver accurate and code-compliant design solutions. Middle East experience is preferred.",
    responsibilities: [
      "Design power distribution, lighting, earthing and lightning protection systems.",
      "Perform cable sizing, voltage drop calculations and load schedules.",
      "Design ELV systems: fire alarm, CCTV, access control, public address, structured cabling and telephone systems.",
      "Prepare design drawings, single-line diagrams, layouts and coordinated BIM models in AutoCAD and Revit.",
      "Handle electrical calculations, BOQ preparation, technical documentation and multidisciplinary coordination.",
    ],
    requirements: [
      "3+ years in electrical/LV design engineering.",
      "Proficiency in AutoCAD and review of Revit drawings.",
      "Strong grounding in electrical calculations and code-compliant design.",
    ],
    niceToHave: ["Middle East project experience (preferred)."],
  },
  {
    slug: "senior-structural-engineer",
    title: "Senior Structural Engineer",
    team: "Buildings & Infrastructure",
    location: "Kerala, India · Middle East · Europe",
    type: "Full-time",
    experience: "10+ years",
    summary:
      "Deliver structural analysis, design and complete engineering deliverables for building and infrastructure projects across India, the Middle East and Europe.",
    about:
      "Join our engineering team to deliver comprehensive structural engineering solutions for diverse building and infrastructure projects across Kerala, India, the Middle East, and Europe. The role covers structural analysis, design and calculations through to complete drawings, reports and specifications, coordinated with architectural, MEP and BIM teams and compliant with Indian, Middle Eastern and European codes. This is an office-based position.",
    responsibilities: [
      "Undertake structural analysis, design, and engineering calculations for building and infrastructure projects.",
      "Prepare complete structural drawings, design reports, BOQs, technical specifications, and other engineering deliverables as required.",
      "Ensure compliance with applicable codes, standards, project specifications, and local regulatory requirements.",
      "Coordinate with architectural, MEP, BIM, and other multidisciplinary teams to deliver coordinated design packages.",
      "Review drawings, technical submissions, and design deliverables to ensure accuracy, quality, and compliance with project requirements.",
    ],
    requirements: [
      "B.E./B.Tech in Civil Engineering, preferably with a specialization in Structural Engineering.",
      "10+ years of relevant experience in structural engineering design and consultancy.",
      "Strong expertise in structural analysis, design calculations, detailing, and preparation of complete engineering deliverables.",
      "Proficiency in relevant structural design software and AutoCAD.",
      "Knowledge of applicable Indian, Middle Eastern, and European structural design codes and standards.",
    ],
    niceToHave: ["BIM/Revit experience."],
  },
  {
    slug: "ei-engineer-marine-offshore",
    title: "E&I Engineer (Marine & Offshore)",
    team: "Oil & Gas",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "4+ years",
    summary:
      "Lead electrical & instrumentation design for offshore platforms, vessels and modular buildings, from concept and FEED through detailed engineering.",
    about:
      "An E&I Engineer with a minimum of 4 years' experience in electrical and instrumentation design for the oil & gas and marine industries. The role covers concept and FEED design through to detailed engineering for substations, electrical rooms, control rooms, living quarters and modular buildings, as well as offshore platforms, vessels, rigs, oil tankers, bulk carriers and passenger vessels. It combines hands-on design and calculation work with leading a drafting and design team, reviewing third-party designs, and coordinating with clients, subcontractors and other disciplines to class rules and client specifications.",
    responsibilities: [
      "Prepare concept and FEED design, design basis, specifications, datasheets, scope of work and detailed E&I design for substations, electrical rooms, control rooms, living quarters and modular buildings in the oil & gas and marine industries.",
      "Identify and design basic and detailed engineering of electrical and instrumentation systems for offshore platforms, vessels, rigs, oil tankers, bulk carriers, passenger vessels and small vessels.",
      "Review and verify third-party HVAC E&I designs.",
      "Design HVAC control systems, F&G systems, lighting and small power distribution, and power distribution systems.",
      "Analyse engineering specifications issued by the client.",
      "Manage the E&I design team and review basic and detailed engineering documents, drawings and 3D models against client specification and class rules.",
      "Coordinate with other disciplines, the client and subcontractors to optimise design and keep execution running smoothly.",
      "Review client specifications and carry out value engineering, raising TQs to reduce project complexity and cost.",
      "Attend client meetings, present project progress and develop strategies for further progress where needed.",
      "Perform procurement engineering: material requisitions, technical bid evaluations, material approval requests and BOQs.",
      "Perform lux, cable sizing, load, short-circuit, voltage drop, MCT sizing and cable tray sizing calculations.",
      "Prepare equipment, cable and instrument datasheets — MCCs, DBs, PLC-based control panels, junction boxes, field instruments, power and control cables, instrument cables.",
      "Lead the drafting team to produce single line diagrams, D&IDs, P&IDs, cable block diagrams, cable schedules, relay protection schemes, DB schedules, IO schedules and cause & effect matrices.",
      "Handle material selection and vendor document review.",
      "Attend technical meetings and site inspections.",
      "Participate in design and 3D model reviews, contributing input on design efficiency, constructability and overall project performance.",
    ],
    requirements: [
      "Minimum 4 years' E&I design experience in marine and offshore projects.",
      "Proficiency in MS Office, Navisworks and Dialux.",
      "Working knowledge of E&I calculations — lux, cable sizing, load, short-circuit, voltage drop and cable tray sizing.",
      "Experience designing to client specifications and marine class rules.",
    ],
    niceToHave: [
      "Knowledge of SPI (Hexagon Smart Instrumentation).",
      "Knowledge of ETAP.",
    ],
  },
  {
    slug: "hvac-engineer-oil-and-gas",
    title: "HVAC Engineer (Oil & Gas)",
    team: "Oil & Gas",
    location: "Thiruvananthapuram, India",
    type: "Full-time",
    experience: "4+ years",
    summary:
      "Design HVAC systems for Oil & Gas, industrial and modular building projects — load calculations, equipment selection and full technical documentation.",
    about:
      "An HVAC Engineer with 4-5 years' experience designing heating, ventilation and air conditioning systems for Oil & Gas, industrial, commercial and modular building projects. The role spans heat load calculations, ventilation and pressurization design, equipment sizing and selection, and the full documentation set — layouts, specifications, schedules, MTOs and BOQs — through to vendor document review and commissioning support. Preference is given to candidates with Oil & Gas or EPC project experience.",
    responsibilities: [
      "Design HVAC systems for Oil & Gas, industrial, commercial and modular building projects.",
      "Perform heat load calculations using HAP or equivalent software.",
      "Design ventilation, air conditioning, pressurization, smoke extraction and exhaust systems.",
      "Size and select HVAC equipment including AHUs, FAHUs, FCUs, chillers, pumps, fans and package units.",
      "Prepare HVAC layouts, ducting, chilled water piping and refrigerant piping drawings.",
      "Perform duct sizing, pressure loss calculations, pump head calculations and airflow balancing.",
      "Prepare technical specifications, equipment schedules, MTOs, BOQs and technical reports.",
      "Review vendor documents, technical submittals and equipment datasheets.",
      "Coordinate with mechanical, electrical, plumbing, structural, architectural and process disciplines.",
      "Ensure designs comply with project specifications, client requirements and international standards.",
      "Support site engineering, commissioning and technical queries as required.",
    ],
    requirements: [
      "Bachelor's degree in Mechanical Engineering.",
      "4-5 years of HVAC engineering experience.",
      "HVAC load calculations in HAP or equivalent, plus duct design and pressure loss calculations.",
      "Chilled water, ventilation and pressurization system design; equipment selection and sizing.",
      "Preparation of technical specifications and MTOs.",
      "Proficiency in AutoCAD (mandatory) and Microsoft Office.",
      "Good understanding of HVAC design principles, applicable codes and international engineering practice.",
      "Strong analytical, problem-solving, communication and coordination skills, with the ability to run multiple projects to deadline both independently and within multidisciplinary teams.",
    ],
    niceToHave: [
      "Oil & Gas or EPC project experience (preferred).",
      "Revit MEP.",
    ],
  },
];

/** Direct contact for candidates who'd rather email/call than use the apply
 * form — shown alongside the openings list on the careers page. */
export const CAREERS_CONTACT = {
  email: "mail@candtengineers.com",
  phone: "+91 974-728-2551",
};

export function getOpening(slug: string): Opening | undefined {
  return OPENINGS.find((o) => o.slug === slug);
}

/** Team-life photo mosaic — the client-provided careers photography. */
export const TEAM_PHOTOS: string[] = [
  "/careers1.avif",
  "/careers2.jpeg",
  "/careers3.jpg",
  "/careers4.avif",
];

/** Celebrations gallery — real event photos (Christmas, Onam, office
 * inauguration), rendered as a masonry columns layout. `width`/`height` are
 * each photo's real pixel dimensions — they size the column item at its
 * true aspect ratio (no cropping) and let the browser reserve space before
 * the lazy-loaded image arrives, avoiding layout jumps. */
export type CelebrationPhoto = { image: string; alt: string; width: number; height: number };

export const CELEBRATION_PHOTOS: CelebrationPhoto[] = [
  { image: "/celebrations/christmas-2025-3.jpg", alt: "Christmas 2025 celebration, team", width: 1500, height: 843 },
  { image: "/celebrations/onam-2024-1.jpg", alt: "Onam 2024 celebration, team photo", width: 1125, height: 1500 },
  { image: "/celebrations/christmas-2025-2.jpg", alt: "Christmas 2025 celebration", width: 1125, height: 1500 },
  { image: "/celebrations/office-inauguration-1.jpg", alt: "Office inauguration ribbon cutting", width: 1500, height: 1125 },
  { image: "/celebrations/office-inauguration-2.jpg", alt: "New office space, inauguration day", width: 1125, height: 1500 },
  { image: "/celebrations/christmas-2025-1.jpg", alt: "Christmas 2025 celebration", width: 1500, height: 1125 },
  { image: "/celebrations/office-inauguration-4.jpg", alt: "Office inauguration celebration", width: 1124, height: 1500 },
];
