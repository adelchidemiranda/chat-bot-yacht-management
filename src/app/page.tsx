"use client";

import React, { useState, useRef, useEffect } from "react";
import MessageRenderer from "@/components/MessageRenderer";
import { AGENTS, AgentId } from "@/lib/agents";

// ── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  agent?: AgentId;
  agentName?: string;
  agentRole?: string;
}

// ── Pulsing Dots Keyframes (injected once) ───────────────────────────────────

const DOTS_KEYFRAMES = `
@keyframes dotPulse {
  0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
  40% { opacity: 1; transform: scale(1.2); }
}
`;

// ── Page Component ───────────────────────────────────────────────────────────

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentAgent, setCurrentAgent] = useState<AgentId | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const activeColor = currentAgent ? AGENTS[currentAgent].color : "#7F77DD";

  // ── Send Message ─────────────────────────────────────────────────────────

  async function sendMessage() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = { role: "user", content: trimmed };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          currentAgent,
        }),
      });

      const data = await response.json();

      if (data.error) {
        setMessages([
          ...updatedMessages,
          {
            role: "assistant",
            content: `⚠️ ${data.error}`,
            agent: currentAgent ?? "support",
            agentName: "System",
            agentRole: "Error",
          },
        ]);
      } else {
        setCurrentAgent(data.agent);
        setMessages([
          ...updatedMessages,
          {
            role: "assistant",
            content: data.content,
            agent: data.agent,
            agentName: data.agentName,
            agentRole: data.agentRole,
          },
        ]);
      }
    } catch {
      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: "Connection error. Please check your network and try again.",
          agent: currentAgent ?? "support",
          agentName: "System",
          agentRole: "Error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div style={{
      height: "100vh",
      display: "flex",
      flexDirection: "column",
      background: "#F7F8FA",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    }}>
      {/* Inject keyframes */}
      <style dangerouslySetInnerHTML={{ __html: DOTS_KEYFRAMES }} />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header style={{
        background: "#FFFFFF",
        borderBottom: "1px solid #E2E8F0",
        padding: "14px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "24px" }}>⚓</span>
          <h1 style={{
            margin: 0,
            fontSize: "17px",
            fontWeight: 700,
            color: "#1A202C",
          }}>
            Yacht Support Assistant
          </h1>
        </div>

        {/* Agent pills */}
        <div style={{ display: "flex", gap: "8px" }}>
          {(Object.keys(AGENTS) as AgentId[]).map((agentId) => {
            const agent = AGENTS[agentId];
            const isActive = currentAgent === agentId;
            return (
              <div
                key={agentId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "5px 12px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: 600,
                  transition: "all 0.2s ease",
                  background: isActive ? agent.bg : "transparent",
                  color: isActive ? agent.color : "#A0AEC0",
                  border: isActive ? `1.5px solid ${agent.color}` : "1.5px solid transparent",
                }}
              >
                <span style={{
                  width: "7px",
                  height: "7px",
                  borderRadius: "50%",
                  background: isActive ? agent.color : "#CBD5E0",
                }} />
                {agent.name}
              </div>
            );
          })}
        </div>
      </header>

      {/* ── Messages ───────────────────────────────────────────────────── */}
      <div style={{
        flex: 1,
        overflowY: "auto",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}>
        {/* Welcome message if empty */}
        {messages.length === 0 && !loading && (
          <div style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}>
            <div>
              <div style={{ fontSize: "48px", marginBottom: "16px" }}>⚓</div>
              <h2 style={{
                margin: "0 0 8px 0",
                fontSize: "20px",
                fontWeight: 700,
                color: "#2D3748",
              }}>
                Yacht Support Assistant
              </h2>
              <p style={{
                margin: 0,
                fontSize: "14px",
                color: "#718096",
                maxWidth: "360px",
              }}>
                Describe your onboard problem and I&apos;ll help you diagnose and resolve it step by step.
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, idx) => {
          if (msg.role === "user") {
            return (
              <div key={idx} style={{
                alignSelf: "flex-end",
                maxWidth: "75%",
              }}>
                <div style={{
                  background: "#EBF4FF",
                  color: "#1A365D",
                  padding: "10px 16px",
                  borderRadius: "18px 18px 4px 18px",
                  fontSize: "14px",
                  lineHeight: "1.5",
                }}>
                  {msg.content}
                </div>
              </div>
            );
          }

          // Assistant message
          const agentConfig = msg.agent ? AGENTS[msg.agent] : null;
          return (
            <div key={idx} style={{
              alignSelf: "flex-start",
              maxWidth: "80%",
              display: "flex",
              gap: "10px",
            }}>
              {/* Avatar circle */}
              <div style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                background: agentConfig?.color ?? "#7F77DD",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "13px",
                fontWeight: 700,
                flexShrink: 0,
                marginTop: "2px",
              }}>
                {agentConfig?.initial ?? "?"}
              </div>

              <div style={{ flex: 1 }}>
                {/* Agent label */}
                <div style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  color: agentConfig?.color ?? "#718096",
                  marginBottom: "4px",
                }}>
                  {msg.agentName ?? "Assistant"} · {msg.agentRole ?? ""}
                </div>

                <div style={{
                  background: "#FFFFFF",
                  padding: "12px 16px",
                  borderRadius: "4px 18px 18px 18px",
                  border: "1px solid #E2E8F0",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                }}>
                  <MessageRenderer content={msg.content} />
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {loading && (
          <div style={{
            alignSelf: "flex-start",
            display: "flex",
            gap: "10px",
            alignItems: "flex-start",
          }}>
            <div style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              background: activeColor,
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "13px",
              fontWeight: 700,
              flexShrink: 0,
            }}>
              {currentAgent ? AGENTS[currentAgent].initial : "S"}
            </div>
            <div style={{
              background: "#FFFFFF",
              padding: "12px 20px",
              borderRadius: "4px 18px 18px 18px",
              border: "1px solid #E2E8F0",
              display: "flex",
              gap: "5px",
              alignItems: "center",
            }}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: activeColor,
                    display: "inline-block",
                    animation: `dotPulse 1.4s ease-in-out ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Input Area ─────────────────────────────────────────────────── */}
      <div style={{
        background: "#FFFFFF",
        borderTop: "1px solid #E2E8F0",
        padding: "14px 20px",
        display: "flex",
        gap: "10px",
        flexShrink: 0,
      }}>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Describe your onboard problem..."
          style={{
            flex: 1,
            padding: "10px 16px",
            borderRadius: "24px",
            border: "1.5px solid #E2E8F0",
            fontSize: "14px",
            outline: "none",
            transition: "border-color 0.2s",
            fontFamily: "inherit",
          }}
          onFocus={(e) => { e.currentTarget.style.borderColor = activeColor; }}
          onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; }}
          disabled={loading}
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          style={{
            background: !input.trim() || loading ? "#CBD5E0" : activeColor,
            color: "#FFFFFF",
            border: "none",
            borderRadius: "24px",
            padding: "10px 20px",
            fontSize: "14px",
            fontWeight: 600,
            cursor: !input.trim() || loading ? "not-allowed" : "pointer",
            transition: "background 0.2s",
            fontFamily: "inherit",
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
