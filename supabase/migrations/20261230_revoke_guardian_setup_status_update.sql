-- guardian_setup_status is an eligibility field owned by guardian RPCs.
-- A signed-in client must not mark setup linked without an accepted invitation.

revoke update (guardian_setup_status) on public.profiles from authenticated, anon;
