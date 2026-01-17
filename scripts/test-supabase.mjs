import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error("Missing Supabase environment variables.");
  process.exit(1);
}

const supabase = createClient(url, anonKey);
const { data, error } = await supabase
  .from("person")
  .select("id, name, type")
  .limit(1);

if (error) {
  console.error("Supabase test query failed:", error.message);
  process.exit(1);
}

console.log("Supabase connection ok.");
console.log(data);
