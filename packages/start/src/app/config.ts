import appConfig from "virtual:@fransek/start/config";
import type { RegisteredConfig } from "./register";

/** The application's `start.config.ts`, as the Vite plugin resolves it. */
const config = appConfig as RegisteredConfig;

export default config;
