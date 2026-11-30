CREATE TABLE "public"."closure_day" (
  "id"            uuid NOT NULL DEFAULT gen_random_uuid(),
  "date"          date NOT NULL,
  "academic_year" text NOT NULL,
  CONSTRAINT "closure_day_pkey" PRIMARY KEY (id)
);

CREATE TABLE "public"."person" (
  "id"   uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "type" text NOT NULL,
  CONSTRAINT "person_pkey" PRIMARY KEY (id),
  CONSTRAINT "person_type_check" CHECK ((type = ANY (ARRAY['main'::text, 'substitute'::text])))
);

CREATE TABLE "public"."trip" (
  "id"        uuid NOT NULL DEFAULT gen_random_uuid(),
  "date"      date NOT NULL,
  "period"    text NOT NULL,
  "person_id" uuid,
  CONSTRAINT "trip_date_period_key" UNIQUE (date, period),
  CONSTRAINT "trip_period_check" CHECK ((period = ANY (ARRAY['morning'::text, 'afternoon'::text]))),
  CONSTRAINT "trip_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."trip"
  ADD CONSTRAINT "trip_person_id_fkey" FOREIGN KEY (person_id) REFERENCES public.person(id) ON DELETE SET NULL;

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."closure_day" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."closure_day" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."closure_day" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."closure_day" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."person" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."person" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."person" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."person" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."trip" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."trip" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."trip" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."trip" TO "service_role";

