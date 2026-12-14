insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatar-assets',
  'avatar-assets',
  false,
  26214400,
  array['model/gltf-binary', 'application/octet-stream']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatar_assets_authenticated_select on storage.objects;
create policy avatar_assets_authenticated_select
on storage.objects for select to authenticated
using (bucket_id = 'avatar-assets');
