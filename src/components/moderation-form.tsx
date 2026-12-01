import { moderate } from "@/lib/admin-actions";
import { ActionForm, Submit } from "./action-form";
import { Field } from "./ui";
const labels = { suspend:"Suspend",restore:"Restore",remove:"Remove content",resolve:"Resolve report",dismiss:"Dismiss report" };
export function ModerationForm({id,type,intents}:{id:string;type:string;intents:(keyof typeof labels)[]}) {
  return <ActionForm action={moderate}>
    <input type="hidden" name="id" value={id}/><input type="hidden" name="type" value={type}/>
    <Field label="Moderation reason"><input name="reason" required maxLength={800}/></Field>
    <div className="row-actions">{intents.map((item)=><Submit name="intent" value={item} key={item} variant={["remove","suspend"].includes(item)?"danger":"secondary"} confirm={item==="remove"?"Remove this content from the public page?":undefined}>{labels[item]}</Submit>)}</div>
  </ActionForm>;
}
