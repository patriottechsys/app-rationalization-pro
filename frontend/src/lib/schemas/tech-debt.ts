// Paydown roadmap inputs. Input UX only: the backend parses these query parameters itself.
import { z } from "zod";

export const roadmapParamsSchema = z.object({
  budget_hours: z.number({ error: "Hours must be a number" }).min(1, "At least 1 hour").max(1000, "At most 1,000 hours"),
  sprint_weeks: z.number({ error: "Weeks must be a number" }).int("Whole weeks only").min(1, "At least 1 week").max(8, "At most 8 weeks"),
});

export type RoadmapParams = z.infer<typeof roadmapParamsSchema>;

export const defaultRoadmapParams: RoadmapParams = { budget_hours: 40, sprint_weeks: 2 };
