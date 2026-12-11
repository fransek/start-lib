import { useTranslation } from "@fransek/start/i18n";

const en = {
  title: "Your todos",
  description: "Stored in Postgres, scoped to your account.",
  inputLabel: "New todo",
  inputPlaceholder: "What needs doing?",
  addButton: "Add",
  toggleLabel: (title: string) => `Mark "${title}" as done`,
  deleteButton: (title: string) => `Delete "${title}"`,
  remaining: (count: number) =>
    count === 1 ? "1 item left" : `${count} items left`,
  emptyTitle: "Nothing to do yet",
  emptyDescription: "Add your first todo above.",
  heroEyebrow: "Your app is running",
  heroTitle: "A full-stack app, ready to build on",
  heroDescription:
    "Auth, a Postgres database, analytics, email and a URL per locale are already wired together. Create an account to try the todo list it ships with.",
  signIn: "Create an account",
  todoEmpty: "Write something first",
  todoTooLong: (max: number) => `A todo can be at most ${max} characters`,
};

export const translations = { en };

export const useTodosTranslations = () => useTranslation(translations);
