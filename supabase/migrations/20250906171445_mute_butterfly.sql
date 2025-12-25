/*
  # Add Aadhar Card Number Field

  1. Schema Changes
    - Add `aadhar_card_number` column to `consent_records` table
    - Set as required field (NOT NULL)
    - Add index for performance

  2. Security
    - No RLS changes needed as existing policies cover new column
*/

-- Add aadhar_card_number column to consent_records table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consent_records' AND column_name = 'aadhar_card_number'
  ) THEN
    ALTER TABLE consent_records ADD COLUMN aadhar_card_number text NOT NULL DEFAULT '';
  END IF;
END $$;

-- Add index for aadhar_card_number for better query performance
CREATE INDEX IF NOT EXISTS idx_consent_records_aadhar_number 
ON consent_records (aadhar_card_number);