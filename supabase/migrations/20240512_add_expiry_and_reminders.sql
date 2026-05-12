ALTER TABLE leases ADD COLUMN expiry_date DATE;
ALTER TABLE leases ADD COLUMN reminders_sent JSONB DEFAULT '{"60": false, "30": false, "7": false}';
