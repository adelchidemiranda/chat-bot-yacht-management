import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { MANAGER_PROMPT, AGENTS, AgentId } from "@/lib/agents";

// ── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface RequestBody {
  message: string;
  history: ChatMessage[];
  currentAgent: AgentId | null;
}

// ── OpenAI Client ────────────────────────────────────────────────────────────

function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "your-api-key-here") {
    throw new Error(
      "OPENAI_API_KEY is not configured. Please set a valid key in .env.local"
    );
  }
  return new OpenAI({ apiKey });
}

// ── POST Handler ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const openai = getClient();

    const body = (await request.json()) as RequestBody;
    const { message, history, currentAgent } = body;

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // 1. Call Manager to decide which agent should handle this
    const managerInput = JSON.stringify({
      message,
      current_agent: currentAgent,
      history: history.slice(-8),
    });

    const managerResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 256,
      messages: [
        { role: "system", content: MANAGER_PROMPT },
        { role: "user", content: managerInput },
      ],
      response_format: { type: "json_object" },
    });

    // 2. Parse Manager response → get target agent
    let targetAgent: AgentId = currentAgent ?? "support";

    try {
      const rawText = managerResponse.choices[0]?.message?.content ?? "";
      const parsed = JSON.parse(rawText) as { agent: AgentId };
      if (parsed.agent && parsed.agent in AGENTS) {
        targetAgent = parsed.agent;
      }
    } catch {
      // If Manager JSON parse fails, keep currentAgent (fallback = "support")
      console.warn("[Manager] JSON parse failed, falling back to:", targetAgent);
    }

    console.log(`[Router] User: "${message.slice(0, 60)}" → Agent: ${targetAgent}`);

    // 3. Call the target agent with full conversation history
    const agentConfig = AGENTS[targetAgent];
    const agentMessages: Array<{ role: "user" | "assistant" | "system"; content: string }> =
      [
        { role: "system", content: agentConfig.systemPrompt },
        ...history.map((msg) => ({
          role: msg.role as "user" | "assistant",
          content: msg.content,
        })),
        { role: "user", content: message },
      ];

    const agentResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 2048,
      messages: agentMessages,
    });

    const responseText = agentResponse.choices[0]?.message?.content ?? "";

    // 4. Return structured response
    return NextResponse.json({
      content: responseText,
      agent: targetAgent,
      agentName: agentConfig.name,
      agentRole: agentConfig.role,
    });
  } catch (error: unknown) {
    console.error("Chat API error:", error);

    // Return meaningful error messages
    const err = error as { status?: number; message?: string; code?: string };

    if (err.message?.includes("not configured")) {
      return NextResponse.json(
        { error: "API key not configured. Set OPENAI_API_KEY in .env.local" },
        { status: 500 }
      );
    }

    if (err.status === 401 || err.code === "invalid_api_key") {
      return NextResponse.json(
        { error: "Invalid API key. Check your OPENAI_API_KEY in .env.local" },
        { status: 401 }
      );
    }

    if (err.status === 429) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait a moment and try again." },
        { status: 429 }
      );
    }

    if (err.status === 404) {
      return NextResponse.json(
        { error: "Model not found. Your API key may not have access to gpt-4o." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: err.message || "Internal server error. Check the terminal for details." },
      { status: 500 }
    );
  }
}
