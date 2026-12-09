import type { Subtask, Task } from "./types";

// Sample data. Deadlines are placed relative to "now" so Today Focus always has something to show.
export function makeSeed(now: Date): { tasks: Task[]; subtasks: Subtask[] } {
  const at = (dayOffset: number, hour: number, minute = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };

  const tasks: Task[] = [
    {
      id: "t-1",
      owner_id: "u-maya",
      title: "Research paper: Renewable energy storage",
      description:
        "2,500-word paper for Environmental Science. Compare lithium-ion, pumped hydro and green hydrogen on cost, scale and lifetime. APA citations, minimum eight peer-reviewed sources.",
      due_at: at(0, 23, 30),
      priority: "urgent",
      status: "in_progress",
    },
    {
      id: "t-2",
      owner_id: "u-maya",
      title: "DBMS lab report — normalization exercise",
      description: "Normalize the library schema to 3NF, include the functional dependencies and the final ER diagram.",
      due_at: at(0, 21, 0),
      priority: "high",
      status: "todo",
    },
    {
      id: "t-3",
      owner_id: "u-maya",
      title: "Prepare slides for the OS seminar",
      description: "12-minute talk on process scheduling. Needs one live demo and a comparison slide for FCFS, SJF and Round Robin.",
      due_at: at(1, 10, 0),
      priority: "high",
      status: "review",
    },
    {
      id: "t-4",
      owner_id: "u-rohan",
      title: "Campus events app — sprint 2 backend",
      description: "Event listing, RSVP and reminder endpoints for the team project. Demo to the mentor on Friday.",
      due_at: at(3, 17, 0),
      priority: "urgent",
      status: "in_progress",
    },
    {
      id: "t-5",
      owner_id: "u-sara",
      title: "Design login and onboarding screens",
      description: "Three onboarding screens plus sign-in. Follow the colour and type styles agreed in sprint 1.",
      due_at: at(2, 18, 0),
      priority: "medium",
      status: "in_progress",
    },
    {
      id: "t-6",
      owner_id: "u-maya",
      title: "Study plan for the Data Structures mid-term",
      description:
        "Exam covers trees, heaps, hashing and graphs. I have last year's paper and the unit summaries, but no plan yet.",
      due_at: at(5, 9, 0),
      priority: "medium",
      status: "todo",
    },
    {
      id: "t-7",
      owner_id: "u-maya",
      title: "Submit hostel leave form",
      description: "Warden's signature needed before the weekend trip.",
      due_at: at(-1, 17, 0),
      priority: "low",
      status: "todo",
    },
    {
      id: "t-8",
      owner_id: "u-dev",
      title: "Write tests for the booking flow",
      description: "Cover seat limits, double bookings and cancelled events.",
      due_at: at(4, 16, 0),
      priority: "high",
      status: "todo",
    },
    {
      id: "t-9",
      owner_id: "u-sara",
      title: "Mentor demo rehearsal",
      description: "Run through the full demo script twice and time each section.",
      due_at: at(1, 16, 30),
      priority: "high",
      status: "review",
    },
    {
      id: "t-10",
      owner_id: "u-maya",
      title: "Peer review: Ananya's statistics assignment",
      description: "Check the hypothesis tests in section 2 and leave comments.",
      due_at: at(0, 12, 0),
      priority: "low",
      status: "done",
    },
    {
      id: "t-11",
      owner_id: "u-dev",
      title: "Set up the shared project repository",
      description: "Branch rules, pull-request template and automatic checks.",
      due_at: at(-4, 18, 0),
      priority: "medium",
      status: "done",
    },
    {
      id: "t-12",
      owner_id: "u-maya",
      title: "Read chapter 7 — Computer Networks",
      description: "Transport layer. Make one page of notes on TCP congestion control.",
      due_at: null,
      priority: "low",
      status: "todo",
    },
  ];

  const steps: Record<string, [string, boolean][]> = {
    "t-1": [
      ["Narrow the research question to one sentence", true],
      ["Collect eight peer-reviewed sources", true],
      ["Outline the paper with section headings", true],
      ["Write the comparison of the three technologies", false],
      ["Write the introduction and conclusion", false],
      ["Proofread and format APA citations", false],
    ],
    "t-2": [
      ["List the functional dependencies", false],
      ["Decompose the schema to 2NF, then 3NF", false],
      ["Redraw the ER diagram", false],
      ["Write up observations and export the PDF", false],
    ],
    "t-3": [
      ["Draft the story: problem, three algorithms, takeaway", true],
      ["Build the comparison slide", true],
      ["Record a backup video of the live demo", true],
      ["Rehearse once with a timer", true],
      ["Send to Prof. Nair for comments", false],
    ],
    "t-4": [
      ["Agree the event data fields with Sara", true],
      ["Build the event listing endpoint", true],
      ["Build RSVP with seat limits", false],
      ["Add reminder emails", false],
      ["Hand over to Dev for testing", false],
    ],
    "t-5": [
      ["Sketch three onboarding layouts", true],
      ["Pick one direction with the team", true],
      ["Design the sign-in screen", false],
      ["Export assets for Rohan", false],
    ],
    "t-8": [
      ["List the booking edge cases", false],
      ["Write tests for seat limits", false],
      ["Write tests for cancelled events", false],
    ],
    "t-9": [
      ["Write the demo script", true],
      ["First timed run-through", true],
      ["Second run-through with the team watching", false],
    ],
    "t-10": [
      ["Read the assignment once end to end", true],
      ["Check the hypothesis tests in section 2", true],
      ["Write comments and send them", true],
    ],
    "t-11": [
      ["Create the repository and invite the team", true],
      ["Add branch rules and the pull-request template", true],
    ],
  };

  const subtasks: Subtask[] = Object.entries(steps).flatMap(([task_id, list]) =>
    list.map(([title, completed], i) => ({
      id: `${task_id}-s${i + 1}`,
      task_id,
      title,
      completed,
      sequence: i + 1,
    })),
  );

  return { tasks, subtasks };
}
