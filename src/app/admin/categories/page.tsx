import { administrator, dataOrThrow } from "@/lib/data";
import { saveCategory } from "@/lib/admin-actions";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, PageHeading } from "@/components/ui";
import type { Tables } from "@/lib/database.types";

function CategoryForm({category}:{category?:Tables<"categories">}){
  return <ActionForm action={saveCategory}>
    {category&&<input type="hidden" name="id" value={category.id}/>}
    <div className="form-grid"><Field label="Name"><input name="name" defaultValue={category?.name} required maxLength={80}/></Field><Field label="Work label"><input name="work_label" defaultValue={category?.work_label??"Work"} required maxLength={24}/></Field>
      <Field label="Action label"><input name="cta_label" defaultValue={category?.cta_label??"Get in touch"} required maxLength={50}/></Field>
      <Field label="Default action"><select name="default_action" defaultValue={category?.default_action??"contact"}><option value="contact">Contact</option><option value="booking">Booking</option><option value="quote">Quote</option><option value="products">Products</option></select></Field></div>
    <label className="check-field"><input name="is_active" type="checkbox" defaultChecked={category?.is_active??true}/> Available in onboarding</label><Submit variant="secondary">{category?"Save category":"Add category"}</Submit>
  </ActionForm>;
}

export default async function Page(){
  const {admin}=await administrator();
  const categories=dataOrThrow(await admin.from("categories").select("*").order("name"));
  return <><PageHeading title="Categories">Manage the defaults professionals choose when setting up their page.</PageHeading>
    <section className="panel form-panel"><details className="moderation-row"><summary>Add a category</summary><CategoryForm/></details>
      {categories.map((item)=><details className="moderation-row" key={item.id}><summary>{item.name} {item.is_active?"":" · Inactive"}</summary><CategoryForm category={item}/></details>)}</section></>;
}
