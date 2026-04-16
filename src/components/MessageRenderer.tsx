"use client";

import React from "react";

// ── Types ────────────────────────────────────────────────────────────────────

interface ClassificationData {
  category: string;
  severity: string;
  summary: string;
  confirmed_details: {
    symptom: string;
    when_started: string;
    conditions: string;
  };
}

interface ChecklistStep {
  step: number;
  action: string;
  warning?: string;
}

interface ChecklistData {
  title: string;
  severity: string;
  estimated_time: string;
  tools_needed: string[];
  steps: ChecklistStep[];
  escalate_if: string;
}

interface NextActionData {
  priority: string;
  action: string;
  reason: string;
  after_that: string;
  emergency_contact?: string;
}

// ── Badge Colors ─────────────────────────────────────────────────────────────

function getBadgeStyle(level: string): React.CSSProperties {
  switch (level) {
    case "critical":
    case "immediate":
      return { background: "#FCEBEB", color: "#791F1F", padding: "2px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" as const };
    case "serious":
    case "urgent":
      return { background: "#FAEEDA", color: "#633806", padding: "2px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" as const };
    case "moderate":
      return { background: "#E6F1FB", color: "#0C447C", padding: "2px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" as const };
    case "minor":
    case "when_ready":
      return { background: "#EAF3DE", color: "#3B6D11", padding: "2px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" as const };
    default:
      return { background: "#F0F0F0", color: "#444", padding: "2px 10px", borderRadius: "12px", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" as const };
  }
}

function getBorderColor(level: string): string {
  switch (level) {
    case "critical":
    case "immediate":
      return "#E53E3E";
    case "serious":
    case "urgent":
      return "#D69E2E";
    case "moderate":
      return "#3182CE";
    case "minor":
    case "when_ready":
      return "#38A169";
    default:
      return "#CBD5E0";
  }
}

// ── Block Parsers ────────────────────────────────────────────────────────────

interface ParsedSegment {
  type: "text" | "classification" | "checklist" | "nextaction";
  content: string;
}

function parseMessageContent(content: string): ParsedSegment[] {
  const segments: ParsedSegment[] = [];
  const blockRegex = /```(classification|checklist|nextaction)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(content)) !== null) {
    // Text before block
    if (match.index > lastIndex) {
      const text = content.slice(lastIndex, match.index).trim();
      if (text) segments.push({ type: "text", content: text });
    }
    segments.push({
      type: match[1] as "classification" | "checklist" | "nextaction",
      content: match[2].trim(),
    });
    lastIndex = match.index + match[0].length;
  }

  // Text after last block
  if (lastIndex < content.length) {
    const text = content.slice(lastIndex).trim();
    if (text) segments.push({ type: "text", content: text });
  }

  return segments;
}

// ── Classification Card ──────────────────────────────────────────────────────

function ClassificationCard({ data }: { data: ClassificationData }) {
  return (
    <div style={{
      background: "#FFFFFF",
      border: "1px solid #E2E8F0",
      borderRadius: "12px",
      overflow: "hidden",
      marginTop: "8px",
      marginBottom: "8px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
    }}>
      <div style={{
        background: "#F7FAFC",
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: "1px solid #E2E8F0",
      }}>
        <span style={{ fontWeight: 700, fontSize: "14px", color: "#1A202C" }}>
          ⚓ Problem classified
        </span>
        <span style={getBadgeStyle(data.severity)}>{data.severity}</span>
      </div>
      <div style={{ padding: "16px" }}>
        <p style={{ margin: "0 0 12px 0", fontSize: "14px", fontWeight: 600, color: "#2D3748" }}>
          {data.summary}
        </p>
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "10px",
        }}>
          {[
            { label: "Category", value: data.category },
            { label: "Symptom", value: data.confirmed_details.symptom },
            { label: "Started", value: data.confirmed_details.when_started },
            { label: "Conditions", value: data.confirmed_details.conditions },
          ].map((item) => (
            <div key={item.label} style={{
              background: "#F7FAFC",
              padding: "8px 12px",
              borderRadius: "8px",
            }}>
              <div style={{ fontSize: "10px", fontWeight: 700, color: "#718096", textTransform: "uppercase" as const, marginBottom: "2px" }}>
                {item.label}
              </div>
              <div style={{ fontSize: "13px", color: "#2D3748" }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Checklist Card ───────────────────────────────────────────────────────────

function ChecklistCard({ data }: { data: ChecklistData }) {
  return (
    <div style={{
      background: "#FFFFFF",
      border: "1px solid #E2E8F0",
      borderRadius: "12px",
      overflow: "hidden",
      marginTop: "8px",
      marginBottom: "8px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
    }}>
      <div style={{
        background: "#F7FAFC",
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: "1px solid #E2E8F0",
        flexWrap: "wrap" as const,
        gap: "8px",
      }}>
        <span style={{ fontWeight: 700, fontSize: "14px", color: "#1A202C" }}>
          🔧 Procedure
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={getBadgeStyle(data.severity)}>{data.severity}</span>
          <span style={{ fontSize: "12px", color: "#718096" }}>⏱ {data.estimated_time}</span>
        </div>
      </div>
      <div style={{ padding: "16px" }}>
        <p style={{ margin: "0 0 12px 0", fontSize: "15px", fontWeight: 700, color: "#2D3748" }}>
          {data.title}
        </p>

        {data.tools_needed.length > 0 && (
          <div style={{ marginBottom: "12px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#718096", textTransform: "uppercase" as const }}>
              Tools needed:
            </span>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" as const, marginTop: "4px" }}>
              {data.tools_needed.map((tool) => (
                <span key={tool} style={{
                  background: "#EDF2F7",
                  color: "#4A5568",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}>
                  {tool}
                </span>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column" as const, gap: "8px" }}>
          {data.steps.map((step) => (
            <div key={step.step} style={{
              display: "flex",
              gap: "10px",
              alignItems: "flex-start",
            }}>
              <div style={{
                minWidth: "24px",
                height: "24px",
                borderRadius: "50%",
                background: "#EDF2F7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "12px",
                fontWeight: 700,
                color: "#4A5568",
                flexShrink: 0,
              }}>
                {step.step}
              </div>
              <div>
                <p style={{ margin: 0, fontSize: "13px", color: "#2D3748" }}>{step.action}</p>
                {step.warning && (
                  <p style={{
                    margin: "4px 0 0 0",
                    fontSize: "12px",
                    color: "#B7791F",
                    background: "#FEFCBF",
                    padding: "4px 8px",
                    borderRadius: "6px",
                    display: "inline-block",
                  }}>
                    ⚠️ {step.warning}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div style={{
          marginTop: "14px",
          padding: "10px 12px",
          background: "#FFF5F5",
          borderRadius: "8px",
          borderLeft: "3px solid #E53E3E",
        }}>
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#9B2C2C", textTransform: "uppercase" as const }}>
            Escalate if:
          </span>
          <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#742A2A" }}>
            {data.escalate_if}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Next Action Card ─────────────────────────────────────────────────────────

function NextActionCard({ data }: { data: NextActionData }) {
  const borderColor = getBorderColor(data.priority);

  return (
    <div style={{
      background: "#FFFFFF",
      border: `2px solid ${borderColor}`,
      borderRadius: "12px",
      overflow: "hidden",
      marginTop: "8px",
      marginBottom: "8px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
    }}>
      <div style={{
        background: "#F7FAFC",
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: `1px solid ${borderColor}30`,
      }}>
        <span style={{ fontWeight: 700, fontSize: "14px", color: "#1A202C" }}>
          ⚡ Next action
        </span>
        <span style={getBadgeStyle(data.priority)}>{data.priority}</span>
      </div>
      <div style={{ padding: "16px" }}>
        <p style={{
          margin: "0 0 12px 0",
          fontSize: "16px",
          fontWeight: 700,
          color: "#1A202C",
          lineHeight: "1.4",
        }}>
          {data.action}
        </p>

        <div style={{ display: "flex", flexDirection: "column" as const, gap: "8px" }}>
          <div style={{ background: "#F7FAFC", padding: "8px 12px", borderRadius: "8px" }}>
            <span style={{ fontSize: "10px", fontWeight: 700, color: "#718096", textTransform: "uppercase" as const }}>
              Why
            </span>
            <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#2D3748" }}>
              {data.reason}
            </p>
          </div>
          <div style={{ background: "#F7FAFC", padding: "8px 12px", borderRadius: "8px" }}>
            <span style={{ fontSize: "10px", fontWeight: 700, color: "#718096", textTransform: "uppercase" as const }}>
              After that
            </span>
            <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#2D3748" }}>
              {data.after_that}
            </p>
          </div>
        </div>

        {data.emergency_contact && (
          <div style={{
            marginTop: "12px",
            padding: "10px 12px",
            background: "#FFF5F5",
            borderRadius: "8px",
            borderLeft: "3px solid #E53E3E",
          }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#9B2C2C", textTransform: "uppercase" as const }}>
              Emergency Contact
            </span>
            <p style={{ margin: "2px 0 0 0", fontSize: "14px", fontWeight: 700, color: "#742A2A" }}>
              {data.emergency_contact}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Renderer ────────────────────────────────────────────────────────────

export default function MessageRenderer({ content }: { content: string }) {
  const segments = parseMessageContent(content);

  return (
    <div>
      {segments.map((segment, index) => {
        if (segment.type === "text") {
          return (
            <p key={index} style={{
              whiteSpace: "pre-wrap",
              fontSize: "13px",
              margin: "4px 0",
              color: "#2D3748",
              lineHeight: "1.5",
            }}>
              {segment.content}
            </p>
          );
        }

        try {
          const data = JSON.parse(segment.content);

          switch (segment.type) {
            case "classification":
              return <ClassificationCard key={index} data={data as ClassificationData} />;
            case "checklist":
              return <ChecklistCard key={index} data={data as ChecklistData} />;
            case "nextaction":
              return <NextActionCard key={index} data={data as NextActionData} />;
            default:
              return null;
          }
        } catch {
          return (
            <p key={index} style={{
              whiteSpace: "pre-wrap",
              fontSize: "13px",
              margin: "4px 0",
              color: "#2D3748",
              lineHeight: "1.5",
            }}>
              {segment.content}
            </p>
          );
        }
      })}
    </div>
  );
}
