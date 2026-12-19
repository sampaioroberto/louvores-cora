-- Published archive revisions automatically update the selected event copies.
create or replace function public.current_event_song(p_source jsonb, p_previous jsonb)
returns jsonb language plpgsql immutable security invoker set search_path='' as $$
declare
 result jsonb;
 source_key text;
 event_key text;
 candidate text;
 matched text[];
begin
 result := jsonb_build_object('id',p_source->>'id','title',p_source->>'title',
  'artist',coalesce(p_source->>'artist',''),'kind',p_source->>'kind','content',p_source->>'content');
 if p_source->>'kind'<>'chords' then return result; end if;
 -- A title-only update retains an event's explicit correction of the source key.
 if p_source->>'content'=p_previous->>'content' then source_key:=p_previous->>'sourceKey'; end if;
 if source_key is null then
  foreach candidate in array array[p_source->>'content',p_previous->>'content'] loop
   matched:=regexp_match(candidate,'(?n)^\s*(?:Tom:\s*([A-G](?:#|b|♯|♭)?m?)|\{key:\s*([A-G](?:#|b|♯|♭)?m?)\s*\})\s*$','i');
   if matched is not null then
    source_key:=coalesce(matched[1],matched[2]);
    source_key:=upper(left(source_key,1))||replace(replace(lower(substr(source_key,2)),'♯','#'),'♭','b');
    exit;
   end if;
   source_key:=p_previous->>'sourceKey';
   if source_key is not null then exit; end if;
  end loop;
  source_key:=coalesce(source_key,p_previous->>'sourceKey');
 end if;
 if source_key !~ '^[A-G](#|b)?m?$' then source_key:=null; end if;
 event_key:=p_previous->>'eventKey';
 if source_key is not null and event_key ~ '^[A-G](#|b)?m?$' then
  -- Keep the chosen target pitch when a revised arrangement changes mode.
  event_key:=regexp_replace(event_key,'m$','')||case when right(source_key,1)='m' then 'm' else '' end;
 else event_key:=null;
 end if;
 return result||jsonb_strip_nulls(jsonb_build_object('sourceKey',source_key,'eventKey',event_key));
end; $$;
revoke all on function public.current_event_song(jsonb,jsonb) from public,anon;
grant execute on function public.current_event_song(jsonb,jsonb) to authenticated;

create or replace function public.sync_song_events() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.status<>'published' then return new; end if;
 update public.events e set songs=(
  select jsonb_agg(case when item->>'id'=new.id::text
   then public.current_event_song(to_jsonb(new),item) else item end order by ord)
  from jsonb_array_elements(e.songs) with ordinality as entries(item,ord)
 ),updated_at=now()
 where exists(select 1 from jsonb_array_elements(e.songs) item
  where item->>'id'=new.id::text and item<>public.current_event_song(to_jsonb(new),item));
 return new;
end; $$;
revoke all on function public.sync_song_events() from public,anon,authenticated;
drop trigger if exists songs_sync_events on public.songs;
create trigger songs_sync_events after insert or update on public.songs
 for each row execute function public.sync_song_events();

-- Bring existing published and draft events up to date without changing order.
with refreshed as (
 select e.id,coalesce(jsonb_agg(case when s.id is not null
  then public.current_event_song(to_jsonb(s),item) else item end order by ord),'[]'::jsonb) as songs
 from public.events e cross join lateral jsonb_array_elements(e.songs) with ordinality as entries(item,ord)
 left join public.songs s on s.id::text=item->>'id' and s.status='published'
 group by e.id
)
update public.events e set songs=r.songs,updated_at=now()
from refreshed r where e.id=r.id and e.songs<>r.songs;

-- Saving an event also prefers the latest public archive revision.
create or replace function public.save_event(p_event jsonb,p_song_ids uuid[]) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 previous_songs jsonb;
 latest_copy jsonb;
 copies jsonb := '[]'::jsonb;
 copied jsonb;
 source_id uuid;
 saved public.events;
 keys jsonb := coalesce(nullif(p_event->'songKeys','null'::jsonb),'{}'::jsonb);
 item_keys jsonb;
 source_key text;
 event_key text;
 key_id text;
begin
 if not public.is_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_song_ids is null then raise exception 'Song IDs required'; end if;
 if cardinality(p_song_ids)<>(select count(distinct value) from unnest(p_song_ids) value) then raise exception 'Duplicate song IDs'; end if;
 if jsonb_typeof(keys)<>'object' then raise exception 'Invalid song keys'; end if;
 for key_id in select jsonb_object_keys(keys) loop
  if not (key_id=any(p_song_ids::text[])) then raise exception 'Keys require a selected song'; end if;
 end loop;
 -- Lock archive rows before the event, consistently with archive update triggers.
 -- An event cannot commit an older copy while its source is being revised.
 perform 1 from public.songs where id=any(p_song_ids) order by id for update;
 select songs into previous_songs from public.events where id=(p_event->>'id')::uuid for update;
 foreach source_id in array p_song_ids loop
  copied := null;
  select value into copied from jsonb_array_elements(coalesce(previous_songs,'[]'::jsonb)) where value->>'id'=source_id::text;
  latest_copy:=null;
  select to_jsonb(s) into latest_copy from public.songs s where s.id=source_id and s.status='published';
  if latest_copy is not null then copied:=public.current_event_song(latest_copy,copied); end if;
  if copied is null then raise exception 'Song must be published'; end if;
  if keys ? source_id::text then
   item_keys := keys->source_id::text;
   if copied->>'kind'<>'chords' or jsonb_typeof(item_keys)<>'object' then raise exception 'Keys are only available for chord songs'; end if;
   source_key := item_keys->>'sourceKey';
   event_key := item_keys->>'eventKey';
   if (source_key is not null and source_key !~ '^[A-G](#|b)?m?$') or (event_key is not null and event_key !~ '^[A-G](#|b)?m?$') then raise exception 'Invalid musical key'; end if;
   if event_key is not null and source_key is null then raise exception 'Original key required'; end if;
   if source_key is not null and event_key is not null and (right(source_key,1)='m')<>(right(event_key,1)='m') then raise exception 'Key mode must be preserved'; end if;
   if item_keys ? 'content' and jsonb_typeof(item_keys->'content')<>'string' then raise exception 'Invalid source content'; end if;
   -- An old editor must not overwrite the original key of a newer revision.
   -- Legacy clients without a content version can choose the target, but cannot
   -- override a known original key. Current clients may explicitly correct it.
   if (not(item_keys ? 'content') or item_keys->>'content' is distinct from copied->>'content') and copied->>'sourceKey' is not null then
    source_key:=copied->>'sourceKey';
    if event_key is not null then event_key:=regexp_replace(event_key,'m$','')||case when right(source_key,1)='m' then 'm' else '' end; end if;
   end if;
   copied := (copied-'sourceKey'-'eventKey') || jsonb_strip_nulls(jsonb_build_object('sourceKey',source_key,'eventKey',event_key));
  end if;
  copies := copies || jsonb_build_array(copied);
 end loop;
 insert into public.events(id,title,event_date,status,songs)
 values((p_event->>'id')::uuid,btrim(p_event->>'title'),(p_event->>'date')::date,p_event->>'status',copies)
 on conflict(id) do update set title=excluded.title,event_date=excluded.event_date,status=excluded.status,songs=excluded.songs,updated_at=now()
 returning * into saved;
 return to_jsonb(saved);
end; $$;
