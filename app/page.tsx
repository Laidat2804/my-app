"use client";

import { useEffect, useRef, useState } from "react";
import { createPortrait } from "./portrait";

export default function Home() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const portrait = useRef<ReturnType<typeof createPortrait> | null>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const scene = createPortrait(canvas.current!, () => setFailed(true));
    portrait.current = scene;
    return () => scene.destroy();
  }, []);

  const label = paused ? "Tiếp tục" : "Tạm dừng";

  return (
    <main>
      <canvas
        ref={canvas}
        role="img"
        aria-label="Chân dung cô gái được ghép từ hàng nghìn ngôi sao. Di chuột hoặc chạm để làm các ngôi sao dạt ra."
      />
      {failed ? (
        <p role="alert">Không thể tải ảnh chân dung. Vui lòng tải lại trang.</p>
      ) : (
        <div className="controls">
          <button
            aria-label="Phát lại"
            title="Phát lại"
            onClick={() => {
              portrait.current?.replay();
              setPaused(false);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 4v6h6M4.5 9a8 8 0 1 1 .3 7" />
            </svg>
          </button>
          <button
            aria-label={label}
            title={label}
            onClick={() => {
              portrait.current?.pause(!paused);
              setPaused(!paused);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {paused ? (
                <path fill="currentColor" d="M7 4.5 19 12 7 19.5Z" />
              ) : (
                <path strokeWidth="3" d="M8 5.5v13M16 5.5v13" />
              )}
            </svg>
          </button>
        </div>
      )}
    </main>
  );
}
