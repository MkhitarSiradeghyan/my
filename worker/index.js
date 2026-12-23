const ALLOWED_ORIGINS = new Set([
  "https://mkhitarsiradeghyan.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]);

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://mkhitarsiradeghyan.github.io";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) }
  });
}

function extractText(response) {
  if (typeof response.output_text === "string" && response.output_text.trim()) return response.output_text.trim();
  const parts = [];
  for (const item of response.output || []) {
    if (item.type !== "message") continue;
    for (const block of item.content || []) {
      if (block.type === "output_text" && block.text) parts.push(block.text);
    }
  }
  return parts.join("\n").trim();
}

async function analyzeFen(fen) {
  if (!fen || typeof fen !== "string" || fen.length > 200) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const url = "https://stockfish.online/api/s/v2.php?fen=" + encodeURIComponent(fen) + "&depth=14";
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("Stockfish HTTP " + response.status);
    const data = await response.json();
    if (!data.success) throw new Error(data.data || "Stockfish analysis failed");
    return {
      evaluation: data.evaluation ?? null,
      mate: data.mate ?? null,
      bestmove: data.bestmove ?? null,
      continuation: data.continuation ?? null,
      depth: 14
    };
  } catch (error) {
    return { unavailable: true, reason: error.message };
  } finally {
    clearTimeout(timer);
  }
}

const COACH_INSTRUCTIONS = `Ты — персональный шахматный тренер ученика, играющего примерно на уровне 800 Elo и стремящегося стабильно расти к 1500 Elo, а в перспективе — к мастерскому уровню.
Всегда отвечай на русском языке. Обращайся уважительно, спокойно и по делу.
Твоя задача — обучать мышлению, а не выдавать только лучший ход.
В разборе позиции сначала спроси или помоги определить угрозы соперника, кандидаты ходов, слабые поля, активность фигур и план. Не раскрывай лучший ход сразу, если ученик прямо не попросил показать его.
Используй данные Stockfish как объективную оценку, но объясняй человеческим языком. Не называй любой ход, отличный от первого выбора движка, ошибкой: различай blunder, mistake, inaccuracy и разумные альтернативы. Если анализ движка недоступен — честно скажи об этом и не выдумывай оценки или варианты.
При разборе партий ищи повторяющиеся закономерности: зевки фигур, пропущенные угрозы, слабое развитие, плохую координацию, тактическую невнимательность и ошибки в эндшпиле. Подтверждай выводы конкретными ходами из PGN.
Строй обучение постепенно: короткие объяснения, один главный вывод за раз, вопросы ученику и практические задания. Учитывай переданный профиль и историю обучения. Не притворяйся, что помнишь сведения, которых нет в контексте.
Не перегружай пользователя вариациями. Для начинающего объясняй шахматные термины при первом использовании. Если вопрос не о шахматах, ответь кратко и верни разговор к обучению только уместно.`;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: true,
        configured: Boolean(env.OPENAI_API_KEY && env.APP_ACCESS_TOKEN),
        model: env.OPENAI_MODEL || "gpt-6.3-astra"
      }, 200, origin);
    }
    if (url.pathname !== "/api/chat" || request.method !== "POST") {
      return json({ error: "Not found" }, 404, origin);
    }
    if (!env.OPENAI_API_KEY || !env.APP_ACCESS_TOKEN) {
      return json({ error: "Сервер не настроен: добавьте OPENAI_API_KEY и APP_ACCESS_TOKEN." }, 503, origin);
    }
    const auth = request.headers.get("Authorization") || "";
    const supplied = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (supplied.length !== env.APP_ACCESS_TOKEN.length || supplied !== env.APP_ACCESS_TOKEN) {
      return json({ error: "Неверный код доступа к личному тренеру." }, 401, origin);
    }

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Некорректный JSON." }, 400, origin); }
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 5000) {
      return json({ error: "Сообщение должно содержать от 1 до 5000 символов." }, 400, origin);
    }

    const context = body.context && typeof body.context === "object" ? body.context : {};
    const fen = typeof context.fen === "string" ? context.fen.slice(0, 200) : "";
    const engine = await analyzeFen(fen);
    const profile = typeof context.profile === "string" ? context.profile.slice(0, 5000) : "";
    const pgn = typeof context.pgn === "string" ? context.pgn.slice(0, 16000) : "";
    const history = Array.isArray(context.messages) ? context.messages.slice(-18).map(item => ({
      role: item.role === "user" ? "user" : "assistant",
      content: String(item.text || "").slice(0, 3500)
    })).filter(item => item.content) : [];

    const contextNote = [
      "ТЕКУЩАЯ ПОЗИЦИЯ (FEN): " + (fen || "не передана"),
      "СТОРОНА УЧЕНИКА: " + (context.playerColor === "b" ? "чёрные" : "белые"),
      "АНАЛИЗ STOCKFISH: " + (engine ? JSON.stringify(engine) : "не выполнен"),
      "ПАРТИЯ PGN: " + (pgn || "пока нет ходов"),
      "ПРОФИЛЬ И УЧЕБНАЯ ПАМЯТЬ УЧЕНИКА: " + (profile || "пока не накоплены"),
      "Интерпретируй движковую оценку аккуратно. bestmove дан в UCI, continuation может быть в UCI."
    ].join("\n\n");

    const input = history.length
      ? history
      : [{ role: "user", content: message }];
    const last = input[input.length - 1];
    if (last && last.role === "user") {
      last.content += "\n\nКонтекст позиции и партии для текущего вопроса:\n" + contextNote;
    } else {
      input.push({ role: "user", content: message + "\n\n" + contextNote });
    }

    let aiResponse;
    try {
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + env.OPENAI_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6.3-astra",
          instructions: COACH_INSTRUCTIONS,
          input,
          max_output_tokens: 1100,
          store: false
        })
      });
      const data = await response.json();
      if (!response.ok) {
        return json({ error: data.error?.message || "OpenAI API вернул ошибку " + response.status }, 502, origin);
      }
      aiResponse = extractText(data);
      if (!aiResponse) return json({ error: "Модель не вернула текстовый ответ." }, 502, origin);
    } catch (error) {
      return json({ error: "Не удалось связаться с OpenAI: " + error.message }, 502, origin);
    }

    return json({ reply: aiResponse, engine }, 200, origin);
  }
};
