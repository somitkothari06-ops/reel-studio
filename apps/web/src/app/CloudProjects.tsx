"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { exampleStory, storySchema, type Story } from "@/lib/story";
import { supabase } from "@/lib/supabase";

type Project = {
  id: string;
  title: string;
  story: unknown;
  updated_at: string;
};

export function CloudProjects({
  story,
  onLoad,
}: {
  story: Story;
  onLoad: (story: Story) => void;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    client.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setReady(true);
    });
    const { data: listener } = client.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setReady(true);
      },
    );
    return () => listener.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!supabase || !user) {
      setProjects([]);
      return;
    }
    const { data, error } = await supabase
      .from("projects")
      .select("id,title,story,updated_at")
      .order("updated_at", { ascending: false });
    if (error) setMessage(error.message);
    else setProjects((data ?? []) as Project[]);
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  async function authenticate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    const result =
      mode === "signup"
        ? await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.href },
          })
        : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === "signup" && !result.data.session)
      setMessage(
        "Account created. Check your email for a confirmation link, then sign in.",
      );
    else {
      setPassword("");
      setMessage("Signed in. You can save your work below.");
    }
  }

  async function save() {
    if (!supabase || !user) return;
    const valid = storySchema.safeParse(story);
    if (!valid.success) {
      setMessage("Fix the highlighted story fields before saving.");
      return;
    }
    setBusy(true);
    setMessage("");
    const payload = {
      title: story.title,
      story,
      updated_at: new Date().toISOString(),
    };
    const result = currentId
      ? await supabase
          .from("projects")
          .update(payload)
          .eq("id", currentId)
          .select("id")
          .single()
      : await supabase
          .from("projects")
          .insert({ ...payload, owner_id: user.id })
          .select("id")
          .single();
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else {
      setCurrentId(result.data.id);
      setMessage("Project saved to your account.");
      await refresh();
    }
  }

  function open(project: Project) {
    const parsed = storySchema.safeParse(project.story);
    if (!parsed.success) {
      setMessage("This project contains an unsupported story format.");
      return;
    }
    onLoad(parsed.data);
    setCurrentId(project.id);
    setMessage(`Opened ${project.title}.`);
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setBusy(false);
    if (error) setMessage(error.message);
    else {
      setCurrentId(null);
      setProjects([]);
      setMessage("Signed out. The editor remains available locally.");
    }
  }

  if (!supabase)
    return (
      <section className="cloud-panel">
        <strong>Cloud projects need configuration</strong>
        <p>
          Add the Supabase project URL and publishable key to the app
          environment.
        </p>
      </section>
    );

  return (
    <section className="cloud-panel" aria-label="Account and projects">
      <div className="cloud-heading">
        <div>
          <span className="eyebrow-small">YOUR WORKSPACE</span>
          <h2>
            {user
              ? "Projects in your account"
              : "Save your work across devices"}
          </h2>
        </div>
        {user && (
          <button className="text-button" onClick={signOut} disabled={busy}>
            Sign out
          </button>
        )}
      </div>
      {!ready ? (
        <p>Checking your account…</p>
      ) : user ? (
        <>
          <div className="cloud-toolbar">
            <span>
              Signed in as <strong>{user.email}</strong>
            </span>
            <div>
              <button
                className="ghost-button"
                onClick={() => {
                  onLoad(exampleStory);
                  setCurrentId(null);
                  setMessage("New draft started.");
                }}
              >
                New draft
              </button>
              <button
                className="primary-button"
                onClick={save}
                disabled={busy || !storySchema.safeParse(story).success}
              >
                {busy ? "Saving…" : currentId ? "Save changes" : "Save project"}
              </button>
            </div>
          </div>
          <div className="project-list">
            {projects.length ? (
              projects.map((project) => (
                <button
                  key={project.id}
                  className={
                    project.id === currentId
                      ? "project-card selected"
                      : "project-card"
                  }
                  onClick={() => open(project)}
                >
                  <strong>{project.title}</strong>
                  <span>
                    Edited {new Date(project.updated_at).toLocaleDateString()}
                  </span>
                </button>
              ))
            ) : (
              <p>
                No saved projects yet. Edit the story and press Save project.
              </p>
            )}
          </div>
        </>
      ) : (
        <div className="auth-row">
          <div>
            <strong>A draft you can return to.</strong>
            <p>
              Create a free account to save projects in your private workspace.
              Your current draft stays in this browser until you sign in.
            </p>
          </div>
          <form onSubmit={authenticate}>
            <div className="auth-modes">
              <button
                type="button"
                className={mode === "signin" ? "selected" : ""}
                onClick={() => setMode("signin")}
              >
                Sign in
              </button>
              <button
                type="button"
                className={mode === "signup" ? "selected" : ""}
                onClick={() => setMode("signup")}
              >
                Create account
              </button>
            </div>
            <input
              aria-label="Email address"
              type="email"
              placeholder="Email address"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <input
              aria-label="Password"
              type="password"
              placeholder="Password"
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              minLength={6}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button className="primary-button" disabled={busy}>
              {busy
                ? "Working…"
                : mode === "signin"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>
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
