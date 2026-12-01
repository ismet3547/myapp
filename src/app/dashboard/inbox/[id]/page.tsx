import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Mail, Phone } from "lucide-react";
import { dashboardContext, dataOrThrow, optionalData } from "@/lib/data";
import { bookingActions, uuid } from "@/lib/domain";
import { inboxAction } from "@/lib/inbox-actions";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, PageHeading } from "@/components/ui";
import { inquiryNames } from "@/lib/brand";

export const metadata = { title:"Inquiry details" };
const actionText:Record<string,string>={contacted:"Mark contacted",accept:"Accept request",decline:"Decline request",cancel:"Cancel appointment",complete:"Mark completed",archive:"Archive",restore:"Restore",read:"Mark read",unread:"Mark unread"};
export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if (!uuid.safeParse(id).success) notFound();
  const {profile,db}=await dashboardContext();
  const [result,bookingResult,noteResult]=await Promise.all([
    db.from("inquiries").select("*").eq("id",id).eq("profile_id",profile.id).maybeSingle(),
    db.from("bookings").select("*").eq("inquiry_id",id).eq("profile_id",profile.id).maybeSingle(),
    db.from("inquiry_notes").select("*").eq("inquiry_id",id).eq("profile_id",profile.id).order("created_at"),
  ]);
  const inquiry=optionalData(result), booking=optionalData(bookingResult), notes=dataOrThrow(noteResult);
  if (!inquiry) notFound();
  const [post,service,product] = await Promise.all([
    inquiry.post_id ? db.from("posts").select("id,title").eq("id",inquiry.post_id).eq("profile_id",profile.id).maybeSingle() : {data:null,error:null},
    inquiry.service_id ? db.from("services").select("id,name").eq("id",inquiry.service_id).eq("profile_id",profile.id).maybeSingle() : {data:null,error:null},
    inquiry.product_id ? db.from("products").select("id,name").eq("id",inquiry.product_id).eq("profile_id",profile.id).maybeSingle() : {data:null,error:null},
  ]).then((results)=>results.map((item)=>optionalData(item as {data:{id:string;name?:string;title?:string}|null;error:{message:string}|null})));
  const transitions=inquiry.archived_at?["restore"]:booking ? bookingActions[booking.status]??[] : (
    inquiry.state==="new"||inquiry.state==="contacted"?["contacted","accept","decline","archive"]:inquiry.state==="accepted"?["complete","decline","archive"]:["archive"]);
  const date=(value:string,zone=profile.timezone)=>new Intl.DateTimeFormat("en",{dateStyle:"medium",timeStyle:"short",timeZone:zone}).format(new Date(value));
  return <><Link className="inline-link editor-back" href="/dashboard/inbox"><ArrowLeft size={17}/> Inbox</Link>
    <PageHeading title={inquiry.customer_name}>{inquiryNames[inquiry.kind as keyof typeof inquiryNames]} request received {date(inquiry.created_at)}</PageHeading>
    <div className="dashboard-panels inquiry-panels">
      <section className="panel detail-panel"><header><h2>Request</h2><span className="status-pill">{inquiry.archived_at?"Archived":booking?.status??inquiry.state}</span></header>
        <div className="row-actions"><a className="button secondary" href={"mailto:"+inquiry.customer_email}><Mail size={16}/> Email</a>{inquiry.customer_phone&&<>
          <a className="button secondary" href={"tel:"+inquiry.customer_phone}><Phone size={15}/> Call</a><a className="button secondary" href={"https://wa.me/"+inquiry.customer_phone.replace(/\D/g,"")} target="_blank" rel="noopener noreferrer">WhatsApp <ArrowUpRight size={15}/></a></>}</div>
        <div className="customer-detail"><strong>{inquiry.customer_email}</strong>{inquiry.customer_phone&&<span>{inquiry.customer_phone}</span>}</div>
        {inquiry.message && <p className="message-copy">{inquiry.message}</p>}
        {booking && <div className="booking-card"><h3>{booking.service_name}</h3><p>Preferred {booking.preferred_date}{booking.preferred_time?" at "+booking.preferred_time.slice(0,5):" · flexible time"} ({booking.timezone})</p>
          {booking.confirmed_start && <p><strong>Confirmed {date(booking.confirmed_start,booking.timezone)} ({booking.timezone})</strong></p>}</div>}
        {post&&<Link className="inline-link" href={"/dashboard/content/"+post.id+"/edit"}>{post.title} <ArrowUpRight size={15}/></Link>}
        {service&&<Link className="inline-link" href={"/dashboard/services?edit="+service.id}>{service.name} <ArrowUpRight size={15}/></Link>}
        {product&&<Link className="inline-link" href={"/dashboard/products?edit="+product.id}>{product.name} <ArrowUpRight size={15}/></Link>}
        <ActionForm action={inboxAction} className="inline-action"><input name="id" type="hidden" value={id}/><Submit variant="secondary" name="intent" value={inquiry.read_at?"unread":"read"}>{inquiry.read_at?"Mark unread":"Mark read"}</Submit></ActionForm>
      </section>
      <section className="panel detail-panel"><h2>Manage request</h2>
        {booking&&transitions.includes("accept")&&<ActionForm action={inboxAction}><input type="hidden" name="id" value={id}/>
          <div className="form-grid"><Field label="Confirmed date"><input name="date" type="date" required defaultValue={booking.preferred_date}/></Field>
            <Field label="Confirmed time"><input name="time" type="time" required defaultValue={booking.preferred_time?.slice(0,5)}/></Field></div>
          <p className="small-muted">{booking.duration_minutes} min · {booking.timezone}</p><Submit name="intent" value="accept">Confirm booking</Submit>
        </ActionForm>}
        <div className="row-actions">{transitions.filter((item)=>!(booking&&item==="accept")).map((transition)=><ActionForm key={transition} className="inline-action" action={inboxAction}><input type="hidden" name="id" value={id}/>
          <Submit name="intent" value={transition} variant={transition==="cancel"?"danger":"secondary"} confirm={transition==="cancel"?"Cancel this confirmed appointment?":undefined}>{actionText[transition]}</Submit>
        </ActionForm>)}</div>
      </section>
    </div>
    <section className="panel detail-panel form-panel"><h2>Internal notes</h2>
      {notes.length ? <ul className="notes-list">{notes.map((note)=><li key={note.id}><p>{note.body}</p><small>{date(note.created_at)}</small></li>)}</ul>:<p className="small-muted">Add context to keep track of this conversation.</p>}
      <ActionForm action={inboxAction}><input name="id" type="hidden" value={id}/><Field label="New note"><textarea name="note" required maxLength={2000}/></Field><Submit variant="secondary" name="intent" value="note">Add note</Submit></ActionForm>
    </section>
  </>;
}
