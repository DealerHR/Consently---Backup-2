/*
  # Add Master Data Tables for Cities and Dealerships

  1. New Tables
    - `cities`
      - `id` (uuid, primary key)
      - `name` (text, unique, not null)
      - `created_at` (timestamp)
    - `dealerships`
      - `id` (uuid, primary key)
      - `name` (text, unique, not null)
      - `city_id` (uuid, foreign key to cities)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on both tables
    - Add policies for anonymous users to read data (for form dropdowns)
    - Add policies for authenticated users to manage data (admin interface)

  3. Indexes
    - Add indexes on name columns for better performance

  4. Sample Data
    - Insert some initial cities and dealerships for testing
*/

-- Create cities table
CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create dealerships table
CREATE TABLE IF NOT EXISTS dealerships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  city_id uuid NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on cities table
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;

-- Enable RLS on dealerships table
ALTER TABLE dealerships ENABLE ROW LEVEL SECURITY;

-- RLS Policies for cities table
-- Allow anonymous users to read cities (for form dropdowns)
CREATE POLICY "Anonymous users can read cities"
  ON cities
  FOR SELECT
  TO anon
  USING (true);

-- Allow authenticated users to read cities
CREATE POLICY "Authenticated users can read cities"
  ON cities
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow authenticated users to insert cities
CREATE POLICY "Authenticated users can insert cities"
  ON cities
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow authenticated users to update cities
CREATE POLICY "Authenticated users can update cities"
  ON cities
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow authenticated users to delete cities
CREATE POLICY "Authenticated users can delete cities"
  ON cities
  FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for dealerships table
-- Allow anonymous users to read dealerships (for form dropdowns)
CREATE POLICY "Anonymous users can read dealerships"
  ON dealerships
  FOR SELECT
  TO anon
  USING (true);

-- Allow authenticated users to read dealerships
CREATE POLICY "Authenticated users can read dealerships"
  ON dealerships
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow authenticated users to insert dealerships
CREATE POLICY "Authenticated users can insert dealerships"
  ON dealerships
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow authenticated users to update dealerships
CREATE POLICY "Authenticated users can update dealerships"
  ON dealerships
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow authenticated users to delete dealerships
CREATE POLICY "Authenticated users can delete dealerships"
  ON dealerships
  FOR DELETE
  TO authenticated
  USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_cities_name ON cities(name);
CREATE INDEX IF NOT EXISTS idx_dealerships_name ON dealerships(name);
CREATE INDEX IF NOT EXISTS idx_dealerships_city_id ON dealerships(city_id);

-- Insert some sample cities
INSERT INTO cities (name) VALUES 
  ('Mumbai'),
  ('Delhi'),
  ('Bangalore'),
  ('Chennai'),
  ('Kolkata'),
  ('Hyderabad'),
  ('Pune'),
  ('Ahmedabad'),
  ('Jaipur'),
  ('Lucknow')
ON CONFLICT (name) DO NOTHING;

-- Insert some sample dealerships
DO $$
DECLARE
  mumbai_id uuid;
  delhi_id uuid;
  bangalore_id uuid;
  chennai_id uuid;
BEGIN
  -- Get city IDs
  SELECT id INTO mumbai_id FROM cities WHERE name = 'Mumbai';
  SELECT id INTO delhi_id FROM cities WHERE name = 'Delhi';
  SELECT id INTO bangalore_id FROM cities WHERE name = 'Bangalore';
  SELECT id INTO chennai_id FROM cities WHERE name = 'Chennai';
  
  -- Insert sample dealerships
  INSERT INTO dealerships (name, city_id) VALUES 
    ('Mumbai Central Motors', mumbai_id),
    ('Mumbai Auto Hub', mumbai_id),
    ('Delhi Prime Dealers', delhi_id),
    ('Delhi Auto Center', delhi_id),
    ('Bangalore Motor Works', bangalore_id),
    ('Bangalore Auto Solutions', bangalore_id),
    ('Chennai Car Palace', chennai_id),
    ('Chennai Motor Hub', chennai_id)
  ON CONFLICT (name) DO NOTHING;
END $$;