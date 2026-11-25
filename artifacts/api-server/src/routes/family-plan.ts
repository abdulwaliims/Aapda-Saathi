import { Router } from "express";
import { randomUUID } from "node:crypto";
import { GenerateFamilyPlanBody, GenerateFamilyPlanResponse } from "@workspace/api-zod";

const router = Router();
// Only anonymous request counters are kept, never profiles or generated plans.
const requests = new Map<string, { count: number; expires: number }>();
let activeRequests = 0;
const sectionKeys = ["goBag", "evacuation", "meetingPoint", "communication"] as const;

router.post("/family-plan", async (req, res) => {
  const parsed = GenerateFamilyPlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check the family details." });
    return;
  }
  const profile = parsed.data;
  if (profile.adults + profile.children + profile.elderly < 1) {
    res.status(400).json({ error: "Add at least one family member." });
    return;
  }
  const now = Date.now();
  for (const [key, value] of requests) if (value.expires <= now) requests.delete(key);
  const key = req.ip ?? "anonymous";
  const window = requests.get(key) ?? { count: 0, expires: now + 10 * 60_000 };
  if (window.count >= 8 || activeRequests >= 4 || requests.size > 10_000) {
    res.setHeader("Retry-After", "60");
    res.status(429).json({ error: "Please wait a little before creating another plan." });
    return;
  }
  window.count++;
  requests.set(key, window);
  activeRequests++;
  res.setHeader("Cache-Control", "no-store");
  try {
    // Missing AI configuration must fail this request, not crash the server
    // before it can listen and answer startup probes.
    const { openai } = await import("@workspace/integrations-openai-ai-server");
    const language = { en: "English", ur: "Urdu", ps: "Pashto" }[profile.language];
    const result = await openai.chat.completions.create({
      model: "gpt-5.4-mini",
      max_completion_tokens: 8192,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "family_preparedness_plan",
          strict: true,
          schema: {
            type: "object",
            properties: {
              sections: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    key: { type: "string", enum: [...sectionKeys] },
                    title: { type: "string" },
                    items: { type: "array", items: { type: "string" } },
                  },
                  required: ["key", "title", "items"],
                  additionalProperties: false,
                },
              },
            },
            required: ["sections"],
            additionalProperties: false,
          },
        },
      },
      messages: [
        {
          role: "system",
          content: `You write concise, practical disaster-preparedness checklists for families in Pakistan.
Write ALL titles and checklist items in ${language}, using natural Arabic script for Urdu and Pashto.
Return exactly four sections in order with keys goBag, evacuation, meetingPoint, communication.
Make 4 concise goBag items, 3 evacuation items, 2 meetingPoint items, and 3 communication items.
Keep each item under 24 words so the entire plan can fit on a one-page emergency card.
Use the actual family counts and household floor to tailor supplies, water, caregiving, accessible evacuation, medicines and pets as applicable.
Adults, children and elderly are distinct count groups. Disabled members may overlap those age groups, so do not double count them.
Floor 0 means ground floor. Do not suggest lifts or that an upper floor guarantees safety.
Include three days of water and food (approximately 3 litres drinking water per person per day, more in heat), torch, documents in waterproof pouch, prescribed medicines and first-aid.
For floods: follow official evacuation orders early, move to designated safe high ground, never walk or drive through floodwater.
For earthquakes: during shaking drop, cover and hold on; stay away from windows; do not run outside or use stairs during shaking. After shaking stops, leave unsafe buildings using stairs when safe.
If both hazards apply, distinguish hazard-specific actions rather than giving contradictory instructions.
Choose a nearby safe meeting point and an outside-area backup with the family; never invent a real shelter, safe route, address or rescue guarantee.
Choose an out-of-area trusted contact and prefer SMS when networks are busy. Include Rescue 1122 and requested NDMA 1700 number with availability caveat.
No medical dosing, fabricated live warnings or claims of official approval. This is preparation guidance, not a substitute for local authorities.`,
        },
        { role: "user", content: JSON.stringify(profile) },
      ],
    }, { timeout: 60_000, maxRetries: 1 });
    const content = result.choices[0]?.message.content;
    if (!content || result.choices[0]?.finish_reason !== "stop") throw new Error("Incomplete AI response");
    const raw = JSON.parse(content);
    const plan = GenerateFamilyPlanResponse.parse({
      id: randomUUID(),
      language: profile.language,
      hazard: profile.hazard,
      createdAt: new Date().toISOString(),
      sections: raw.sections,
    });
    if (plan.sections.length !== 4 || sectionKeys.some((key, index) => plan.sections[index].key !== key) ||
      plan.sections.some(section => !section.title.trim() || section.items.length < 2 || section.items.length > 6 ||
        section.items.some(item => !item.trim() || item.length > 800))) {
      throw new Error("Invalid plan structure");
    }
    res.json(plan);
  } catch (error) {
    // Never log the profile, prompt, generated text, or SDK request payload.
    req.log.warn({ errorType: error instanceof Error ? error.name : "Unknown" }, "Family plan generation unavailable");
    res.status(503).json({ error: "We couldn't create your plan right now. Please retry. Your saved plan is unchanged." });
  } finally {
    activeRequests--;
  }
});

export default router;
