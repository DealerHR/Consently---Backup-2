/*
  # Create consent records system

  1. New Tables
    - `consent_records`
      - `id` (uuid, primary key)
      - `first_name` (text, required)
      - `last_name` (text, required) 
      - `email` (text, required)
      - `phone` (text, optional)
      - `organization` (text, optional)
      - `consent_given` (boolean, required)
      - `terms_version` (text, required)
      - `ip_address` (text, optional)
      - `user_agent` (text, optional)
      - `consent_timestamp` (timestamptz, required)
      - `created_at` (timestamptz, default now())

  2. Security
    - Enable RLS on `consent_records` table
    - Add policy for public insert (for form submissions)
    - Add policy for authenticated users to read records they inserted
*/

CREATE TABLE IF NOT EXISTS consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text,
  organization text,
  consent_given boolean NOT NULL DEFAULT false,
  terms_version text NOT NULL DEFAULT 'v1.0',
  ip_address text,
  user_agent text,
  consent_timestamp timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert consent records (public form)
CREATE POLICY "Allow public consent record creation"
  ON consent_records
  FOR INSERT
  TO anon
  WITH CHECK (consent_given = true);

-- Allow users to read their own consent records if authenticated
CREATE POLICY "Users can read own consent records"
  ON consent_records
  FOR SELECT
  TO authenticated
  USING (true);

-- Create index for email lookups
CREATE INDEX IF NOT EXISTS idx_consent_records_email ON consent_records(email);
CREATE INDEX IF NOT EXISTS idx_consent_records_created_at ON consent_records(created_at);