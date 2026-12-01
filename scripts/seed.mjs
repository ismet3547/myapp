import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key || !["127.0.0.1","localhost"].includes(new URL(url).hostname)) throw new Error("Seed data is restricted to local Supabase.");
const db = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
function checked({data,error}) { if (error) throw new Error(error.message); return data; }
const username="maya-demo",email="maya@example.test";
const current=checked(await db.from("profiles").select("id").eq("username",username).maybeSingle());
if (current) {
  console.log("Demo already exists at /"+username);
  process.exit(0);
}

const password=process.env.DEMO_PASSWORD || "myapp-local-demo-only";
const owners=checked(await db.auth.admin.listUsers({page:1,perPage:1000}));
const user=owners.users.find((item)=>item.email===email) ?? checked(await db.auth.admin.createUser({email,password,email_confirm:true})).user;
const owner=user.id;
checked(await db.rpc("claim_profile",{p_owner:owner,p_username:username,p_name:"Maya Ellis",p_timezone:"America/Los_Angeles"}));
const {id:profile}=checked(await db.from("profiles").select("id").eq("owner_id",owner).single());
const category=checked(await db.from("categories").select("id").eq("slug","photographer").single());

async function asset(file) {
  const buffer=await readFile("public/demo/"+file+".webp");
  checked(await db.rpc("create_media",{p_owner:owner,p_profile:profile,p_bytes:buffer.length}));
  const row=checked(await db.from("media").select("id,path").eq("profile_id",profile).eq("status","pending").order("created_at",{ascending:false}).limit(1).single());
  let info;
  for(const size of [320,640,1280,1920]){
    const output=await sharp(buffer).resize({width:size,withoutEnlargement:true}).webp({quality:82}).toBuffer({resolveWithObject:true});
    checked(await db.storage.from("myapp-images").upload(row.path+"/"+size+".webp",output.data,{contentType:"image/webp",cacheControl:"0",upsert:true}));
    info=output.info;
  }
  checked(await db.from("media").update({status:"ready",width:info.width,height:info.height,finalized_at:new Date().toISOString(),staging_removed_at:new Date().toISOString()}).eq("id",row.id));
  return row.id;
}

const [cover,avatar] = [await asset("cover"),await asset("portrait")];
checked(await db.rpc("save_profile",{p_owner:owner,p_profile:profile,p_data:{
  title:"Editorial photographer",bio:"Quiet moments, wide-open places, and the people who make them feel like home.\n\nThis is a fictional development demo for MyApp.",
  city:"Portland",country:"United States",category_id:category.id,cover_media_id:cover,avatar_media_id:avatar,
  step:5,publish:true,settings:{theme:"editorial",accent:"#385340"},
}}));
const service=checked(await db.rpc("save_catalog",{p_owner:owner,p_profile:profile,p_id:null,p_kind:"service",p_data:{
  slug:"editorial-session",name:"Editorial session",description:"On-location portraits with an editorial approach.",price_type:"starting",price_minor:17500,
  currency:"USD",duration_minutes:60,delivery:"in_person",availability:"By appointment",publish:true,position:0,images:[],
}}));
const product=checked(await db.rpc("save_catalog",{p_owner:owner,p_profile:profile,p_id:null,p_kind:"product",p_data:{
  slug:"field-notes-print",name:"Field Notes print",description:"A numbered photographic print on matte paper.",price_minor:3500,
  currency:"USD",availability:"made_to_order",publish:true,position:0,images:[{id:cover,alt:"Sand dunes in warm evening light"}],
}}));
for(const [file,slug,title,caption,tag] of [
  ["field","field-notes","Field Notes","An afternoon spent tracing the edges of familiar places.","Personal"],
  ["stone","stone-and-light","Stone and light","A quiet study of shape, shadow, and a single opening.","Editorial"],
  ["desert","a-place-between","A place between","Concrete forms interrupted by miles of sand.","Editorial"],
  ["dunes","morning-study","Morning study","The first soft light on a quiet morning.","Personal"],
]){
  const image=await asset(file);
  checked(await db.rpc("save_post",{p_owner:owner,p_profile:profile,p_id:null,p_data:{
    slug,title,description:caption,tag,kind:"project",location:"",action:"default",pinned:slug==="field-notes",publish:true,
    service_id:service,product_id:slug==="field-notes"?product:null,images:[{id:image,alt:caption}],
  }}));
}
console.log("Development demo is ready at /"+username+" with login "+email+".");
