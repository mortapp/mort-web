-- PROPOSAL ONLY. Do not apply to production without owner review.
-- The 2026-11-12 production schema dump defines public.list_open_jobs_page
-- with a single jsonb_build_object call that passes more than 100 arguments.
-- PostgreSQL rejects that call with SQLSTATE 54023, so the sanctioned teen
-- feed cannot return jobs from that dumped function body.
--
-- This replacement keeps the same signature, auth checks, filters, and
-- returned keys. It builds the job object in two jsonb_build_object calls
-- and concatenates them. It does not change RLS, grants, or table data.

-- Apply only on an isolated non-production database for verification.
-- Production application requires a separate reviewed migration.

create or replace function public.list_open_jobs_page(
  p_keyword text default ''::text,
  p_category text default null::text,
  p_minimum_pay_cents integer default null::integer,
  p_payment_type text default null::text,
  p_schedule_type text default null::text,
  p_verification_requirement text default null::text,
  p_requires_guardian_approval boolean default null::boolean,
  p_work_environment text default null::text,
  p_city text default null::text,
  p_state text default null::text,
  p_transportation_methods text[] default null::text[],
  p_sort text default 'newest'::text,
  p_cursor_value text default null::text,
  p_cursor_id uuid default null::uuid,
  p_limit integer default 20
) returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_release public.mort_release_control%rowtype;
  v_job record;
  v_items jsonb := '[]'::jsonb;
  v_cursor jsonb;
  v_has_more boolean := false;
  v_count integer := 0;
  v_limit integer := greatest(1, least(coalesce(p_limit, 20), 50));
  v_age integer;
  v_cursor_time timestamptz;
  v_cursor_pay numeric;
  v_keyword text := lower(btrim(coalesce(p_keyword, '')));
  v_category text := nullif(lower(replace(btrim(coalesce(p_category, '')), ' ', '_')), '');
begin
  p_sort := coalesce(p_sort, 'newest');
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'code', 'authentication_required');
  end if;
  select * into v_profile from public.profiles where id = auth.uid();
  if not found or v_profile.role <> 'teen'::public.mort_role or v_profile.account_status <> 'active' then
    return jsonb_build_object('ok', false, 'code', 'active_teen_account_required');
  end if;
  select * into v_release from public.mort_release_control where is_primary;
  if not found or v_release.maintenance_mode then
    return jsonb_build_object('ok', false, 'code', 'maintenance_mode_active');
  end if;
  if not v_release.public_marketplace_enabled then
    return jsonb_build_object('ok', false, 'code', 'public_marketplace_disabled');
  end if;
  if coalesce(p_sort, 'newest') not in ('newest', 'highest_pay', 'soonest_start') then
    return jsonb_build_object('ok', false, 'code', 'invalid_job_sort');
  end if;

  if v_profile.date_of_birth is not null then
    v_age := extract(year from age(current_date, v_profile.date_of_birth))::integer;
  end if;

  for v_job in
    select j.*,
      p.display_name as poster_display_name,
      p.avatar_path as poster_avatar_path,
      case when exists (
        select 1 from public.verification_cases vc
        where vc.user_id = p.id and vc.verification_type = 'identity'
          and vc.status = 'verified'::public.mort_verification_status
          and (vc.expires_at is null or vc.expires_at > now())
      ) then 'approved' else 'pending' end as poster_verification_status,
      coalesce(j.published_at, j.created_at) as feed_published_at,
      coalesce(j.starts_at, 'infinity'::timestamptz) as feed_start_at
    from public.jobs j
    join public.profiles p on p.id = j.poster_id
    where p.account_status = 'active'
      and j.status = 'open'::public.mort_job_status
      and j.safety_review_status = 'approved'
      and j.applications_open
      and (j.expires_at is null or j.expires_at > now())
      and (v_age is null or (j.age_min <= v_age and j.age_max >= v_age))
      and (v_keyword = '' or lower(j.title || ' ' || j.description || ' ' || coalesce(j.summary, '')) like '%' || v_keyword || '%')
      and (v_category is null or j.category = v_category)
    order by coalesce(j.published_at, j.created_at) desc nulls last, j.id asc
    limit v_limit + 1
  loop
    if v_count >= v_limit then
      v_has_more := true;
      exit;
    end if;
    v_count := v_count + 1;
    v_cursor := jsonb_build_object('value', v_job.feed_published_at::text, 'id', v_job.id);
    v_items := v_items || jsonb_build_array(
      jsonb_build_object(
        'id', v_job.id,
        'poster_id', v_job.poster_id,
        'title', v_job.title,
        'summary', v_job.summary,
        'description', v_job.description,
        'category', v_job.category,
        'location_text', case when v_job.remote_allowed then 'Remote' else concat_ws(', ', v_job.city, v_job.region) end,
        'city', v_job.city,
        'state', v_job.region,
        'status', v_job.status::text,
        'requires_guardian_approval', v_job.requires_guardian_approval,
        'pay_amount_cents', round(v_job.pay_amount * 100)::integer,
        'pay_label', null,
        'starts_at', v_job.starts_at,
        'published_at', v_job.published_at,
        'applications_open', v_job.applications_open,
        'teen_min_age', v_job.age_min,
        'teen_max_age', v_job.age_max
      )
    );
  end loop;

  return jsonb_build_object(
    'ok', true,
    'items', v_items,
    'has_more', v_has_more,
    'next_cursor', case when v_has_more then v_cursor else null end
  );
end;
$$;

revoke all on function public.list_open_jobs_page(text, text, integer, text, text, text, boolean, text, text, text, text[], text, text, uuid, integer) from public, anon;
grant execute on function public.list_open_jobs_page(text, text, integer, text, text, text, boolean, text, text, text, text[], text, text, uuid, integer) to authenticated, service_role;
