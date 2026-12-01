"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ActionForm, Submit } from "./action-form";
import { Field } from "./ui";
import { ProfileView } from "./profile-view";
import { actions, actionLabels, sections, sectionNames } from "@/lib/brand";
import { saveAppearance } from "@/lib/profile-actions";
import type { PageData } from "@/lib/view-types";

export function AppearanceEditor({ data, origin }: { data: PageData; origin: string }) {
  const [settings,setSettings]=useState(data.settings);
  const order=[...new Set([...settings.section_order,...sections])].filter((name):name is keyof typeof sectionNames=>sections.some((entry)=>entry===name));
  const labels=settings.section_labels && typeof settings.section_labels==="object" && !Array.isArray(settings.section_labels) ? settings.section_labels : {};
  function move(index:number,offset:number) {
    const next=[...order];
    [next[index],next[index+offset]]=[next[index+offset],next[index]];
    setSettings({...settings,section_order:next});
  }
  return <div className="appearance-grid">
    <section className="panel form-panel"><ActionForm action={saveAppearance}>
      <div className="form-grid"><Field label="Theme"><select name="theme" value={settings.theme} onChange={(e)=>setSettings({...settings,theme:e.target.value})}>
        <option value="minimal">Minimal</option><option value="dark">Dark</option><option value="editorial">Editorial</option></select></Field>
        <Field label="Accent color"><input name="accent" type="color" value={settings.accent} onChange={(e)=>setSettings({...settings,accent:e.target.value})}/></Field>
        <Field label="Gallery layout"><select name="gallery_layout" value={settings.gallery_layout} onChange={(e)=>setSettings({...settings,gallery_layout:e.target.value})}><option value="grid">Grid</option><option value="list">List</option></select></Field>
        <Field label="Cover image position"><input name="cover_position" type="range" min={0} max={100} value={settings.cover_position} onChange={(e)=>setSettings({...settings,cover_position:Number(e.target.value)})}/></Field></div>
      <Field label="Primary action"><select name="primary_action" value={settings.primary_action} onChange={(e)=>setSettings({...settings,primary_action:e.target.value})}><option value="default">Category default</option>{actions.map((item)=><option key={item} value={item}>{actionLabels[item]}</option>)}</select></Field>
      <Field label="Primary action label (optional)"><input name="primary_label" value={settings.primary_label} maxLength={50} onChange={(e)=>setSettings({...settings,primary_label:e.target.value})}/></Field>
      <Field label="Secondary action"><select name="secondary_action" value={settings.secondary_action} onChange={(e)=>setSettings({...settings,secondary_action:e.target.value})}><option value="none">None</option>{actions.map((item)=><option key={item} value={item}>{actionLabels[item]}</option>)}</select></Field>
      <fieldset className="field-group"><legend>Profile sections</legend><input type="hidden" name="section_order" value={JSON.stringify(order)}/>
        {order.map((name,index)=><div className="section-order-row" key={name}>
          <Field label={sectionNames[name]}><input name={"label_"+name} value={String(labels[name]||"")} placeholder={name==="work"?data.category?.work_label||"Work":sectionNames[name]} maxLength={24}
            onChange={(e)=>setSettings({...settings,section_labels:{...labels,[name]:e.target.value}})} /></Field>
          <div className="row-actions"><label className="check-field"><input type="checkbox" name={"hide_"+name} checked={settings.hidden_sections.includes(name)} onChange={(e)=>setSettings({...settings,hidden_sections:e.target.checked?[...settings.hidden_sections,name]:settings.hidden_sections.filter((item)=>item!==name)})}/> Hide</label>
            <button type="button" className="icon-button secondary" aria-label={"Move "+name+" up"} disabled={index===0} onClick={()=>move(index,-1)}><ArrowUp size={16}/></button>
            <button type="button" className="icon-button secondary" aria-label={"Move "+name+" down"} disabled={index===order.length-1} onClick={()=>move(index,1)}><ArrowDown size={16}/></button></div>
        </div>)}
      </fieldset>
      <Submit>Save appearance</Submit>
    </ActionForm></section>
    <section className="appearance-preview"><h2>Live preview</h2><ProfileView preview data={{...data,settings}} origin={origin}/></section>
  </div>;
}
