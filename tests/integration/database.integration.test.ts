import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { testClients } from "../local";

const {admin,anonymous} = testClients();
const users: string[]=[];
const suffix=randomUUID().slice(0,8);
const password="Local-test-"+randomUUID();
const username="field-"+suffix;

async function account(label: string) {
  const email=label+"-"+suffix+"@example.test";
  const user=await admin.auth.admin.createUser({email,password,email_confirm:true});
  if (user.error || !user.data.user) throw new Error("Could not create local test account: "+user.error?.message);
  users.push(user.data.user.id);
  const db=anonymous();
  const signIn=await db.auth.signInWithPassword({email,password});
  if (signIn.error) throw new Error("Local authentication failed: "+signIn.error.message);
  return {db,id:user.data.user.id};
}

let a:Awaited<ReturnType<typeof account>>,b:Awaited<ReturnType<typeof account>>;
let owner:Awaited<ReturnType<typeof account>>,other:Awaited<ReturnType<typeof account>>;
let profile:string, otherProfile:string, image:string, post:string, service:string, booking:string;
const anon=anonymous();

beforeAll(async()=>{
  [a,b]=await Promise.all([account("a"),account("b")]);
},30_000);
afterAll(async()=>{
  for (const id of users) {
    const result=await admin.auth.admin.deleteUser(id);
    if (result.error) throw new Error("Couldn’t clean up a local test user: "+result.error.message);
  }
},30_000);

describe("local migrations and authorization",()=>{
  it("enforces normalized claims under concurrency and creates settings atomically",async()=>{
    const reserved=await admin.rpc("claim_profile",{p_owner:a.id,p_username:"dashboard",p_name:"Reserved",p_timezone:"UTC"});
    expect(reserved.error?.code).toBe("23514");
    const claims=await Promise.all([a,b].map((item)=>admin.rpc("claim_profile",{p_owner:item.id,p_username:username,p_name:"Field Test",p_timezone:"UTC"})));
    expect(claims.filter((item)=>!item.error)).toHaveLength(1);
    expect(claims.find((item)=>item.error)?.error?.code).toBe("23505");
    owner=claims[0].error?b:a;
    other=claims[0].error?a:b;
    const row=await owner.db.from("profiles").select("id").eq("owner_id",owner.id).single();
    expect(row.error).toBeNull();
    profile=row.data!.id;
    const settings=await owner.db.from("profile_settings").select("theme").eq("profile_id",profile).single();
    expect(settings.data?.theme).toBe("minimal");
    const plan=await owner.db.from("entitlements").select("plan").eq("profile_id",profile).single();
    expect(plan.data?.plan).toBe("free");
    const claim=await admin.rpc("claim_profile",{p_owner:other.id,p_username:"second-"+suffix,p_name:"Other Test",p_timezone:"UTC"});
    expect(claim.error).toBeNull();
    otherProfile=(await other.db.from("profiles").select("id").eq("owner_id",other.id).single()).data!.id;
  });

  it("keeps drafts private and rejects owner writes outside their profile",async()=>{
    const hidden=await anon.from("profiles").select("id,username").eq("username",username);
    expect(hidden.error).toBeNull();
    expect(hidden.data).toEqual([]);
    const direct=await other.db.from("profiles").update({display_name:"Different owner"}).eq("id",profile);
    expect(direct.error).not.toBeNull();
    const spoof=await other.db.rpc("save_profile",{p_owner:owner.id,p_profile:profile,p_data:{display_name:"Different owner"}});
    expect(spoof.error).not.toBeNull();
    const wrongOwner=await admin.rpc("save_profile",{p_owner:other.id,p_profile:profile,p_data:{display_name:"Different owner"}});
    expect(wrongOwner.error?.code).toBe("P0002");
    const published=await admin.rpc("save_profile",{p_owner:owner.id,p_profile:profile,p_data:{publish:true}});
    expect(published.error).toBeNull();
    const publicPage=await anon.from("profiles").select("id,username").eq("username",username).single();
    expect(publicPage.data?.id).toBe(profile);
  });

  it("restricts asset and post visibility until publication and enforces same-owner attachments",async()=>{
    const asset=await admin.rpc("create_media",{p_owner:owner.id,p_profile:profile,p_bytes:100});
    expect(asset.error).toBeNull();
    const row=await admin.from("media").select("id,path").eq("profile_id",profile).single();
    image=row.data!.id;
    await admin.from("media").update({status:"ready",width:100,height:100}).eq("id",image).throwOnError();
    const inaccessible=await other.db.from("media").select("id").eq("id",image);
    expect(inaccessible.data).toEqual([]);
    expect((await admin.rpc("media_path",{p_id:image})).data).toBeNull();
    const content={slug:"a-photo",title:"A photo",description:"",kind:"project",tag:"",location:"",action:"default",pinned:false,publish:false,images:[{id:image,alt:"A recent photograph"}]};
    const foreign=await admin.rpc("save_post",{p_owner:other.id,p_profile:otherProfile,p_id:null as unknown as string,p_data:content});
    expect(foreign.error?.code).toBe("P0002");
    const saved=await admin.rpc("save_post",{p_owner:owner.id,p_profile:profile,p_id:null as unknown as string,p_data:content});
    expect(saved.error).toBeNull();
    post=saved.data!;
    expect((await anon.from("posts").select("id").eq("id",post)).data).toEqual([]);
    expect((await other.db.from("posts").select("id").eq("id",post)).data).toEqual([]);
    const published=await admin.rpc("save_post",{p_owner:owner.id,p_profile:profile,p_id:post,p_data:{...content,publish:true}});
    expect(published.error).toBeNull();
    expect((await anon.from("posts").select("id").eq("id",post).single()).data?.id).toBe(post);
    expect((await admin.rpc("media_path",{p_id:image})).data).toBe(row.data!.path);
    const assets=await anon.storage.from("myapp-images").list();
    expect(assets.data??[]).toEqual([]);
  });

  it("enforces the free service cap in the database",async()=>{
    const attempts=await Promise.all(Array.from({length:6},(_,index)=>admin.rpc("save_catalog",{
      p_owner:owner.id,p_profile:profile,p_id:null as unknown as string,p_kind:"service",
      p_data:{name:"Portrait session "+index,description:"A studio portrait session.",slug:"portrait-"+index,currency:"USD",price_type:"fixed",price_minor:9500,
        duration_minutes:60,delivery:"in_person",availability:"",publish:true,position:index,images:[]},
    })));
    expect(attempts.filter(({error})=>!error)).toHaveLength(5);
    expect(attempts.find(({error})=>error)?.error?.message).toMatch(/limit/);
    service=attempts.find(({data})=>data)!.data!;
  });

  it("persists private booking records and deduplicates concurrent retries",async()=>{
    const key=randomUUID();
    const preferred=new Date(Date.now()+172800000).toISOString().slice(0,10);
    const input={kind:"booking",name:"Jamie Test",email:"jamie@example.test",message:"Looking for a portrait.",service_id:service,post_id:post,preferred_date:preferred};
    const make=(submission:string,hash="test-hash")=>admin.rpc("submit_inquiry",{p_profile:profile,p_key:submission,p_hash:hash,p_data:input});
    const [first,second]=await Promise.all([make(key),make(key)]);
    expect(first.error).toBeNull();
    expect(second.error).toBeNull();
    expect(first.data).toBe(second.data);
    booking=first.data!;
    expect((await make(key,"different")).error?.code).toBe("23505");
    expect((await anon.from("inquiries").select("id").eq("id",booking)).error).not.toBeNull();
    expect((await other.db.from("inquiries").select("id").eq("id",booking)).data).toEqual([]);
    expect((await owner.db.from("bookings").select("status").eq("inquiry_id",booking).single()).data?.status).toBe("pending");

    const third=await make(randomUUID());
    expect(third.error).toBeNull();
    const start=new Date(Date.now()+172800000).toISOString();
    const accept=(id:string)=>admin.rpc("inbox_action",{p_owner:owner.id,p_profile:profile,p_id:id,p_action:"accept",p_value:start});
    const results=await Promise.all([accept(booking),accept(third.data!)]);
    expect(results.filter(({error})=>!error)).toHaveLength(1);
    expect(results.find(({error})=>error)?.error?.code).toBe("23P01");
    const persisted=await owner.db.from("bookings").select("status,confirmed_start").eq("profile_id",profile);
    expect(persisted.data?.filter((item)=>item.status==="accepted")).toHaveLength(1);
    expect((await admin.rpc("inbox_action",{p_owner:other.id,p_profile:profile,p_id:booking,p_action:"archive"})).error?.code).toBe("P0002");
  });

  it("records real events, ignores repeat views, and protects moderation endpoints",async()=>{
    const values={p_profile:profile,p_target:profile,p_kind:"profile",p_name:"profile_view",p_source:"example.test",p_session:"session",p_dedupe:"one-"+suffix};
    expect((await admin.rpc("record_event",values)).error).toBeNull();
    expect((await admin.rpc("record_event",values)).error).toBeNull();
    const metrics=await admin.rpc("analytics_summary",{p_owner:owner.id,p_profile:profile,p_days:7});
    expect(metrics.error).toBeNull();
    expect(metrics.data).toMatchObject({profileViews:1,sessions:1,bookings:2,accepted:1});
    expect((await admin.rpc("is_admin",{p_actor:owner.id})).data).toBe(false);
    const denied=await admin.rpc("moderate",{p_actor:owner.id,p_type:"profile",p_id:profile,p_action:"suspend",p_reason:"Test access control"});
    expect(denied.error?.code).toBe("42501");
    await admin.from("profiles").update({suspended_at:new Date().toISOString()}).eq("id",profile).throwOnError();
    expect((await anon.from("profiles").select("id,username").eq("username",username)).data).toEqual([]);
    expect((await anon.from("posts").select("id").eq("id",post)).data).toEqual([]);
    expect((await admin.rpc("media_path",{p_id:image})).data).toBeNull();
  });
});
