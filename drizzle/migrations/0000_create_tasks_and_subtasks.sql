CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  due_at timestamptz,
  priority text NOT NULL DEFAULT 'medium',
  status text NOT NULL DEFAULT 'todo',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tasks_title_not_blank CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  CONSTRAINT tasks_description_length CHECK (char_length(description) <= 2000),
  CONSTRAINT tasks_priority_valid CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  CONSTRAINT tasks_status_valid CHECK (status IN ('todo', 'in_progress', 'review', 'done'))
);

CREATE INDEX tasks_owner_id_idx ON public.tasks (owner_id);
CREATE INDEX tasks_owner_status_idx ON public.tasks (owner_id, status);
CREATE INDEX tasks_owner_due_at_idx ON public.tasks (owner_id, due_at);

CREATE TABLE public.subtasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  title text NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  sequence integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT subtasks_title_not_blank CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  CONSTRAINT subtasks_sequence_positive CHECK (sequence >= 1),
  CONSTRAINT subtasks_task_sequence_unique UNIQUE (task_id, sequence) DEFERRABLE INITIALLY DEFERRED
);

CREATE INDEX subtasks_task_id_idx ON public.subtasks (task_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subtasks TO authenticated;
GRANT ALL ON public.subtasks TO service_role;

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view their tasks" ON public.tasks
  FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Owners can create their tasks" ON public.tasks
  FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners can update their tasks" ON public.tasks
  FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners can delete their tasks" ON public.tasks
  FOR DELETE TO authenticated USING (owner_id = auth.uid());

CREATE POLICY "Owners can view steps of their tasks" ON public.subtasks
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_id AND t.owner_id = auth.uid()));
CREATE POLICY "Owners can add steps to their tasks" ON public.subtasks
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_id AND t.owner_id = auth.uid()));
CREATE POLICY "Owners can update steps of their tasks" ON public.subtasks
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_id AND t.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_id AND t.owner_id = auth.uid()));
CREATE POLICY "Owners can delete steps of their tasks" ON public.subtasks
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_id AND t.owner_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER tasks_set_updated_at BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER subtasks_set_updated_at BEFORE UPDATE ON public.subtasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Rewrites one task's steps as 1..n in the given order, in a single statement.
-- SECURITY INVOKER: row-level security still decides which rows the caller may touch.
CREATE OR REPLACE FUNCTION public.resequence_subtasks(p_task_id uuid, p_ids uuid[])
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  UPDATE public.subtasks s
  SET sequence = o.ord
  FROM unnest(p_ids) WITH ORDINALITY AS o(id, ord)
  WHERE s.id = o.id AND s.task_id = p_task_id;
$$;

REVOKE EXECUTE ON FUNCTION public.resequence_subtasks(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resequence_subtasks(uuid, uuid[]) TO authenticated, service_role;