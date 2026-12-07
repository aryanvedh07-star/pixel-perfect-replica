import { describe, expect, it } from "vitest";
import {
  analyzeSuppliedResearch,
  answerCompanyQuestion,
  createEmailDraft,
  evaluateProposedAction,
  findDuplicateTransactions,
  parseCsv,
} from "@/lib/avenor-tools";

describe("Company Brain", () => {
  it("returns source passages that share meaningful terms with the question", () => {
    const context = "Standard products can be returned within 30 days.\nCustom parts are final sale.";
    const result = answerCompanyQuestion(context, "What is the returns window for standard products?");
    expect(result[0]?.text).toContain("30 days");
  });

  it("returns no answer when the supplied context has no relevant passage", () => {
    expect(answerCompanyQuestion("The office opens at nine.", "Who owns supplier risk?")).toEqual([]);
  });
});

describe("Research", () => {
  it("extracts recurring themes from supplied material without outside facts", () => {
    const result = analyzeSuppliedResearch("Analyze delivery risk", "Delivery delays increased. Delivery reliability drove retention.");
    expect(result.themes).toContain("delivery");
  });
});

describe("Financial Intelligence", () => {
  it("parses quoted CSV fields containing commas", () => {
    expect(parseCsv('date,amount,description\n2026-01-01,"1,250.00","Acme, Inc"')[1]).toEqual(["2026-01-01", "1,250.00", "Acme, Inc"]);
  });

  it("flags matching date, normalized amount, and description even when references differ", () => {
    const result = findDuplicateTransactions('date,amount,description,reference\n2026-11-03,1250.00,Acme Industrial,A\n2026-11-03,"1,250.00",acme industrial,B');
    expect(result.duplicates).toHaveLength(1);
    expect(result.duplicates[0]?.rows).toEqual([2, 3]);
  });
});

describe("Email Drafts", () => {
  it("creates editable draft content without sending it", () => {
    const draft = createEmailDraft({ recipient: "Alex", subject: "Operations plan", keyPoints: "Please review the attached plan.", tone: "direct" });
    expect(draft.subject).toBe("Operations plan");
    expect(draft.body).toContain("Hi Alex,");
    expect(draft.body).toContain("Please review the attached plan.");
  });
});

describe("AgentGate demo policy", () => {
  it("requires human review for external communication", () => {
    expect(evaluateProposedAction("send").status).toBe("review");
  });

  it("blocks destructive deletion", () => {
    expect(evaluateProposedAction("delete").status).toBe("block");
  });

  it("allows unsent drafts", () => {
    expect(evaluateProposedAction("draft").status).toBe("allow");
  });
});
