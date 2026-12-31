import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MrBunglesProviderForm from "./MrBunglesProviderForm";
import { defaultMrBunglesSettings } from "@/lib/mrBunglesSettings";

function render(
  overrides: Partial<Parameters<typeof MrBunglesProviderForm>[0]> = {}
) {
  return renderToStaticMarkup(
    createElement(MrBunglesProviderForm, {
      darkMode: false,
      settings: null,
      onSave: () => true,
      onClear: () => true,
      onDirtyChange: () => undefined,
      ...overrides,
    })
  );
}

describe("Mr. Bungles provider form", () => {
  it("renders native provider controls inline without a dialog", () => {
    const markup = render();
    expect(markup).toContain("<form");
    expect(markup).toContain("<fieldset");
    expect(markup).toContain("Mr. Bungles provider setup");
    expect(markup).toContain('id="mr-bungles-provider"');
    expect(markup).toContain('id="mr-bungles-base-url"');
    expect(markup).toContain('id="mr-bungles-model"');
    expect(markup).toContain('id="mr-bungles-api-key"');
    expect(markup).toContain('type="password"');
    expect(markup).toContain("Save setup");
    expect(markup).toContain("Clear setup");
    expect(markup).not.toContain("<dialog");
    expect(markup).not.toContain("Save &amp; ask");
  });

  it("loads saved provider settings into the native controls", () => {
    const markup = render({
      settings: {
        provider: "morph",
        baseUrl: "https://api.morphllm.com/v1",
        model: "morph-kimik3",
        apiKey: "saved-key",
      },
    });
    expect(markup).toContain('value="morph" selected=""');
    expect(markup).toContain('value="https://api.morphllm.com/v1"');
    expect(markup).toContain('value="morph-kimik3"');
    expect(markup).toContain('value="saved-key"');
  });

  it("keeps validation and status regions mounted", () => {
    const markup = render();
    expect(markup).toContain('aria-invalid="false"');
    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain("Base URL (required)");
    expect(markup).toContain("Model (required)");
    expect(markup).toContain("https://api.deepseek.com");
  });

  it("uses safe defaults when no setup exists", () => {
    const markup = render();
    expect(markup).toContain('value="https://api.openai.com/v1"');
    expect(markup).toContain(defaultMrBunglesSettings().model);
  });
});
