# KAAM-SETU
## Product Requirements Document (PRD)

**Tagline:** Har Hunar Ki Pehchaan. Har Worker Ko Kaam.

**Product:** KAAM-SETU – Digital Worker Identity, Portfolio & Employment Platform  
**Version:** 1.0  
**Platform:** Responsive Web Application / PWA-ready  
**Domain:** Social Impact, Workforce Technology, Employment & Skill Digitization  
**Primary Market:** India  
**Primary Languages:** English, Hindi and Marathi  
**Document Type:** Product Requirements Document

---

# 1. Executive Summary

KAAM-SETU is a digital workforce platform designed to connect India's informal skilled and semi-skilled workers with customers, homeowners, contractors and businesses.

Millions of workers possess valuable practical skills but lack a structured digital identity to demonstrate their capabilities, work experience and completed projects.

Traditional worker discovery depends heavily on verbal recommendations, local contacts and contractors.

KAAM-SETU aims to solve this problem by providing every worker with a professional digital identity, a work portfolio and access to employment opportunities.

Customers can discover workers based on profession, skills, location, experience and portfolio. They can also post job requirements and connect with suitable workers.

The platform focuses on more than job listings. Its primary purpose is to make workers' skills digitally visible and professionally recognizable.

# 2. Problem Statement

## 2.1 Problems Faced by Workers

- No structured professional identity.
- Difficulty demonstrating practical skills.
- Lack of a digital work portfolio.
- Dependence on local contacts and contractors.
- Limited access to new employment opportunities.
- Difficulty establishing credibility with new customers.
- No centralized record of work experience.

## 2.2 Problems Faced by Customers

- Difficulty finding reliable local workers.
- No easy way to evaluate actual work quality.
- Difficulty comparing workers.
- Limited information about experience and skills.
- No centralized platform for discovering suitable workers.
- Lack of transparent reviews and work history.

## 2.3 Proposed Solution

KAAM-SETU provides a unified digital ecosystem where:

1. Workers create professional profiles.
2. Workers showcase completed projects.
3. Customers discover workers through intelligent search.
4. Customers publish job requirements.
5. Workers discover and apply for jobs.
6. Customers evaluate workers through portfolios and feedback.
7. QR-based identities make worker profiles easily shareable.

# 3. Product Vision

To build India's accessible digital professional identity ecosystem for skilled and semi-skilled workers.

Every worker should have:
- A recognizable digital identity.
- A professional skill profile.
- A visual record of completed work.
- Access to employment opportunities.
- A reputation built through verified work and customer feedback.

# 4. Target Audience

## 4.1 Workers

Examples:
- Electricians
- Plumbers
- Carpenters
- Painters
- Construction labourers
- Masons
- Welders
- Furniture craftsmen
- Mechanics
- Cleaning professionals
- Other skilled and semi-skilled workers

## 4.2 Customers

- Individual homeowners.
- Small businesses.
- Contractors.
- Construction companies.
- Property managers.
- Commercial establishments.

## 4.3 Platform Administrator

Responsible for:
- User management.
- Worker verification.
- Report management.
- Job moderation.
- Review moderation.
- Platform analytics.

# 5. User Roles and Permissions

The platform should support three primary roles.

### 5.1 Worker

Can:
- Register and log in.
- Create and edit a professional profile.
- Add skills and experience.
- Upload project photographs and videos.
- Manage availability.
- Generate a unique worker ID and QR code.
- Browse available jobs.
- Apply for jobs.
- Track applications.
- Receive hiring enquiries.
- Manage profile visibility.

### 5.2 Customer

Can:
- Register and log in.
- Search workers.
- Filter workers by profession, location and experience.
- View worker profiles.
- Explore project portfolios.
- Save or shortlist workers.
- Post job requirements.
- View job applications.
- Contact shortlisted workers.
- Confirm job completion.
- Submit feedback and ratings.

### 5.3 Administrator

Can:
- View registered users.
- Verify worker identities and profiles.
- Review reported accounts.
- Manage job listings.
- Moderate inappropriate content.
- Manage reviews.
- View platform statistics.
- Suspend fraudulent accounts.

# 6. Functional Requirements

## Module 1: Authentication and Registration

Provide a simple and accessible authentication experience.

Features:
- Email/password registration.
- Google authentication where supported.
- Login and logout.
- Forgot password.
- Role selection during onboarding.
- Secure session management.
- Role-based access control.

After registration, users should be redirected to the appropriate onboarding process.

Worker onboarding:
1. Enter personal information.
2. Select profession.
3. Add skills.
4. Add experience.
5. Enter location.
6. Set availability.
7. Upload profile photograph.
8. Complete profile.

Customer onboarding:
1. Enter name.
2. Enter contact information.
3. Select customer type.
4. Enter location.
5. Access customer dashboard.

## Module 2: Digital Worker Profiles

Each worker should have a unique professional profile.

Required information:
- Unique Worker ID.
- Full name.
- Profile photograph.
- Occupation.
- Skills and specializations.
- Experience in years.
- Location.
- Preferred working areas.
- Availability.
- Preferred work type.
- Short professional description.
- Contact information with privacy controls.

Profile features:
- Profile completion indicator.
- Public profile URL.
- Profile visibility settings.
- Verified status.
- Rating and reviews.
- Completed project count.
- QR code.

Example public URL:

/workers/worker-12345

## Module 3: Work Portfolio and Project Showcase

Workers must be able to demonstrate their actual capabilities.

Features:
- Upload project photographs.
- Upload project videos.
- Add project titles.
- Add project descriptions.
- Select work categories.
- Add completion dates.
- Add before-and-after photographs.
- Organize projects into galleries.

Each project should contain:
- Project title.
- Category.
- Description.
- Media files.
- Location (optional).
- Completion date.
- Verification status.

Portfolio should be publicly accessible according to the worker's privacy settings.

## Module 4: Worker Discovery and Search

Customers should be able to discover workers easily.

Search options:
- Profession.
- Skill.
- City.
- Area or locality.
- Experience.
- Availability.

Filters:
- Recently active.
- Verified workers.
- Experience range.
- Rating.
- Profession.
- Location.

Worker search results should display:
- Profile image.
- Name.
- Profession.
- Experience.
- Location.
- Rating, when available.
- Verification status.
- Availability.

Include sorting:
- Most relevant.
- Experience.
- Highest rated.
- Recently active.

## Module 5: Job Posting and Employment

Customers should be able to publish job requirements.

Job fields:
- Job title.
- Required profession.
- Job description.
- Required skills.
- Job location.
- Budget or payment range.
- Job duration.
- Required workers.
- Preferred start date.
- Contact information.

Job lifecycle:

Draft → Published → Applications Received → Worker Selected → In Progress → Completed → Closed

Workers should be able to:
- Browse available jobs.
- Filter jobs by profession and location.
- View job descriptions.
- Apply for suitable jobs.
- Add an application message.
- Track application status.
- Withdraw an application.

Customers should be able to:
- View applications.
- Shortlist applicants.
- Accept or reject applications.
- Contact selected workers.
- Update job status.

## Module 6: Trust and Verification System

Establish a reliable environment for workers and customers.

Features:
- Worker profile verification.
- Optional identity document submission.
- Admin verification process.
- Portfolio evidence.
- Customer ratings.
- Written reviews.
- Completed-job confirmation.
- Report suspicious accounts.

Verification states:
- Not Submitted.
- Pending.
- Verified.
- Rejected.

Important: A verified badge must only be displayed after the actual verification process is completed.

Customer feedback should only be accepted from customers associated with a completed job.

## Module 7: QR-Based Digital Worker Identity

Every worker should receive a unique QR code.

QR code requirements:
- Generated automatically.
- Linked to the worker's public profile.
- Downloadable as an image.
- Shareable digitally.
- Printable on physical identity cards.

When scanned, the QR code should open the worker's public profile.

Example:

kaamsetu.in/workers/worker-12345

The QR code must never expose private information such as passwords, identity documents or private contact details.

## Module 8: Worker Dashboard

Provide a dedicated dashboard.

Dashboard sections:
- Welcome section.
- Profile completion.
- Verification status.
- Total portfolio projects.
- Job applications.
- Application status.
- Hiring enquiries.
- Availability toggle.
- Profile views (if implemented).
- Recent notifications.

Quick actions:
- Edit Profile.
- Add Project.
- Find Jobs.
- View My QR Code.

## Module 9: Customer Dashboard

Dashboard sections:
- Welcome section.
- Posted jobs.
- Total applications.
- Shortlisted workers.
- Recent activities.
- Saved workers.

Quick actions:
- Find Workers.
- Post a Job.
- Manage Jobs.
- View Applications.

## Module 10: Notifications

Users should receive notifications for important activities.

Worker notifications:
- New relevant jobs.
- Application status updates.
- Customer hiring enquiries.
- Profile verification updates.
- Job selection notifications.

Customer notifications:
- New job applications.
- Worker responses.
- Job status updates.
- Completed-job confirmations.

Provide an in-app notification center with read/unread status.

# 7. Innovative Features

These features can help KAAM-SETU stand out.

## 7.1 AI-Powered Worker Matching

Customers describe their requirements in natural language.

Example:

"I need an experienced electrician for home wiring in Pune."

The AI system extracts:
- Required profession.
- Skills.
- Location.
- Experience preference.

It then recommends suitable workers based on their actual profiles and availability.

Recommendations should explain why a worker matches the requirement.

## 7.2 Voice-Based Profile Creation

Workers can describe their skills using voice.

Example:

"माझं नाव राहुल आहे. मला इलेक्ट्रिशियन म्हणून आठ वर्षांचा अनुभव आहे. मी घरातील वायरिंग आणि इलेक्ट्रिकल रिपेअरिंग करतो."

The system converts the spoken information into structured profile fields.

Support:
- Marathi.
- Hindi.
- English.

Workers must review and approve generated information before publishing.

## 7.3 Multilingual Interface

Provide language selection:
- English.
- हिंदी.
- मराठी.

Important interface elements, registration instructions, job descriptions and navigation should support translation.

## 7.4 AI-Assisted Portfolio Creation

AI can assist workers with:
- Project title generation.
- Project description generation.
- Work category suggestions.
- Skill identification.

AI must not fabricate experience, project details or verification status.

## 7.5 Smart Job Recommendations

Recommend jobs to workers based on:
- Profession.
- Skills.
- Location.
- Availability.
- Experience.

# 8. Website Pages and Navigation

## Public Pages

1. Home
2. About Us
3. Find Workers
4. Worker Public Profile
5. Job Listings
6. Job Details
7. Login
8. Register
9. Contact
10. Privacy Policy
11. Terms and Conditions

## Worker Pages

1. Worker Dashboard
2. My Profile
3. Edit Profile
4. My Portfolio
5. Add Project
6. Find Jobs
7. Job Details
8. My Applications
9. My QR Identity
10. Notifications
11. Settings

## Customer Pages

1. Customer Dashboard
2. Find Workers
3. Worker Details
4. Saved Workers
5. Post Job
6. My Jobs
7. Job Applications
8. Notifications
9. Settings

## Admin Pages

1. Admin Dashboard
2. User Management
3. Worker Verification
4. Job Management
5. Review Management
6. Reports
7. Analytics

# 9. UI/UX Requirements

Design should be modern, professional, accessible and easy to understand.

Design direction:
- Clean and minimal interface.
- Professional blue and white visual identity.
- Consistent spacing.
- Rounded cards.
- Clear typography.
- Accessible contrast.
- Simple navigation.
- Mobile-first layouts.
- Easy-to-understand icons.
- Minimal unnecessary animations.

Worker experience must prioritize simplicity because the platform should also be usable by people with limited digital literacy.

Important UX requirements:
- Large touch-friendly buttons.
- Simple registration forms.
- Clear language.
- Minimal required fields.
- Helpful error messages.
- Upload progress indicators.
- Empty states.
- Loading states.
- Success confirmations.

Responsive breakpoints should cover mobile, tablet and desktop.

# 10. Suggested Technology Stack

## Frontend
- React or Next.js.
- TypeScript.
- Tailwind CSS.
- Lucide icons.

## Backend
- Supabase.
- PostgreSQL.
- Supabase Authentication.
- Supabase Storage.
- Row Level Security (RLS).

## AI
- Gemini API or another suitable AI provider.
- Speech-to-text support for voice onboarding.

## Additional Services
- QR code generation library.
- Maps/geolocation integration.
- Image optimization.
- Email notifications.

## Deployment
- Netlify or Vercel.
- Supabase-hosted backend.

All secret API keys must be stored securely in environment variables or server-side functions. Never expose privileged keys in frontend code.

# 11. Database Requirements

Suggested PostgreSQL database structure.

## users
- id (UUID, primary key)
- email
- full_name
- role
- phone
- created_at

## worker_profiles
- id (UUID, primary key)
- user_id (foreign key)
- worker_id (unique)
- profession
- bio
- experience_years
- location
- latitude (optional)
- longitude (optional)
- availability
- profile_image
- verification_status
- profile_visibility
- created_at
- updated_at

## worker_skills
- id
- worker_id
- skill_name

## portfolio_projects
- id
- worker_id
- title
- description
- category
- media_urls
- completion_date
- verification_status
- created_at

## jobs
- id
- customer_id
- title
- description
- profession
- required_skills
- location
- budget_min
- budget_max
- duration
- status
- created_at

## job_applications
- id
- job_id
- worker_id
- application_message
- status
- created_at

## reviews
- id
- customer_id
- worker_id
- job_id
- rating
- review_text
- created_at

## saved_workers
- id
- customer_id
- worker_id
- created_at

## notifications
- id
- user_id
- title
- message
- type
- is_read
- created_at

## verification_requests
- id
- worker_id
- verification_type
- document_reference
- status
- reviewed_by
- created_at

# 12. Security and Privacy Requirements

- Secure authentication.
- Role-based access control.
- Row Level Security on database tables.
- Private storage for sensitive documents.
- Public access only to explicitly public profile information.
- Server-side validation.
- File type and size restrictions.
- Protection against unauthorized data access.
- Rate limiting for sensitive endpoints.
- No exposure of private API keys.
- User account deletion and privacy controls.
- Consent before publishing personal information.

Workers should control which contact details are publicly visible.

# 13. Non-Functional Requirements

## Performance
- Fast initial page load.
- Optimized images.
- Pagination for worker and job listings.
- Lazy loading for portfolio media.

## Reliability
- Proper error handling.
- Safe form submissions.
- Data validation.
- Consistent database relationships.

## Accessibility
- Mobile-friendly design.
- Readable text.
- Keyboard navigation.
- Accessible form labels.
- Clear visual feedback.

## Scalability
- Support increasing worker registrations.
- Efficient search queries.
- Optimized media storage.
- Modular backend architecture.

# 14. Primary User Workflows

## Worker Workflow

Registration → Select Worker Role → Complete Profile → Add Skills → Upload Projects → Generate QR Code → Browse Jobs → Apply → Track Applications → Complete Work → Receive Feedback.

## Customer Workflow

Registration → Select Customer Role → Search Workers → Apply Filters → View Profiles → Compare Portfolios → Post Job → Review Applications → Select Worker → Confirm Completion → Submit Feedback.

## Admin Workflow

Admin Login → View Dashboard → Review Verification Requests → Approve/Reject Profiles → Moderate Jobs → Handle Reports → Monitor Platform.

# 15. Hackathon MVP Scope

The objective is to demonstrate a functional solution, not implement every possible feature.

## P0 – Must Have

- Responsive landing page.
- Worker and customer registration.
- Authentication.
- Worker profile creation.
- Skills and experience.
- Portfolio upload.
- Worker search and filters.
- Public worker profiles.
- Job posting.
- Job applications.
- Basic dashboards.
- Database integration.

## P1 – Important Differentiators

- QR-based worker identity.
- Worker verification workflow.
- Customer reviews.
- In-app notifications.
- Marathi/Hindi language support.

## P2 – Future Enhancements

- AI-powered matching.
- Voice-based profile creation.
- AI portfolio assistance.
- Advanced location discovery.
- Analytics and reputation insights.
- Physical QR identity cards.

# 16. Success Metrics

The platform should measure:

- Number of registered workers.
- Number of completed worker profiles.
- Number of uploaded projects.
- Number of published jobs.
- Number of job applications.
- Number of successful worker-customer connections.
- Number of verified workers.
- Number of completed jobs.
- Customer satisfaction ratings.

These metrics can demonstrate the real-world impact of the platform.

# 17. Acceptance Criteria

The MVP is considered functional when:

1. A worker can register and log in.
2. A worker can create and update a professional profile.
3. A worker can upload portfolio photographs.
4. A customer can search and filter workers.
5. A customer can view public worker profiles.
6. A customer can create a job listing.
7. A worker can apply for a published job.
8. A customer can view applications.
9. Users cannot access unauthorized dashboard data.
10. Worker QR codes open the correct public profile.
11. The website works on mobile and desktop.
12. Core operations persist correctly in the database.

# 18. Future Roadmap

## Phase 1 – Hackathon MVP
Build the main worker identity, portfolio, discovery and employment workflows.

## Phase 2 – Trust and Accessibility
Introduce verification, reviews, QR identity, multilingual onboarding and notifications.

## Phase 3 – AI Integration
Introduce voice-based registration, intelligent worker matching and AI-assisted portfolios.

## Phase 4 – Platform Expansion
Introduce advanced analytics, additional regions, business accounts and broader workforce support.

# 19. Product Differentiation

KAAM-SETU should not become just another job-listing website.

Its core differentiation is the combination of:

- Digital professional identity.
- Evidence-based work portfolios.
- Worker discovery.
- Employment opportunities.
- Trust and verification.
- QR-based identity.
- AI-assisted accessibility.

The platform should help workers build a recognizable professional reputation over time, even when they are not actively looking for a job.

# 20. Final Product Objective

Build an accessible, reliable and scalable digital platform that gives India's informal workforce more than an online presence.

Give every worker:
- An identity.
- A platform to showcase their talent.
- Recognition for their experience.
- A trustworthy professional reputation.
- Better access to employment opportunities.

**KAAM-SETU – Making Every Skill Visible. Connecting Every Worker to Opportunity.**

---

**End of PRD**