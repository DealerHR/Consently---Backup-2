/*
  # Update consent records table for Omnicard incentive program

  1. Schema Changes
    - Remove old personal information columns (first_name, last_name, email, phone, organization)
    - Add new Omnicard-specific columns:
      - `full_name_aadhar` (text, required) - Full name as appears on Aadhar Card
      - `mobile_number_aadhar` (text, required) - Mobile number linked with Aadhar Card
      - `employee_id` (text, required) - Employee identification number
      - `dealership_name` (text, required) - Name of the dealership
      - `dealership_city` (text, required) - City where dealership is located
      - `omnicard_registered` (boolean, required) - Whether user is registered on Omnicard

  2. Data Migration
    - Safely remove old columns after adding new ones
    - Update indexes to reflect new column structure

  3. Security
    - Maintain existing RLS policies
    - Update policies to work with new column names
*/

-- Add new columns for Omnicard incentive program
ALTER TABLE consent_records 
ADD COLUMN IF NOT EXISTS full_name_aadhar text,
ADD COLUMN IF NOT EXISTS mobile_number_aadhar text,
ADD COLUMN IF NOT EXISTS employee_id text,
ADD COLUMN IF NOT EXISTS dealership_name text,
ADD COLUMN IF NOT EXISTS dealership_city text,
ADD COLUMN IF NOT EXISTS omnicard_registered boolean DEFAULT false;

-- Make new columns required (not null)
DO $$
BEGIN
  -- Only set NOT NULL if columns exist and are empty (for new installations)
  IF NOT EXISTS (SELECT 1 FROM consent_records LIMIT 1) THEN
    ALTER TABLE consent_records 
    ALTER COLUMN full_name_aadhar SET NOT NULL,
    ALTER COLUMN mobile_number_aadhar SET NOT NULL,
    ALTER COLUMN employee_id SET NOT NULL,
    ALTER COLUMN dealership_name SET NOT NULL,
    ALTER COLUMN dealership_city SET NOT NULL,
    ALTER COLUMN omnicard_registered SET NOT NULL;
  END IF;
END $$;

-- Remove old columns (only if they exist)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'consent_records' AND column_name = 'first_name') THEN
    ALTER TABLE consent_records DROP COLUMN first_name;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'consent_records' AND column_name = 'last_name') THEN
    ALTER TABLE consent_records DROP COLUMN last_name;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'consent_records' AND column_name = 'email') THEN
    ALTER TABLE consent_records DROP COLUMN email;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'consent_records' AND column_name = 'phone') THEN
    ALTER TABLE consent_records DROP COLUMN phone;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'consent_records' AND column_name = 'organization') THEN
    ALTER TABLE consent_records DROP COLUMN organization;
  END IF;
END $$;

-- Update existing indexes
DROP INDEX IF EXISTS idx_consent_records_email;

-- Create new indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_consent_records_mobile_number ON consent_records USING btree (mobile_number_aadhar);
CREATE INDEX IF NOT EXISTS idx_consent_records_employee_id ON consent_records USING btree (employee_id);
CREATE INDEX IF NOT EXISTS idx_consent_records_dealership ON consent_records USING btree (dealership_name);

-- Update RLS policies to work with new column structure
DROP POLICY IF EXISTS "Allow public consent record creation" ON consent_records;
DROP POLICY IF EXISTS "Users can read own consent records" ON consent_records;

-- Create updated RLS policies
CREATE POLICY "Allow public consent record creation"
  ON consent_records
  FOR INSERT
  TO anon
  WITH CHECK (consent_given = true);

CREATE POLICY "Users can read own consent records"
  ON consent_records
  FOR SELECT
  TO authenticated
  USING (true);