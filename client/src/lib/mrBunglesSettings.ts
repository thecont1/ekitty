import {
  isSafeMrBunglesBaseUrl,
  mrBunglesSettingsSchema,
  type MrBunglesProviderConfig,
  type MrBunglesProviderId,
  type MrBunglesSettings,
} from "@shared/mrBungles";

export const MR_BUNGLES_SETTINGS_KEY = "ekitty-mr-bungles-settings-v1";
export const MR_BUNGLES_NOTICE_DISMISSED_KEY =
  "ekitty-mr-bungles-notice-dismissed-v1";

export const MR_BUNGLES_PROVIDER_DEFAULTS: Record<
  MrBunglesProviderId,
  Omit<MrBunglesSettings, "provider">
> = {
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: "",
    apiKey: "",
  },
  morph: {
    baseUrl: "https://api.morphllm.com/v1",
    model: "morph-kimik3",
    apiKey: "",
  },
};

type ReadableStorage = Pick<Storage, "getItem">;
type WritableStorage = Pick<Storage, "setItem" | "removeItem">;

export function defaultMrBunglesSettings(
  provider: MrBunglesProviderId = "openai"
): MrBunglesSettings {
  return { provider, ...MR_BUNGLES_PROVIDER_DEFAULTS[provider] };
}

export function loadMrBunglesSettings(
  storage: ReadableStorage
): MrBunglesSettings | null {
  try {
    const raw = storage.getItem(MR_BUNGLES_SETTINGS_KEY);
    if (!raw) return null;
    const parsed = mrBunglesSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveMrBunglesSettings(
  storage: WritableStorage,
  settings: MrBunglesSettings
) {
  try {
    storage.setItem(MR_BUNGLES_SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function clearMrBunglesSettings(storage: WritableStorage) {
  try {
    storage.removeItem(MR_BUNGLES_SETTINGS_KEY);
    return true;
  } catch {
    // The in-memory settings still clear when storage is unavailable.
    return false;
  }
}

export function loadMrBunglesNoticeDismissed(storage: ReadableStorage) {
  try {
    return storage.getItem(MR_BUNGLES_NOTICE_DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveMrBunglesNoticeDismissed(storage: WritableStorage) {
  try {
    storage.setItem(MR_BUNGLES_NOTICE_DISMISSED_KEY, "true");
    return true;
  } catch {
    return false;
  }
}

export function validateMrBunglesModel(model: string) {
  if (!model.trim()) return "Enter the provider model name.";
  if (model.trim().length > 160)
    return "Keep the model name under 160 characters.";
  if (/[\u0000-\u001f\u007f]/.test(model))
    return "Enter a model name without control characters.";
  return null;
}

export function validateMrBunglesBaseUrl(baseUrl: string) {
  if (!baseUrl.trim()) return "Enter the provider base URL.";
  if (!isSafeMrBunglesBaseUrl(baseUrl.trim()))
    return "Enter a public HTTPS provider URL.";
  return null;
}

export function validateMrBunglesSettings(
  settings: Omit<MrBunglesSettings, "apiKey">
) {
  return (
    validateMrBunglesModel(settings.model) ??
    validateMrBunglesBaseUrl(settings.baseUrl)
  );
}

export function toMrBunglesProviderConfig(
  settings: MrBunglesSettings
): MrBunglesProviderConfig {
  return {
    provider: settings.provider,
    baseUrl: settings.baseUrl.trim().replace(/\/+$/, ""),
    model: settings.model.trim(),
    apiKey: settings.apiKey.trim(),
  };
}
