'use client';
import React, { useEffect, useRef, useState } from 'react';

export default function MeasureCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [measurements, setMeasurements] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;

    async function start() {
      try {
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false
        });

        if (!active) {
          newStream.getTracks().forEach(t => t.stop());
          return;
        }

        stream = newStream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
            if (active) setStreamActive(true);
          } catch (err) {
            // Ignore play interruption errors
            console.log('Play interrupted', err);
          }
        }
      } catch (err: any) {
        if (active) {
          setError(err?.message || 'Unable to access camera');
        }
      }
    }
    start();

    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function captureAndMeasure() {
    setMeasurements(null);
    setError(null);
    if (!videoRef.current || !canvasRef.current) {
      setError('Camera not ready');
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Canvas not supported');
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Send snapshot to backend /measure endpoint for placeholder measurement
    try {
      const blob: Blob = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b as Blob), 'image/jpeg', 0.8)
      );
      const form = new FormData();
      form.append('image', blob, 'capture.jpg');

      const res = await fetch('/api/measure', {
        method: 'POST',
        body: form
      });

      if (!res.ok) {
        const txt = await res.text();
        setError(`Measurement failed: ${txt}`);
        return;
      }
      const json = await res.json();
      setMeasurements(JSON.stringify(json, null, 2));
    } catch (err: any) {
      setError(err?.message || 'Network error');
    }
  }

  async function detectObjects() {
    setMeasurements(null);
    setError(null);
    if (!videoRef.current || !canvasRef.current) {
      setError('Camera not ready');
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Canvas not supported');
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      const blob: Blob = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b as Blob), 'image/jpeg', 0.8)
      );
      const form = new FormData();
      form.append('image', blob, 'capture.jpg');

      const res = await fetch('/api/yolo-detect', {
        method: 'POST',
        body: form
      });

      if (!res.ok) {
        const txt = await res.text();
        setError(`Detection failed: ${txt}`);
        return;
      }
      const detections = await res.json();

      // Draw detections
      ctx.lineWidth = 4;
      ctx.font = '24px Arial';

      detections.forEach((d: any) => {
        const [x1, y1, x2, y2] = d.bbox;

        // Draw box
        ctx.strokeStyle = '#00ff00';
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

        // Draw label background
        const text = `${d.label} ${(d.confidence * 100).toFixed(0)}%`;
        const textMetrics = ctx.measureText(text);

        ctx.fillStyle = '#00ff00';
        ctx.fillRect(x1, y1 - 30, textMetrics.width + 10, 30);

        // Draw label text
        ctx.fillStyle = '#000000';
        ctx.fillText(text, x1 + 5, y1 - 6);
      });

      canvas.className = "absolute inset-0 w-full h-full object-contain";
      setMeasurements(JSON.stringify(detections, null, 2));

    } catch (err: any) {
      setError(err?.message || 'Network error');
    }
  }

  return (
    <div>
      <div className="bg-black rounded-md overflow-hidden relative">
        <video
          ref={videoRef}
          className="w-full h-64 object-cover"
          playsInline
          muted
        />
        <canvas ref={canvasRef} className="hidden" />
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-40 h-40 border-2 border-white/70 rounded-md" />
        </div>
      </div>

      <div className="flex gap-3 mt-3 flex-wrap">
        <button
          onClick={captureAndMeasure}
          disabled={!streamActive}
          className="px-3 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
        >
          Capture & Measure
        </button>
        <button
          onClick={detectObjects}
          disabled={!streamActive}
          className="px-3 py-2 bg-green-600 text-white rounded disabled:opacity-50"
        >
          Detect Objects (AI)
        </button>
        <button
          onClick={() => {
            setMeasurements(null);
            setError(null);
            if (canvasRef.current) {
              canvasRef.current.className = "hidden";
            }
          }}
          className="px-3 py-2 bg-gray-200 rounded"
        >
          Clear
        </button>
      </div>

      <div className="mt-3">
        {error && <div className="text-sm text-red-600">Error: {error}</div>}
        {measurements && (
          <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto max-h-40">
            {measurements}
          </pre>
        )}
        {!measurements && !error && (
          <div className="text-sm text-gray-500">No measurements yet</div>
        )}
      </div>
    </div>
  );
}
