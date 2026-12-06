export const PROFESSIONS = [
  "Electrician",
  "Plumber",
  "Carpenter",
  "Painter",
  "Mason",
  "Welder",
  "Furniture Craftsman",
  "Mechanic",
  "Construction Labourer",
  "Cleaning Professional",
  "AC & Appliance Technician",
  "Tile & Flooring Specialist",
] as const;

export const COMMON_SKILLS_BY_PROFESSION: Record<string, string[]> = {
  Electrician: [
    "Home Wiring",
    "MCB & Distribution Board",
    "Inverter & UPS Setup",
    "Ceiling Fan & Lighting",
    "Three-Phase Wiring",
    "Fault Diagnosis",
    "Solar Panel Wiring",
  ],
  Plumber: [
    "Pipe Fitting",
    "Bathroom Renovation",
    "Leakage Repair",
    "Water Tank Installation",
    "Motor & Pump Repair",
    "Drainage & Sanitary",
  ],
  Carpenter: [
    "Door & Window Fitting",
    "Modular Kitchen",
    "Custom Wardrobes",
    "Wood Polishing",
    "False Ceiling Framing",
    "Furniture Repair",
  ],
  Painter: [
    "Interior Wall Painting",
    "Exterior Weatherproof",
    "Wall Putty & Primer",
    "Texture Painting",
    "Waterproofing",
    "Wood & Metal Enamel",
  ],
  Mason: [
    "Brickwork & Plastering",
    "Concrete Casting",
    "Boundary Wall",
    "Waterproofing Treatment",
    "Stone Masonry",
    "Structural Repair",
  ],
  Welder: [
    "MS Gate & Grill",
    "Arc Welding",
    "TIG / MIG Welding",
    "Roof Shed Fabrication",
    "Staircase Railing",
    "Rolling Shutter Repair",
  ],
  "Furniture Craftsman": [
    "Solid Wood Furniture",
    "Sofa & Upholstery",
    "Office Workstations",
    "Carving & Restoration",
    "Laminate & Veneer",
  ],
  Mechanic: [
    "Two-Wheeler Service",
    "Four-Wheeler Engine",
    "Brake & Clutch Repair",
    "Diesel Generator",
    "Auto Electrical",
  ],
  "Construction Labourer": [
    "Site Preparation",
    "Material Handling",
    "Scaffolding Support",
    "Concrete Mixing",
    "Demolition & Clearing",
  ],
  "Cleaning Professional": [
    "Deep Home Cleaning",
    "Office Sanitization",
    "Water Tank Cleaning",
    "Post-Construction Cleanup",
    "Sofa & Carpet Cleaning",
  ],
  "AC & Appliance Technician": [
    "Split AC Installation",
    "AC Gas Refilling",
    "Washing Machine Repair",
    "Refrigerator Service",
    "RO Purifier Service",
  ],
  "Tile & Flooring Specialist": [
    "Vitrified Tiling",
    "Granite & Marble",
    "Bathroom Wall Tiles",
    "Epoxy Grouting",
    "Floor Leveling",
  ],
};

export const WORK_TYPES = [
  "Daily Wage",
  "Contract / Project",
  "Full-Time",
  "Part-Time / On-Call",
] as const;

export const CUSTOMER_TYPES = [
  "Homeowner",
  "Contractor",
  "Small Business",
  "Construction Company",
  "Property Manager",
] as const;

export const INDIAN_CITIES = [
  "Pune",
  "Mumbai",
  "Nashik",
  "Nagpur",
  "Thane",
  "Bengaluru",
  "Delhi",
  "Hyderabad",
  "Ahmedabad",
  "Jaipur",
  "Indore",
  "Surat",
] as const;

export const PORTFOLIO_CATEGORIES = [
  "Residential Wiring",
  "Plumbing & Sanitary",
  "Woodwork & Modular",
  "Painting & Finishing",
  "Masonry & Civil",
  "Fabrication & Welding",
  "Appliance & Repair",
  "Deep Cleaning",
] as const;

export const JOB_STATUS_ORDER = [
  "draft",
  "published",
  "applications_received",
  "worker_selected",
  "in_progress",
  "completed",
  "closed",
] as const;
