import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { input, password } from "@inquirer/prompts";
import { config } from "dotenv";
import { storySchema } from "../src/lib/story";

config({ path: resolve(".env.local"), quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error("Configure .env.local first.");

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: true },
});

type Job = {
  id: string;
  owner_id: string;
  kind: "generate" | "render";
  provider: "codex" | "claude";
  brief: string | null;
  story: unknown;
};

async function command(args: string[], inputText = "") {
  await new Promise<void>((done, reject) => {
    const child = spawn("npm", args, {
      cwd: resolve("."),
      stdio: ["pipe", "ignore", "pipe"],
    });
    let errorOutput = "";
    const timeout = setTimeout(() => child.kill("SIGKILL"), 240_000);
    child.stderr.on("data", (chunk: Buffer) => {
      errorOutput = (errorOutput + chunk.toString()).slice(-1_000);
    });
    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) done();
      else reject(new Error(`Job failed (${code}). ${errorOutput}`));
    });
    child.stdin.end(inputText);
  });
}

async function run(job: Job) {
  const workdir = await mkdtemp(join(tmpdir(), "reel-studio-cloud-"));
  console.log(`Running ${job.kind} job ${job.id}`);
  try {
    if (job.kind === "generate") {
      const output = join(workdir, "story.json");
      const script = job.provider === "claude" ? "claude:story" : "codex:story";
      await command(["run", script, "--", "-", output], job.brief ?? "");
      const story = storySchema.parse(JSON.parse(await readFile(output, "utf8")));
      const { error } = await supabase
        .from("ai_jobs")
        .update({ status: "succeeded", result_story: story, updated_at: new Date().toISOString() })
        .eq("id", job.id);
      if (error) throw error;
    } else {
      const story = storySchema.parse(job.story);
      const inputFile = join(workdir, "story.json");
      const output = join(workdir, "reel.mp4");
      const mediaUrlsFile = join(workdir, "media-urls.json");
      await writeFile(inputFile, JSON.stringify(story));
      const mediaUrls: Record<string, string> = {};
      for (const scene of story.scenes) {
        if (!scene.mediaPath) continue;
        if (!scene.mediaPath.startsWith(`${job.owner_id}/`)) throw new Error("Scene media does not belong to this account.");
        const { data, error } = await supabase.storage.from("media").createSignedUrl(scene.mediaPath, 3600);
        if (error) throw error;
        mediaUrls[scene.id] = data.signedUrl;
      }
      await writeFile(mediaUrlsFile, JSON.stringify(mediaUrls));
      await command(["run", "render", "--", inputFile, output, mediaUrlsFile]);
      const path = `${job.owner_id}/${job.id}.mp4`;
      const video = await readFile(output);
      const { error: uploadError } = await supabase.storage
        .from("renders")
        .upload(path, video, { contentType: "video/mp4", upsert: false });
      if (uploadError) throw uploadError;
      const { error } = await supabase
        .from("ai_jobs")
        .update({ status: "succeeded", result_path: path, updated_at: new Date().toISOString() })
        .eq("id", job.id);
      if (error) throw error;
    }
    console.log(`Completed ${job.id}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    console.error(`Failed ${job.id}: ${message}`);
    const { error: updateError } = await supabase
      .from("ai_jobs")
      .update({ status: "failed", error_message: message.slice(0, 500), updated_at: new Date().toISOString() })
      .eq("id", job.id);
    if (updateError) console.error(`Could not report failure: ${updateError.message}`);
  } finally {
    await rm(workdir, { recursive: true, force: true });
  }
}

async function main() {
  const email = process.env.REEL_STUDIO_EMAIL ?? await input({ message: "Reel Studio email" });
  const secret = process.env.REEL_STUDIO_PASSWORD ?? await password({ message: "Reel Studio password", mask: "*" });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: secret });
  if (error || !data.user) throw new Error(error?.message ?? "Sign in failed");
  console.log(`Signed in as ${data.user.email}. Waiting for jobs. Keep this terminal open.`);
  const once = process.argv.includes("--once");
  do {
    const { data: job, error: claimError } = await supabase.rpc("claim_next_ai_job");
    if (claimError) throw claimError;
    if (job?.id) await run(job as Job);
    if (once) break;
    await new Promise((done) => setTimeout(done, 3000));
  } while (true);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Companion stopped");
  process.exitCode = 1;
});
