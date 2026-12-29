/** The three pages of teachers and followers. The menu opens the first and marks itself on all of them. */
export const TEACHER_TABS = [
  { id: "rabbis", label: "Rabbis", href: "/rabbis" },
  { id: "followers", label: "Followers of Jesus", href: "/followers" },
  { id: "companions", label: "Muhammad’s companions", href: "/companions" },
] as const;
export type TeacherTab = (typeof TEACHER_TABS)[number]["id"];
