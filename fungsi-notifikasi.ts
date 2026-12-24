import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

webpush.setVapidDetails("https://nurkhairiena.github.io/sayji-pos/", "BH4QuSDccvkmz4Zt8HuCLsN9r33j8Lbx_9ZEQRCMgvMTWTYwgmUFp1c_xy18PWPyhqoo485EivLJyBKmxlBVJPY", Deno.env.get("VAPID_PRIVATE")!);
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve(async (req) => {
  if (req.headers.get("x-secret") !== Deno.env.get("HOOK_SECRET")) return new Response("no", { status: 401 });
  const { record: o } = await req.json();
  const { data, error } = await db.from("push_subscriptions").select("*");
  if (error) return new Response(error.message, { status: 500 });
  const msg = JSON.stringify({ title: "Order baru #" + o.id, body: o.jenis + " · RM" + Number(o.total).toFixed(2) });
  let sent = 0;
  await Promise.all(data.map(async (s) => {
    try { await webpush.sendNotification(s.data, msg); sent++; }
    catch (e) {
      console.error(e.statusCode, e.body);
      if (e.statusCode === 404 || e.statusCode === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
    }
  }));
  return new Response("sent " + sent);
});
