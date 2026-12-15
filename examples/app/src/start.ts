import { localeMiddleware } from "@fransek/start/i18n/server";
import { createStart } from "@tanstack/react-start";

export const startInstance = createStart(() => ({
  requestMiddleware: [localeMiddleware],
}));
