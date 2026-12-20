"use client";

import { Player } from "@remotion/player";
import { useEffect, useState } from "react";
import {
  durationInFrames,
  exampleStory,
  FPS,
  storySchema,
  type Story,
} from "@/lib/story";
import { Reel } from "@/remotion/Reel";
import { supabase } from "@/lib/supabase";
import { CloudProjects } from "./CloudProjects";
import { CompanionControls } from "./CompanionControls";

const STORAGE_KEY = "reel-studio-draft-v1";

export default function Home() {
  const [story, setStory] = useState<Story>(exampleStory);
  const [activeScene, setActiveScene] = useState(0);
  const [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [mediaMessage, setMediaMessage] = useState("");
  const mediaKey = JSON.stringify(story.scenes.map(({ id, mediaPath }) => [id, mediaPath ?? ""]));

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    void client.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      if (!session) setMediaUrls({});
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) return;
    const client = supabase;
    let cancelled = false;
    const entries = JSON.parse(mediaKey) as [string, string][];
    void Promise.all(entries.filter(([, path]) => path).map(async ([id, path]) => {
      const { data, error } = await client.storage.from("media").createSignedUrl(path, 3600);
      if (error) throw error;
      return [id, data.signedUrl] as const;
    })).then((signed) => {
      if (!cancelled) setMediaUrls(Object.fromEntries(signed));
    }).catch((error: unknown) => {
      if (!cancelled) setMediaMessage(error instanceof Error ? error.message : "Could not load scene media.");
    });
    return () => { cancelled = true; };
  }, [mediaKey, userId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setStory(storySchema.parse(JSON.parse(saved)));
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(story));
  }, [story, hydrated]);

  const scene = story.scenes[activeScene] ?? story.scenes[0];
  const duration = durationInFrames(story);
  const valid = storySchema.safeParse(story);

  function updateScene(
    field: keyof Story["scenes"][number],
    value: string | number,
  ) {
    setStory((current) => ({
      ...current,
      scenes: current.scenes.map((item, index) =>
        index === activeScene ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function addScene() {
    if (story.scenes.length >= 8) return;
    const nextIndex = story.scenes.length;
    setStory((current) => ({
      ...current,
      scenes: [...current.scenes, {
        id: crypto.randomUUID(),
        label: "NEW SCENE",
        headline: "Write a clear headline.",
        detail: "Add one useful supporting idea.",
        emphasis: "KEY POINT",
        durationSeconds: 5,
      }],
    }));
    setActiveScene(nextIndex);
  }

  function duplicateScene() {
    if (story.scenes.length >= 8) return;
    const copy = { ...scene, id: crypto.randomUUID() };
    setStory((current) => ({
      ...current,
      scenes: [
        ...current.scenes.slice(0, activeScene + 1),
        copy,
        ...current.scenes.slice(activeScene + 1),
      ],
    }));
    setActiveScene(activeScene + 1);
  }

  function removeScene() {
    if (story.scenes.length <= 3) return;
    setStory((current) => ({
      ...current,
      scenes: current.scenes.filter((_, index) => index !== activeScene),
    }));
    setActiveScene(Math.min(activeScene, story.scenes.length - 2));
  }

  function moveScene(direction: -1 | 1) {
    const destination = activeScene + direction;
    if (destination < 0 || destination >= story.scenes.length) return;
    setStory((current) => {
      const scenes = [...current.scenes];
      [scenes[activeScene], scenes[destination]] = [scenes[destination], scenes[activeScene]];
      return { ...current, scenes };
    });
    setActiveScene(destination);
  }

  async function attachMedia(file: File) {
    if (!supabase || !userId) { setMediaMessage("Sign in above to upload scene media."); return; }
    const formats: Record<string, { type: "image" | "video"; extension: string }> = {
      "image/jpeg": { type: "image", extension: "jpg" },
      "image/png": { type: "image", extension: "png" },
      "image/webp": { type: "image", extension: "webp" },
      "video/mp4": { type: "video", extension: "mp4" },
    };
    const format = formats[file.type];
    if (!format || file.size > 50 * 1024 * 1024) {
      setMediaMessage("Choose a JPG, PNG, WebP, or MP4 under 50 MB.");
      return;
    }
    setUploading(true);
    setMediaMessage("Uploading media…");
    const targetSceneId = scene.id;
    const path = `${userId}/${crypto.randomUUID()}.${format.extension}`;
    const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
    setUploading(false);
    if (error) { setMediaMessage(error.message); return; }
    setStory((current) => ({ ...current, scenes: current.scenes.map((item) =>
      item.id === targetSceneId ? { ...item, mediaPath: path, mediaType: format.type, mediaName: file.name.slice(0, 120) } : item,
    ) }));
    setMediaMessage("Media attached to this scene. Preview and render will use it.");
  }

  function clearMedia() {
    setStory((current) => ({ ...current, scenes: current.scenes.map((item) => {
      if (item.id !== scene.id) return item;
      const { mediaPath: _path, mediaType: _type, mediaName: _name, ...rest } = item;
      void _path; void _type; void _name;
      return rest;
    }) }));
    setMediaMessage("Media removed from this scene.");
  }

  function exportStory() {
    const file = new Blob([JSON.stringify(story, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "reel-story.json";
    link.click();
    URL.revokeObjectURL(url);
    setNotice(
      "Story JSON downloaded. Use the render command in the README to make an MP4.",
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">R</span>
          <span>
            reel<span className="brand-light">studio</span>
          </span>
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Primary navigation">
          <div className="nav-item active">
            <span>▦</span> Studio <i />
          </div>
          <div className="nav-item disabled">
            <span>▤</span> Projects <small>soon</small>
          </div>
          <div className="nav-item disabled">
            <span>◷</span> Publishing <small>soon</small>
          </div>
          <div className="nav-item disabled">
            <span>◫</span> Analytics <small>soon</small>
          </div>
        </nav>
        <div className="sidebar-bottom">
          <span className="status-pulse" />
          <div>
            <strong>Early access</strong>
            <span>Save to your account when ready</span>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div>
            <span className="muted">Workspace</span>
            <span className="slash">/</span>
            <span>Studio</span>
          </div>
          <div className="top-actions">
            <span className="saved">● &nbsp;Saved locally</span>
            <button
              className="ghost-button"
              onClick={() => {
                setStory(exampleStory);
                setActiveScene(0);
              }}
            >
              Reset example
            </button>
            <button
              className="primary-button"
              disabled={!valid.success}
              onClick={exportStory}
            >
              Export story ↗
            </button>
          </div>
        </header>
        <section className="intro">
          <div className="eyebrow">
            ● &nbsp; CREATION STUDIO <span>01 / STORYBOARD</span>
          </div>
          <h1>
            Make a reel worth watching<span>.</span>
          </h1>
          <p>
            Shape the story, refine every scene, and preview the final vertical
            cut.
          </p>
        </section>
        <div className="cloud-wrap">
          <CloudProjects
            story={story}
            onLoad={(loaded) => {
              setStory(loaded);
              setActiveScene(0);
            }}
          />
          <CompanionControls
            story={story}
            onGenerated={(generated) => {
              setStory(generated);
              setActiveScene(0);
            }}
          />
        </div>
        <div className="studio-grid">
          <section className="editor-panel" aria-label="Story editor">
            <div className="panel-title">
              <div>
                <span className="section-number">01</span>
                <h2>Story setup</h2>
              </div>
              <span>Every good reel starts here</span>
            </div>
            <div className="setup-grid">
              <label>
                REEL TITLE
                <input
                  value={story.title}
                  maxLength={100}
                  onChange={(event) =>
                    setStory({ ...story, title: event.target.value })
                  }
                />
              </label>
              <label>
                WHO IS THIS FOR?
                <input
                  value={story.audience}
                  maxLength={100}
                  onChange={(event) =>
                    setStory({ ...story, audience: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="style-row">
              <div>
                <strong>Visual mood</strong>
                <span>One look, across every scene</span>
              </div>
              <div className="swatches" role="group" aria-label="Accent color">
                {(["coral", "mint", "violet"] as const).map((accent) => (
                  <button
                    key={accent}
                    className={`swatch ${accent} ${story.accent === accent ? "selected" : ""}`}
                    aria-label={`${accent} accent`}
                    aria-pressed={story.accent === accent}
                    onClick={() => setStory({ ...story, accent })}
                  />
                ))}
              </div>
            </div>
            <div className="layout-row" role="group" aria-label="Video layout">
              <div><strong>Video layout</strong><span>Choose how the message fills the frame</span></div>
              <div className="layout-options">
                {(["editorial", "bold", "minimal"] as const).map((layout) => (
                  <button key={layout} className={story.layout === layout ? "selected" : ""} aria-pressed={story.layout === layout} onClick={() => setStory({ ...story, layout })}>
                    {layout[0].toUpperCase() + layout.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="panel-title scenes-heading">
              <div>
                <span className="section-number">02</span>
                <h2>Scene by scene</h2>
              </div>
              <div className="scene-heading-actions">
                <span>{story.scenes.length} scenes · {duration / FPS} sec</span>
                <button className="ghost-button" onClick={addScene} disabled={story.scenes.length >= 8}>+ Add scene</button>
              </div>
            </div>
            <div className="scene-tabs" role="tablist" aria-label="Scenes">
              {story.scenes.map((item, index) => (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={activeScene === index}
                  className={
                    activeScene === index ? "scene-tab selected" : "scene-tab"
                  }
                  onClick={() => setActiveScene(index)}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{item.label}</strong>
                  <small>{item.durationSeconds}s</small>
                </button>
              ))}
            </div>
            <div className="scene-editor">
              <div className="scene-editor-head">
                <div>
                  <span className="eyebrow-small">
                    SCENE {String(activeScene + 1).padStart(2, "0")}
                  </span>
                  <h3>Set the message</h3>
                </div>
                <span className="timing-badge">
                  ◷ &nbsp;{scene.durationSeconds} seconds
                </span>
              </div>
              <div className="fields">
                <label>
                  SCENE LABEL
                  <input
                    value={scene.label}
                    maxLength={36}
                    onChange={(event) =>
                      updateScene("label", event.target.value)
                    }
                  />
                </label>
                <label>
                  HEADLINE
                  <textarea
                    rows={3}
                    value={scene.headline}
                    maxLength={100}
                    onChange={(event) =>
                      updateScene("headline", event.target.value)
                    }
                  />
                </label>
                <label>
                  SUPPORTING LINE
                  <textarea
                    rows={2}
                    value={scene.detail}
                    maxLength={180}
                    onChange={(event) =>
                      updateScene("detail", event.target.value)
                    }
                  />
                </label>
                <div className="field-pair">
                  <label>
                    ACCENT TAG
                    <input
                      value={scene.emphasis}
                      maxLength={32}
                      onChange={(event) =>
                        updateScene("emphasis", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    DURATION <span className="field-note">3–8 sec</span>
                    <input
                      type="number"
                      min={3}
                      max={8}
                      value={scene.durationSeconds}
                      onChange={(event) =>
                        updateScene(
                          "durationSeconds",
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>
                </div>
              </div>
              <div className="scene-actions" aria-label="Scene actions">
                <button onClick={() => moveScene(-1)} disabled={activeScene === 0} aria-label="Move scene earlier">← Earlier</button>
                <button onClick={() => moveScene(1)} disabled={activeScene === story.scenes.length - 1} aria-label="Move scene later">Later →</button>
                <button onClick={duplicateScene} disabled={story.scenes.length >= 8}>Duplicate</button>
                <button className="danger-text" onClick={removeScene} disabled={story.scenes.length <= 3}>Remove</button>
              </div>
              <div className="scene-media">
                <div><strong>Scene footage or image</strong><span>{scene.mediaName ?? "Add a visual behind the text. MP4, JPG, PNG, or WebP."}</span></div>
                <div className="scene-media-actions">
                  <label className="media-upload">{uploading ? "Uploading…" : scene.mediaPath ? "Replace media" : "Add media"}
                    <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" disabled={!userId || uploading} onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (file) void attachMedia(file);
                    }} />
                  </label>
                  {scene.mediaPath && <button onClick={clearMedia}>Remove media</button>}
                </div>
                {!userId && <small>Sign in to add media.</small>}
                {mediaMessage && <small role="status">{mediaMessage}</small>}
              </div>
            </div>
            {!valid.success && (
              <p className="validation">
                {valid.error.issues[0]?.message ?? "Check the story fields."}
              </p>
            )}
          </section>
          <aside className="preview-panel" aria-label="Reel preview">
            <div className="preview-header">
              <div>
                <span className="section-number">03</span>
                <h2>Live preview</h2>
              </div>
              <span>9:16 · 1080 × 1920</span>
            </div>
            <div className="preview-stage">
              <div className="phone-frame">
                {hydrated && (
                  <Player
                    component={Reel}
                    inputProps={{ story, mediaUrls }}
                    compositionWidth={1080}
                    compositionHeight={1920}
                    fps={FPS}
                    durationInFrames={Math.max(duration, 1)}
                    controls
                    autoPlay
                    loop
                    acknowledgeRemotionLicense
                    style={{ width: "100%", aspectRatio: "9 / 16" }}
                  />
                )}
              </div>
            </div>
            <div className="preview-footer">
              <span className="live-dot" /> <strong>LIVE RENDER</strong>
              <span>Updates as you edit</span>
              <span className="preview-duration">{duration / FPS}s total</span>
            </div>
            <div className="prototype-note">
              <strong>From idea to MP4</strong>
              <p>
                Sign in and run the companion on your computer to generate with
                your chosen provider and download a rendered MP4. More media styles are coming.
              </p>
            </div>
          </aside>
        </div>
        {notice && (
          <div className="toast" role="status">
            {notice}
            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
