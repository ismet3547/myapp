import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { appOrigin } from "@/lib/server-config";
import { imageSrc } from "@/lib/brand";
import { pageData, pagination, publicProfile } from "@/lib/public-data";
import { ProfileView } from "@/components/profile-view";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ page?: string; tag?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const profile = await publicProfile((await params).username);
  if (!profile) return { title: "Page unavailable", robots: { index: false, follow: false } };
  const title = profile.display_name + (profile.title ? " — " + profile.title : "");
  const description = (profile.bio || [profile.title,profile.city,profile.country].filter(Boolean).join(" · ") || "View the work of " + profile.display_name + ".").slice(0,170);
  const url = appOrigin() + "/" + profile.username;
  const images = profile.cover_media_id ? [imageSrc(profile.cover_media_id,1280)] : undefined;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, images, type: "profile" },
    twitter: { card: "summary_large_image", title, description, images } };
}

export default async function Page({ params, searchParams }: Props) {
  await connection();
  const profile = await publicProfile((await params).username);
  if (!profile) notFound();
  const filters = await searchParams, page = pagination(filters.page), tag = typeof filters.tag === "string" ? filters.tag.slice(0,36) : "";
  const data = await pageData(profile,page,tag);
  const json = { "@context": "https://schema.org", "@type": "ProfilePage", mainEntity: {
    "@type": "Person", name: profile.display_name, jobTitle: profile.title, description: profile.bio,
    url: appOrigin() + "/" + profile.username, sameAs: data.socials.map((item) => item.url),
  }};
  return <main id="main">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replaceAll("<","\\u003c") }} />
    <ProfileView data={data} origin={appOrigin()} page={page} tag={tag} />
  </main>;
}
