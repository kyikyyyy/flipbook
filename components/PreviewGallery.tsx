"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import SCRAPBOOK from "@/content/scrapbook";
import { renderAllCanvases } from "@/lib/textures";
import { SIDE_ORDER, type RenderMode } from "@/lib/types";

interface PreviewItem {
  side: string;
  label: string;
  url: string;
}

export default function PreviewGallery() {
  const [mode, setMode] = useState<RenderMode>("spread");
  const [items, setItems] = useState<PreviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const canvasesRef = useRef<HTMLCanvasElement[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const canvases = await renderAllCanvases(mode);
        if (cancelled) return;
        let urls: string[];
        try {
          urls = canvases.map((c) => c.toDataURL("image/jpeg", 0.9));
        } catch {
          urls = canvases.map((c) => c.toDataURL());
        }
        canvasesRef.current = canvases;
        setItems(
          SIDE_ORDER.map((side, i) => ({
            side,
            label: SCRAPBOOK.pages[side].label,
            url: urls[i],
          })),
        );
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.error("[scrapbook] preview gagal dirender:", err);
        setError("Halaman gagal dirender. Cek konsol browser untuk detailnya.");
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const download = (index: number, name: string) => {
    const canvas = canvasesRef.current[index];
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = `${String(index + 1).padStart(2, "0")}-${name}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  };

  return (
    <main className="preview">
      <header className="preview-head">
        <div>
          <p className="preview-eyebrow">Preview semua halaman</p>
          <h1 className="preview-title">Flat page preview</h1>
          <p className="preview-lead">
            Semua 7 sisi scrapbook dirender langsung dari <code>content/scrapbook.ts</code> dengan mesin gambar
            yang sama seperti buku 3D. Mode <strong>Spread</strong> menyambung halaman kiri–kanan (dipakai di
            semua perangkat), mode <strong>Single</strong> menampilkan satu halaman per sisi. Setelah mengubah teks
            atau foto, muat ulang halaman ini untuk melihat hasilnya, lalu unduh PNG bila perlu.
          </p>
        </div>
        <div className="preview-controls">
          <div className="preview-toggle" role="group" aria-label="Mode render">
            <button
              type="button"
              className={mode === "spread" ? "is-active" : ""}
              aria-pressed={mode === "spread"}
              onClick={() => setMode("spread")}
            >
              Spread
            </button>
            <button
              type="button"
              className={mode === "single" ? "is-active" : ""}
              aria-pressed={mode === "single"}
              onClick={() => setMode("single")}
            >
              Single
            </button>
          </div>
          <Link className="preview-link" href="/">
            ← Buka scrapbook
          </Link>
        </div>
      </header>

      {error ? (
        <p className="preview-loading" role="alert">
          {error}
        </p>
      ) : loading && !items.length ? (
        <p className="preview-loading" role="status">
          Menyiapkan halaman…
        </p>
      ) : (
        <section className="preview-grid" aria-busy={loading}>
          {items.map((item, i) => (
            <article className="preview-card" key={item.side}>
              <div className="preview-frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={`${item.label} (${mode})`} loading="lazy" />
              </div>
              <div className="preview-meta">
                <span>
                  <strong>{String(i + 1).padStart(2, "0")}</strong> · {item.label}
                </span>
                <span>{mode === "spread" ? "spread" : "single"}</span>
              </div>
              <button type="button" className="preview-download" onClick={() => download(i, item.side)}>
                Unduh PNG
              </button>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
