import { getConfigValue } from "./config";
import { extractDomain, isConsumerDomain } from "./domain";

export interface LeadClassificationInput {
  companyName: string;
  contactPerson: string;
  title: string;
  email: string;
  website: string;
  productCategory: string;
}

export interface LeadClassificationResult {
  buyerType: "B2B Buyer" | "Wholesaler" | "Retailer" | "Individual";
  confidence: number;
  rationale: string;
  mode: "gemini" | "mock";
}

function classifyWithHeuristics(input: LeadClassificationInput): LeadClassificationResult {
  const combined = `${input.companyName} ${input.title} ${input.productCategory}`.toLowerCase();
  const domain = extractDomain(input.email);
  const hasWebsite = Boolean(input.website && input.website.trim().length > 4);
  const consumerMail = isConsumerDomain(domain);

  if (
    /individual|collector|personal|enthusiast|hobbyist|home practice|private buyer/.test(combined) ||
    (consumerMail && !hasWebsite)
  ) {
    return {
      buyerType: "Individual",
      confidence: 0.91,
      rationale: consumerMail && !hasWebsite
        ? "Consumer email domain without a commercial website indicates an individual lead."
        : "Title/company description indicates a personal or individual buyer rather than B2B.",
      mode: "mock",
    };
  }

  if (/wholesale|importer|import|distributor|supply|collective|trading|global sourcing/.test(combined)) {
    return {
      buyerType: "Wholesaler",
      confidence: 0.94,
      rationale: "Company/title signals bulk import, wholesale, or distribution capabilities.",
      mode: "mock",
    };
  }

  if (/store|shop|boutique|emporium|gallery|gifts|showroom|retail|karma|market/.test(combined) && /owner|manager|founder|store/.test(combined)) {
    return {
      buyerType: "Retailer",
      confidence: 0.89,
      rationale: "Brick-and-mortar retail store or boutique showroom purchasing inventory for resale.",
      mode: "mock",
    };
  }

  return {
    buyerType: "B2B Buyer",
    confidence: consumerMail ? 0.78 : 0.92,
    rationale: hasWebsite
      ? "Active commercial website and B2B buyer signals indicate qualified wholesale prospect."
      : "Business contact role aligns with commercial procurement for export goods.",
    mode: "mock",
  };
}

export async function classifyLeadWithAI(
  input: LeadClassificationInput
): Promise<LeadClassificationResult> {
  const apiKey = await getConfigValue("GEMINI_API_KEY");
  const model = (await getConfigValue("GEMINI_MODEL")) || "gemini-2.5-flash";

  if (!apiKey) {
    return classifyWithHeuristics(input);
  }

  const prompt = `You are a B2B export lead qualification assistant for an Indian exporter (e.g., singing bowls, brass handicrafts, home decor).
Classify this lead into EXACTLY ONE of: "B2B Buyer", "Wholesaler", "Retailer", or "Individual".

Lead details:
- Company Name: ${input.companyName}
- Contact Person: ${input.contactPerson}
- Title/Role: ${input.title || "Unknown"}
- Email: ${input.email}
- Website: ${input.website || "None"}
- Product Category: ${input.productCategory}

Respond ONLY with valid JSON matching:
{"buyerType":"B2B Buyer|Wholesaler|Retailer|Individual","confidence":0.0-1.0,"rationale":"One concise sentence."}`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      return classifyWithHeuristics(input);
    }

    const data = await res.json();
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = rawText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    const allowed = new Set(["B2B Buyer", "Wholesaler", "Retailer", "Individual"]);
    const buyerType = allowed.has(parsed.buyerType)
      ? (parsed.buyerType as LeadClassificationResult["buyerType"])
      : "B2B Buyer";
    const confidence =
      typeof parsed.confidence === "number"
        ? Math.max(0.5, Math.min(0.99, parsed.confidence))
        : 0.85;
    const rationale =
      typeof parsed.rationale === "string" && parsed.rationale.trim()
        ? parsed.rationale.trim()
        : "Classified by Gemini AI based on commercial profile.";

    return { buyerType, confidence, rationale, mode: "gemini" };
  } catch {
    return classifyWithHeuristics(input);
  }
}
