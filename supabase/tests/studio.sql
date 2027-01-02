-- Integration suite. Run ONLY on a disposable PostgreSQL/Supabase test database.
-- The local PostgreSQL test runner stubs auth.uid() with request.jwt.claim.sub.
begin;
insert into auth.users(id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
do $$ begin
  if (select count(*) from frame_private.catalog_works) <> 64 then raise exception 'catalog count'; end if;
  if has_table_privilege('authenticated','public.exhibitions','UPDATE') or
     has_table_privilege('authenticated','public.exhibition_artworks','INSERT') or
     has_table_privilege('anon','public.exhibitions','SELECT') or
     has_function_privilege('anon','public.frame_get_personal_gallery()','EXECUTE') or
     has_function_privilege('authenticated','public.frame_publish_exhibition(uuid)','EXECUTE')
  then raise exception 'unsafe role privilege'; end if;
end $$;
select set_config('frame.test.keys',(select string_agg(work_key,',' order by work_key) from
 (select work_key from frame_private.catalog_works order by work_key limit 13) s),true);
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
do $$
declare d jsonb; saved jsonb; keys text[] := string_to_array(current_setting('frame.test.keys'),',');
begin
  if public.frame_get_personal_gallery() is not null then raise exception 'empty A'; end if;
  d := public.frame_save_personal_gallery('Primera sala', array['met:436535','cleveland:136760'],0);
  if d->>'revision' <> '1' or d->'workKeys' <> '["met:436535","cleveland:136760"]'::jsonb
     or d->>'title'<>'Primera sala' or d->>'galleryIdentity' is null then raise exception 'first save: %',d; end if;
  saved := d;
  begin perform public.frame_save_personal_gallery('duplicate',array['met:436535','met:436535'],1);
    raise exception 'duplicate accepted'; exception when sqlstate '22023' then null; end;
  begin perform public.frame_save_personal_gallery('unknown',array['met:000'],1);
    raise exception 'unknown accepted'; exception when sqlstate '22023' then null; end;
  begin perform public.frame_save_personal_gallery('null',array[null]::text[],1);
    raise exception 'null accepted'; exception when sqlstate '22023' then null; end;
  begin perform public.frame_save_personal_gallery('multi',array[['met:436535'],['cleveland:136760']],1);
    raise exception 'multi accepted'; exception when sqlstate '22023' then null; end;
  begin perform public.frame_save_personal_gallery('13',keys,1);
    raise exception '13 accepted'; exception when sqlstate '22023' then null; end;
  begin perform public.frame_save_personal_gallery('<bad>',array[]::text[],1);
    raise exception 'markup accepted'; exception when sqlstate '22023' then null; end;
  begin perform public.frame_save_personal_gallery('wrong revision',array[]::text[],0);
    raise exception 'duplicate creation accepted'; exception when sqlstate '40001' then null; end;
  begin perform public.frame_save_personal_gallery('wrong revision',array[]::text[],2);
    raise exception 'stale update accepted'; exception when sqlstate '40001' then null; end;
  if public.frame_get_personal_gallery() <> saved then raise exception 'invalid input changed draft'; end if;
  begin update public.exhibitions set title='bypass' where owner_id=auth.uid();
    raise exception 'direct write accepted'; exception when insufficient_privilege then null; end;
  d := public.frame_save_personal_gallery('Orden inverso',array['cleveland:136760','met:436535'],1);
  if d->>'revision'<>'2' or d->'workKeys'<>'["cleveland:136760","met:436535"]'::jsonb
     or d->>'galleryIdentity' <> saved->>'galleryIdentity' then raise exception 'update failed: %',d; end if;
  d := public.frame_save_personal_gallery('12 obras',keys[1:12],2);
  if d->>'revision'<>'3' or jsonb_array_length(d->'workKeys')<>12 then raise exception 'capacity'; end if;
end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
do $$
declare d jsonb;
begin
  if public.frame_get_personal_gallery() is not null then raise exception 'B can see A'; end if;
  if (select count(*) from public.exhibitions where owner_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')<>0 then raise exception 'leak'; end if;
  d := public.frame_save_personal_gallery('Sala B',array[]::text[],0);
  if d->>'revision'<>'1' or jsonb_array_length(d->'workKeys')<>0 then raise exception 'B empty save'; end if;
end $$;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
do $$ begin
  if public.frame_get_personal_gallery()->>'title'<>'12 obras' then raise exception 'B changed A'; end if;
end $$;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
  begin perform public.frame_get_personal_gallery(); raise exception 'null identity accepted';
  exception when sqlstate '28000' then null; end;
end $$;
reset role;
set local role anon;
do $$ begin
  begin perform public.frame_get_personal_gallery(); raise exception 'anonymous accepted';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if (select count(*) from public.exhibition_snapshots)<>0 then raise exception 'unexpected publication'; end if;
  if (select count(*) from public.exhibitions)<>2 then raise exception 'unexpected draft count'; end if;
end $$;
rollback;
