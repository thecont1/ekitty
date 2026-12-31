import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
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

type ProviderDraft = Omit<MrBunglesSettings, "apiKey">;

type FieldErrors = {
  baseUrl?: string;
  model?: string;
  apiKey?: string;
};

type MrBunglesProviderFormProps = {
  darkMode: boolean;
  settings: MrBunglesSettings | null;
  onSave: (settings: ProviderDraft, apiKey: string) => boolean;
  onClear: () => boolean;
  onDirtyChange: (dirty: boolean) => void;
};

const inputClass =
  "min-h-12 w-full rounded-xl border border-stone-500 bg-white px-3 py-2 text-base text-stone-900 outline-none transition focus:border-stone-900 focus:ring-2 focus:ring-[#D8AE37]/35 dark:border-[#607d85] dark:bg-[#142022] dark:text-stone-100 dark:focus:border-[#D8AE37]";

export default function MrBunglesProviderForm({
  darkMode,
  settings,
  onSave,
  onClear,
  onDirtyChange,
}: MrBunglesProviderFormProps) {
  const theme = getPortfolioOverlayTheme(darkMode);
  const baseUrlRef = useRef<HTMLInputElement | null>(null);
  const modelRef = useRef<HTMLInputElement | null>(null);
  const apiKeyRef = useRef<HTMLInputElement | null>(null);
  const errorSummaryRef = useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = useState<ProviderDraft>(
    () => settings ?? defaultMrBunglesSettings()
  );
  const [keyDraft, setKeyDraft] = useState(settings?.apiKey ?? "");
  const [showKey, setShowKey] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  const [validationAttempt, setValidationAttempt] = useState(0);
  const titleId = "mr-bungles-provider-title";
  const keyHelpId = "mr-bungles-key-help";
  const baseUrlErrorId = "mr-bungles-base-url-error";
  const modelErrorId = "mr-bungles-model-error";
  const apiKeyErrorId = "mr-bungles-api-key-error";
  const errorSummaryId = "mr-bungles-provider-errors";
  const hasErrors = Boolean(errors.baseUrl || errors.model || errors.apiKey);

  useEffect(() => {
    if (!hasErrors) return;
    requestAnimationFrame(() => errorSummaryRef.current?.focus());
  }, [hasErrors, validationAttempt]);

  const markDirty = () => {
    setDirty(true);
    onDirtyChange(true);
    setNotice("");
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
    markDirty();
    setErrors({});
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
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
    const apiKeyError = !keyDraft.trim()
      ? "Enter an API key for this provider."
      : keyDraft.length > 512
        ? "Keep the API key under 512 characters."
        : /[\u0000-\u001f\u007f]/.test(keyDraft)
          ? "Enter an API key without control characters."
          : null;
    if (modelError) nextErrors.model = modelError;
    if (baseUrlError) nextErrors.baseUrl = baseUrlError;
    if (apiKeyError) nextErrors.apiKey = apiKeyError;
    if (!parsed.success || modelError || baseUrlError || apiKeyError) {
      setErrors(nextErrors);
      setNotice("");
      setValidationAttempt(current => current + 1);
      return;
    }
    setErrors({});
    const persisted = onSave(normalized, keyDraft);
    setDirty(false);
    onDirtyChange(false);
    setNotice(
      persisted
        ? "Provider setup saved on this device."
        : "Provider setup saved for this tab. Browser storage is unavailable."
    );
  };

  return (
    <form
      action="/api/mr-bungles"
      method="post"
      aria-labelledby={titleId}
      onSubmit={submit}
      className="mt-3"
    >
      <fieldset className="min-w-0 border-0 p-0">
        <legend id={titleId} className="sr-only">
          Mr. Bungles provider setup
        </legend>

        {hasErrors && (
          <div
            ref={errorSummaryRef}
            id={errorSummaryId}
            role="alert"
            tabIndex={-1}
            className="mb-4 rounded-xl border border-[#c52222] bg-[#fff1f1] p-3 text-sm text-[#c52222] outline-none dark:border-[#ff8a8a] dark:bg-[#3b1d1d] dark:text-[#ff8a8a]"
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
              {errors.apiKey && (
                <li>
                  <button
                    type="button"
                    onClick={() => apiKeyRef.current?.focus()}
                    className="underline underline-offset-2"
                  >
                    API key: {errors.apiKey}
                  </button>
                </li>
              )}
            </ul>
          </div>
        )}

        <div className="grid gap-5">
          <div>
            <label
              htmlFor="mr-bungles-provider"
              className="block text-sm font-semibold"
            >
              Provider
            </label>
            <select
              id="mr-bungles-provider"
              name="provider"
              value={draft.provider}
              onChange={event => {
                changeProvider(event.target.value as MrBunglesProviderId);
                setErrors({});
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
              Use the provider&apos;s API base URL, for example
              https://api.deepseek.com or https://api.openai.com/v1.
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
                markDirty();
                setErrors(current => ({ ...current, baseUrl: undefined }));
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
                markDirty();
                setErrors(current => ({ ...current, model: undefined }));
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
              Required for browser setup. The key is stored unencrypted in this
              browser&apos;s local storage and persists across tabs and browser
              restarts until Clear setup or clearing site data. Server defaults
              are used only when no browser setup is saved.
            </p>
            <div className="relative mt-1.5">
              <input
                ref={apiKeyRef}
                id="mr-bungles-api-key"
                name="apiKey"
                type={showKey ? "text" : "password"}
                required
                autoComplete="new-password"
                maxLength={512}
                value={keyDraft}
                aria-invalid={errors.apiKey ? "true" : "false"}
                aria-describedby={`${keyHelpId}${errors.apiKey ? ` ${apiKeyErrorId}` : ""}`}
                onChange={event => {
                  setKeyDraft(event.target.value);
                  markDirty();
                  setErrors(current => ({ ...current, apiKey: undefined }));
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
            {errors.apiKey && (
              <p
                id={apiKeyErrorId}
                className="mt-1 text-sm text-[#c52222] dark:text-[#ff8a8a]"
              >
                {errors.apiKey}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      <div
        className={`mt-5 border-t pt-4 text-xs leading-5 ${theme.divider} ${theme.muted}`}
      >
        Clicking Mr. Bungles sends a small portfolio digest to this app&apos;s
        server and the provider above. Raw CSV and lot arrays stay on this
        device.{" "}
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

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => {
            if (
              !window.confirm(
                "Clear the saved provider setup and API key from this browser?"
              )
            )
              return;
            const cleared = onClear();
            setDirty(false);
            setDraft(defaultMrBunglesSettings());
            setKeyDraft("");
            setErrors({});
            onDirtyChange(false);
            setNotice(
              cleared
                ? "Provider setup cleared. Mr. Bungles will use the server configuration."
                : "Provider setup cleared for this tab, but browser storage is unavailable; the saved key may remain."
            );
          }}
          className={`min-h-11 rounded-xl px-3 text-sm font-semibold ${theme.closeButton}`}
        >
          Clear setup
        </button>
        <button
          type="submit"
          className="min-h-11 rounded-xl bg-stone-900 px-4 text-sm font-semibold text-white transition active:scale-[.98] sm:ml-auto dark:bg-stone-100 dark:text-stone-900"
        >
          Save setup
        </button>
      </div>
    </form>
  );
}
