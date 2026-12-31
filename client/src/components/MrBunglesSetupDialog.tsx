import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import {
  mrBunglesSettingsSchema,
  type MrBunglesProviderId,
  type MrBunglesSettings,
} from "@shared/mrBungles";
import {
  defaultMrBunglesSettings,
  MR_BUNGLES_PROVIDER_DEFAULTS,
  validateMrBunglesBaseUrl,
  validateMrBunglesModel,
} from "@/lib/mrBunglesSettings";
import { getPortfolioOverlayTheme } from "@/lib/portfolioOverlayTheme";

type MrBunglesSetupDialogProps = {
  open: boolean;
  darkMode: boolean;
  settings: MrBunglesSettings | null;
  apiKey: string;
  canAsk: boolean;
  onClose: () => void;
  onSave: (settings: ProviderDraft, apiKey: string) => boolean;
  onClear: () => void;
  onAsk: (settings: ProviderDraft, apiKey: string) => void;
};

type ProviderDraft = Omit<MrBunglesSettings, "apiKey">;

type FieldErrors = {
  baseUrl?: string;
  model?: string;
};

const inputClass =
  "min-h-12 w-full rounded-xl border border-stone-500 bg-white px-3 py-2 text-base text-stone-900 outline-none transition focus:border-stone-900 focus:ring-2 focus:ring-[#D8AE37]/35 dark:border-[#607d85] dark:bg-[#142022] dark:text-stone-100 dark:focus:border-[#D8AE37]";

export default function MrBunglesSetupDialog({
  open,
  darkMode,
  settings,
  apiKey,
  canAsk,
  onClose,
  onSave,
  onClear,
  onAsk,
}: MrBunglesSetupDialogProps) {
  const theme = getPortfolioOverlayTheme(darkMode);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const providerRef = useRef<HTMLSelectElement | null>(null);
  const baseUrlRef = useRef<HTMLInputElement | null>(null);
  const modelRef = useRef<HTMLInputElement | null>(null);
  const errorSummaryRef = useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = useState<ProviderDraft>(
    () => settings ?? defaultMrBunglesSettings()
  );
  const [keyDraft, setKeyDraft] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  const titleId = "mr-bungles-setup-title";
  const descriptionId = "mr-bungles-setup-description";
  const keyHelpId = "mr-bungles-key-help";
  const baseUrlErrorId = "mr-bungles-base-url-error";
  const modelErrorId = "mr-bungles-model-error";
  const errorSummaryId = "mr-bungles-setup-errors";
  const hasErrors = Boolean(errors.baseUrl || errors.model);

  useEffect(() => {
    if (!open) return;
    setDraft(settings ?? defaultMrBunglesSettings());
    setKeyDraft(apiKey);
    setShowKey(false);
    setErrors({});
    setNotice("");
    setDirty(false);
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => providerRef.current?.focus());
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!hasErrors) return;
    requestAnimationFrame(() => errorSummaryRef.current?.focus());
  }, [hasErrors]);

  const requestClose = () => {
    if (dirty && !window.confirm("Discard unsaved provider setup changes?"))
      return;
    onClose();
  };

  const changeProvider = (provider: MrBunglesProviderId) => {
    setDraft(current => {
      const previousDefaults = MR_BUNGLES_PROVIDER_DEFAULTS[current.provider];
      const nextDefaults = MR_BUNGLES_PROVIDER_DEFAULTS[provider];
      const untouched =
        current.baseUrl === previousDefaults.baseUrl &&
        current.model === previousDefaults.model;
      return {
        provider,
        baseUrl: untouched ? nextDefaults.baseUrl : current.baseUrl,
        model: untouched ? nextDefaults.model : current.model,
      };
    });
    setDirty(true);
    setErrors({});
    setNotice("");
  };

  const submit = (
    event: FormEvent<HTMLFormElement>,
    intent: "save" | "ask"
  ) => {
    event.preventDefault();
    const normalized: ProviderDraft = {
      provider: draft.provider,
      baseUrl: draft.baseUrl.trim(),
      model: draft.model.trim(),
    };
    const parsed = mrBunglesSettingsSchema.safeParse({
      ...normalized,
      apiKey: keyDraft,
    });
    const nextErrors: FieldErrors = {};
    const modelError = validateMrBunglesModel(normalized.model);
    const baseUrlError = validateMrBunglesBaseUrl(normalized.baseUrl);
    if (modelError) nextErrors.model = modelError;
    if (baseUrlError) nextErrors.baseUrl = baseUrlError;
    if (!parsed.success || modelError || baseUrlError) {
      setErrors(nextErrors);
      setNotice("");
      return;
    }
    setErrors({});
    if (intent === "ask") {
      onAsk(normalized, keyDraft);
      return;
    }
    const persisted = onSave(normalized, keyDraft);
    setDirty(false);
    setNotice(
      persisted
        ? "Setup saved on this device."
        : "Setup saved for this tab. Browser storage is unavailable."
    );
  };

  return (
    <dialog
      ref={dialogRef}
      id="mr-bungles-setup"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => {
        event.preventDefault();
        requestClose();
      }}
      onClose={onClose}
      className={`mr-bungles-setup fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[560px] overflow-y-auto rounded-2xl border p-0 ${theme.panel}`}
    >
      <form
        action="/api/mr-bungles"
        method="post"
        aria-labelledby={titleId}
        onSubmit={event =>
          submit(
            event,
            (event.nativeEvent as SubmitEvent).submitter?.getAttribute(
              "data-intent"
            ) === "ask"
              ? "ask"
              : "save"
          )
        }
        className="p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className={`font-mono text-xs uppercase tracking-[.14em] ${theme.muted}`}
            >
              Mr. Bungles
            </p>
            <h2
              id={titleId}
              className={`mt-1 font-serif text-[30px] font-medium leading-tight tracking-[-0.02em] ${theme.title}`}
            >
              Provider setup
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close Mr. Bungles setup"
            className={`grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full ${theme.closeButton}`}
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        <p
          id={descriptionId}
          className={`mt-3 max-w-[65ch] text-sm leading-6 ${theme.muted}`}
        >
          Choose an OpenAI-compatible provider. Your API key stays in this
          tab&apos;s browser storage on this device. It is sent only when you
          ask Mr. Bungles to contact your provider.
        </p>

        {hasErrors && (
          <div
            ref={errorSummaryRef}
            id={errorSummaryId}
            role="alert"
            tabIndex={-1}
            className="mt-4 rounded-xl border border-[#c52222] bg-[#fff1f1] p-3 text-sm text-[#c52222] outline-none dark:border-[#ff8a8a] dark:bg-[#3b1d1d] dark:text-[#ff8a8a]"
          >
            <p className="font-semibold">Check the provider setup fields.</p>
            <ul className="mt-1 list-disc pl-5">
              {errors.baseUrl && (
                <li>
                  <button
                    type="button"
                    onClick={() => baseUrlRef.current?.focus()}
                    className="underline underline-offset-2"
                  >
                    Base URL: {errors.baseUrl}
                  </button>
                </li>
              )}
              {errors.model && (
                <li>
                  <button
                    type="button"
                    onClick={() => modelRef.current?.focus()}
                    className="underline underline-offset-2"
                  >
                    Model: {errors.model}
                  </button>
                </li>
              )}
            </ul>
          </div>
        )}

        <div className="mt-6 grid gap-5">
          <div>
            <label
              htmlFor="mr-bungles-provider"
              className="block text-sm font-semibold"
            >
              Provider
            </label>
            <select
              ref={providerRef}
              id="mr-bungles-provider"
              name="provider"
              value={draft.provider}
              onChange={event => {
                changeProvider(event.target.value as MrBunglesProviderId);
                setDirty(true);
              }}
              className={`mt-1.5 ${inputClass}`}
            >
              <option value="openai">OpenAI-compatible</option>
              <option value="morph">Morph</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="mr-bungles-base-url"
              className="block text-sm font-semibold"
            >
              Base URL (required)
            </label>
            <p
              id="mr-bungles-base-url-help"
              className={`mt-1 text-xs leading-5 ${theme.muted}`}
            >
              Include the API version path, for example
              https://api.openai.com/v1.
            </p>
            <input
              ref={baseUrlRef}
              id="mr-bungles-base-url"
              name="baseUrl"
              type="url"
              required
              maxLength={2048}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={draft.baseUrl}
              aria-invalid={errors.baseUrl ? "true" : "false"}
              aria-describedby={`mr-bungles-base-url-help${errors.baseUrl ? ` ${baseUrlErrorId}` : ""}`}
              onChange={event => {
                setDraft(current => ({
                  ...current,
                  baseUrl: event.target.value,
                }));
                setDirty(true);
                setErrors(current => ({ ...current, baseUrl: undefined }));
                setNotice("");
              }}
              className={`mt-1.5 ${inputClass}`}
            />
            {errors.baseUrl && (
              <p
                id={baseUrlErrorId}
                className="mt-1 text-sm text-[#c52222] dark:text-[#ff8a8a]"
              >
                {errors.baseUrl}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="mr-bungles-model"
              className="block text-sm font-semibold"
            >
              Model (required)
            </label>
            <input
              ref={modelRef}
              id="mr-bungles-model"
              name="model"
              type="text"
              required
              maxLength={160}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={draft.model}
              aria-invalid={errors.model ? "true" : "false"}
              aria-describedby={errors.model ? modelErrorId : undefined}
              onChange={event => {
                setDraft(current => ({
                  ...current,
                  model: event.target.value,
                }));
                setDirty(true);
                setErrors(current => ({ ...current, model: undefined }));
                setNotice("");
              }}
              className={`mt-1.5 ${inputClass}`}
            />
            {errors.model && (
              <p
                id={modelErrorId}
                className="mt-1 text-sm text-[#c52222] dark:text-[#ff8a8a]"
              >
                {errors.model}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="mr-bungles-api-key"
              className="block text-sm font-semibold"
            >
              API key
            </label>
            <p
              id={keyHelpId}
              className={`mt-1 text-xs leading-5 ${theme.muted}`}
            >
              Leave blank to use the server&apos;s saved key. A key entered here
              is saved unencrypted only in this browser and can be removed with
              Clear setup.
            </p>
            <div className="relative mt-1.5">
              <input
                id="mr-bungles-api-key"
                name="apiKey"
                type={showKey ? "text" : "password"}
                autoComplete="new-password"
                maxLength={512}
                value={keyDraft}
                aria-describedby={keyHelpId}
                onChange={event => {
                  setKeyDraft(event.target.value);
                  setDirty(true);
                  setNotice("");
                }}
                className={`${inputClass} pr-14`}
              />
              <button
                type="button"
                aria-label="Show API key"
                aria-pressed={showKey}
                onClick={() => setShowKey(current => !current)}
                className={`absolute right-1 top-1 grid min-h-10 min-w-10 place-items-center rounded-lg ${theme.closeButton}`}
              >
                {showKey ? (
                  <EyeOff aria-hidden="true" size={17} />
                ) : (
                  <Eye aria-hidden="true" size={17} />
                )}
              </button>
            </div>
          </div>
        </div>

        <div
          className={`mt-6 border-t pt-4 text-xs leading-5 ${theme.divider} ${theme.muted}`}
        >
          Asking sends a small portfolio digest to this app&apos;s server and
          the provider above. Raw CSV and lot arrays stay on this device.{" "}
          <a
            href="/privacy"
            onClick={event => {
              if (
                dirty &&
                !window.confirm("Discard unsaved provider setup changes?")
              )
                event.preventDefault();
            }}
            className="underline decoration-current underline-offset-2"
          >
            Privacy policy
          </a>
        </div>

        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={`mt-3 text-sm ${theme.value}`}
        >
          {notice}
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => {
              if (
                !window.confirm(
                  "Clear the saved provider setup and API key from this browser?"
                )
              )
                return;
              onClear();
              setDraft(defaultMrBunglesSettings());
              setKeyDraft("");
              setErrors({});
              setNotice(
                "Setup cleared. Mr. Bungles will use the server configuration."
              );
              setDirty(false);
            }}
            className={`min-h-11 rounded-xl px-3 text-sm font-semibold ${theme.closeButton}`}
          >
            Clear setup
          </button>
          <div className="flex flex-col gap-2 sm:ml-auto sm:flex-row">
            <button
              type="submit"
              className="min-h-11 rounded-xl border border-current px-4 text-sm font-semibold transition active:scale-[.98]"
            >
              Save setup
            </button>
            <button
              type="submit"
              data-intent="ask"
              disabled={!canAsk}
              className="min-h-11 rounded-xl bg-stone-900 px-4 text-sm font-semibold text-white transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
            >
              Save &amp; ask Mr. Bungles
            </button>
          </div>
        </div>
        {!canAsk && (
          <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>
            There is no visible kitty to point to yet. You can still save setup.
          </p>
        )}
      </form>
    </dialog>
  );
}
