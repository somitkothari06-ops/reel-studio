"use client";

import { useEffect, useState } from "react";
import { storySchema, type Story } from "@/lib/story";

const ENDPOINT = "http://127.0.0.1:8787";
const STORAGE_KEY = "reel-studio-pairing-token";

export function CompanionControls({
  story,
  onGenerated,
}: {
  story: Story;
  onGenerated: (story: Story) => void;
}) {
  const [token, setToken] = useState("");
  const [paired, setPaired] = useState(false);
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState<"generate" | "render" | "pair" | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      const timer = setTimeout(() => setToken(saved), 0);
      return () => clearTimeout(timer);
    }
  }, []);

  async function request(path: string, input?: unknown): Promise<Response> {
    const response = await fetch(`${ENDPOINT}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input ?? {}),
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(data.error ?? `Request failed (${response.status})`);
    }
    return response;
  }

  async function pair() {
    setBusy("pair");
    setMessage("");
    try {
      await request("/pair");
      sessionStorage.setItem(STORAGE_KEY, token.trim());
      setPaired(true);
      setMessage(
        "Companion connected. Codex and rendering will run on this computer.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not connect. Start the companion on this computer.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function generate() {
    setBusy("generate");
    setMessage("Writing a storyboard with Codex…");
    try {
      const response = await request("/generate", { brief });
      const result = storySchema.parse(await response.json());
      onGenerated(result);
      setMessage(
        "Story generated. Review the copy and preview before rendering.",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setBusy(null);
    }
  }

  async function render() {
    const valid = storySchema.safeParse(story);
    if (!valid.success) {
      setMessage("Fix the story fields before rendering.");
      return;
    }
    setBusy("render");
    setMessage("Rendering a vertical MP4 on this computer…");
    try {
      const response = await request("/render", story);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "reel-studio.mp4";
      link.click();
      URL.revokeObjectURL(url);
      setMessage("MP4 rendered and downloaded.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Render failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="companion-panel" aria-label="AI and video creation">
      <div className="cloud-heading">
        <div>
          <span className="eyebrow-small">CREATE WITH YOUR PLAN</span>
          <h2>Codex + video rendering</h2>
        </div>
        <span
          className={paired ? "connection-pill connected" : "connection-pill"}
        >
          {paired ? "Connected" : "Local companion required"}
        </span>
      </div>
      {paired ? (
        <div className="creation-controls">
          <label>
            WHAT SHOULD THIS REEL BE ABOUT?
            <textarea
              rows={3}
              minLength={20}
              maxLength={2000}
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              placeholder="Describe your topic, audience, key points, and the action viewers should take."
            />
          </label>
          <div>
            <button
              className="primary-button"
              onClick={generate}
              disabled={busy !== null || brief.trim().length < 20}
            >
              {busy === "generate" ? "Generating…" : "Generate with Codex"}
            </button>
            <button
              className="ghost-button"
              onClick={render}
              disabled={busy !== null || !storySchema.safeParse(story).success}
            >
              {busy === "render" ? "Rendering…" : "Download MP4"}
            </button>
          </div>
        </div>
      ) : (
        <div className="pair-controls">
          <p>
            Start the local companion with <code>npm run companion</code> in{" "}
            <code>apps/web</code>. Paste the pairing code it prints. Your paid
            AI login remains on this computer.
          </p>
          <div>
            <input
              aria-label="Companion pairing code"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Pairing code"
            />
            <button
              className="primary-button"
              disabled={busy !== null || token.trim().length < 20}
              onClick={pair}
            >
              {busy === "pair" ? "Connecting…" : "Connect"}
            </button>
          </div>
        </div>
      )}
      {message && (
        <p className="cloud-message" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
