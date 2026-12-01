import { PostEditor } from "@/components/post-editor";
export const metadata = { title: "Edit post" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <PostEditor id={(await params).id} />; }
