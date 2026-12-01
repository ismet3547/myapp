create function public.username_available(p_username text) returns boolean
language sql stable set search_path='' as $$
 select p_username ~ '^[a-z0-9_-]{3,30}$'
   and not exists(select 1 from private.reserved_usernames where username=p_username)
   and not exists(select 1 from public.profiles where username=p_username)
$$;

create function public.claim_profile(p_owner uuid,p_username text,p_name text,p_timezone text)
returns public.profiles language plpgsql set search_path='' as $$
declare v_profile public.profiles;
begin
  insert into public.profiles (owner_id,username,display_name,timezone,category_id)
  values (p_owner,p_username,p_name,p_timezone,(select id from public.categories where slug='other'))
  returning * into v_profile;
  insert into public.profile_settings(profile_id) values(v_profile.id);
  insert into public.entitlements(profile_id) values(v_profile.id);
  return v_profile;
end;
$$;

create function private.owner_profile(p_owner uuid, p_profile uuid) returns public.profiles
language plpgsql set search_path='' as $$
declare v_profile public.profiles;
begin
  select * into v_profile from public.profiles
   where id=p_profile and owner_id=p_owner and deleting_at is null for update;
  if not found then raise exception 'Profile unavailable' using errcode='P0002'; end if;
  return v_profile;
end;
$$;

create function public.save_profile(p_owner uuid,p_profile uuid,p_data jsonb)
returns void language plpgsql set search_path='' as $$
declare v_profile public.profiles := private.owner_profile(p_owner,p_profile);
  v_settings jsonb := p_data->'settings';
  v_category public.categories;
begin
  if p_data ? 'category_id' then
    select * into v_category from public.categories where id=(p_data->>'category_id')::uuid and is_active;
    if not found and (p_data->>'category_id')::uuid is distinct from v_profile.category_id then
      raise exception 'Category unavailable' using errcode='P0002';
    end if;
  end if;
  if exists (
    select 1 from unnest(array[(p_data->>'avatar_media_id')::uuid,(p_data->>'cover_media_id')::uuid]) image_id
    where image_id is not null and not exists(select 1 from public.media where id=image_id and profile_id=p_profile and status='ready')
  ) then raise exception 'Image unavailable' using errcode='P0002'; end if;

  update public.profiles set
    display_name=coalesce(p_data->>'display_name',display_name),
    title=coalesce(p_data->>'title',title), bio=coalesce(p_data->>'bio',bio),
    city=coalesce(p_data->>'city',city), country=coalesce(p_data->>'country',country),
    timezone=coalesce(p_data->>'timezone',timezone),
    remote_available=coalesce((p_data->>'remote_available')::boolean,remote_available),
    availability=coalesce(p_data->>'availability',availability),
    category_id=coalesce(v_category.id,category_id),
    avatar_media_id=case when p_data ? 'avatar_media_id' then (p_data->>'avatar_media_id')::uuid else avatar_media_id end,
    cover_media_id=case when p_data ? 'cover_media_id' then (p_data->>'cover_media_id')::uuid else cover_media_id end,
    onboarding_step=greatest(onboarding_step,coalesce((p_data->>'step')::int,2)),
    onboarded_at=case when p_data ? 'publish' then coalesce(onboarded_at,now()) else onboarded_at end,
    published_at=case when (p_data->>'publish')::boolean then coalesce(published_at,now())
                      when p_data ? 'publish' then null else published_at end
  where id=p_profile;
  if v_category.id is not null and v_profile.onboarded_at is null then
    update public.profile_settings set section_order=v_category.default_sections where profile_id=p_profile;
  end if;
  if v_settings is not null then
    update public.profile_settings set
      theme=coalesce(v_settings->>'theme',theme), accent=coalesce(v_settings->>'accent',accent),
      gallery_layout=coalesce(v_settings->>'gallery_layout',gallery_layout),
      section_order=case when v_settings ? 'section_order' then array(select jsonb_array_elements_text(v_settings->'section_order')) else section_order end,
      hidden_sections=case when v_settings ? 'hidden_sections' then array(select jsonb_array_elements_text(v_settings->'hidden_sections')) else hidden_sections end,
      section_labels=coalesce(v_settings->'section_labels',section_labels),
      primary_action=coalesce(v_settings->>'primary_action',primary_action),
      secondary_action=coalesce(v_settings->>'secondary_action',secondary_action),
      primary_label=coalesce(v_settings->>'primary_label',primary_label),
      cover_position=coalesce((v_settings->>'cover_position')::int,cover_position),
      booking_enabled=coalesce((v_settings->>'booking_enabled')::boolean,booking_enabled),
      contact_enabled=coalesce((v_settings->>'contact_enabled')::boolean,contact_enabled),
      quote_enabled=coalesce((v_settings->>'quote_enabled')::boolean,quote_enabled),
      product_inquiries_enabled=coalesce((v_settings->>'product_inquiries_enabled')::boolean,product_inquiries_enabled)
    where profile_id=p_profile;
  end if;
  if p_data ? 'contacts' then
    delete from public.profile_contacts where profile_id=p_profile;
    insert into public.profile_contacts(profile_id,kind,value,enabled)
    select p_profile,data.kind,data.value,data.enabled
    from jsonb_to_recordset(p_data->'contacts') as data(kind text,value text,enabled boolean);
  end if;
  if p_data ? 'socials' then
    delete from public.social_links where profile_id=p_profile;
    insert into public.social_links(profile_id,label,url,position)
    select p_profile,item->>'label',item->>'url',seq-1
    from jsonb_array_elements(p_data->'socials') with ordinality as data(item,seq);
  end if;
end;
$$;

create function private.assert_images(p_profile uuid,p_images jsonb) returns void
language plpgsql set search_path='' as $$
begin
  if jsonb_array_length(p_images) > 10 or exists (
    select 1 from jsonb_array_elements(p_images) as image
    where not exists(select 1 from public.media where profile_id=p_profile and id=(image->>'id')::uuid and status='ready')
  ) then raise exception 'Image unavailable' using errcode='P0002'; end if;
end;
$$;

create function public.save_post(p_owner uuid,p_profile uuid,p_id uuid,p_data jsonb)
returns uuid language plpgsql set search_path='' as $$
declare v_profile public.profiles := private.owner_profile(p_owner,p_profile);
  v_old public.posts;
  v_publish boolean := coalesce((p_data->>'publish')::boolean,false);
  v_images jsonb := coalesce(p_data->'images','[]'::jsonb);
begin
  if p_id is not null then
    select * into v_old from public.posts where id=p_id and profile_id=p_profile and removed_at is null;
    if not found then raise exception 'Post unavailable' using errcode='P0002'; end if;
  end if;
  perform private.assert_images(p_profile,v_images);
  if v_publish and jsonb_array_length(v_images)=0 then raise exception 'Add a photo before publishing' using errcode='23514'; end if;
  if v_publish and v_old.published_at is null and
     (select count(*) from public.posts where profile_id=p_profile and published_at is not null and removed_at is null) >=
     (select l.published_posts from private.plan_limits l join public.entitlements e on e.plan=l.plan where e.profile_id=v_profile.id)
  then raise exception 'Published post limit reached' using errcode='P0001'; end if;
  if p_id is null then
    insert into public.posts(profile_id,slug,title,description,kind,tag,location,service_id,product_id,action,pinned,published_at)
    values(p_profile,p_data->>'slug',p_data->>'title',p_data->>'description',p_data->>'kind',p_data->>'tag',p_data->>'location',
      (p_data->>'service_id')::uuid,(p_data->>'product_id')::uuid,p_data->>'action',(p_data->>'pinned')::boolean,
      case when v_publish then now() end) returning id into p_id;
  else
    update public.posts set title=p_data->>'title',description=p_data->>'description',kind=p_data->>'kind',tag=p_data->>'tag',
      location=p_data->>'location',service_id=(p_data->>'service_id')::uuid,product_id=(p_data->>'product_id')::uuid,
      action=p_data->>'action',pinned=(p_data->>'pinned')::boolean,
      published_at=case when v_publish then coalesce(published_at,now()) end where id=p_id and profile_id=p_profile;
  end if;
  delete from public.post_media where post_id=p_id and profile_id=p_profile;
  insert into public.post_media(profile_id,post_id,media_id,position,alt)
  select p_profile,p_id,(item->>'id')::uuid,seq-1,coalesce(item->>'alt','') from jsonb_array_elements(v_images) with ordinality as data(item,seq);
  if v_publish and v_old.published_at is null then
    insert into public.analytics_events(profile_id,name,post_id,entity_id) values(p_profile,'post_published',p_id,p_id);
  end if;
  return p_id;
end;
$$;

create function public.manage_post(p_owner uuid,p_profile uuid,p_id uuid,p_action text)
returns void language plpgsql set search_path='' as $$
begin
  perform private.owner_profile(p_owner,p_profile);
  if p_action='delete' then
    delete from public.posts where id=p_id and profile_id=p_profile;
  elsif p_action='unpublish' then
    update public.posts set published_at=null where id=p_id and profile_id=p_profile and removed_at is null;
  elsif p_action='pin' then
    update public.posts set pinned=not pinned where id=p_id and profile_id=p_profile and removed_at is null;
  else raise exception 'Invalid action' using errcode='23514';
  end if;
  if not found then raise exception 'Post unavailable' using errcode='P0002'; end if;
end;
$$;

create function public.save_catalog(p_owner uuid,p_profile uuid,p_id uuid,p_kind text,p_data jsonb)
returns uuid language plpgsql set search_path='' as $$
declare v_profile public.profiles := private.owner_profile(p_owner,p_profile);
  v_images jsonb := coalesce(p_data->'images','[]'::jsonb);
  v_limits private.plan_limits;
begin
  perform private.assert_images(p_profile,v_images);
  select l.* into v_limits from private.plan_limits l join public.entitlements e on e.plan=l.plan where e.profile_id=v_profile.id;
  if p_kind='service' then
    if p_id is null then
      if (select count(*) from public.services where profile_id=p_profile and removed_at is null)>=v_limits.services
      then raise exception 'Service limit reached' using errcode='P0001'; end if;
      insert into public.services(profile_id,slug,name,description,price_type,price_minor,currency,duration_minutes,delivery,availability,active,position)
      values(p_profile,p_data->>'slug',p_data->>'name',p_data->>'description',p_data->>'price_type',(p_data->>'price_minor')::int,
        p_data->>'currency',(p_data->>'duration_minutes')::int,p_data->>'delivery',p_data->>'availability',(p_data->>'publish')::boolean,
        (p_data->>'position')::int) returning id into p_id;
    else
      update public.services set name=p_data->>'name',description=p_data->>'description',price_type=p_data->>'price_type',
        price_minor=(p_data->>'price_minor')::int,currency=p_data->>'currency',duration_minutes=(p_data->>'duration_minutes')::int,
        delivery=p_data->>'delivery',availability=p_data->>'availability',active=(p_data->>'publish')::boolean,position=(p_data->>'position')::int
      where id=p_id and profile_id=p_profile and removed_at is null;
      if not found then raise exception 'Service unavailable' using errcode='P0002'; end if;
    end if;
    delete from public.service_media where service_id=p_id and profile_id=p_profile;
    if jsonb_array_length(v_images)>0 then
      insert into public.service_media(profile_id,service_id,media_id,alt)
      values(p_profile,p_id,(v_images->0->>'id')::uuid,coalesce(v_images->0->>'alt',''));
    end if;
  elsif p_kind='product' then
    if p_id is null then
      if (select count(*) from public.products where profile_id=p_profile and removed_at is null)>=v_limits.products
      then raise exception 'Product limit reached' using errcode='P0001'; end if;
      insert into public.products(profile_id,slug,name,description,price_minor,currency,availability,external_url,position,published_at)
      values(p_profile,p_data->>'slug',p_data->>'name',p_data->>'description',(p_data->>'price_minor')::int,p_data->>'currency',
        p_data->>'availability',p_data->>'external_url',(p_data->>'position')::int,case when (p_data->>'publish')::boolean then now() end) returning id into p_id;
    else
      update public.products set name=p_data->>'name',description=p_data->>'description',price_minor=(p_data->>'price_minor')::int,
        currency=p_data->>'currency',availability=p_data->>'availability',external_url=p_data->>'external_url',
        position=(p_data->>'position')::int,published_at=case when (p_data->>'publish')::boolean then coalesce(published_at,now()) end
      where id=p_id and profile_id=p_profile and removed_at is null;
      if not found then raise exception 'Product unavailable' using errcode='P0002'; end if;
    end if;
    delete from public.product_media where product_id=p_id and profile_id=p_profile;
    insert into public.product_media(profile_id,product_id,media_id,position,alt)
    select p_profile,p_id,(item->>'id')::uuid,seq-1,coalesce(item->>'alt','') from jsonb_array_elements(v_images) with ordinality as data(item,seq);
  else raise exception 'Invalid listing type' using errcode='23514';
  end if;
  return p_id;
end;
$$;

create function public.delete_catalog(p_owner uuid,p_profile uuid,p_id uuid,p_kind text)
returns void language plpgsql set search_path='' as $$
begin
  perform private.owner_profile(p_owner,p_profile);
  if p_kind='service' then delete from public.services where id=p_id and profile_id=p_profile;
  elsif p_kind='product' then delete from public.products where id=p_id and profile_id=p_profile;
  else raise exception 'Invalid listing type' using errcode='23514';
  end if;
  if not found then raise exception 'Listing unavailable' using errcode='P0002'; end if;
end;
$$;

create function public.media_path(p_id uuid) returns text
language sql stable set search_path='' as $$
  select m.path from public.media m join public.profiles p on p.id=m.profile_id
  where m.id=p_id and m.status='ready' and private.profile_public(p.id)
  and (
    m.id in (p.avatar_media_id,p.cover_media_id)
    or exists(select 1 from public.post_media a join public.posts b on b.id=a.post_id where a.media_id=m.id and b.published_at is not null and b.removed_at is null)
    or exists(select 1 from public.service_media a join public.services b on b.id=a.service_id where a.media_id=m.id and b.active and b.removed_at is null)
    or exists(select 1 from public.product_media a join public.products b on b.id=a.product_id where a.media_id=m.id and b.published_at is not null and b.removed_at is null)
  )
$$;

create function public.take_rate(p_window text,p_limit int,p_seconds int) returns boolean
language sql set search_path='' as $$
  insert into private.rate_limits(window_key,hits,expires_at)
  values(p_window,1,now()+make_interval(secs=>p_seconds))
  on conflict(window_key) do update set hits=least(private.rate_limits.hits+1,p_limit+1)
  returning hits <= p_limit
$$;

create function private.target_public(p_profile uuid,p_kind text,p_id uuid) returns boolean
language sql stable set search_path='' as $$
  select private.profile_public(p_profile) and case p_kind
    when 'profile' then p_id=p_profile
    when 'post' then exists(select 1 from public.posts where id=p_id and profile_id=p_profile and published_at is not null and removed_at is null)
    when 'service' then exists(select 1 from public.services where id=p_id and profile_id=p_profile and active and removed_at is null)
    when 'product' then exists(select 1 from public.products where id=p_id and profile_id=p_profile and published_at is not null and removed_at is null)
    else false end
$$;

create function public.submit_inquiry(p_profile uuid,p_key uuid,p_hash text,p_data jsonb)
returns uuid language plpgsql set search_path='' as $$
declare v_profile public.profiles;
  v_existing public.inquiries;
  v_settings public.profile_settings;
  v_service public.services;
  v_kind text := p_data->>'kind';
  v_post uuid := (p_data->>'post_id')::uuid;
  v_product uuid := (p_data->>'product_id')::uuid;
  v_service_id uuid := (p_data->>'service_id')::uuid;
  v_id uuid;
  v_event text;
begin
  select * into v_profile from public.profiles where id=p_profile for update;
  select * into v_existing from public.inquiries where profile_id=p_profile and idempotency_key=p_key;
  if found then
    if v_existing.payload_hash<>p_hash then raise exception 'This submission key has already been used' using errcode='23505'; end if;
    return v_existing.id;
  end if;
  if not private.profile_public(p_profile) then raise exception 'Page unavailable' using errcode='P0002'; end if;
  select * into v_settings from public.profile_settings where profile_id=p_profile;
  if not coalesce(case v_kind when 'booking' then v_settings.booking_enabled when 'product' then v_settings.product_inquiries_enabled
       when 'quote' then v_settings.quote_enabled when 'contact' then v_settings.contact_enabled end,false)
  then raise exception 'This inquiry is unavailable' using errcode='P0002'; end if;
  if v_post is not null and not private.target_public(p_profile,'post',v_post) then raise exception 'Post unavailable' using errcode='P0002'; end if;
  if v_service_id is not null and not private.target_public(p_profile,'service',v_service_id) then raise exception 'Service unavailable' using errcode='P0002'; end if;
  if v_product is not null and not private.target_public(p_profile,'product',v_product) then raise exception 'Product unavailable' using errcode='P0002'; end if;
  if v_kind='booking' then
    select * into v_service from public.services where id=v_service_id and profile_id=p_profile and active and removed_at is null;
    if not found then raise exception 'Choose an active service' using errcode='P0002'; end if;
    if (p_data->>'preferred_date')::date < (now() at time zone v_profile.timezone)::date then
      raise exception 'Choose a current or future date' using errcode='23514';
    end if;
  elsif v_kind='product' and v_product is null then raise exception 'Choose a product' using errcode='23514';
  end if;
  insert into public.inquiries(profile_id,kind,state,customer_name,customer_email,customer_phone,message,post_id,service_id,product_id,idempotency_key,payload_hash)
  values(p_profile,v_kind,case when v_kind<>'booking' then 'new' end,p_data->>'name',p_data->>'email',p_data->>'phone',
    p_data->>'message',v_post,v_service_id,v_product,p_key,p_hash) returning id into v_id;
  if v_kind='booking' then
    insert into public.bookings(profile_id,inquiry_id,service_name,timezone,duration_minutes,preferred_date,preferred_time)
    values(p_profile,v_id,v_service.name,v_profile.timezone,coalesce(v_service.duration_minutes,60),(p_data->>'preferred_date')::date,(p_data->>'preferred_time')::time);
    insert into private.jobs(key,kind,profile_id,inquiry_id) values('booking_received/'||v_id,'booking_received',p_profile,v_id);
  end if;
  insert into private.jobs(key,kind,profile_id,inquiry_id) values('new_inquiry/'||v_id,'new_inquiry',p_profile,v_id);
  v_event := case v_kind when 'booking' then 'booking_submitted' when 'product' then 'product_inquiry' when 'quote' then 'quote_requested' end;
  if v_event is not null then
    insert into public.analytics_events(profile_id,name,post_id,entity_id) values(p_profile,v_event,v_post,coalesce(v_service_id,v_product));
  end if;
  return v_id;
end;
$$;

create function public.inbox_action(p_owner uuid,p_profile uuid,p_id uuid,p_action text,p_value text default null)
returns void language plpgsql set search_path='' as $$
declare v_inquiry public.inquiries;
  v_booking public.bookings;
  v_start timestamptz;
  v_next text;
  v_job text;
begin
  if not exists(select 1 from public.profiles where id=p_profile and owner_id=p_owner and deleting_at is null) then
    raise exception 'Inquiry unavailable' using errcode='P0002';
  end if;
  select * into v_inquiry from public.inquiries where id=p_id and profile_id=p_profile for update;
  if not found then raise exception 'Inquiry unavailable' using errcode='P0002'; end if;
  if v_inquiry.kind='booking' then select * into v_booking from public.bookings where inquiry_id=p_id for update; end if;

  if p_action='read' then
    update public.inquiries set read_at=coalesce(read_at,now()) where id=p_id and read_at is null;
  elsif p_action='unread' then
    update public.inquiries set read_at=null where id=p_id;
  elsif p_action='note' then
    insert into public.inquiry_notes(profile_id,inquiry_id,body) values(p_profile,p_id,p_value);
  elsif p_action='archive' and (v_inquiry.kind<>'booking' or v_booking.status in ('declined','cancelled','completed')) then
    update public.inquiries set archived_at=coalesce(archived_at,now()) where id=p_id;
  elsif p_action='restore' and v_inquiry.archived_at is not null then
    update public.inquiries set archived_at=null where id=p_id;
  elsif v_inquiry.archived_at is not null then raise exception 'Restore this inquiry first' using errcode='23514';
  elsif v_inquiry.kind='booking' then
    if p_action='contacted' and v_booking.status='pending' then
      update public.inquiries set contacted_at=coalesce(contacted_at,now()) where id=p_id;
      return;
    elsif p_action='accept' and v_booking.status='pending' then
      v_start := p_value::timestamptz;
      if v_start is null or v_start<now() then raise exception 'Choose a future appointment' using errcode='23514'; end if;
      update public.bookings set status='accepted',confirmed_start=v_start,confirmed_end=v_start+make_interval(mins=>duration_minutes)
      where id=v_booking.id;
      insert into public.analytics_events(profile_id,name,post_id,entity_id) values(p_profile,'booking_accepted',v_inquiry.post_id,v_inquiry.service_id);
      v_job := 'booking_accepted';
    elsif p_action='decline' and v_booking.status='pending' then
      update public.bookings set status='declined' where id=v_booking.id;
      v_job := 'booking_declined';
    elsif p_action='cancel' and v_booking.status='accepted' then
      update public.bookings set status='cancelled' where id=v_booking.id;
      v_job := 'booking_cancelled';
    elsif p_action='complete' and v_booking.status='accepted' then
      update public.bookings set status='completed' where id=v_booking.id;
    else raise exception 'This change is unavailable' using errcode='23514';
    end if;
    if v_job is not null then insert into private.jobs(key,kind,profile_id,inquiry_id) values(v_job||'/'||p_id,v_job,p_profile,p_id); end if;
  else
    v_next := case p_action when 'contacted' then 'contacted' when 'accept' then 'accepted' when 'decline' then 'declined' when 'complete' then 'completed' end;
    if not coalesce((v_inquiry.state in ('new','contacted') and v_next in ('contacted','accepted','declined'))
      or (v_inquiry.state='accepted' and v_next in ('completed','declined')),false) then
      raise exception 'This change is unavailable' using errcode='23514';
    end if;
    update public.inquiries set state=v_next where id=p_id;
  end if;
end;
$$;

create view public.inbox_items with (security_invoker=true) as
select i.id,i.profile_id,i.kind,i.customer_name,i.customer_email,i.message,i.read_at,i.created_at,i.archived_at,
 case when i.archived_at is not null then 'archived' when b.status='pending' and i.contacted_at is not null then 'contacted'
      when b.status='pending' then 'new' when b.status='cancelled' then 'declined' else coalesce(b.status,i.state) end as inbox_state,
 b.status as booking_status
from public.inquiries i left join public.bookings b on b.inquiry_id=i.id;
revoke all on public.inbox_items from public,anon,authenticated;
grant select on public.inbox_items to authenticated,service_role;

create function public.record_event(p_profile uuid,p_target uuid,p_kind text,p_name text,p_session text,p_source text,p_dedupe text)
returns void language plpgsql set search_path='' as $$
begin
  if p_name not in ('profile_view','post_view','service_view','product_view','contact_click','social_click','external_shop_click','profile_shared')
     or not private.target_public(p_profile,p_kind,p_target) then return; end if;
  insert into public.analytics_events(profile_id,name,entity_id,post_id,session_hash,source_host,dedupe_key)
  values(p_profile,p_name,p_target,case when p_kind='post' then p_target end,p_session,p_source,p_dedupe)
  on conflict(dedupe_key) do nothing;
end;
$$;

create function public.analytics_summary(p_owner uuid,p_profile uuid,p_days int)
returns jsonb language plpgsql stable set search_path='' as $$
declare v_timezone text;
  v_today date;
  v_first date;
begin
  select timezone into v_timezone from public.profiles where id=p_profile and owner_id=p_owner and deleting_at is null;
  if not found then raise exception 'Profile unavailable' using errcode='P0002'; end if;
  v_today := (now() at time zone v_timezone)::date;
  v_first := v_today - least(greatest(p_days,1),30)+1;
  return (
    with events as (
      select *, (created_at at time zone v_timezone)::date as day from public.analytics_events
      where profile_id=p_profile and created_at>=(v_first::timestamp at time zone v_timezone)
    ), days as (
      select d::date as date,(select count(*) from events where day=d::date and name='profile_view') as views
      from generate_series(v_first::timestamp,v_today::timestamp,'1 day') as d
    ), posts as (
      select p.id,p.title,p.slug,count(*) as views from events e join public.posts p on p.id=e.post_id
      where e.name='post_view' group by p.id order by views desc,p.id limit 8
    ), sources as (
      select coalesce(source_host,'Direct') as source,count(*) as views from events where name='profile_view'
      group by source_host order by views desc limit 8
    )
    select jsonb_build_object(
      'profileViews',(select count(*) from events where name='profile_view'),
      'sessions',(select count(distinct session_hash) from events where name='profile_view'),
      'contactClicks',(select count(*) from events where name='contact_click'),
      'inquiries',(select count(*) from public.inquiries where profile_id=p_profile and created_at>=(v_first::timestamp at time zone v_timezone)),
      'bookings',(select count(*) from events where name='booking_submitted'),
      'accepted',(select count(*) from events where name='booking_accepted'),
      'products',(select count(*) from events where name='product_inquiry'),
      'days',(select coalesce(jsonb_agg(days order by date),'[]') from days),
      'posts',(select coalesce(jsonb_agg(posts order by views desc),'[]') from posts),
      'sources',(select coalesce(jsonb_agg(sources order by views desc),'[]') from sources)
    )
  );
end;
$$;

create function public.create_media(p_owner uuid,p_profile uuid,p_bytes int)
returns public.media language plpgsql set search_path='' as $$
declare v_id uuid := gen_random_uuid();
  v_media public.media;
begin
  perform private.owner_profile(p_owner,p_profile);
  if (select count(*) from public.media where profile_id=p_profile and created_at>now()-interval '1 hour') >= 50 then
    raise exception 'Image upload limit reached. Try again later.' using errcode='P0001';
  end if;
  insert into public.media(id,profile_id,path,bytes)
  values(v_id,p_profile,p_owner::text||'/'||v_id::text,p_bytes) returning * into v_media;
  return v_media;
end;
$$;

create function public.queue_welcome(p_owner uuid) returns void
language sql set search_path='' as $$
  insert into private.jobs(key,kind,payload)
  values('welcome/'||p_owner,'welcome',jsonb_build_object('owner_id',p_owner))
  on conflict(key) do nothing
$$;
create function public.claim_jobs(p_count int)
returns setof private.jobs language sql set search_path='' as $$
  update private.jobs set status='processing',attempts=attempts+1,available_at=now()+interval '4 minutes'
  where id in (
    select id from private.jobs where status in ('pending','processing') and available_at<=now()
    order by available_at,created_at limit least(p_count,20) for update skip locked
  ) returning *
$$;
create function public.finish_job(p_id uuid,p_attempt int,p_ok boolean,p_error text)
returns void language sql set search_path='' as $$
  update private.jobs set
    status=case when p_ok then 'sent' when kind='delete_account' then 'pending'
      when attempts>=8 or created_at<now()-interval '20 hours' then 'failed' else 'pending' end,
    available_at=now()+make_interval(mins=>least(60,power(2,least(attempts,6))::int)),
    last_error=left(p_error,120)
  where id=p_id and status='processing' and attempts=p_attempt
$$;
create function public.begin_deletion(p_owner uuid,p_profile uuid)
returns void language plpgsql set search_path='' as $$
begin
  update public.profiles set deleting_at=coalesce(deleting_at,now()),published_at=null
  where id=p_profile and owner_id=p_owner;
  if not found then raise exception 'Profile unavailable' using errcode='P0002'; end if;
  insert into private.jobs(key,kind,profile_id,payload)
  values('delete_account/'||p_owner,'delete_account',p_profile,jsonb_build_object('owner_id',p_owner))
  on conflict(key) do nothing;
end;
$$;
create function public.maintenance_media(p_count int)
returns table(id uuid,path text,staging_removed_at timestamptz,remove_asset boolean)
language plpgsql set search_path='' as $$
begin
  delete from private.rate_limits where expires_at<now();
  delete from public.analytics_events where created_at<now()-interval '90 days';
  delete from private.jobs where status='sent' and created_at<now()-interval '30 days';
  return query select m.id,m.path,m.staging_removed_at,(m.status='rejected')
  from public.media m
  where m.created_at<now()-interval '3 hours' and (m.status='rejected' or (m.status='ready' and m.staging_removed_at is null))
  order by m.created_at limit least(p_count,50);
end;
$$;
create function public.retire_media(p_count int)
returns void language plpgsql set search_path='' as $$
declare item record;
begin
  update public.media set status='rejected' where status in ('pending','processing') and created_at<now()-interval '3 hours';
  for item in select m.id,m.profile_id from public.media m
      where m.status='ready' and m.created_at<now()-interval '7 days' order by m.created_at limit least(p_count,100)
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

create function public.is_admin(p_actor uuid)
returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from private.admin_memberships where user_id=p_actor)
$$;

create function public.list_accounts(p_actor uuid,p_search text,p_offset int)
returns table(id uuid,email text,created_at timestamptz,username text) language plpgsql stable set search_path='' as $$
begin
  if not public.is_admin(p_actor) then raise exception 'Forbidden' using errcode='42501'; end if;
  return query select u.id,u.email::text,u.created_at,p.username from auth.users u
  left join public.profiles p on p.owner_id=u.id
  where p_search='' or strpos(lower(coalesce(u.email,'')),lower(p_search))>0 or strpos(coalesce(p.username,''),lower(p_search))>0
  order by u.created_at desc,u.id offset greatest(p_offset,0) limit 26;
end;
$$;

create function public.add_report(p_profile uuid,p_type text,p_target uuid,p_reason text,p_detail text)
returns uuid language plpgsql set search_path='' as $$
declare v_id uuid;
begin
  if not private.target_public(p_profile,p_type,p_target) then raise exception 'Content unavailable' using errcode='P0002'; end if;
  insert into public.reports(profile_id,target_type,target_id,reason,detail)
  values(p_profile,p_type,p_target,p_reason,p_detail) returning id into v_id;
  return v_id;
end;
$$;

create function public.moderate(p_actor uuid,p_type text,p_id uuid,p_action text,p_reason text)
returns void language plpgsql set search_path='' as $$
begin
  if not public.is_admin(p_actor) then raise exception 'Forbidden' using errcode='42501'; end if;
  if length(trim(p_reason)) not between 1 and 800 then raise exception 'Enter a moderation reason' using errcode='23514'; end if;
  if p_type='profile' and p_action in ('suspend','restore') then
    update public.profiles set suspended_at=case when p_action='suspend' then coalesce(suspended_at,now()) end where id=p_id;
  elsif p_type='post' and p_action='remove' then
    update public.posts set removed_at=coalesce(removed_at,now()) where id=p_id;
  elsif p_type='service' and p_action='remove' then
    update public.services set removed_at=coalesce(removed_at,now()) where id=p_id;
  elsif p_type='product' and p_action='remove' then
    update public.products set removed_at=coalesce(removed_at,now()) where id=p_id;
  elsif p_type='report' and p_action in ('resolve','dismiss') then
    update public.reports set status=case when p_action='resolve' then 'resolved' else 'dismissed' end where id=p_id and status='open';
  else raise exception 'Invalid action' using errcode='23514';
  end if;
  if not found then raise exception 'Target unavailable' using errcode='P0002'; end if;
  insert into public.moderation_actions(administrator_id,target_type,target_id,action,reason)
  values(p_actor,p_type,p_id,p_action,p_reason);
end;
$$;

create function public.save_category(p_actor uuid,p_id uuid,p_data jsonb)
returns void language plpgsql set search_path='' as $$
begin
  if not public.is_admin(p_actor) then raise exception 'Forbidden' using errcode='42501'; end if;
  if p_id is null then
    insert into public.categories(slug,name,work_label,cta_label,default_action,is_active)
    values(p_data->>'slug',p_data->>'name',p_data->>'work_label',p_data->>'cta_label',p_data->>'default_action',(p_data->>'is_active')::boolean);
  else
    update public.categories set name=p_data->>'name',work_label=p_data->>'work_label',cta_label=p_data->>'cta_label',
      default_action=p_data->>'default_action',is_active=(p_data->>'is_active')::boolean where id=p_id;
    if not found then raise exception 'Category unavailable' using errcode='P0002'; end if;
  end if;
end;
$$;

alter table public.post_media drop constraint post_media_profile_id_media_id_fkey,
  add foreign key(profile_id,media_id) references public.media(profile_id,id) deferrable initially deferred;
alter table public.product_media drop constraint product_media_profile_id_media_id_fkey,
  add foreign key(profile_id,media_id) references public.media(profile_id,id) deferrable initially deferred;
alter table public.service_media drop constraint service_media_profile_id_media_id_fkey,
  add foreign key(profile_id,media_id) references public.media(profile_id,id) deferrable initially deferred;

grant execute on all functions in schema public to service_role;
