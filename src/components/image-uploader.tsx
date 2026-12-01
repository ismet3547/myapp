"use client";
import { useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";
import { uploadLimit } from "@/lib/brand";
import { Picture } from "./picture";

export type ImageEntry = { id: string; alt: string };
type Intent = { id: string; path: string; bucket: string; token: string; endpoint: string; key: string };

async function upload(file: File, onProgress: (value: number) => void) {
  if (file.size < 1 || file.size > uploadLimit) throw new Error("Choose a photo under 10 MB.");
  const intent = await fetch("/api/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ size: file.size }) });
  if (!intent.ok) throw new Error((await intent.json()).error ?? "Couldn’t start the upload.");
  const { id, path, bucket, token, endpoint, key } = await intent.json() as Intent;
  const { Upload } = await import("tus-js-client");
  await new Promise<void>((resolve, reject) => {
    new Upload(file, {
      endpoint,
      headers: { "x-signature": token, apikey: key },
      metadata: { bucketName: bucket, objectName: path, contentType: file.type || "application/octet-stream", cacheControl: "0" },
      chunkSize: 6 * 1024 * 1024, retryDelays: [0, 500, 1500, 3000],
      uploadDataDuringCreation: true, storeFingerprintForResuming: false,
      onProgress: (sent, total) => onProgress(Math.min(97, Math.round(sent * 100 / total))),
      onSuccess: () => resolve(),
      onError: () => reject(new Error("Photo upload failed. Check your connection and try again.")),
    }).start();
  });
  const result = await fetch("/api/uploads/" + id + "/finalize", { method: "POST" });
  if (!result.ok) throw new Error((await result.json()).error ?? "Couldn’t process the photo.");
  return { id, alt: "" };
}

export function ImageUploader({ label, name, initial = [], max = 1, altText = false }: {
  label: string; name: string; initial?: ImageEntry[]; max?: number; altText?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [images, setImages] = useState(initial);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [hover, setHover] = useState(false);

  async function add(files: File[]) {
    if (!files.length || progress !== null) return;
    setError("");
    if (files.length > max - images.length) {
      setError(max === 1 ? "Remove the current photo before adding another." : "You can add up to " + max + " photos.");
      return;
    }
    setProgress(0);
    try {
      for (const file of files) {
        const item = await upload(file, setProgress);
        setImages((previous) => [...previous, item]);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t upload this image.");
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  function move(index: number, offset: number) {
    const next = [...images];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    setImages(next);
  }

  return <div className="image-uploader" aria-labelledby={titleId}>
    <strong id={titleId}>{label}</strong>
    <input type="hidden" name={name} value={JSON.stringify(images)} />
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple={max > 1} hidden aria-label={label + " file"} onChange={(e) => void add(Array.from(e.target.files ?? []))} />
    {images.length > 0 && <div className="upload-grid">{images.map((entry, index) => <div className="upload-tile" key={entry.id}>
      <div className="upload-thumb"><Picture id={entry.id} alt={entry.alt || "Photo " + (index + 1)} preview /></div>
      <div className="upload-tile-actions">
        {max > 1 && <><button type="button" aria-label={"Move photo " + (index + 1) + " earlier"} disabled={index === 0} onClick={() => move(index, -1)}><ArrowLeft size={16} /></button><button type="button" aria-label={"Move photo " + (index + 1) + " later"} disabled={index === images.length - 1} onClick={() => move(index, 1)}><ArrowRight size={16} /></button></>}
        <button type="button" aria-label={"Remove photo " + (index + 1)} onClick={() => setImages(images.filter((item) => item.id !== entry.id))}><Trash2 size={16} /></button>
      </div>
      {altText && <input aria-label={"Photo " + (index + 1) + " description"} type="text" maxLength={180} placeholder="Describe photo" value={entry.alt} onChange={(e) =>
        setImages(images.map((item) => item.id === entry.id ? { ...item, alt: e.target.value } : item))} />}
    </div>)}</div>}
    {images.length < max && <button className={"upload-drop" + (hover ? " on-drop" : "")} type="button" disabled={progress !== null}
      onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setHover(true); }} onDragLeave={() => setHover(false)}
      onDrop={(e) => { e.preventDefault(); setHover(false); void add(Array.from(e.dataTransfer.files)); }}>
      <ImagePlus size={21} /> <span>{max > 1 ? "Add photos" : "Choose photo"}</span><small>Drop files or browse · 10 MB per photo</small>
    </button>}
    {progress !== null && <div className="upload-progress" role="status"><progress max={100} value={progress} /><span>{progress === 97 ? "Processing photo…" : progress + "% uploaded"}</span></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}
