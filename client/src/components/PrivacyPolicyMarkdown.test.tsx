import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import policyMarkdown from "@/content/ekitty-privacy-policy.md?raw";
import PrivacyPolicyMarkdown from "./PrivacyPolicyMarkdown";

const render = (markdown: string) =>
  renderToStaticMarkup(createElement(PrivacyPolicyMarkdown, { markdown }));

describe("PrivacyPolicyMarkdown", () => {
  it("renders the policy's headings, lists, emphasis, and links", () => {
    const markup = render(policyMarkdown);

    expect(markup).toContain("<h1>ekitty Privacy Policy</h1>");
    expect(markup).toContain("<h2>The short version</h2>");
    expect(markup).toMatch(/<ul(?:\s[^>]*)?>/);
    expect(markup).toMatch(/<ol(?:\s[^>]*)?>/);
    expect(markup).toMatch(/<em(?:\s[^>]*)?>Effective 18 September 2026/);
    expect(markup).toMatch(/<strong(?:\s[^>]*)?>Google Fonts<\/strong>/);
    expect(markup).toContain('href="mailto:ms@thecontrarian.in"');
    expect(markup).toContain('href="https://thecontrarian.in"');
    expect(markup).not.toContain("## The short version");
  });

  it("keeps inline text escaped instead of inserting raw HTML", () => {
    const markup = render("A <img src=x onerror=alert(1)> token.");

    expect(markup).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(markup).not.toContain("<img");
  });

  it("keeps unsafe link labels but removes their targets", () => {
    const markup = render(
      "[Do not follow](javascript:alert(1)) and [Mail](mailto:ms@thecontrarian.in)"
    );

    expect(markup).toContain("Do not follow");
    expect(markup).not.toContain("javascript:");
    expect(markup).toContain('href="mailto:ms@thecontrarian.in"');
  });

  it("renders paragraphs, rules, and ordered lists semantically", () => {
    const markup = render("First paragraph.\n\n---\n\n1. Alpha\n2. Beta");

    expect(markup).toMatch(/<p(?:\s[^>]*)?>First paragraph\.<\/p>/);
    expect(markup).toMatch(/<hr(?:\s[^>]*)?\/>/);
    expect(markup).toMatch(/<ol(?:\s[^>]*)?>/);
    expect(markup).toMatch(/<li(?:\s[^>]*)?>Alpha<\/li>/);
    expect(markup).toMatch(/<li(?:\s[^>]*)?>Beta<\/li>/);
  });
});
