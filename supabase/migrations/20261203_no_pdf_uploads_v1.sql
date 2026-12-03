-- MORT no-PDF upload policy (forward-only).
-- Removes PDF from the known bucket MIME allowlists and blocks normal direct
-- Storage uploads whose filename or recorded MIME type identifies a PDF.
-- This is defense in depth, not byte-level proof: a client that uploads PDF
-- bytes disguised as an image can still bypass metadata-only checks. A trusted
-- byte-validating proxy plus closing direct writes is required for a strict ban.
BEGIN;

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic']::text[]
WHERE name = 'verification-evidence';

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
WHERE name = 'chat-attachments';

DROP POLICY IF EXISTS mort_verification_evidence_insert_own_folder ON storage.objects;
CREATE POLICY mort_verification_evidence_insert_own_folder
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'verification-evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND name !~* '\.pdf$'
  AND coalesce(metadata->>'mimetype', '') <> 'application/pdf'
);

DROP POLICY IF EXISTS mort_chat_attachments_insert_own_folder ON storage.objects;
CREATE POLICY mort_chat_attachments_insert_own_folder
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'chat-attachments'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND private.is_active_user()
  AND name !~* '\.pdf$'
  AND coalesce(metadata->>'mimetype', '') <> 'application/pdf'
);

-- Keep the existing cleanup policy's .pdf extension so users can still remove
-- unregistered legacy verification uploads created before this restriction.
COMMIT;
