export async function onRequestGet() {
  try {
    const upstream = await fetch("https://8cd48335.aiworkspace-f4d.pages.dev/api/health", {
      signal: AbortSignal.timeout(4500),
      redirect: "manual",
    });
    const ready = upstream.ok && (await upstream.json()).status === "ok";
    return Response.json({status: ready ? "ok" : "unavailable"}, {
      status: ready ? 200 : 503,
      headers: {"Cache-Control": "no-store"},
    });
  } catch {
    return Response.json({status: "unavailable"}, {status: 503, headers: {"Cache-Control": "no-store"}});
  }
}
