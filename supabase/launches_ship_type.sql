-- Add the "ship_type" column (e.g. Hackathon, Startup, Side Project, Micro-SaaS)
-- to your existing public.launches table in Supabase.

ALTER TABLE public.launches
ADD COLUMN IF NOT EXISTS ship_type text;

-- Enforce clean max length matching backend validation
ALTER TABLE public.launches
DROP CONSTRAINT IF EXISTS launches_ship_type_length_check;

ALTER TABLE public.launches
ADD CONSTRAINT launches_ship_type_length_check
CHECK (ship_type IS NULL OR char_length(trim(ship_type)) BETWEEN 2 AND 60);

-- Index for searching/filtering by ship type
CREATE INDEX IF NOT EXISTS idx_launches_ship_type
ON public.launches (ship_type);
