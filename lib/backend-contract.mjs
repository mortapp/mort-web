// Production catalog contract verified against mortapp/Mort PR #155
// (cursor/mort-master-completion-7f87 @ 59e613b0). This file is the website
// source of truth for names the web client is allowed to call.

export const PRODUCTION_RPCS = [
  'accept_guardian_invite',
  'admin_review_team_hustle_v1',
  'admin_set_account_status_v2',
  'admin_update_report_status',
  'close_team_hustle_v1',
  'complete_active_job_checkin',
  'complete_job_after_proof',
  'create_guardian_invite_v2',
  'create_safety_ping_v2',
  'create_support_conversation',
  'create_team_hustle_v1',
  'ensure_my_profile',
  'get_my_active_job_checkins',
  'get_my_job_applications',
  'get_my_legal_requirements',
  'get_my_onboarding_progress_v2',
  'get_my_stripe_payout_status',
  'get_my_support_ticket_thread',
  'get_my_verification_requirements_v1',
  'get_stripe_runtime_status',
  'join_team_hustle_v1',
  'leave_team_hustle_v1',
  'list_message_moderation_queue',
  'list_open_jobs_page',
  'list_my_support_tickets',
  'list_my_verification_cases_v1',
  'list_my_verification_cases_v2',
  'list_team_hustles_v1',
  'manage_job_v2',
  'mort_admin_list_users_v1',
  'mort_moderate_message',
  'mort_review_job',
  'mort_review_role_request',
  'mort_review_verification_case_v2',
  'mort_set_guardian_pause_v1',
  'post_support_ticket_message',
  'review_application_proof',
  'review_payment_dispute',
  'save_job_draft_or_publish',
  'save_my_initial_dob_v1',
  'save_my_job_v1',
  'send_safe_message_v2',
  'submit_application_proof',
  'submit_job_application',
  'submit_legal_acceptance',
  'submit_my_verification_evidence_v1',
  'submit_safety_report_v2',
  'support_staff_change_status',
  'support_staff_list_queue',
  'support_staff_post_reply',
  'unlink_guardian',
  'update_my_job_application_status_v3',
]

export const DISABLED_RPCS = ['mort_set_guardian_consent']

export const PRODUCTION_TABLES = [
  'admin_audit_log',
  'conversation_members',
  'conversations',
  'guardian_links',
  'job_applications',
  'job_assignments',
  'jobs',
  'legal_document_versions',
  'messages',
  'payment_disputes',
  'profiles',
  'proof_uploads',
  'reviews',
  'role_requests',
  'safety_pings',
  'safety_reports',
  'saved_jobs',
  'user_ad_preferences',
  'verification_cases',
]

export const FORBIDDEN_TABLES = [
  'reports',
  'applications',
  'incident_cases',
  'admin_action_logs',
  'support_tickets',
  'support_ticket_messages',
]

export const REPORT_STATUSES = ['reviewing', 'resolved', 'dismissed']
export const REPORT_OPEN_STATUSES = ['open', 'triaged', 'investigating']
export const PROOF_REVIEW_ACTIONS = ['approved', 'rejected', 'resubmission_requested']
export const SUPPORT_TICKET_STATUSES = [
  'open',
  'waiting_on_user',
  'waiting_on_staff',
  'under_review',
  'resolved',
  'closed',
]
export const SUPPORT_CATEGORIES = [
  'account_sign_in',
  'verification',
  'job_application',
  'payment_compensation',
  'report_block',
  'privacy_deletion',
  'other',
]
export const JOB_REVIEW_STATUS = 'under_review'
export const EDGE_FUNCTIONS = ['password-guard']
