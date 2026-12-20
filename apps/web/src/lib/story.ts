import { z } from "zod";

export const sceneSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(36),
  headline: z.string().min(1).max(100),
  detail: z.string().min(1).max(180),
  emphasis: z.string().min(1).max(32),
  durationSeconds: z.number().int().min(3).max(8),
  mediaPath: z.string().max(255).optional(),
  mediaType: z.enum(["image", "video"]).optional(),
  mediaName: z.string().max(120).optional(),
});

export const storySchema = z
  .object({
    version: z.literal(1),
    title: z.string().min(1).max(100),
    audience: z.string().min(1).max(100),
    accent: z.enum(["coral", "mint", "violet"]),
    layout: z.enum(["editorial", "bold", "minimal"]).default("editorial"),
    scenes: z.array(sceneSchema).min(3).max(8),
  })
  .superRefine((story, context) => {
    const ids = story.scenes.map((scene) => scene.id);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        message: "Scene IDs must be unique",
        path: ["scenes"],
      });
    }
    story.scenes.forEach((scene, index) => {
      if (scene.mediaPath && !scene.mediaType) {
        context.addIssue({ code: "custom", message: "Media type is required", path: ["scenes", index, "mediaType"] });
      }
    });
  });

export type Story = z.infer<typeof storySchema>;

export const FPS = 30;

export function durationInFrames(story: Story): number {
  return story.scenes.reduce(
    (sum, scene) => sum + scene.durationSeconds * FPS,
    0,
  );
}

export const exampleStory: Story = {
  version: 1,
  title: "The quiet power of a reset",
  audience: "Creative founders",
  accent: "coral",
  layout: "editorial",
  scenes: [
    {
      id: "01",
      label: "THE HOOK",
      headline: "Your best idea needs room to breathe.",
      detail: "A clearer mind can change the entire day.",
      emphasis: "MAKE SPACE",
      durationSeconds: 5,
    },
    {
      id: "02",
      label: "THE FRICTION",
      headline: "Busy is not the same as moving forward.",
      detail: "Constant noise leaves little room for original thinking.",
      emphasis: "PAUSE",
      durationSeconds: 5,
    },
    {
      id: "03",
      label: "THE SHIFT",
      headline: "Start with ten minutes of stillness.",
      detail: "Close the tabs. Put the phone down. Ask what matters now.",
      emphasis: "RESET",
      durationSeconds: 5,
    },
    {
      id: "04",
      label: "THE PAYOFF",
      headline: "Then make one thing that matters.",
      detail: "Small, intentional work adds up faster than scattered effort.",
      emphasis: "BEGIN AGAIN",
      durationSeconds: 5,
    },
  ],
};
