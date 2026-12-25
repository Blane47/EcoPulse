// ============================================================================
//  EcoPulse requirements questionnaire — one question set per respondent role.
//  Answers are stored as { questionId: string | string[] } on each response.
// ============================================================================

export type QuestionType = "single" | "multi" | "text";

export type Question = {
  id: string;
  label: string;
  type: QuestionType;
  options?: string[];
  required?: boolean;
  hint?: string;
};

export type Role = {
  key: string;
  label: string;
  blurb: string;
  questions: Question[];
};

export const ZONES = ["Molyko", "Great Soppo", "Bonduma", "Buea Town", "Other part of Buea"];

const PHONE = ["Android smartphone", "iPhone", "Basic phone (no apps)", "No phone"];
const INTERNET = ["Always", "Most of the time", "Sometimes", "Rarely or never"];
const LIKELY = ["Definitely", "Probably", "Not sure", "Probably not", "Definitely not"];

export const ROLES: Role[] = [
  {
    key: "resident",
    label: "Resident",
    blurb: "You live or work in Buea and deal with household waste.",
    questions: [
      { id: "zone", label: "Which part of Buea do you live in?", type: "single", options: ZONES, required: true },
      { id: "age", label: "Your age range", type: "single", options: ["Under 18", "18–25", "26–35", "36–50", "Over 50"], required: true },
      { id: "occupation", label: "What best describes you?", type: "single", options: ["Student", "Employed", "Self-employed / trader", "Unemployed", "Other"] },
      {
        id: "disposal",
        label: "How do you usually get rid of your household waste?",
        type: "multi",
        hint: "Tick all that apply.",
        options: ["Public bin / skip", "HYSACAM truck passes", "Burn it", "Bury it", "Dump it in a gutter or bush", "Pay a private collector", "Other"],
        required: true,
      },
      { id: "bin_distance", label: "How far is the nearest public bin from your home?", type: "single", options: ["Under 100 m", "100–500 m", "More than 500 m", "I don’t know of one"], required: true },
      { id: "overflow_freq", label: "How often do you see an overflowing bin or waste pile in your area?", type: "single", options: ["Every day", "A few times a week", "A few times a month", "Rarely", "Never"], required: true },
      { id: "reported_before", label: "Have you ever reported an overflowing bin? To whom?", type: "single", options: ["Never reported", "The council / HYSACAM", "Neighbours or quarter head", "Social media (WhatsApp, Facebook)", "Other"], required: true },
      { id: "knows_schedule", label: "Do you know which days HYSACAM collects waste in your area?", type: "single", options: ["Yes", "Roughly", "No"], required: true },
      { id: "phone", label: "What phone do you use?", type: "single", options: PHONE, required: true },
      { id: "internet", label: "How often do you have mobile data or Wi-Fi?", type: "single", options: INTERNET, required: true },
      { id: "would_report", label: "Would you use a mobile app to report a full bin with a photo?", type: "single", options: LIKELY, required: true },
      {
        id: "features",
        label: "Which features would be most useful to you?",
        type: "multi",
        hint: "Tick up to all that apply.",
        options: ["Report a full bin", "See the collection schedule", "Alerts before collection day", "Map of nearby bins", "Book a private pickup to my door", "Chat with the council", "Track my report until it is cleared"],
        required: true,
      },
      { id: "pay_pickup", label: "Would you pay for a private pickup at your door when you can’t wait for HYSACAM?", type: "single", options: LIKELY, required: true },
      { id: "pay_amount", label: "What is a fair price for one household pickup?", type: "single", options: ["I wouldn’t pay", "Up to 500 FCFA", "500–1,000 FCFA", "1,000–2,000 FCFA", "More than 2,000 FCFA"] },
      { id: "payment", label: "How would you prefer to pay?", type: "multi", options: ["Cash", "MTN Mobile Money", "Orange Money"] },
      { id: "language", label: "Preferred language for the app", type: "single", options: ["English", "French", "Both"] },
      { id: "problem", label: "What is the biggest waste problem in your area?", type: "text" },
      { id: "suggestion", label: "Anything else the app should do?", type: "text" },
    ],
  },
  {
    key: "collector",
    label: "Waste collector",
    blurb: "You collect waste for HYSACAM, the council or a private service.",
    questions: [
      { id: "employer", label: "Who do you work for?", type: "single", options: ["HYSACAM", "Buea Council", "A private collection service", "Self-employed", "Other"], required: true },
      { id: "zone", label: "Which area do you mainly cover?", type: "single", options: ZONES, required: true },
      { id: "experience", label: "How long have you done this work?", type: "single", options: ["Under 1 year", "1–3 years", "3–5 years", "More than 5 years"] },
      { id: "route_source", label: "How do you get your route or list of places for the day?", type: "single", options: ["Supervisor tells me", "Paper list", "Phone call or WhatsApp", "Same fixed route every day", "Other"], required: true },
      { id: "learn_overflow", label: "How do you find out about an overflowing bin that is not on your route?", type: "single", options: ["I don’t, until I pass by", "Supervisor calls me", "Residents call or stop me", "Social media", "Other"], required: true },
      { id: "proof", label: "How do you show your supervisor that a place has been cleared?", type: "single", options: ["Nothing, they trust us", "Supervisor checks in person", "I send a photo on WhatsApp", "Logbook / signed sheet", "Other"], required: true },
      { id: "phone", label: "What phone do you use?", type: "single", options: PHONE, required: true },
      { id: "internet", label: "How often do you have mobile data at work?", type: "single", options: INTERNET, required: true },
      { id: "would_use", label: "Would you use an app that shows your route, new reports and directions?", type: "single", options: LIKELY, required: true },
      { id: "concerns", label: "What would stop you using such an app?", type: "multi", options: ["Cost of data", "Phone battery", "Not comfortable with apps", "No smartphone", "Extra work during collection", "Nothing"] },
      { id: "challenges", label: "Biggest challenges in your work", type: "multi", options: ["Truck breakdowns", "Bad roads / access", "Too much waste for the schedule", "People dumping after collection", "Not knowing where waste has piled up", "Safety / health risks", "Other"], required: true },
      { id: "suggestion", label: "What would make your work easier?", type: "text" },
    ],
  },
  {
    key: "council",
    label: "Council / municipal staff",
    blurb: "You work for Buea Council or HYSACAM in planning or supervision.",
    questions: [
      { id: "department", label: "Your role", type: "single", options: ["Hygiene & sanitation", "Supervisor of collection crews", "Administration / planning", "HYSACAM management", "Other"], required: true },
      { id: "complaints", label: "How do residents’ complaints about waste reach you today?", type: "multi", options: ["Phone calls", "Walk-in visits", "Letters", "Social media", "Through quarter heads", "They rarely reach us"], required: true },
      { id: "track_crews", label: "How do you know whether crews completed their routes?", type: "single", options: ["Crew reports verbally", "Paper logbook", "Supervisor inspection", "WhatsApp photos", "We don’t track it"], required: true },
      { id: "monitor_bins", label: "How do you know which bins or zones need attention?", type: "single", options: ["Complaints", "Field inspections", "Fixed schedule only", "Reports from crews", "Other"], required: true },
      { id: "reports_needed", label: "Which information would you want on a dashboard?", type: "multi", options: ["Live map of full bins", "Open complaints per zone", "Crew performance", "Collections per day / week", "Staff leave and availability", "Private operators and their activity"], required: true },
      { id: "would_use", label: "Would your office use a live dashboard to receive reports and assign crews?", type: "single", options: LIKELY, required: true },
      { id: "private_ops", label: "Should private collection services be registered and approved by the council?", type: "single", options: ["Yes", "No", "Not sure"] },
      { id: "barriers", label: "What could stop the council adopting such a system?", type: "multi", options: ["Budget", "Staff training", "Internet / power", "Approval from higher authorities", "Data privacy", "Other"] },
      { id: "suggestion", label: "Anything else we should know?", type: "text" },
    ],
  },
  {
    key: "operator",
    label: "Private collection business",
    blurb: "You run a paid, on-demand waste pickup service.",
    questions: [
      { id: "zones", label: "Which areas do you serve?", type: "multi", options: ZONES, required: true },
      { id: "vehicles", label: "How many vehicles do you use?", type: "single", options: ["None (on foot / tricycle hired)", "1", "2–3", "4 or more"], required: true },
      { id: "channels", label: "How do customers reach you today?", type: "multi", options: ["Phone calls", "WhatsApp", "Facebook", "Instagram", "TikTok", "Word of mouth"], required: true },
      { id: "price", label: "What do you charge for one household pickup?", type: "single", options: ["Under 500 FCFA", "500–1,000 FCFA", "1,000–2,000 FCFA", "2,000–5,000 FCFA", "More than 5,000 FCFA"], required: true },
      { id: "payment", label: "How do customers pay you?", type: "multi", options: ["Cash", "MTN Mobile Money", "Orange Money", "Monthly subscription"], required: true },
      { id: "dispatch", label: "How do you send jobs to your workers?", type: "single", options: ["I do the pickups myself", "Phone call", "WhatsApp group", "Workers come to the office", "Other"], required: true },
      { id: "would_list", label: "Would you list your service on a council-approved app where residents book pickups?", type: "single", options: LIKELY, required: true },
      { id: "commission", label: "Would you accept a small commission per booking for that?", type: "single", options: ["Yes", "Only if it brings many new customers", "No"] },
      { id: "suggestion", label: "What would you need from such a platform?", type: "text" },
    ],
  },
];

export const roleByKey = (key: string) => ROLES.find((r) => r.key === key);

export type Answers = Record<string, string | string[]>;
