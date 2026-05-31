-- Create page_access table for fine-grained page permissions
CREATE TABLE public.page_access (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  page_name TEXT NOT NULL,
  has_access BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, page_name)
);

ALTER TABLE public.page_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own page access"
  ON public.page_access FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all page access"
  ON public.page_access FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Create delivery_projects table
CREATE TABLE public.delivery_projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  opportunity_id UUID NOT NULL UNIQUE,
  deal_name TEXT NOT NULL,
  partner TEXT NOT NULL,
  contact_name TEXT,
  currency_type public.currency_type NOT NULL DEFAULT 'USD',
  amount NUMERIC DEFAULT 0,
  project_manager_id UUID,
  status TEXT NOT NULL DEFAULT 'Active',
  closed_won_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view delivery projects"
  ON public.delivery_projects FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Project managers can update their assigned projects"
  ON public.delivery_projects FOR UPDATE
  USING (
    public.has_role(auth.uid(), 'project_manager') AND project_manager_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "System can insert delivery projects"
  ON public.delivery_projects FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can delete delivery projects"
  ON public.delivery_projects FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- Create delivery_scripts table for tracking script counts
CREATE TABLE public.delivery_scripts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_project_id UUID NOT NULL REFERENCES public.delivery_projects(id) ON DELETE CASCADE,
  script_type TEXT NOT NULL,
  planned_count INTEGER NOT NULL DEFAULT 0,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  approved_count INTEGER NOT NULL DEFAULT 0,
  invoiced_count INTEGER NOT NULL DEFAULT 0,
  approved_by UUID,
  approved_date TIMESTAMP WITH TIME ZONE,
  remarks TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(delivery_project_id, script_type)
);

ALTER TABLE public.delivery_scripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view delivery scripts"
  ON public.delivery_scripts FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Project managers and admins can update delivery scripts"
  ON public.delivery_scripts FOR UPDATE
  USING (
    public.has_role(auth.uid(), 'project_manager')
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "System can insert delivery scripts"
  ON public.delivery_scripts FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Create updated_at triggers
CREATE TRIGGER update_page_access_updated_at
  BEFORE UPDATE ON public.page_access
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_delivery_projects_updated_at
  BEFORE UPDATE ON public.delivery_projects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_delivery_scripts_updated_at
  BEFORE UPDATE ON public.delivery_scripts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create helper function to check page access
CREATE OR REPLACE FUNCTION public.has_page_access(_user_id uuid, _page_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT has_access FROM public.page_access WHERE user_id = _user_id AND page_name = _page_name),
    false
  )
$$;