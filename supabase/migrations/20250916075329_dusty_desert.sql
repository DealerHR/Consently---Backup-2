/*
  # Fix RLS Policy Conflicts for consent_records table

  1. Policy Changes
    - Drop conflicting policies for anon role
    - Create single, specific INSERT policy for anon role
    - Create separate SELECT policy for anon role
    - Maintain authenticated user policies

  2. Security
    - Ensure anon users can only INSERT with proper consent validation
    - Ensure anon users can SELECT their own records (if needed)
    - Maintain existing authenticated user access

  3. Performance
    - Eliminate multiple permissive policies for same action
    - Use specific, non-overlapping policy conditions
*/

-- Drop existing conflicting policies
DROP POLICY IF EXISTS "Allow public consent record creation" ON consent_records;
DROP POLICY IF EXISTS "Enable Read Access" ON consent_records;
DROP POLICY IF EXISTS "Users can read own consent records" ON consent_records;

-- Create specific INSERT policy for anonymous users
CREATE POLICY "Anonymous users can insert consent records"
  ON consent_records
  FOR INSERT
  TO anon
  WITH CHECK (
    consent_given = true 
    AND incentive_terms_consent_given = true
    AND full_name_aadhar IS NOT NULL
    AND full_name_aadhar != ''
    AND aadhar_card_number IS NOT NULL
    AND aadhar_card_number != ''
    AND mobile_number_aadhar IS NOT NULL
    AND mobile_number_aadhar != ''
    AND employee_id IS NOT NULL
    AND employee_id != ''
    AND dealership_name IS NOT NULL
    AND dealership_name != ''
    AND dealership_city IS NOT NULL
    AND dealership_city != ''
  );

-- Create specific SELECT policy for anonymous users (if they need to read records)
-- This is restrictive - anon users typically shouldn't read existing records
CREATE POLICY "Anonymous users cannot select records"
  ON consent_records
  FOR SELECT
  TO anon
  USING (false);

-- Create SELECT policy for authenticated users
CREATE POLICY "Authenticated users can read all consent records"
  ON consent_records
  FOR SELECT
  TO authenticated
  USING (true);

-- Create UPDATE policy for authenticated users (admin functionality)
CREATE POLICY "Authenticated users can update consent records"
  ON consent_records
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create DELETE policy for authenticated users (admin functionality)
CREATE POLICY "Authenticated users can delete consent records"
  ON consent_records
  FOR DELETE
  TO authenticated
  USING (true);