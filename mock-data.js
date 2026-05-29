/**
 * Seed data for Ohros - Get Your New Skill.
 * Preloaded with the requested courses, pricing structures, default system settings,
 * student databases, and course-specific Google Meet session configurations.
 */

export const INITIAL_COURSES = [
  {
    id: "ai-digital-marketing",
    title: "AI Digital Marketing (Basic To Advance)",
    instructor: "Aishwarya Dorle, Founder",
    category: "Marketing",
    difficulty: "All Levels",
    rating: 4.9,
    reviews: 1250,
    price: 25000,
    originalPrice: 49999,
    badge: "Masterclass",
    description: "Become a high-earning AI-driven marketer. Learn how to generate copy, design creatives using Midjourney, build automated customer acquisition funnels, analyze performance reports, and use autonomous AI agents to drive traffic and sales.",
    thumbnail: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80",
    googleMeetLink: "https://meet.google.com/adm-live-class", // Preloaded Meet link
    pdfUrl: "https://drive.google.com/file/d/1-J_08Y2lD_d-yWpWjT9x5Z1c05X4B_uA/view?usp=sharing",
    pdfTitle: "Ohros_Digital_Marketing_Masterclass_Syllabus.pdf",
    syllabus: [
      {
        chapterTitle: "Chapter 1: The AI Marketing Foundations",
        lessons: [
          { id: "adm-1-1", title: "1.1 Introduction to AI in Marketing", driveId: "1-J_08Y2lD_d-yWpWjT9x5Z1c05X4B_uA", duration: "14:20" },
          { id: "adm-1-2", title: "1.2 Setting Up Your AI Marketing Stack", driveId: "1-P8v7z0q5_qS1bY3s4x5Z6W7v8r9T0Y", duration: "19:15" }
        ]
      },
      {
        chapterTitle: "Chapter 2: Ad Copy & Creative Synthesis",
        lessons: [
          { id: "adm-2-1", title: "2.1 Advanced Copywriting with LLMs", driveId: "1-S5Y3M2c8D_X0w9z1a2b3c4d5e6f7g8h", duration: "25:40" },
          { id: "adm-2-2", title: "2.2 Designing Stunning Ad Assets in Midjourney", driveId: "1-R2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p", duration: "28:10" }
        ]
      },
      {
        chapterTitle: "Chapter 3: Automation & Funnel Integration",
        lessons: [
          { id: "adm-3-1", title: "3.1 Building Auto-responder Email Campaigns", driveId: "1-Q9r8s7t6u5v4w3x2y1z0a9b8c7d6e5f", duration: "22:05" },
          { id: "adm-3-2", title: "3.2 Dynamic Landing Pages with Lead Scoring Agents", driveId: "1-F5e4d3c2b1a0z9y8x7w6v5u4t3s2r1q", duration: "32:50" }
        ]
      }
    ]
  },
  {
    id: "prompt-engineering",
    title: "Prompt Engineering with Certification",
    instructor: "Aishwarya Dorle, Founder",
    category: "AI & Data",
    difficulty: "Beginner to Intermediate",
    rating: 4.8,
    reviews: 2420,
    price: 1499,
    originalPrice: 2999,
    badge: "Bestseller",
    description: "Master the art of whispering to machines. Learn context injection, few-shot prompting, chain-of-thought methodologies, system instruction design, programmatic prompt architectures, and how to program agents with structured JSON outputs.",
    thumbnail: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80",
    googleMeetLink: "", // Pure pre-recorded course, no Meet link
    pdfUrl: "https://drive.google.com/file/d/1-H0g9f8e7d6c5b4a3Z2Y1X0W9V8U7T6S/view?usp=sharing",
    pdfTitle: "Advanced_Prompting_Formulas_Cheat_Sheet.pdf",
    syllabus: [
      {
        chapterTitle: "Chapter 1: The Core Principles",
        lessons: [
          { id: "pe-1-1", title: "1.1 Anatomy of a Perfect Prompt", driveId: "1-H0g9f8e7d6c5b4a3Z2Y1X0W9V8U7T6S", duration: "11:50" },
          { id: "pe-1-2", title: "1.2 Zero-Shot vs. Few-Shot Learning Patterns", driveId: "1-U3t2s1r0q9p8o7n6m5l4k3j2i1h0g9f", duration: "15:30" }
        ]
      },
      {
        chapterTitle: "Chapter 2: Advanced Logic Frameworks",
        lessons: [
          { id: "pe-2-1", title: "2.1 Chain of Thought & Self-Consistency Prompts", driveId: "1-V2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k", duration: "20:45" },
          { id: "pe-2-2", title: "2.2 Designing System Prompts for Agent Personas", driveId: "1-W8x7y6z5a4b3c2d1e0f9g8h7i6j5k4l", duration: "18:22" }
        ]
      }
    ]
  },
  {
    id: "vibe-coding",
    title: "Vibe Coding with Certification",
    instructor: "Aishwarya Dorle, Founder",
    category: "Development",
    difficulty: "Advanced",
    rating: 5.0,
    reviews: 910,
    price: 5999,
    originalPrice: 11999,
    badge: "Hot",
    description: "Shift your role from coder to pilot. Learn how to orchestrate AI code models (Claude, Gemini, GPT-4) to build full-stack web applications, automate debugging workflows, design custom databases, and perform rapid deployments entirely in natural language.",
    thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80",
    googleMeetLink: "https://meet.google.com/vc-live-class", // Preloaded Meet link
    pdfUrl: "https://drive.google.com/file/d/1-X9y8z7a6b5c4d3e2f1g0h9i8j7k6l5m/view?usp=sharing",
    pdfTitle: "Vibe_Coding_Setup_Guide_and_Tools.pdf",
    syllabus: [
      {
        chapterTitle: "Chapter 1: The Mindset Shift",
        lessons: [
          { id: "vc-1-1", title: "1.1 What is Vibe Coding & Agentic Programming?", driveId: "1-X9y8z7a6b5c4d3e2f1g0h9i8j7k6l5m", duration: "15:40" },
          { id: "vc-1-2", title: "1.2 Prompting for Structured Code Generation", driveId: "1-Y0z9a8b7c6d5e4f3g2h1i0j9k8l7m6n", duration: "22:15" }
        ]
      },
      {
        chapterTitle: "Chapter 2: Rapid Full-Stack Prototyping",
        lessons: [
          { id: "vc-2-1", title: "2.1 Assembling Frontend+Backend with AI in Minutes", driveId: "1-Z1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o", duration: "27:50" },
          { id: "vc-2-2", title: "2.2 Automated Unit Testing & Continuous Refactoring", driveId: "1-A2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p", duration: "24:10" }
        ]
      }
    ]
  }
];

// Default seed database of student transactions for Admin Console overview
export const INITIAL_MOCK_STUDENTS = [
  {
    name: "Rahul Sharma",
    email: "rahul.sharma@gmail.com",
    courseId: "ai-digital-marketing",
    courseTitle: "AI Digital Marketing (Basic To Advance)",
    amount: 25000,
    date: "2026-05-27T10:15:00Z",
    method: "UPI"
  },
  {
    name: "Priya Patel",
    email: "priya.patel@yahoo.com",
    courseId: "prompt-engineering",
    courseTitle: "Prompt Engineering with Certification",
    amount: 1499,
    date: "2026-05-26T14:30:00Z",
    method: "Razorpay"
  },
  {
    name: "Amit Verma",
    email: "amit.v@outlook.com",
    courseId: "vibe-coding",
    courseTitle: "Vibe Coding with Certification",
    amount: 5999,
    date: "2026-05-25T11:05:00Z",
    method: "UPI"
  },
  {
    name: "Sneha Reddy",
    email: "sneha.reddy@gmail.com",
    courseId: "ai-digital-marketing",
    courseTitle: "AI Digital Marketing (Basic To Advance)",
    amount: 25000,
    date: "2026-05-24T16:22:00Z",
    method: "Card Gateway"
  }
];

export const INITIAL_USER = {
  isLoggedIn: true,
  role: "student", // "student" or "admin"
  name: "Aishu Dev",
  email: "student@ohros.com",
  purchasedCourses: ["prompt-engineering"],
  progress: {
    "pe-1-1": true
  },
  transactions: [
    {
      id: "TXN_9918231",
      courseId: "prompt-engineering",
      courseTitle: "Prompt Engineering with Certification",
      amount: 1499,
      date: "2026-05-20T14:45:00Z",
      status: "success",
      method: "Razorpay"
    }
  ],
  settings: {
    googleMeetLink: "https://meet.google.com/abc-defg-hij",
    razorpayKeyId: "",
    upiId: "aishwaryadorlestarz@oksbi"
  }
};
