import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { z } from "zod";
import { storySchema } from "../src/lib/story";

const PORT = 8787;
const TOKEN = randomBytes(24).toString("hex");
const MAX_BODY_BYTES = 20_000;
const allowedOrigins = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://somitkothari06-ops.github.io",
  process.env.REEL_STUDIO_ORIGIN,
]);
let busy = false;

function headers(request: IncomingMessage): Record<string, string> {
  const origin = request.headers.origin;
  if (!origin || !allowedOrigins.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    Vary: "Origin",
  };
}

function json(
  response: ServerResponse,
  status: number,
  data: unknown,
  extra: Record<string, string> = {},
) {
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...extra,
  });
  response.end(JSON.stringify(data));
}

async function body(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) throw new Error("Request too large");
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function command(args: string[], timeoutMs: number, input = "") {
  await new Promise<void>((done, reject) => {
    const child = spawn("npm", args, {
      cwd: resolve("."),
      stdio: ["pipe", "ignore", "pipe"],
    });
    let errorOutput = "";
    const timeout = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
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
    child.stdin.end(input);
  });
}

const briefSchema = z.object({ brief: z.string().min(20).max(2_000) });

const server = createServer(async (request, response) => {
  const cors = headers(request);
  if (request.headers.origin && !allowedOrigins.has(request.headers.origin)) {
    json(response, 403, { error: "Origin not allowed" });
    return;
  }
  if (
    request.headers.host !== `127.0.0.1:${PORT}` &&
    request.headers.host !== `localhost:${PORT}`
  ) {
    json(response, 403, { error: "Host not allowed" }, cors);
    return;
  }
  if (request.method === "OPTIONS") {
    response.writeHead(204, cors);
    response.end();
    return;
  }
  if (request.method === "GET" && request.url === "/health") {
    json(response, 200, { status: "ready" }, cors);
    return;
  }
  if (
    request.method !== "POST" ||
    !["/pair", "/generate", "/render"].includes(request.url ?? "")
  ) {
    json(response, 404, { error: "Not found" }, cors);
    return;
  }
  if (request.headers.authorization !== `Bearer ${TOKEN}`) {
    json(response, 401, { error: "Pairing code required" }, cors);
    return;
  }
  if (request.url === "/pair") {
    json(response, 200, { paired: true }, cors);
    return;
  }
  if (busy) {
    json(response, 429, { error: "Another job is running" }, cors);
    return;
  }
  busy = true;
  const workdir = await mkdtemp(join(tmpdir(), "reel-studio-job-"));
  try {
    const input = await body(request);
    if (request.url === "/generate") {
      const { brief } = briefSchema.parse(input);
      const output = join(workdir, "story.json");
      await command(["run", "codex:story", "--", "-", output], 200_000, brief);
      const story = storySchema.parse(
        JSON.parse(await readFile(output, "utf8")),
      );
      json(response, 200, story, cors);
    } else {
      const story = storySchema.parse(input);
      const inputFile = join(workdir, "story.json");
      const output = join(workdir, "reel.mp4");
      const { writeFile } = await import("node:fs/promises");
      await writeFile(inputFile, JSON.stringify(story));
      await command(["run", "render", "--", inputFile, output], 200_000);
      const video = await readFile(output);
      response.writeHead(200, {
        "Content-Type": "video/mp4",
        "Content-Disposition": 'attachment; filename="reel-studio.mp4"',
        "Cache-Control": "no-store",
        ...cors,
      });
      response.end(video);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    json(
      response,
      error instanceof z.ZodError ? 400 : 500,
      { error: message },
      cors,
    );
  } finally {
    busy = false;
    await rm(workdir, { recursive: true, force: true });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Reel Studio companion is ready at http://127.0.0.1:${PORT}`);
  console.log(`Pairing code: ${TOKEN}`);
});
