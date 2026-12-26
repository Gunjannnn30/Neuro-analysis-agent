import { describe, it, expect } from "vitest";
import {
  DRUG_INTERACTIONS,
  checkDrugInteractions,
  getInteractionStats,
} from "@/lib/medical-knowledge";

describe("Neurological Drug Interaction Engine", () => {
  it("loads all 14 curated interaction pairs", () => {
    expect(DRUG_INTERACTIONS.length).toBe(14);
    const stats = getInteractionStats();
    expect(stats.contraindicated).toBe(2);
    expect(stats.severe).toBe(5);
    expect(stats.moderate).toBe(7);
  });

  it("returns empty array when fewer than 2 medications provided", () => {
    expect(checkDrugInteractions([])).toEqual([]);
    expect(checkDrugInteractions(["Aspirin"])).toEqual([]);
  });

  it("detects contraindicated pairs regardless of order or casing", () => {
    const res = checkDrugInteractions(["phenelzine", "LEVODOPA"]);
    expect(res.length).toBe(1);
    expect(res[0].severity).toBe("contraindicated");
  });

  it("resolves drug-class member aliases reliably (SSRIs, NSAIDs, opioids, triptans)", () => {
    const ssriTriptan = checkDrugInteractions(["fluoxetine", "rizatriptan"]);
    expect(ssriTriptan.some((i) => i.id === "di-04")).toBe(true);

    const nsaidLithium = checkDrugInteractions(["naproxen", "lithium"]);
    expect(nsaidLithium.some((i) => i.id === "di-12")).toBe(true);

    const gabapentinOpioid = checkDrugInteractions(["pregabalin", "oxycodone"]);
    expect(gabapentinOpioid.some((i) => i.id === "di-06")).toBe(true);

    const maoiBrand = checkDrugInteractions(["sinemet", "tranylcypromine"]);
    expect(maoiBrand.some((i) => i.severity === "contraindicated")).toBe(true);
  });

  it("sorts polypharmacy interactions by severity (contraindicated -> severe -> moderate)", () => {
    const res = checkDrugInteractions([
      "lithium",
      "ibuprofen", // moderate
      "warfarin",
      "aspirin", // severe
      "levodopa",
      "phenelzine", // contraindicated
    ]);
    expect(res.length).toBeGreaterThanOrEqual(3);
    expect(res[0].severity).toBe("contraindicated");
    expect(res[1].severity).toBe("severe");
    expect(res[res.length - 1].severity).toBe("moderate");
  });

  it("returns no false positives for non-interacting medications", () => {
    const res = checkDrugInteractions(["levetiracetam", "amlodipine"]);
    expect(res).toEqual([]);
  });
});
