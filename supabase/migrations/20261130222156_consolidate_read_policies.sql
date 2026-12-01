alter policy profiles_published on public.profiles to anon;
alter policy profiles_owned on public.profiles using (
  (owner_id = (select auth.uid()) and deleting_at is null)
  or (published_at is not null and suspended_at is null and deleting_at is null)
);

do $$
declare item record;
begin
  for item in
    select tablename,policyname,qual from pg_catalog.pg_policies
    where schemaname='public' and policyname in (
      'published_read','contact_public','post_public','service_public','product_public',
      'post_media_public','service_media_public','product_media_public'
    )
  loop
    execute format('alter policy %I on public.%I to anon',item.policyname,item.tablename);
    execute format('alter policy owned_read on public.%I using (private.owns_profile(profile_id) or (%s))',item.tablename,item.qual);
  end loop;
end;
$$;
