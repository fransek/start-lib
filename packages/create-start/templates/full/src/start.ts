import { localeMiddleware } from "@fransek/start/i18n";
import { createStart } from "@tanstack/react-start";

export const startInstance = createStart(() => ({
  requestMiddleware: [localeMiddleware],
}));
