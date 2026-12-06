import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const PORT = 3199;
const BASE_URL = `http://127.0.0.1:${PORT}`;

class CookieClient {
  constructor() {
    this.cookies = new Map();
  }

  async request(urlPath, options = {}) {
    const headers = new Headers(options.headers || {});
    if (this.cookies.size > 0) {
      const cookieHeader = Array.from(this.cookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
      headers.set("cookie", cookieHeader);
    }
    if (options.body && typeof options.body === "object" && !(options.body instanceof FormData)) {
      headers.set("content-type", "application/json");
      options = { ...options, body: JSON.stringify(options.body) };
    }

    const res = await fetch(`${BASE_URL}${urlPath}`, { ...options, headers });
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const raw of setCookies) {
      const [pair] = raw.split(";");
      const eqIdx = pair.indexOf("=");
      if (eqIdx > 0) {
        const name = pair.slice(0, eqIdx).trim();
        const val = pair.slice(eqIdx + 1).trim();
        if (val === "") this.cookies.delete(name);
        else this.cookies.set(name, val);
      }
    }

    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    return { status: res.status, ok: res.ok, json, text };
  }
}

async function waitForServer(retries = 40) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("Timed out waiting for Next.js server to start");
}

test("KAAM-SETU End-to-End Acceptance Suite", async (t) => {
  const tempDb = path.join(os.tmpdir(), `kaamsetu-test-${Date.now()}.db`);
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");

  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      KAAMSETU_DB_PATH: tempDb,
      KAAMSETU_USE_SQLITE: "true",
      NODE_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  t.after(() => {
    server.kill();
    for (const suffix of ["", "-wal", "-shm"]) {
      const file = `${tempDb}${suffix}`;
      if (fs.existsSync(file)) {
        try {
          fs.unlinkSync(file);
        } catch {
          // ignore on Windows lock release
        }
      }
    }
  });

  await waitForServer();

  await t.test("Health & seeded public worker profile with privacy controls", async () => {
    const anon = new CookieClient();
    const health = await anon.request("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.json.status, "ok");

    const pub = await anon.request("/api/workers/worker-12345");
    assert.equal(pub.status, 200);
    assert.equal(pub.json.worker.worker_id, "worker-12345");
    assert.equal(pub.json.worker.verification_status, "verified");
    // show_email is 0 by default on seeded worker -> email must NOT be exposed publicly
    assert.equal(pub.json.worker.email, undefined);
    assert.ok(pub.json.portfolio.length >= 2);
  });

  await t.test("Role-based access control blocks unauthorized dashboard endpoints", async () => {
    const anon = new CookieClient();
    const res1 = await anon.request("/api/worker/profile");
    assert.equal(res1.status, 401);

    const res2 = await anon.request("/api/admin/overview");
    assert.equal(res2.status, 401);
  });

  const workerClient = new CookieClient();
  const customerClient = new CookieClient();
  const adminClient = new CookieClient();
  let newWorkerCode = "";
  let newJobId = "";

  await t.test("Worker registration, profile update, skills, and portfolio creation", async () => {
    const reg = await workerClient.request("/api/auth/register", {
      method: "POST",
      body: {
        email: "new.plumber@test.in",
        password: "Password123",
        full_name: "Kiran Patil",
        role: "worker",
        phone: "+91 98111 22334",
        city: "Pune",
      },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.json.workerCode.startsWith("worker-"));
    newWorkerCode = reg.json.workerCode;

    // Worker must NOT be allowed to hit admin or customer endpoints
    const forbiddenAdmin = await workerClient.request("/api/admin/overview");
    assert.equal(forbiddenAdmin.status, 403);

    const upd = await workerClient.request("/api/worker/profile", {
      method: "PATCH",
      body: {
        profession: "Plumber",
        experience_years: 5,
        location: "Baner, Pune",
        bio: "Experienced residential plumber specializing in bathroom fitting and leakage repair.",
        skills: ["Pipe Fitting", "Leakage Repair"],
        onboarding_completed: true,
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.worker.profession, "Plumber");
    assert.equal(upd.json.worker.skills.length, 2);

    const proj = await workerClient.request("/api/worker/portfolio", {
      method: "POST",
      body: {
        title: "Baner Flat Bathroom Pipeline Upgrade",
        description: "Replaced leaking concealed pipes with CPVC fittings.",
        category: "Plumbing & Sanitary",
        location: "Baner, Pune",
      },
    });
    assert.equal(proj.status, 201);
    assert.equal(proj.json.project.title, "Baner Flat Bathroom Pipeline Upgrade");
  });

  await t.test("Customer search, job posting, worker apply, accept & review enforcement", async () => {
    const search = await customerClient.request("/api/workers?profession=Plumber&location=Pune");
    assert.equal(search.status, 200);
    assert.ok(search.json.workers.some((w) => w.worker_id === newWorkerCode));

    const regCust = await customerClient.request("/api/auth/register", {
      method: "POST",
      body: {
        email: "anita.home@test.in",
        password: "Password123",
        full_name: "Anita Kulkarni",
        role: "customer",
        city: "Pune",
        customer_type: "Homeowner",
      },
    });
    assert.equal(regCust.status, 201);

    const jobRes = await customerClient.request("/api/jobs", {
      method: "POST",
      body: {
        title: "Kitchen Sink & Pipeline Repair",
        profession: "Plumber",
        description: "Fix slow drain and replace under-sink valve.",
        location: "Baner, Pune",
        budget_min: 1200,
        budget_max: 2500,
        duration: "1 Day",
        required_skills: ["Pipe Fitting"],
        status: "published",
      },
    });
    assert.equal(jobRes.status, 201);
    newJobId = jobRes.json.job.id;

    // Worker applies
    const applyRes = await workerClient.request(`/api/jobs/${newJobId}/apply`, {
      method: "POST",
      body: { application_message: "Available tomorrow morning in Baner." },
    });
    assert.equal(applyRes.status, 201);
    const appId = applyRes.json.application.id;

    // Customer reviews applications and accepts worker
    const custApps = await customerClient.request("/api/applications");
    assert.equal(custApps.status, 200);
    assert.ok(custApps.json.applications.some((a) => a.id === appId));

    const acceptRes = await customerClient.request(`/api/applications/${appId}`, {
      method: "PATCH",
      body: { status: "accepted" },
    });
    assert.equal(acceptRes.status, 200);

    // Review MUST be blocked before job is completed
    const blockedRev = await customerClient.request("/api/reviews", {
      method: "POST",
      body: {
        worker_id: newWorkerCode,
        job_id: newJobId,
        rating: 5,
        review_text: "Early review attempt",
      },
    });
    assert.equal(blockedRev.status, 403);

    // Mark job completed
    const completeRes = await customerClient.request(`/api/jobs/${newJobId}`, {
      method: "PATCH",
      body: { status: "completed" },
    });
    assert.equal(completeRes.status, 200);

    // Now review succeeds!
    const okRev = await customerClient.request("/api/reviews", {
      method: "POST",
      body: {
        worker_id: newWorkerCode,
        job_id: newJobId,
        rating: 5,
        review_text: "Very punctual and fixed the leakage cleanly.",
      },
    });
    assert.equal(okRev.status, 201);
  });

  await t.test("Verification workflow requires admin approval", async () => {
    const subVer = await workerClient.request("/api/worker/verification", {
      method: "POST",
      body: {
        verification_type: "Aadhaar / Government ID",
        document_reference: "XXXX-XXXX-4411",
        notes: "Plumber union ID",
      },
    });
    assert.equal(subVer.status, 201);
    assert.equal(subVer.json.verification_status, "pending");

    const loginAdmin = await adminClient.request("/api/auth/login", {
      method: "POST",
      body: { email: "admin@kaamsetu.in", password: "Admin@123" },
    });
    assert.equal(loginAdmin.status, 200);

    const overview = await adminClient.request("/api/admin/overview");
    assert.equal(overview.status, 200);
    const pendingReq = overview.json.verifications.find(
      (v) => v.worker_code === newWorkerCode && v.status === "pending"
    );
    assert.ok(pendingReq);

    const approve = await adminClient.request(`/api/admin/verifications/${pendingReq.id}`, {
      method: "PATCH",
      body: { status: "verified" },
    });
    assert.equal(approve.status, 200);

    const checkPub = await adminClient.request(`/api/workers/${newWorkerCode}`);
    assert.equal(checkPub.json.worker.verification_status, "verified");
  });

  await t.test("AI Matching and Marathi Voice Profile Extraction", async () => {
    const anon = new CookieClient();
    const matchRes = await anon.request("/api/ai/match", {
      method: "POST",
      body: { query: "I need an experienced electrician for home wiring in Pune" },
    });
    assert.equal(matchRes.status, 200);
    assert.equal(matchRes.json.criteria.profession, "Electrician");
    assert.equal(matchRes.json.criteria.location, "Pune");
    assert.ok(matchRes.json.matches.some((m) => m.worker.worker_id === "worker-12345"));

    const voiceRes = await anon.request("/api/ai/voice-profile", {
      method: "POST",
      body: {
        transcript:
          "माझं नाव राहुल आहे. मला इलेक्ट्रिशियन म्हणून 8 वर्षांचा अनुभव आहे. मी पुण्यात वायरिंग आणि रिपेअरिंग करतो.",
      },
    });
    assert.equal(voiceRes.status, 200);
    assert.equal(voiceRes.json.extracted.full_name, "राहुल");
    assert.equal(voiceRes.json.extracted.profession, "Electrician");
    assert.equal(voiceRes.json.extracted.experience_years, 8);
    assert.equal(voiceRes.json.extracted.location, "Pune");
  });
});
