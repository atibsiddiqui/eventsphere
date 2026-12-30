"use client";

import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";

/** Reads QR codes from the camera. Camera access needs https or localhost. */
export default function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const callback = useRef(onCode);
  callback.current = onCode;
  const [error, setError] = useState("");

  useEffect(() => {
    let stream: MediaStream | undefined, timer: number, stopped = false, last = "";
    const canvas = document.createElement("canvas");
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        timer = window.setInterval(() => {
          if (!v.videoWidth) return;
          canvas.width = v.videoWidth; canvas.height = v.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
          ctx.drawImage(v, 0, 0);
          const found = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
          if (found && found.data !== last) { last = found.data; callback.current(found.data); }
        }, 300);
      } catch {
        setError("Camera unavailable. Type the ticket code instead.");
      }
    })();
    return () => { stopped = true; clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return error ? <p className="text-amber-200">{error}</p> : <video ref={video} muted playsInline className="w-full rounded-none" />;
}
