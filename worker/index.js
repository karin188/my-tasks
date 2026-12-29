export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    const isAdmin = request.headers.get("Authorization") === "Bearer " + env.ADMIN_TOKEN;

    if (url.pathname === "/api/tasks" && request.method === "GET") {
      const { results } = await env.DB
        .prepare("SELECT id, title, done FROM tasks ORDER BY id DESC")
        .all();
      return Response.json(results, { headers: cors });
    }

    if (url.pathname === "/api/tasks" && request.method === "POST") {
      if (!isAdmin) {
        return Response.json({ error: "unauthorized" }, { status: 401, headers: cors });
      }
      const body = await request.json();
      const title = (body.title || "").trim();
      if (!title) {
        return Response.json({ error: "empty" }, { status: 400, headers: cors });
      }
      await env.DB
        .prepare("INSERT INTO tasks (title) VALUES (?)")
        .bind(title)
        .run();
      return Response.json({ ok: true }, { status: 201, headers: cors });
    }

    const match = url.pathname.match(/^\/api\/tasks\/(\d+)$/);
    if (match && request.method === "DELETE") {
      if (!isAdmin) {
        return Response.json({ error: "unauthorized" }, { status: 401, headers: cors });
      }
      await env.DB
        .prepare("DELETE FROM tasks WHERE id = ?")
        .bind(Number(match[1]))
        .run();
      return new Response(null, { status: 204, headers: cors });
    }

    return Response.json({ error: "not found" }, { status: 404, headers: cors });
  },
};
