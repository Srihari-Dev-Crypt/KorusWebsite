create or replace function public.browse_members(selected_department text, selected_crew text default '', search_term text default '', page_number integer default 1)
returns jsonb language sql stable security definer set search_path='' as $$
with allowed as (
 select m.* from public.members m where archive_private.can_read() and m.department=selected_department
), filtered as (
 select * from allowed m where (selected_crew='' or selected_crew=any(string_to_array(case when selected_department='pr' then m.role else m.crew end,', ')))
 and (search_term='' or position(lower(search_term) in lower(m.name))>0)
), paged as (
 select id,name,crew,role,case when archive_private.valid_session() then roll_number else null end as roll_number
 from filtered order by name,id limit 50 offset (greatest(1,least(page_number,100000))-1)*50
), crews as (
 select c as name,count(*) as count from allowed cross join lateral unnest(string_to_array(case when selected_department='pr' then role else crew end,', ')) c where c<>'' group by c order by c
)
select jsonb_build_object('rows',coalesce((select jsonb_agg(p) from paged p),'[]'::jsonb),
'total',(select count(*) from filtered),'crews',coalesce((select jsonb_agg(c) from crews c),'[]'::jsonb),
'can_view_rolls',archive_private.valid_session())
$$;
revoke all on function public.browse_members(text,text,text,integer) from public,anon,authenticated;
grant execute on function public.browse_members(text,text,text,integer) to anon,authenticated;
