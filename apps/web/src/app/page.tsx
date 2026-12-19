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
import { CloudProjects } from "./CloudProjects";
import { CompanionControls } from "./CompanionControls";

const STORAGE_KEY = "reel-studio-draft-v1";

export default function Home() {
  const [story, setStory] = useState<Story>(exampleStory);
  const [activeScene, setActiveScene] = useState(0);
  const [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(false);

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
                    inputProps={{ story }}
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
