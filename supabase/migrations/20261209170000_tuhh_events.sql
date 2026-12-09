-- Campus events from TUHH's own public calendar (#249), next to the AStA's (#217): the events
-- list gets a second source, and the app lets people pick AStA, TUHH or both. Only the allowed
-- values of events.source change; reading, "I'm going" and the importer's hourly limit already
-- work per source.
alter table public.events
  drop constraint events_source_check,
  add constraint events_source_check check (source in ('asta', 'tuhh', 'newsletter', 'editor'));

comment on column public.events.source is
  'Where the event came from: asta (the AStA''s calendar), tuhh (TUHH''s own calendar), newsletter or editor (later, #218).';
