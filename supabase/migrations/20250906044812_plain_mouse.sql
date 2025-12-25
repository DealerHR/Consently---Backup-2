/*
  # Add incentive terms consent column

  1. Changes
    - Add `incentive_terms_consent_given` column to track separate consent for incentive program terms
    - Update RLS policy to require both consents for record creation

  2. Security
    - Maintain existing RLS policies
    - Update insert policy to require both consents
*/

-- Add new column for incentive terms consent
ALTER TABLE consent_records 
ADD COLUMN IF NOT EXISTS incentive_terms_consent_given boolean DEFAULT false NOT NULL;

-- Update the RLS policy to require both consents
DROP POLICY IF EXISTS "Allow public consent record creation" ON consent_records;

CREATE POLICY "Allow public consent record creation"
  ON consent_records
  FOR INSERT
  TO anon
  WITH CHECK (consent_given = true AND incentive_terms_consent_given = true);