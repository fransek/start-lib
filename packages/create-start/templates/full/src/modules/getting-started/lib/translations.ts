import { useTranslation } from "@fransek/start/i18n";

const en = {
  title: "Where to go from here",
  steps: [
    {
      title: "Build a feature",
      description:
        "Each feature is a module: its view, strings, API client, controller, service and repository in one folder.",
      path: "src/modules/todos/",
    },
    {
      title: "Mount its API",
      description:
        "A module's controller is mounted on the Hono app, which types the RPC client the views call.",
      path: "src/server/app.ts",
    },
    {
      title: "Put it on a page",
      description:
        "A page starts its modules' loaders and lays them out. This one is two modules.",
      path: "src/routes/$locale/index.tsx",
    },
  ],
};

export const translations = { en };

export const useGettingStartedTranslations = () => useTranslation(translations);
