import { localeMiddleware } from "@fransek/start/i18n/middleware";
import { createStart } from "@tanstack/react-start";

export const startInstance = createStart(() => ({
  requestMiddleware: [localeMiddleware],
}));
