-- ============================================================================
-- Let a lecturer pick their own modules during onboarding
-- ============================================================================
-- Prototype simplification (spec: "lecturer permissions can be simplified").
-- In production this mapping comes from VClass, not self-declared. An admin can
-- still override it (build-order phase 6). A lecturer self-assigning to a module
-- they don't teach gains little: they still have to physically run the session
-- and approve students, and students must be enrolled to submit.
-- ============================================================================

create policy "module_lecturers: lecturer manages own"
  on public.module_lecturers for all
  to authenticated
  using (lecturer_id = auth.uid())
  with check (lecturer_id = auth.uid());
