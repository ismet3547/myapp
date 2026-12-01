grant execute on function private.profile_public(uuid), private.owns_profile(uuid) to service_role;

create or replace function public.begin_deletion(p_owner uuid,p_profile uuid)
returns void language plpgsql set search_path='' as $$
declare v_upload_end timestamptz;
begin
  update public.profiles set deleting_at=coalesce(deleting_at,now()),published_at=null
  where id=p_profile and owner_id=p_owner;
  if not found then raise exception 'Profile unavailable' using errcode='P0002'; end if;
  select coalesce(max(created_at)+interval '3 hours',now()) into v_upload_end
  from public.media where profile_id=p_profile;
  insert into private.jobs(key,kind,profile_id,payload,available_at)
  values('delete_account/'||p_owner,'delete_account',p_profile,jsonb_build_object('owner_id',p_owner),greatest(now(),v_upload_end))
  on conflict(key) do nothing;
end;
$$;

create or replace function public.retire_media(p_count int)
returns void language plpgsql set search_path='' as $$
declare item record;
begin
  update public.media set status='rejected' where status in ('pending','processing') and created_at<now()-interval '3 hours';
  for item in
    select m.id,m.profile_id from public.media m
    where m.status='ready' and m.created_at<now()-interval '7 days'
      and not exists(select 1 from public.profiles p where p.id=m.profile_id and m.id in (p.avatar_media_id,p.cover_media_id))
      and not exists(select 1 from public.post_media where media_id=m.id)
      and not exists(select 1 from public.product_media where media_id=m.id)
      and not exists(select 1 from public.service_media where media_id=m.id)
    order by m.created_at limit least(p_count,100)
  loop
    perform 1 from public.profiles where id=item.profile_id for update;
    update public.media m set status='rejected' where m.id=item.id
     and not exists(select 1 from public.profiles p where p.id=m.profile_id and m.id in (p.avatar_media_id,p.cover_media_id))
     and not exists(select 1 from public.post_media where media_id=m.id)
     and not exists(select 1 from public.product_media where media_id=m.id)
     and not exists(select 1 from public.service_media where media_id=m.id);
  end loop;
end;
$$;

create or replace function public.maintenance_media(p_count int)
returns table(id uuid,path text,staging_removed_at timestamptz,remove_asset boolean)
language plpgsql set search_path='' as $$
begin
  delete from private.rate_limits where expires_at<now();
  delete from public.analytics_events where created_at<now()-interval '90 days';
  delete from private.jobs where kind<>'welcome' and status='sent' and created_at<now()-interval '30 days';
  delete from private.jobs j where kind='welcome' and not exists(select 1 from auth.users u where u.id=(j.payload->>'owner_id')::uuid);
  return query select m.id,m.path,m.staging_removed_at,(m.status='rejected')
  from public.media m
  where m.created_at<now()-interval '3 hours' and (m.status='rejected' or (m.status='ready' and m.staging_removed_at is null))
  order by m.created_at limit least(p_count,50);
end;
$$;
