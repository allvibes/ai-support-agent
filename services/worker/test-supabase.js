require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

async function test() {
  console.log("URL:", process.env.SUPABASE_URL);

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .limit(1);

  console.log("DATA:", data);
  console.log("ERROR:", error);
}

test();