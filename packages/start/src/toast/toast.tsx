import type {
  ToastProviderProps as BaseToastProviderProps,
  ToastAddOptions,
  ToastType,
} from "@fransek/ui/toast";
import {
  ToastProvider as BaseToastProvider,
  createToastManager,
} from "@fransek/ui/toast";
import { mergeProps } from "@fransek/ui/utils";
import { translations } from "../app/translations";
import type { AppError } from "../error/error";
import { getTranslation } from "../i18n/translation";
import { ErrorReference } from "../module/error-reference";

export type ToastOptions = Omit<ToastAddOptions<object>, "type">;

// Module-level rather than from `useToast`, so a store can raise a toast from
// an action without a component handing it a hook's return value. Toasts are
// only ever added from the browser: on the server this one manager would be
// shared by every request.
const manager = createToastManager();

const add = (type: ToastType, title: string, options?: ToastOptions) =>
  manager.add({ ...options, type, title });

/**
 * Raises a non-blocking notice, from a component, a store or anywhere else in
 * the browser. Returns the toast's id, for `toast.close`.
 *
 * Reach for it to report an outcome the user would otherwise miss — a success
 * the screen does not show, or a failure that leaves the page usable. A failure
 * that stops the module from rendering belongs to its error boundary, and one
 * about a field to the form that holds it.
 *
 * @example
 * toast.success(t.settingsSaved);
 * if (error) toast.error(error);
 */
export const toast = {
  info: (title: string, options?: ToastOptions) => add("info", title, options),
  success: (title: string, options?: ToastOptions) =>
    add("success", title, options),
  warning: (title: string, options?: ToastOptions) =>
    add("warning", title, options),
  /**
   * The error boundary's fallback in toast form: its title, the error's
   * localized message, and the id to quote when reporting it.
   */
  error: (error: AppError, options?: ToastOptions) => {
    // Left up longer than a success, since the id is there to be copied.
    const timeout = options?.timeout ?? 10_000;
    const id: string = add(
      "danger",
      getTranslation(translations).shell.errorTitle,
      {
        // Announced at once rather than after whatever is being read.
        priority: "high",
        ...options,
        timeout,
        description: (
          <>
            <span className="block">{error.displayMessage}</span>
            <span className="text-muted-fg block text-xs">
              <ErrorReference
                error={error}
                // A timeout of 0 stops the timer; the original restarts it.
                onKeepOpenChange={(keepOpen) =>
                  manager.update(id, { timeout: keepOpen ? 0 : timeout })
                }
              />
            </span>
          </>
        ),
      },
    );
    return id;
  },
  /** Dismisses one toast by id, or every toast when given none. */
  close: (id?: string) => manager.close(id),
};

export type ToastProviderProps = Omit<BaseToastProviderProps, "toastManager">;

/**
 * Renders the toasts `toast` raises. Mounted once, in the root route; the
 * viewport is a live region, so toasts are announced as they arrive.
 */
export function ToastProvider({ toastProps, ...props }: ToastProviderProps) {
  return (
    <BaseToastProvider
      {...props}
      toastManager={manager}
      toastProps={mergeProps(toastProps, {
        // The stack slides and scales as toasts come and go; with reduced
        // motion they appear and disappear in place.
        className: "motion-reduce:transition-none",
      })}
    />
  );
}
