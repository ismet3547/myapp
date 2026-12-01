"use client";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
import { Picture } from "./picture";

export function PhotoGallery({ items }: { items: { id: string; alt: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const selected = items[index];
  if (!selected) return null;
  const previous = () => setIndex((value) => (value + items.length - 1) % items.length);
  const next = () => setIndex((value) => (value + 1) % items.length);
  function controls() {
    return items.length > 1 && <div className="photo-controls">
      <button className="button secondary" type="button" aria-label="Previous photo" onClick={previous}><ArrowLeft size={19} /></button>
      <span aria-live="polite">{index + 1} / {items.length}</span><button className="button secondary" type="button" aria-label="Next photo" onClick={next}><ArrowRight size={19} /></button>
    </div>;
  }

  return <div className="detail-gallery">
    <button type="button" className="detail-photo" aria-label="View larger photo" onClick={() => dialog.current?.showModal()}><Picture id={selected.id} alt={selected.alt} width={1280} sizes="(max-width: 960px) 100vw, 900px" eager /><span><Maximize2 size={18} /></span></button>
    {controls()}
    {items.length > 1 && <div className="photo-thumbnails">{items.map((item, i) => <button className={i === index ? "selected" : ""} type="button" onClick={() => setIndex(i)} key={item.id} aria-label={"Select photo " + (i + 1)} aria-pressed={i === index}><Picture id={item.id} alt="" width={320} sizes="90px" /></button>)}</div>}
    <dialog ref={dialog} aria-label="Photo viewer" className="photo-dialog" onKeyDown={(e) => { if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") previous(); }}>
      <button type="button" className="button secondary dialog-close" aria-label="Close photo viewer" onClick={() => dialog.current?.close()}><X size={22} /></button>
      <div className="dialog-picture"><Picture id={selected.id} alt={selected.alt} width={1920} sizes="95vw" /></div>{controls()}
    </dialog>
  </div>;
}
