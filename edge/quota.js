export class ChatQuota {
  constructor(state) { this.state = state; }
  async fetch(request) {
    const {ip} = await request.json();
    const now = Date.now();
    const day = new Date(now).toISOString().slice(0,10);
    const minute = Math.floor(now / 60000);
    const allowed = await this.state.storage.transaction(async tx => {
      const usage = await tx.get("usage") ?? {day,total:0,minute,ips:{}};
      if (usage.day !== day) { usage.day = day; usage.total = 0; }
      if (usage.minute !== minute) { usage.minute = minute; usage.ips = {}; }
      if (usage.total >= 100 || (usage.ips[ip] ?? 0) >= 5) return false;
      usage.total++;
      usage.ips[ip] = (usage.ips[ip] ?? 0) + 1;
      await tx.put("usage",usage);
      return true;
    });
    return new Response(null, {status:allowed ? 204 : 429});
  }
}
export default {fetch() {return new Response(null,{status:404});}};
