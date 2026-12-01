import Link from "next/link";
import { ArrowLeft, ArrowRight, Pin, Plus } from "lucide-react";
import { dashboardContext, dataOrThrow } from "@/lib/data";
import { managePost } from "@/lib/content-actions";
import { Empty, PageHeading } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { listPageSize } from "@/lib/brand";
import { Picture } from "@/components/picture";
import { pagination } from "@/lib/public-data";

export const metadata = { title: "Content" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; state?: string; view?: string; page?: string; saved?: string }> }) {
  const { profile, db } = await dashboardContext(), filters = await searchParams;
  const q = typeof filters.q === "string" ? filters.q.slice(0,100).trim() : "", page = pagination(filters.page);
  const start = (page-1)*listPageSize;
  let query = db.from("posts").select("*").eq("profile_id",profile.id).order("created_at",{ascending:false}).order("id").range(start,start+listPageSize);
  if (q) query = query.ilike("title", "%" + q.replace(/[\\%_]/g,"\\$&") + "%");
  if (filters.state === "draft") query = query.is("published_at",null);
  if (filters.state === "published") query = query.not("published_at","is",null).is("removed_at",null);
  const all = dataOrThrow(await query), posts = all.slice(0,listPageSize);
  const media = posts.length ? dataOrThrow(await db.from("post_media").select("post_id,media_id,alt").in("post_id",posts.map(({id}) => id)).eq("position",0)) : [];
  const images = new Map(media.map((image) => [image.post_id,image]));
  function nav(next: number) {
    return "/dashboard/content?" + new URLSearchParams({page:String(next),q,state:filters.state||"",view:filters.view||""});
  }
  return <><PageHeading title="Content" action={<Link className="button primary" href="/dashboard/content/new"><Plus size={17} /> Create post</Link>}>Manage your portfolio, updates, and drafts.</PageHeading>
    {filters.saved && <p className="form-success" role="status">{filters.saved==="published"?"Post published.":"Draft saved."}</p>}
    <form className="toolbar"><input className="search-input" aria-label="Search posts" name="q" defaultValue={q} placeholder="Search posts" />
      <select className="search-input" name="state" aria-label="Publication status" defaultValue={filters.state??""}><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option></select>
      <select className="search-input" name="view" aria-label="Content layout" defaultValue={filters.view??"grid"}><option value="grid">Grid</option><option value="list">List</option></select><button className="button secondary">Apply</button>
    </form>
    {!posts.length ? <Empty title={q ? "No matching posts" : "Your work starts here"} action={<Link href="/dashboard/content/new" className="button primary">Create a post</Link>}>{q ? "Try a different search." : "Publish a photo or save your first draft."}</Empty> :
      <div className={"manage-grid " + (filters.view==="list"?"manage-list":"")}>{posts.map((post) => {
        const image = images.get(post.id);
        return <article className="manage-card" key={post.id}>
          <div className="manage-image">{image ? <Picture id={image.media_id} alt={image.alt || post.title} preview /> : <span>{post.kind}</span>}</div>
          <div className="manage-body"><div className="card-status">{post.removed_at ? "Removed by moderation" : post.published_at ? "Published" : "Draft"} {post.pinned && <Pin size={13} />}</div><h2>{post.title}</h2>
            <div className="row-actions">
              {!post.removed_at && <Link className="button secondary" href={"/dashboard/content/"+post.id+"/edit"}>Edit</Link>}
              {post.published_at && !post.removed_at && <><ActionForm className="inline-action" action={managePost}><input type="hidden" name="id" value={post.id}/><Submit variant="small" name="intent" value="pin">{post.pinned ? "Unpin" : "Pin"}</Submit></ActionForm>
                <ActionForm className="inline-action" action={managePost}><input type="hidden" name="id" value={post.id}/><Submit variant="small" name="intent" value="unpublish">Unpublish</Submit></ActionForm></>}
              <ActionForm className="inline-action" action={managePost}><input type="hidden" name="id" value={post.id}/><Submit variant="small" name="intent" value="delete" confirm="Delete this post permanently?">Delete</Submit></ActionForm>
            </div>
          </div>
        </article>;
      })}</div>}
    {(page>1||all.length>listPageSize) && <div className="pagination">{page>1&&<Link className="button secondary" href={nav(page-1)}><ArrowLeft size={15}/> Previous</Link>}{all.length>listPageSize&&<Link className="button secondary" href={nav(page+1)}>Next <ArrowRight size={15}/></Link>}</div>}
  </>;
}
