-- Create function to auto-create delivery project on Closed Won
CREATE OR REPLACE FUNCTION public.create_delivery_on_closed_won()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_delivery_project_id UUID;
  v_script_entry JSONB;
BEGIN
  IF NEW.stage = 'Closed Won' AND (OLD.stage IS NULL OR OLD.stage != 'Closed Won') THEN
    IF NOT EXISTS (SELECT 1 FROM public.delivery_projects WHERE opportunity_id = NEW.id) THEN
      INSERT INTO public.delivery_projects (
        opportunity_id, deal_name, partner, contact_name, currency_type, amount, closed_won_date
      ) VALUES (
        NEW.id, NEW.deal_name, NEW.partner, NEW.contact_name, NEW.currency_type, NEW.amount, CURRENT_DATE
      ) RETURNING id INTO v_delivery_project_id;
      
      IF NEW.source_db_scripts IS NOT NULL AND jsonb_array_length(NEW.source_db_scripts) > 0 THEN
        FOR v_script_entry IN SELECT * FROM jsonb_array_elements(NEW.source_db_scripts) LOOP
          INSERT INTO public.delivery_scripts (delivery_project_id, script_type, planned_count)
          VALUES (v_delivery_project_id, v_script_entry->>'type', COALESCE((v_script_entry->>'count')::INTEGER, 0))
          ON CONFLICT (delivery_project_id, script_type) DO UPDATE SET planned_count = delivery_scripts.planned_count + EXCLUDED.planned_count;
        END LOOP;
      END IF;
      
      IF NEW.target_db_scripts IS NOT NULL AND jsonb_array_length(NEW.target_db_scripts) > 0 THEN
        FOR v_script_entry IN SELECT * FROM jsonb_array_elements(NEW.target_db_scripts) LOOP
          INSERT INTO public.delivery_scripts (delivery_project_id, script_type, planned_count)
          VALUES (v_delivery_project_id, v_script_entry->>'type', COALESCE((v_script_entry->>'count')::INTEGER, 0))
          ON CONFLICT (delivery_project_id, script_type) DO UPDATE SET planned_count = delivery_scripts.planned_count + EXCLUDED.planned_count;
        END LOOP;
      END IF;
      
      IF NEW.source_etl_scripts IS NOT NULL AND jsonb_array_length(NEW.source_etl_scripts) > 0 THEN
        FOR v_script_entry IN SELECT * FROM jsonb_array_elements(NEW.source_etl_scripts) LOOP
          INSERT INTO public.delivery_scripts (delivery_project_id, script_type, planned_count)
          VALUES (v_delivery_project_id, v_script_entry->>'type', COALESCE((v_script_entry->>'count')::INTEGER, 0))
          ON CONFLICT (delivery_project_id, script_type) DO UPDATE SET planned_count = delivery_scripts.planned_count + EXCLUDED.planned_count;
        END LOOP;
      END IF;
      
      IF NEW.target_etl_scripts IS NOT NULL AND jsonb_array_length(NEW.target_etl_scripts) > 0 THEN
        FOR v_script_entry IN SELECT * FROM jsonb_array_elements(NEW.target_etl_scripts) LOOP
          INSERT INTO public.delivery_scripts (delivery_project_id, script_type, planned_count)
          VALUES (v_delivery_project_id, v_script_entry->>'type', COALESCE((v_script_entry->>'count')::INTEGER, 0))
          ON CONFLICT (delivery_project_id, script_type) DO UPDATE SET planned_count = delivery_scripts.planned_count + EXCLUDED.planned_count;
        END LOOP;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_create_delivery_on_closed_won
  AFTER INSERT OR UPDATE ON public.opportunities
  FOR EACH ROW
  EXECUTE FUNCTION public.create_delivery_on_closed_won();

-- Create function to initialize default page access based on role
CREATE OR REPLACE FUNCTION public.initialize_page_access_for_user(_user_id uuid, _role app_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _role = 'admin' THEN
    INSERT INTO public.page_access (user_id, page_name, has_access)
    VALUES (_user_id, 'dashboard', true), (_user_id, 'opportunities', true), (_user_id, 'invoices', true), (_user_id, 'delivery', true)
    ON CONFLICT (user_id, page_name) DO UPDATE SET has_access = true;
  ELSIF _role = 'sales' THEN
    INSERT INTO public.page_access (user_id, page_name, has_access)
    VALUES (_user_id, 'dashboard', true), (_user_id, 'opportunities', true), (_user_id, 'invoices', true), (_user_id, 'delivery', false)
    ON CONFLICT (user_id, page_name) DO UPDATE SET has_access = EXCLUDED.has_access;
  ELSIF _role = 'project_manager' THEN
    INSERT INTO public.page_access (user_id, page_name, has_access)
    VALUES (_user_id, 'dashboard', false), (_user_id, 'opportunities', false), (_user_id, 'invoices', false), (_user_id, 'delivery', true)
    ON CONFLICT (user_id, page_name) DO UPDATE SET has_access = EXCLUDED.has_access;
  ELSE
    INSERT INTO public.page_access (user_id, page_name, has_access)
    VALUES (_user_id, 'dashboard', false), (_user_id, 'opportunities', false), (_user_id, 'invoices', false), (_user_id, 'delivery', false)
    ON CONFLICT (user_id, page_name) DO UPDATE SET has_access = EXCLUDED.has_access;
  END IF;
END;
$$;