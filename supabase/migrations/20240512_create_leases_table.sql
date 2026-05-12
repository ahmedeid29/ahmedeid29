CREATE TABLE leases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  file_name TEXT NOT NULL,
  summary TEXT NOT NULL,
  red_flags JSONB DEFAULT '[]',
  key_dates JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS
ALTER TABLE leases ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own leases" ON leases
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own leases" ON leases
  FOR INSERT WITH CHECK (auth.uid() = user_id);
