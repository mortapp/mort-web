-- MORT Teen Pledge v1: a distinct, immutable, versioned assent record.
-- This does not reuse legal_document_versions or submit_legal_acceptance.
BEGIN;

CREATE TABLE public.teen_pledge_versions (
  id uuid PRIMARY KEY,
  version_label text NOT NULL UNIQUE,
  content_hash text NOT NULL CHECK (content_hash ~ '^[0-9a-f]{64}$'),
  content_markdown text NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  published_at timestamptz NOT NULL DEFAULT now(),
  retired_at timestamptz,
  CHECK (length(btrim(content_markdown)) > 0)
);

CREATE UNIQUE INDEX teen_pledge_one_current_version
  ON public.teen_pledge_versions (is_current)
  WHERE is_current;

CREATE TABLE public.teen_pledge_acceptances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pledge_version_id uuid NOT NULL REFERENCES public.teen_pledge_versions(id),
  content_hash text NOT NULL CHECK (content_hash ~ '^[0-9a-f]{64}$'),
  accepted_at timestamptz NOT NULL DEFAULT now(),
  platform text NOT NULL DEFAULT 'web' CHECK (platform IN ('web','ios','android')),
  app_version text NOT NULL DEFAULT '1.0.0',
  UNIQUE (user_id, pledge_version_id)
);

ALTER TABLE public.teen_pledge_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teen_pledge_acceptances ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.teen_pledge_versions, public.teen_pledge_acceptances FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.reject_teen_pledge_version_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $fn$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'teen_pledge_versions_are_immutable';
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.version_label IS DISTINCT FROM OLD.version_label
     OR NEW.content_hash IS DISTINCT FROM OLD.content_hash
     OR NEW.content_markdown IS DISTINCT FROM OLD.content_markdown
     OR NEW.published_at IS DISTINCT FROM OLD.published_at THEN
    RAISE EXCEPTION 'teen_pledge_versions_are_immutable';
  END IF;
  RETURN NEW;
END;
$fn$;

CREATE TRIGGER teen_pledge_versions_immutable
BEFORE UPDATE OR DELETE ON public.teen_pledge_versions
FOR EACH ROW EXECUTE FUNCTION private.reject_teen_pledge_version_mutation();
REVOKE ALL ON FUNCTION private.reject_teen_pledge_version_mutation() FROM PUBLIC, anon, authenticated;

INSERT INTO public.teen_pledge_versions (
  id, version_label, content_hash, content_markdown, is_current, published_at
) VALUES (
  'c5b2519a-62d1-42b5-a6a5-01b841dd92eb',
  'MORT-TEEN-PLEDGE-2026-12-V1',
  'b9070906d4c975ff9bb37086c641c9b1e20bc731edd0a4f658a5ee2ee32462d6',
  E'# MORT Teen Pledge\n\nI will use MORT respectfully and honestly.\n\nI will not send, create, ask for, or share sexual messages, sexual images, or other sexual content. I will not ask another person to create or send sexual content, pressure anyone for intimate pictures, or move a sexual conversation off MORT.\n\nI will keep communication about MORT tasks appropriate and report behavior that makes me uncomfortable or unsafe to a trusted adult and through MORT’s available safety tools.\n\nI understand this pledge is separate from MORT’s Terms, Community Guidelines and Safety Rules; it does not guarantee my safety or replace the help of a trusted adult or emergency services.',
  true,
  now()
);

CREATE OR REPLACE FUNCTION public.get_my_teen_pledge_status_v1()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_user uuid := auth.uid();
  v_role public.mort_role;
  v_dob date;
  v_required boolean;
  v_version record;
  v_acceptance_id uuid;
  v_accepted_at timestamptz;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'authentication_required');
  END IF;

  SELECT p.role, p.date_of_birth INTO v_role, v_dob
  FROM public.profiles p
  WHERE p.id = v_user;

  IF v_role IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'profile_required');
  END IF;

  IF v_role = 'teen'::public.mort_role
     AND (v_dob IS NULL OR private.mort_age_years(v_dob) NOT BETWEEN 13 AND 17) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'teen_role_age_mismatch');
  END IF;

  v_required := v_role = 'teen'::public.mort_role;

  IF NOT v_required THEN
    RETURN jsonb_build_object('ok', true, 'required', false, 'accepted', true, 'pledge', NULL);
  END IF;

  SELECT v.id, v.version_label, v.content_hash, v.content_markdown
  INTO v_version
  FROM public.teen_pledge_versions v
  WHERE v.is_current AND v.retired_at IS NULL
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'teen_pledge_unavailable');
  END IF;

  SELECT a.id, a.accepted_at INTO v_acceptance_id, v_accepted_at
  FROM public.teen_pledge_acceptances a
  WHERE a.user_id = v_user AND a.pledge_version_id = v_version.id;

  RETURN jsonb_build_object(
    'ok', true,
    'required', true,
    'accepted', v_acceptance_id IS NOT NULL,
    'acceptance_id', v_acceptance_id,
    'accepted_at', v_accepted_at,
    'pledge', jsonb_build_object(
      'version_id', v_version.id,
      'version_label', v_version.version_label,
      'content_hash', v_version.content_hash,
      'content_markdown', v_version.content_markdown
    )
  );
END;
$fn$;

CREATE OR REPLACE FUNCTION public.submit_my_teen_pledge_v1(
  p_version_id uuid,
  p_platform text DEFAULT 'web',
  p_app_version text DEFAULT '1.0.0'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_user uuid := auth.uid();
  v_role public.mort_role;
  v_dob date;
  v_version record;
  v_acceptance_id uuid;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'authentication_required');
  END IF;

  SELECT p.role, p.date_of_birth INTO v_role, v_dob
  FROM public.profiles p
  WHERE p.id = v_user;

  IF v_role IS DISTINCT FROM 'teen'::public.mort_role
     OR v_dob IS NULL
     OR private.mort_age_years(v_dob) NOT BETWEEN 13 AND 17 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'teen_account_required');
  END IF;

  IF p_platform IS NULL OR p_platform NOT IN ('web','ios','android')
     OR p_app_version IS NULL OR length(p_app_version) > 32 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'invalid_acceptance_metadata');
  END IF;

  SELECT v.id, v.content_hash INTO v_version
  FROM public.teen_pledge_versions v
  WHERE v.id = p_version_id AND v.is_current AND v.retired_at IS NULL
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'teen_pledge_version_changed');
  END IF;

  INSERT INTO public.teen_pledge_acceptances (
    user_id, pledge_version_id, content_hash, platform, app_version
  ) VALUES (
    v_user, v_version.id, v_version.content_hash, p_platform, p_app_version
  )
  ON CONFLICT (user_id, pledge_version_id) DO NOTHING;

  SELECT a.id INTO v_acceptance_id
  FROM public.teen_pledge_acceptances a
  WHERE a.user_id = v_user AND a.pledge_version_id = v_version.id;

  RETURN jsonb_build_object(
    'ok', true,
    'acceptance_id', v_acceptance_id,
    'version_id', v_version.id,
    'version_label', (SELECT v.version_label FROM public.teen_pledge_versions v WHERE v.id = v_version.id)
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.get_my_teen_pledge_status_v1() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_teen_pledge_status_v1() TO authenticated;
REVOKE ALL ON FUNCTION public.submit_my_teen_pledge_v1(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_my_teen_pledge_v1(uuid, text, text) TO authenticated;

-- Keep existing age, verified school-ID, and approved-school-email requirements,
-- and add the separate current pledge assent before staff can activate a Teen.
CREATE OR REPLACE FUNCTION private.mort_is_eligible_for_role_activation(
  p_user_id uuid,
  p_role public.mort_role
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $fn$
  SELECT CASE p_role
    WHEN 'teen'::public.mort_role THEN (
      EXISTS (
        SELECT 1
        FROM public.verification_cases vc
        JOIN private.verification_provider_allowlist pa
          ON pa.provider_key = vc.provider
         AND pa.verification_type = vc.verification_type
         AND pa.is_enabled
        WHERE vc.user_id = p_user_id
          AND vc.verification_type = 'age'
          AND vc.status = 'verified'::public.mort_verification_status
          AND (vc.expires_at IS NULL OR vc.expires_at > now())
      )
      AND EXISTS (
        SELECT 1
        FROM public.verification_cases vc
        JOIN private.verification_provider_allowlist pa
          ON pa.provider_key = vc.provider
         AND pa.verification_type = vc.verification_type
         AND pa.is_enabled
        WHERE vc.user_id = p_user_id
          AND vc.verification_type = 'school_id'
          AND vc.status = 'verified'::public.mort_verification_status
          AND (vc.expires_at IS NULL OR vc.expires_at > now())
      )
      AND EXISTS (
        SELECT 1 FROM auth.users u
        WHERE u.id = p_user_id
          AND u.email_confirmed_at IS NOT NULL
          AND private.is_approved_school_email(u.email)
      )
      AND EXISTS (
        SELECT 1
        FROM public.teen_pledge_acceptances a
        JOIN public.teen_pledge_versions v ON v.id = a.pledge_version_id
        WHERE a.user_id = p_user_id
          AND v.is_current
          AND v.retired_at IS NULL
          AND a.content_hash = v.content_hash
      )
    )
    WHEN 'adult'::public.mort_role THEN EXISTS (
      SELECT 1
      FROM public.verification_cases vc
      JOIN private.verification_provider_allowlist pa
        ON pa.provider_key = vc.provider
       AND pa.verification_type = vc.verification_type
       AND pa.is_enabled
      WHERE vc.user_id = p_user_id
        AND vc.verification_type = 'identity'
        AND vc.status = 'verified'::public.mort_verification_status
        AND (vc.expires_at IS NULL OR vc.expires_at > now())
    )
    ELSE false
  END;
$fn$;

COMMIT;
