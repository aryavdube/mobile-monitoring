export const domains = ["Stress Management", "Sleep", "Physical Activity"];
export const slugs = ["stress-management", "sleep", "physical-activity"];
export const ids = [
  "MM-1042",
  "MM-1078",
  "MM-1093",
  "MM-1106",
  "MM-1120",
  "MM-1155",
];
export const statuses = ["Draft", "Completed", "Not completed"];
export const roles = ["Coach", "Investigator", "Content editor"];
export const staff = [
  "Jordan Lee",
  "Morgan Ellis",
  "Avery Patel",
  "Casey Brooks",
  "Taylor Chen",
];
export const primary = "mobile-monitoring";
export const stages = [
  "Check in and review",
  "Explore monitoring patterns",
  "Introduce the skills",
  "Debrief the practice",
  "Agree on a small next step",
  "Wrap up and document",
];
export const num = (i: number) => String((i % 19) + 1).padStart(2, "0");
export const domain = (i: number) => Math.floor(i / 19);
export const route = (i: number) =>
  "/manuals/" + slugs[domain(i)] + "/" + num(i);
export const fields = {
  title: "Title",
  description: "Purpose",
  objectives: "Objectives",
  prep: "Preparation checklist",
  check: "Check-in prompt",
  monitor: "Monitoring guidance",
  question: "Monitoring prompt",
  intro: "Skill introduction",
  invite: "Practice prompt",
  exercise: "Exercise",
  debrief: "Debrief questions",
  goal: "Goal-setting prompt",
  example: "Example next step",
  wrap: "Wrap-up guidance",
  safety: "Safety and scope",
  handout: "Veteran handout",
};
export type Lesson = Record<keyof typeof fields, string> & {
  pdf: boolean;
  image: boolean;
  pdfFile?: string;
  imageFile?: string;
  imageAlt?: string;
};
export type Revision = {
  version: number;
  editor: number;
  date: string;
  state: string;
  content: Lesson;
};
export type ModuleData = {
  revisions: Revision[];
  liveVersion: number;
  id: number;
  content: Lesson;
  published: boolean;
  draft?: Lesson | null;
};
export type Activity = {
  step?: number;
  id: number;
  study: string;
  coach: number;
  lesson: number;
  date: string;
  status: string;
};
export type Project = { slug: string; name: string; role: string };
export type Workspace = {
  user: number;
  projects: Project[];
  project: Project;
  modules: ModuleData[];
  records: Activity[];
  members: { user: number; role: string }[];
};
export type Action = (
  body: Record<string, unknown>,
  destination?: string,
) => Promise<boolean>;
