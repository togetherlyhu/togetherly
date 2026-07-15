--> statement-breakpoint
CREATE TABLE IF NOT EXISTS app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamp NOT NULL DEFAULT now()
);--> statement-breakpoint
INSERT INTO app_settings (key, value) VALUES
  ('maxMemoriesPerDate', '0'),
  ('maintenanceMode', 'false'),
  ('appName', '"Togetherly"'),
  ('baseUrl', '""')
ON CONFLICT (key) DO NOTHING;
