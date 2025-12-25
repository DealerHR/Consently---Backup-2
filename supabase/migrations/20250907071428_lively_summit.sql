/*
  # Add signature field to consent records

  1. Schema Changes
    - Add `signature_image_url` column to `consent_records` table
    - Column will store the public URL of the signature image from Supabase Storage

  2. Security
    - No additional RLS policies needed as this inherits from existing table policies
*/

-- Add signature image URL column to consent_records table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consent_records' AND column_name = 'signature_image_url'
  ) THEN
    ALTER TABLE consent_records ADD COLUMN signature_image_url text;
  END IF;
END $$;