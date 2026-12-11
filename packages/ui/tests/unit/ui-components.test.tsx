import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "../../src/button";
import { Card } from "../../src/card";
import { Code } from "../../src/code";

describe("shared UI components", () => {
  it("renders the button label and supplied class name", () => {
    const html = renderToStaticMarkup(
      createElement(Button, { appName: "Folio", className: "primary" }, "Publish"),
    );

    expect(html).toContain("<button");
    expect(html).toContain('class="primary"');
    expect(html).toContain("Publish");
  });

  it("renders a linked card with its title and description", () => {
    const html = renderToStaticMarkup(
      createElement(
        Card,
        {
          title: "Read the guide",
          href: "https://docs.example.com/guide",
          className: "resource-card",
        },
        "A short description",
      ),
    );

    expect(html).toContain("<a");
    expect(html).toContain('class="resource-card"');
    expect(html).toContain("https://docs.example.com/guide");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Read the guide");
    expect(html).toContain("A short description");
  });

  it("renders code content and preserves its class name", () => {
    const html = renderToStaticMarkup(
      createElement(Code, { className: "inline-code" }, "npm test"),
    );

    expect(html).toContain('<code class="inline-code">npm test</code>');
  });
});
