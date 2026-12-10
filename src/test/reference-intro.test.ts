import { describe, expect, it } from "vitest";
import referenceMarkup from "@/components/avenor/reference-markup.html?raw";

function referenceDocument() {
  return new DOMParser().parseFromString(referenceMarkup, "text/html");
}

describe("AVENOR reference entry flow", () => {
  it("opens the existing workspace from the primary hero CTA", () => {
    const document = referenceDocument();
    const href = document.querySelector("#hero .btn-link")?.getAttribute("href");

    expect(href).toBe("/workspace");
  });

  it("keeps tool-specific section links on the existing workspace route", () => {
    const document = referenceDocument();
    const hrefs = [...document.querySelectorAll(".explainer-copy-btn-w a")].map((link) => link.getAttribute("href"));

    expect(hrefs).toEqual([
      "/workspace?tool=brain",
      "/workspace?tool=research",
      "/workspace?tool=email",
      "/workspace?tool=gate",
      "/workspace",
      "/workspace",
    ]);
  });
});
