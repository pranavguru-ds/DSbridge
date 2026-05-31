
-- 1. Add deleted_at column to profiles for soft-delete
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_deleted_at ON public.profiles(deleted_at);

-- 2. Backfill: create soft-deleted profile rows for any auth.users that no longer have a profile
INSERT INTO public.profiles (user_id, email, full_name, is_enabled, deleted_at, created_at)
SELECT
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data ->> 'full_name', u.email),
  false,
  now(),
  u.created_at
FROM auth.users u
LEFT JOIN public.profiles p ON p.user_id = u.id
WHERE p.user_id IS NULL;

-- 3. Update is_user_enabled to also check deleted_at
CREATE OR REPLACE FUNCTION public.is_user_enabled(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT is_enabled AND deleted_at IS NULL FROM public.profiles WHERE user_id = _user_id),
    false
  )
$function$;
