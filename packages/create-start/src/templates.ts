export interface Template {
  name: string;
  /** One line, shown when picking a template. */
  description: string;
  /** What to do after installing, before the dev server runs. */
  setup: string[];
}

/** The templates in `templates/`, the default first. */
export const templates: readonly Template[] = [
  {
    name: "minimal",
    description: "No database or environment needed; add features later",
    setup: [],
  },
  {
    name: "full",
    description:
      "Every feature on: Postgres, auth, analytics, email, Redis, i18n",
    setup: [
      "cp .env.example .env.local   # then set DATABASE_URL",
      "pnpm db:generate",
      "pnpm db:migrate",
    ],
  },
];

export function findTemplate(name: string): Template | undefined {
  return templates.find((template) => template.name === name);
}
