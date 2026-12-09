create or replace function public.handle_first_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = 'glemalicious@gmail.com' and new.email_confirmed_at is not null then
    insert into public.user_roles(user_id, role) values (new.id, 'admin') on conflict (user_id, role) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created_admin on auth.users;
create trigger on_auth_user_created_admin after insert or update of email_confirmed_at on auth.users
for each row execute function public.handle_first_admin();
revoke execute on function public.handle_first_admin() from public, anon, authenticated;
insert into public.user_roles(user_id, role)
select id, 'admin'::public.app_role from auth.users where lower(email) = 'glemalicious@gmail.com' and email_confirmed_at is not null
on conflict (user_id, role) do nothing;