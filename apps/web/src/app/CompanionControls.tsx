"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { storySchema, type Story } from "@/lib/story";
import { supabase } from "@/lib/supabase";

type Job = {
  id: string;
  kind: "generate" | "render";
  status: "queued" | "running" | "succeeded" | "failed";
  result_story: unknown;
  result_path: string | null;
  error_message: string | null;
};

export function CompanionControls({ story, onGenerated }: { story: Story; onGenerated: (story: Story) => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [brief, setBrief] = useState("");
  const [provider, setProvider] = useState<"codex" | "claude">("codex");
  const [jobId, setJobId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const generatedRef = useRef(onGenerated);
  const completedRef = useRef<string | null>(null);

  useEffect(() => { generatedRef.current = onGenerated; }, [onGenerated]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    void client.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session) setJobId(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !user || jobId) return;
    const client = supabase;
    void client.from("ai_jobs").select("id")
      .in("status", ["queued", "running"])
      .order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => { if (data?.[0]) setJobId(data[0].id); });
  }, [user, jobId]);

  useEffect(() => {
    if (!supabase || !user || !jobId) return;
    const client = supabase;
    let cancelled = false;
    async function check() {
      const { data, error } = await client.from("ai_jobs")
        .select("id,kind,status,result_story,result_path,error_message")
        .eq("id", jobId).single();
      if (cancelled) return;
      if (error) { setMessage(error.message); return; }
      const job = data as Job;
      if (job.status === "queued") { setMessage("Queued. Start the companion on your computer to run this job."); return; }
      if (job.status === "running") { setMessage(job.kind === "generate" ? "Codex is writing your storyboard…" : "Rendering your MP4…"); return; }
      if (completedRef.current === job.id) return;
      completedRef.current = job.id;
      if (job.status === "failed") {
        setMessage(job.error_message ?? "Job failed. Check the companion terminal.");
      } else if (job.kind === "generate") {
        const parsed = storySchema.safeParse(job.result_story);
        if (parsed.success) {
          generatedRef.current(parsed.data);
          setMessage("Story generated. Review it before rendering.");
        } else setMessage("The runner returned an invalid story.");
      } else if (job.result_path) {
        const { data: video, error: downloadError } = await client.storage.from("renders").download(job.result_path);
        if (downloadError || !video) setMessage(downloadError?.message ?? "Could not download the MP4.");
        else {
          const url = URL.createObjectURL(video);
          const link = document.createElement("a");
          link.href = url;
          link.download = "reel-studio.mp4";
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 60_000);
          setMessage("MP4 rendered and downloaded.");
        }
      }
      setJobId(null);
    }
    void check();
    const timer = setInterval(() => { void check(); }, 2500);
    return () => { cancelled = true; clearInterval(timer); };
  }, [user, jobId]);

  async function submit(kind: "generate" | "render") {
    if (!supabase || !user) return;
    const valid = storySchema.safeParse(story);
    if (kind === "render" && !valid.success) { setMessage("Fix the story fields before rendering."); return; }
    setBusy(true);
    setMessage("Adding job to your account…");
    const { data, error } = await supabase.from("ai_jobs").insert({
      owner_id: user.id,
      kind,
      provider,
      ...(kind === "generate" ? { brief: brief.trim() } : { story: valid.data }),
    }).select("id").single();
    setBusy(false);
    if (error) setMessage(error.message);
    else { completedRef.current = null; setJobId(data.id); setMessage("Queued. The companion will pick this up shortly."); }
  }

  return (
    <section className="companion-panel" aria-label="AI and video creation">
      <div className="cloud-heading">
        <div><span className="eyebrow-small">CREATE WITH YOUR PLAN</span><h2>AI + video rendering</h2></div>
        <span className={user ? "connection-pill connected" : "connection-pill"}>{user ? "Account connected" : "Sign in first"}</span>
      </div>
      <p>Sign in above, then run <code>npm run companion</code> in <code>apps/web</code> on your computer. Sign in to the same Reel Studio account there. Your AI provider login stays on that computer.</p>
      {user && <div className="creation-controls">
        <label>AI PROVIDER
          <select value={provider} onChange={(event) => setProvider(event.target.value as "codex" | "claude")}>
            <option value="codex">Codex (tested here)</option>
            <option value="claude">Claude Code (requires your own login)</option>
          </select>
        </label>
        <label>WHAT SHOULD THIS REEL BE ABOUT?
          <textarea rows={3} minLength={20} maxLength={2000} value={brief} onChange={(event) => setBrief(event.target.value)} placeholder="Describe your topic, audience, key points, and the action viewers should take." />
        </label>
        <div>
          <button className="primary-button" onClick={() => void submit("generate")} disabled={busy || !!jobId || brief.trim().length < 20}>Generate with {provider === "codex" ? "Codex" : "Claude"}</button>
          <button className="ghost-button" onClick={() => void submit("render")} disabled={busy || !!jobId || !storySchema.safeParse(story).success}>Download MP4</button>
        </div>
      </div>}
      {message && <p className="cloud-message" role="status">{message}</p>}
    </section>
  );
}
