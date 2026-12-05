
create policy "Admins read media objects" on storage.objects for select to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "Admins upload media objects" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy "Admins update media objects" on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "Admins delete media objects" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
