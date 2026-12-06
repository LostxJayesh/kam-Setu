import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

function hashSeedPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function makeSvgCard(title: string, subtitle: string, bg: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="${accent}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" rx="24" fill="url(#g)"/>
    <circle cx="680" cy="110" r="95" fill="rgba(255,255,255,0.12)"/>
    <circle cx="130" cy="400" r="120" fill="rgba(255,255,255,0.08)"/>
    <rect x="52" y="56" width="180" height="36" rx="18" fill="rgba(255,255,255,0.2)"/>
    <text x="72" y="80" fill="#ffffff" font-family="Arial, sans-serif" font-size="16" font-weight="bold">KAAM-SETU PORTFOLIO</text>
    <text x="52" y="250" fill="#ffffff" font-family="Arial, sans-serif" font-size="34" font-weight="bold">${title}</text>
    <text x="52" y="298" fill="rgba(255,255,255,0.9)" font-family="Arial, sans-serif" font-size="20">${subtitle}</text>
    <rect x="52" y="365" width="220" height="44" rx="10" fill="rgba(255,255,255,0.18)"/>
    <text x="74" y="393" fill="#ffffff" font-family="Arial, sans-serif" font-size="16" font-weight="bold">Completed Project Evidence</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeAvatarSvg(initials: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <rect width="240" height="240" rx="120" fill="${bg}"/>
    <text x="120" y="138" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="84" font-weight="bold">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function seedDatabaseIfEmpty(db: DatabaseSync): void {
  const row = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  if (row.cnt > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, role, phone, city, customer_type, status, preferred_language)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
  `);

  const insertProfile = db.prepare(`
    INSERT INTO worker_profiles (
      id, user_id, worker_id, profession, bio, experience_years, location,
      preferred_areas, preferred_work_type, availability, profile_image,
      verification_status, profile_visibility, show_phone, show_email,
      profile_views, onboarding_completed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', 1, 0, ?, 1)
  `);

  const insertSkill = db.prepare(`INSERT INTO worker_skills (id, worker_id, skill_name) VALUES (?, ?, ?)`);
  const insertProject = db.prepare(`
    INSERT INTO portfolio_projects (
      id, worker_id, title, description, category, location, media_urls,
      before_image, after_image, completion_date, verification_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Demo Passwords
  const adminPass = hashSeedPassword("Admin@123");
  const workerPass = hashSeedPassword("Worker@123");
  const customerPass = hashSeedPassword("Customer@123");

  // Admin
  insertUser.run(
    "usr-admin-1",
    "admin@kaamsetu.in",
    adminPass,
    "Aarav Kulkarni (Admin)",
    "admin",
    "+91 98200 00001",
    "Pune",
    "Platform Admin",
    "en"
  );

  // Customers
  insertUser.run(
    "usr-cust-1",
    "priya@kaamsetu.in",
    customerPass,
    "Priya Sharma",
    "customer",
    "+91 98220 11223",
    "Pune",
    "Homeowner",
    "en"
  );
  insertUser.run(
    "usr-cust-2",
    "mehta.builders@kaamsetu.in",
    customerPass,
    "Vikram Mehta",
    "customer",
    "+91 98201 55443",
    "Mumbai",
    "Contractor",
    "hi"
  );
  insertUser.run(
    "usr-cust-3",
    "sneha.properties@kaamsetu.in",
    customerPass,
    "Sneha Joshi",
    "customer",
    "+91 97650 33221",
    "Nashik",
    "Property Manager",
    "mr"
  );

  // Workers
  const workers = [
    {
      userId: "usr-wrk-1",
      profileId: "wp-1",
      workerCode: "worker-12345",
      email: "rahul@kaamsetu.in",
      name: "Rahul Deshmukh",
      phone: "+91 98230 45120",
      city: "Kothrud, Pune",
      lang: "mr",
      profession: "Electrician",
      bio: "Licensed residential and commercial electrician with 8+ years of experience in safe concealed wiring, MCB distribution panels, inverter backup systems, and fault troubleshooting across Pune.",
      exp: 8,
      areas: "Kothrud, Baner, Wakad, Shivajinagar",
      workType: "Contract / Project",
      availability: "available",
      verification: "verified",
      views: 184,
      initials: "RD",
      color: "#1d4ed8",
      skills: ["Home Wiring", "MCB & Distribution Board", "Inverter & UPS Setup", "Fault Diagnosis", "Ceiling Fan & Lighting"],
      projects: [
        {
          id: "proj-1",
          title: "3BHK Complete Concealed Wiring & MCB Panel",
          desc: "Installed 12-way modular MCB distribution board, earthing, and concealed copper wiring for a newly renovated 3BHK flat in Kothrud.",
          cat: "Residential Wiring",
          loc: "Kothrud, Pune",
          date: "2026-09-14",
          vStatus: "verified",
          bg: "#1e3a8a",
          ac: "#2563eb",
        },
        {
          id: "proj-2",
          title: "2kVA Solar-Ready Inverter Backup Installation",
          desc: "Set up automatic changeover inverter circuit covering lighting, Wi-Fi, and work-from-home desk points with zero flicker.",
          cat: "Residential Wiring",
          loc: "Baner, Pune",
          date: "2026-10-02",
          vStatus: "verified",
          bg: "#0f766e",
          ac: "#0284c7",
        },
      ],
    },
    {
      userId: "usr-wrk-2",
      profileId: "wp-2",
      workerCode: "worker-20418",
      email: "suresh@kaamsetu.in",
      name: "Suresh Yadav",
      phone: "+91 98190 77812",
      city: "Andheri West, Mumbai",
      lang: "hi",
      profession: "Plumber",
      bio: "Specialist in bathroom renovations, CPVC/UPVC concealed plumbing, overhead tank automation, and emergency leakage detection.",
      exp: 10,
      areas: "Andheri, Bandra, Goregaon, Juhu",
      workType: "Daily Wage",
      availability: "available",
      verification: "verified",
      views: 142,
      initials: "SY",
      color: "#0369a1",
      skills: ["Pipe Fitting", "Bathroom Renovation", "Leakage Repair", "Water Tank Installation", "Motor & Pump Repair"],
      projects: [
        {
          id: "proj-3",
          title: "Dual Bathroom CPVC Pipeline & Diverter Upgrade",
          desc: "Replaced corroded GI pipes with high-pressure CPVC lines, concealed wall mixers, and pressure testing.",
          cat: "Plumbing & Sanitary",
          loc: "Andheri West, Mumbai",
          date: "2026-08-22",
          vStatus: "verified",
          bg: "#0c4a6e",
          ac: "#0ea5e9",
        },
      ],
    },
    {
      userId: "usr-wrk-3",
      profileId: "wp-3",
      workerCode: "worker-30912",
      email: "mahesh@kaamsetu.in",
      name: "Mahesh Vishwakarma",
      phone: "+91 98901 66234",
      city: "Viman Nagar, Pune",
      lang: "hi",
      profession: "Carpenter",
      bio: "Experienced furniture and modular kitchen craftsman delivering precision laminate wardrobes, wooden doors, and custom storage units.",
      exp: 11,
      areas: "Viman Nagar, Kharadi, Hadapsar, Koregaon Park",
      workType: "Contract / Project",
      availability: "available",
      verification: "verified",
      views: 210,
      initials: "MV",
      color: "#1e40af",
      skills: ["Modular Kitchen", "Custom Wardrobes", "Door & Window Fitting", "Furniture Repair"],
      projects: [
        {
          id: "proj-4",
          title: "L-Shaped Marine Ply Modular Kitchen",
          desc: "Built water-resistant BWP marine ply cabinets with soft-close hinges and granite countertop alignment.",
          cat: "Woodwork & Modular",
          loc: "Kharadi, Pune",
          date: "2026-10-18",
          vStatus: "verified",
          bg: "#1d4ed8",
          ac: "#3b82f6",
        },
      ],
    },
    {
      userId: "usr-wrk-4",
      profileId: "wp-4",
      workerCode: "worker-41205",
      email: "ganesh@kaamsetu.in",
      name: "Ganesh Pawar",
      phone: "+91 97640 22910",
      city: "College Road, Nashik",
      lang: "mr",
      profession: "Painter",
      bio: "Interior & exterior house painter specializing in damp-proof waterproofing, smooth wall putty, royal emulsion finish, and texture walls.",
      exp: 6,
      areas: "Nashik City, Panchavati, Gangapur Road",
      workType: "Contract / Project",
      availability: "busy",
      verification: "pending",
      views: 76,
      initials: "GP",
      color: "#2563eb",
      skills: ["Interior Wall Painting", "Exterior Weatherproof", "Wall Putty & Primer", "Waterproofing"],
      projects: [
        {
          id: "proj-5",
          title: "Bungalow Exterior Waterproof Coating",
          desc: "Crack filling, two-coat primer, and weather-shield elastomeric exterior paint for a 2-storey bungalow.",
          cat: "Painting & Finishing",
          loc: "Gangapur Road, Nashik",
          date: "2026-09-29",
          vStatus: "pending",
          bg: "#1e3a8a",
          ac: "#60a5fa",
        },
      ],
    },
    {
      userId: "usr-wrk-5",
      profileId: "wp-5",
      workerCode: "worker-55821",
      email: "salim@kaamsetu.in",
      name: "Salim Sheikh",
      phone: "+91 98214 88321",
      city: "Dharampeth, Nagpur",
      lang: "hi",
      profession: "Welder",
      bio: "MS & SS fabrication specialist for safety doors, balcony railings, terrace sheds, and custom iron gates.",
      exp: 9,
      areas: "Nagpur, Hingna, Sitabuldi, Wardha Road",
      workType: "Contract / Project",
      availability: "available",
      verification: "verified",
      views: 118,
      initials: "SS",
      color: "#0284c7",
      skills: ["MS Gate & Grill", "Arc Welding", "Roof Shed Fabrication", "Staircase Railing"],
      projects: [
        {
          id: "proj-6",
          title: "Heavy-Duty MS Main Gate & Balcony Grill",
          desc: "Fabricated and installed powder-coated mild steel main sliding gate with anti-rust primer.",
          cat: "Fabrication & Welding",
          loc: "Dharampeth, Nagpur",
          date: "2026-07-19",
          vStatus: "verified",
          bg: "#0f172a",
          ac: "#2563eb",
        },
      ],
    },
    {
      userId: "usr-wrk-6",
      profileId: "wp-6",
      workerCode: "worker-67190",
      email: "ramesh@kaamsetu.in",
      name: "Ramesh Jadhav",
      phone: "+91 99221 14098",
      city: "Thane West, Thane",
      lang: "mr",
      profession: "Mason",
      bio: "Skilled civil mason for brickwork, plastering, waterproofing, terrace tile leveling, and structural repairs.",
      exp: 14,
      areas: "Thane West, Ghodbunder Road, Mulund",
      workType: "Daily Wage",
      availability: "available",
      verification: "not_submitted",
      views: 64,
      initials: "RJ",
      color: "#1d4ed8",
      skills: ["Brickwork & Plastering", "Waterproofing Treatment", "Concrete Casting", "Structural Repair"],
      projects: [
        {
          id: "proj-7",
          title: "Terrace Brick-Bat Coba Waterproofing",
          desc: "Completed 1,400 sq.ft terrace waterproofing with proper slope gradient and cement finish.",
          cat: "Masonry & Civil",
          loc: "Thane West",
          date: "2026-06-11",
          vStatus: "pending",
          bg: "#1e40af",
          ac: "#38bdf8",
        },
      ],
    },
  ];

  for (const w of workers) {
    insertUser.run(w.userId, w.email, workerPass, w.name, "worker", w.phone, w.city, "", w.lang);
    insertProfile.run(
      w.profileId,
      w.userId,
      w.workerCode,
      w.profession,
      w.bio,
      w.exp,
      w.city,
      w.areas,
      w.workType,
      w.availability,
      makeAvatarSvg(w.initials, w.color),
      w.verification,
      w.views
    );
    w.skills.forEach((s, idx) => {
      insertSkill.run(`sk-${w.profileId}-${idx}`, w.profileId, s);
    });
    w.projects.forEach((p) => {
      const img = makeSvgCard(p.title, `${w.name} • ${p.loc}`, p.bg, p.ac);
      const beforeImg = makeSvgCard(`Before: ${p.title}`, "Site condition prior to work", "#475569", "#64748b");
      const afterImg = makeSvgCard(`After: ${p.title}`, "Finished quality hand-over", p.bg, "#059669");
      insertProject.run(
        p.id,
        w.profileId,
        p.title,
        p.desc,
        p.cat,
        p.loc,
        JSON.stringify([img]),
        beforeImg,
        afterImg,
        p.date,
        p.vStatus
      );
    });
  }

  // Jobs
  const insertJob = db.prepare(`
    INSERT INTO jobs (
      id, customer_id, title, description, profession, required_skills,
      location, budget_min, budget_max, duration, required_workers,
      preferred_start_date, contact_info, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertJob.run(
    "job-1",
    "usr-cust-1",
    "2BHK Home Rewiring & Inverter Setup",
    "Need an experienced electrician for checking old wiring, replacing main MCB box, and connecting a new inverter in Kothrud apartment.",
    "Electrician",
    JSON.stringify(["Home Wiring", "MCB & Distribution Board", "Inverter & UPS Setup"]),
    "Kothrud, Pune",
    4500,
    7000,
    "3 Days",
    1,
    "2026-12-12",
    "+91 98220 11223",
    "published"
  );

  insertJob.run(
    "job-2",
    "usr-cust-2",
    "Commercial Office Modular Cabins & Doors",
    "Looking for 2 skilled carpenters to fabricate and fit 6 laminated office cabin partitions and acoustic wooden doors.",
    "Carpenter",
    JSON.stringify(["Door & Window Fitting", "Office Workstations"]),
    "Andheri East, Mumbai",
    22000,
    30000,
    "10 Days",
    2,
    "2026-12-15",
    "+91 98201 55443",
    "applications_received"
  );

  insertJob.run(
    "job-3",
    "usr-cust-3",
    "Apartment Bathroom Leakage & Pipe Replacement",
    "Persistent seepage in master bathroom wall. Need experienced plumber for concealed pipe inspection and tile-safe repair.",
    "Plumber",
    JSON.stringify(["Leakage Repair", "Pipe Fitting", "Bathroom Renovation"]),
    "College Road, Nashik",
    3500,
    6000,
    "2 Days",
    1,
    "2026-12-10",
    "+91 97650 33221",
    "published"
  );

  insertJob.run(
    "job-4",
    "usr-cust-1",
    "Living Room & Balcony Interior Painting",
    "Repainting 1,100 sq.ft flat with royal matte emulsion and damp-proof primer before family function.",
    "Painter",
    JSON.stringify(["Interior Wall Painting", "Wall Putty & Primer"]),
    "Baner, Pune",
    12000,
    18000,
    "5 Days",
    2,
    "2026-12-18",
    "+91 98220 11223",
    "published"
  );

  // Completed job so Priya has a real verified review for Rahul
  insertJob.run(
    "job-5",
    "usr-cust-1",
    "MCB Panel & Kitchen Power Socket Upgrade",
    "Installed dedicated 16A sockets for microwave, dishwasher, and upgraded earthing line.",
    "Electrician",
    JSON.stringify(["MCB & Distribution Board", "Home Wiring"]),
    "Kothrud, Pune",
    2500,
    3200,
    "1 Day",
    1,
    "2026-11-10",
    "+91 98220 11223",
    "completed"
  );

  // Applications
  const insertApp = db.prepare(`
    INSERT INTO job_applications (id, job_id, worker_id, application_message, status)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertApp.run(
    "app-1",
    "job-5",
    "wp-1",
    "I live in Kothrud and have 8 years of experience with 16A kitchen load wiring and earthing.",
    "accepted"
  );
  insertApp.run(
    "app-2",
    "job-2",
    "wp-3",
    "Completed 4 similar commercial office woodwork projects in Pune and Mumbai. Can bring helper.",
    "shortlisted"
  );

  // Review tied to completed job-5
  db.prepare(`
    INSERT INTO reviews (id, customer_id, worker_id, job_id, rating, review_text, moderation_status)
    VALUES (?, ?, ?, ?, ?, ?, 'approved')
  `).run(
    "rev-1",
    "usr-cust-1",
    "wp-1",
    "job-5",
    5,
    "Rahul arrived on time, explained the load distribution clearly, and finished the kitchen 16A socket and MCB upgrade very cleanly.",
  );

  // Saved worker
  db.prepare(`
    INSERT INTO saved_workers (id, customer_id, worker_id) VALUES (?, ?, ?)
  `).run("sw-1", "usr-cust-1", "wp-1");

  // Pending Verification Request for Admin Queue
  db.prepare(`
    INSERT INTO verification_requests (id, worker_id, verification_type, document_reference, notes, status)
    VALUES (?, ?, ?, ?, ?, 'pending')
  `).run(
    "vr-1",
    "wp-4",
    "Aadhaar / Skill Certificate",
    "KS-DOC-NASHIK-8842 (Masked Aadhaar + Paint Guild Card)",
    "Submitted ID reference and 2 site completion photos for Nashik bungalow project."
  );

  // Notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertNotif.run(
    "notif-1",
    "usr-wrk-1",
    "New Electrician Job in Kothrud, Pune",
    "Priya Sharma posted '2BHK Home Rewiring & Inverter Setup' matching your skills.",
    "job_match",
    "/jobs/job-1",
    0
  );
  insertNotif.run(
    "notif-2",
    "usr-wrk-1",
    "Profile Verified!",
    "Your digital worker identity (worker-12345) has been verified by KAAM-SETU Admin.",
    "verification",
    "/worker/qr",
    1
  );
  insertNotif.run(
    "notif-3",
    "usr-cust-2",
    "New Job Application Received",
    "Mahesh Vishwakarma applied for 'Commercial Office Modular Cabins & Doors'.",
    "application",
    "/customer/jobs",
    0
  );
}
