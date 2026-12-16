-- Add optional key metadata to event snapshots; preserve original content and RLS.
create or replace function public.save_event(p_event jsonb,p_song_ids uuid[]) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 previous_songs jsonb;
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
 select songs into previous_songs from public.events where id=(p_event->>'id')::uuid for update;
 foreach source_id in array p_song_ids loop
  copied := null;
  select value into copied from jsonb_array_elements(coalesce(previous_songs,'[]'::jsonb)) where value->>'id'=source_id::text;
  if copied is null then
   select jsonb_build_object('id',id,'title',title,'artist',artist,'kind',kind,'content',content) into copied
   from public.songs where id=source_id and status='published';
  end if;
  if copied is null then raise exception 'Song must be published'; end if;
  if keys ? source_id::text then
   item_keys := keys->source_id::text;
   if copied->>'kind'<>'chords' or jsonb_typeof(item_keys)<>'object' then raise exception 'Keys are only available for chord songs'; end if;
   source_key := item_keys->>'sourceKey';
   event_key := item_keys->>'eventKey';
   if (source_key is not null and source_key !~ '^[A-G](#|b)?m?$') or (event_key is not null and event_key !~ '^[A-G](#|b)?m?$') then raise exception 'Invalid musical key'; end if;
   if event_key is not null and source_key is null then raise exception 'Original key required'; end if;
   if source_key is not null and event_key is not null and (right(source_key,1)='m')<>(right(event_key,1)='m') then raise exception 'Key mode must be preserved'; end if;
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
