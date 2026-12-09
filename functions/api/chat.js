const models = new Map(Object.entries({
  "glm-5-2": "z-ai/glm-5.2",
  "kimi-k2-7": "moonshotai/kimi-k2.7-code",
  "deepseek-v4-pro": "deepseek/deepseek-v4-pro",
  "qwen-3-6-27b": "qwen/qwen3.6-27b",
  "minimax-m3": "minimax/minimax-m3",
  "gemma-4-26b": "google/gemma-4-26b-a4b-it",
  "llama-4-scout": "meta-llama/llama-4-scout",
  "nemotron-3-super": "nvidia/nemotron-3-super",
  "qwen3-coder-next": "qwen/qwen3-coder-next"
}));
const failure = (error,status) => Response.json({error},{status,headers:{"Cache-Control":"no-store"}});
const headers = {"Content-Type":"text/event-stream", "Cache-Control":"no-store"};
export async function onRequestPost({request,env}) {
  if (request.headers.get("Origin") && request.headers.get("Origin") !== new URL(request.url).origin)
    return failure("Send chat requests from Solaris.",403);
  if (!env.CHAT_QUOTA) return failure("Chat is temporarily unavailable.",503);
  let body;
  try {
    const reader = request.body?.getReader();
    const decoder = new TextDecoder();
    let text = "", size = 0;
    while (reader) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 65536) { await reader.cancel(); return failure("Chat request is too large.",413); }
      text += decoder.decode(value,{stream:true});
    }
    body = JSON.parse(text + decoder.decode());
  } catch { return failure("Invalid chat request.",400); }
  const {modelId,prompt,history=[],image} = body ?? {};
  const allowedModel = models.has(modelId);
  if (!allowedModel || typeof prompt !== "string" || !prompt.trim() || prompt.length > 12000 ||
      !Array.isArray(history) || image) return failure("Choose a chatbot and send a valid text prompt.",400);
  const messages = history.slice(-12).filter(m => m && ["user","assistant","model"].includes(m.role) && typeof m.content === "string")
    .map(m => ({role:m.role === "user" ? "user":"assistant",content:m.content.slice(0,4000)}));
  messages.push({role:"user",content:prompt});
  try {
    const quota = env.CHAT_QUOTA.get(env.CHAT_QUOTA.idFromName("public-chat"));
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const permission = await quota.fetch("https://quota.internal/",{method:"POST",body:JSON.stringify({ip})});
    if (permission.status === 429) return failure("Chat usage limit reached. Try again later.",429);
    if (!permission.ok) return failure("Chat is temporarily unavailable.",503);
    const result = await fetch("https://8cd48335.aiworkspace-f4d.pages.dev/api/chat", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      redirect: "manual",
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({modelId,prompt,history:messages.slice(0,-1)})
    }).catch(error => {
      console.warn("Chat upstream connection", error?.name, error?.cause?.code, String(error?.message || "").slice(0, 180));
      return null;
    });
    if (!result) return failure("Solaris could not connect to the chat backend.",502);
    if (!result.ok || !result.body) {
      const location = result.headers.get("Location");
      console.warn("Chat upstream status",result.status,location ? new URL(location, "https://8cd48335.aiworkspace-f4d.pages.dev").hostname : "");
      await result.body?.cancel();
      if (result.status === 401 || result.status === 403) return failure("Chat provider authorization failed.",503);
      if (result.status === 402) return failure("Chat provider credits or spending limit exhausted.",503);
      if (result.status === 404) return failure("This model has no available provider.",503);
      if (result.status === 429) return failure("Chat provider is busy. Try again later.",429);
      console.warn("Chat provider request failed", result.status);
      return failure("This chatbot is temporarily unavailable.",503);
    }
    if (!result.headers.get("Content-Type")?.includes("text/event-stream")) {
      await result.body.cancel();
      return failure("Chat backend returned an invalid response.",503);
    }
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = "";
    let closed = false;
    const emit = (controller,data) => controller.enqueue(encoder.encode("data: "+data+"\n\n"));
    const stream = result.body.pipeThrough(new TransformStream({
      transform(chunk,controller) {
        buffer += decoder.decode(chunk,{stream:true});
        const lines = buffer.split("\n");
        buffer = lines.pop();
        for (const line of lines) {
          if (closed || !line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (data === "[DONE]") { closed = true; emit(controller,data); continue; }
          try {
            const event = JSON.parse(data);
            if (event.error) emit(controller,JSON.stringify({text:"\nThis reply ended early. Please retry."}));
            const text = event.text;
            if (typeof text === "string" && text) emit(controller,JSON.stringify({text}));
          } catch { /* Ignore incomplete provider frames. */ }
        }
      },
      flush(controller) { if (!closed) emit(controller,"[DONE]"); }
    }));
    return new Response(stream,{headers});
  } catch { return failure("Chat is temporarily unavailable.",503); }
}
