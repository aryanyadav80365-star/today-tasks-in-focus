// Mock fallback for the AI breakdown. The real model call lives in ai-breakdown.server.ts and is
// reached through the suggestSteps server function; these templates are used, clearly labelled,
// when no AI key is configured or the AI service fails.

export interface SuggestedStep {
  title: string;
  minutes: number;
}

export interface Breakdown {
  kind: string;
  angle: string;
  summary: string;
  steps: SuggestedStep[];
  /** "ai" when a model wrote the plan, "mock" when the built-in templates did. */
  source: "ai" | "mock";
}

export const ANGLE_NAMES = ["Balanced", "Fine-grained", "Quick outline"] as const;

interface Template {
  kind: string;
  match: RegExp;
  summary: string;
  steps: SuggestedStep[];
}

const TEMPLATES: Template[] = [
  {
    kind: "Written assignment",
    match: /\b(essay|paper|report|write|writing|thesis|article|literature|assignment|review)\b/i,
    summary: "Writing goes faster when thinking, drafting and polishing are separate sittings.",
    steps: [
      { title: "Re-read the brief and list exactly what must be handed in", minutes: 15 },
      { title: "Collect and skim your sources, noting one key point from each", minutes: 45 },
      { title: "Write a one-sentence argument and a heading-level outline", minutes: 25 },
      { title: "Draft the body sections without stopping to edit", minutes: 90 },
      { title: "Write the introduction and conclusion last", minutes: 30 },
      { title: "Edit for clarity and cut anything that doesn't serve the argument", minutes: 40 },
      { title: "Check citations, formatting and word count, then submit", minutes: 20 },
    ],
  },
  {
    kind: "Presentation",
    match: /\b(slides?|presentation|seminar|pitch|talk|demo|deck|viva)\b/i,
    summary: "Settle the story before opening the slides, and leave time to say it out loud.",
    steps: [
      { title: "Write the one thing the audience should remember", minutes: 10 },
      { title: "Sketch the flow on paper: opening, three points, close", minutes: 20 },
      { title: "Build the slides with one idea per slide", minutes: 60 },
      { title: "Prepare the demo or example and a backup in case it fails", minutes: 30 },
      { title: "Rehearse out loud with a timer", minutes: 20 },
      { title: "List likely questions and draft short answers", minutes: 15 },
      { title: "Share with one person for feedback and apply it", minutes: 20 },
    ],
  },
  {
    kind: "Exam preparation",
    match: /\b(exam|study|revise|revision|mid-?term|quiz|test prep|finals?|syllabus)\b/i,
    summary: "Find the weak topics first, then alternate practice with short review.",
    steps: [
      { title: "List every topic on the syllabus and rate your confidence in each", minutes: 15 },
      { title: "Attempt one past paper cold to find the weak spots", minutes: 60 },
      { title: "Review the two weakest topics from notes and worked examples", minutes: 60 },
      { title: "Make a one-page summary sheet per topic", minutes: 40 },
      { title: "Solve mixed practice questions under time pressure", minutes: 45 },
      { title: "Go over every mistake and write down why it happened", minutes: 25 },
      { title: "Do a final light review the evening before", minutes: 30 },
    ],
  },
  {
    kind: "Build project",
    match: /\b(app|build|code|coding|develop|website|api|backend|frontend|feature|sprint|prototype|program|tests?|repository)\b/i,
    summary: "Ship the smallest working version first, then widen it.",
    steps: [
      { title: "Write down what 'done' looks like in three bullet points", minutes: 10 },
      { title: "Split the work into parts and name who owns each one", minutes: 20 },
      { title: "Build the smallest version that works end to end", minutes: 120 },
      { title: "Add the remaining cases one at a time", minutes: 90 },
      { title: "Test the unhappy paths: empty, wrong and duplicate input", minutes: 40 },
      { title: "Ask a teammate to review, then fix their comments", minutes: 30 },
      { title: "Write short notes on how to run it and what is left", minutes: 15 },
    ],
  },
  {
    kind: "Lab or experiment",
    match: /\b(lab|experiment|practical|observation|dataset|analysis|survey|normaliz\w*|diagram)\b/i,
    summary: "Separate doing the work from writing it up, so the write-up is just assembly.",
    steps: [
      { title: "Read the lab sheet and note the required outputs", minutes: 10 },
      { title: "Set up the materials, data or tools you need", minutes: 20 },
      { title: "Carry out the procedure and record results as you go", minutes: 60 },
      { title: "Turn the results into tables or diagrams", minutes: 30 },
      { title: "Write observations and what the results mean", minutes: 30 },
      { title: "Check against the marking scheme and export", minutes: 15 },
    ],
  },
];

const GENERIC: Template = {
  kind: "General task",
  match: /.*/,
  summary: "Start with a tiny first step, then alternate doing and checking.",
  steps: [
    { title: "Write down what finished looks like", minutes: 10 },
    { title: "List what you need before you can start", minutes: 10 },
    { title: "Do the first small piece to build momentum", minutes: 25 },
    { title: "Complete the main part of the work", minutes: 60 },
    { title: "Review the result against what you wrote in step one", minutes: 15 },
    { title: "Hand it in or tell the people who are waiting on it", minutes: 10 },
  ],
};

const ANGLES = [
  { name: "Balanced", pick: (n: number) => spread(n, 5) },
  { name: "Fine-grained", pick: (n: number) => spread(n, n) },
  { name: "Quick outline", pick: (n: number) => spread(n, 3) },
] as const;

/** Picks `count` evenly spaced indexes from 0..n-1, always including the first and last. */
function spread(n: number, count: number): number[] {
  const c = Math.min(n, count);
  if (c <= 1) return [0];
  return Array.from({ length: c }, (_, i) => Math.round((i * (n - 1)) / (c - 1)));
}

export function suggestBreakdown(
  title: string,
  description: string,
  variant = 0,
  existingTitles: string[] = [],
): Breakdown {
  const text = `${title} ${description}`;
  const template = TEMPLATES.find((t) => t.match.test(text)) ?? GENERIC;
  const angle = ANGLES[variant % ANGLES.length] ?? ANGLES[0];
  const taken = new Set(existingTitles.map((t) => t.trim().toLowerCase()));
  const steps = angle
    .pick(template.steps.length)
    .map((i) => template.steps[i])
    .filter((s): s is SuggestedStep => s !== undefined && !taken.has(s.title.toLowerCase()));
  return { kind: template.kind, angle: angle.name, summary: template.summary, steps, source: "mock" };
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
