/**
 * Isomorphic sanitizer for inline rich-text color formatting.
 * Allows only <span style="color:..."> and <br> tags, stripping all other tags/attributes.
 */
export function sanitizeRichTextHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== "string") return "";

  // Convert legacy <font color="..."> tags (from execCommand) into <span style="color:...">
  let normalized = rawHtml.replace(
    /<font\b[^>]*\bcolor=["']?([#a-zA-Z0-9(),.\s%-]+)["']?[^>]*>([\s\S]*?)<\/font>/gi,
    (_m, color, inner) => `<span style="color: ${String(color).trim()}">${inner}</span>`
  );

  // Strip dangerous tags and their content
  normalized = normalized.replace(/<(script|style|iframe|object|embed)\b[\s\S]*?<\/\1>/gi, "");

  // Keep only <br> and <span style="color: ...">
  normalized = normalized.replace(/<\/?([a-zA-Z0-9]+)\b([^>]*)>/g, (full, tagName, attrs) => {
    const tag = String(tagName).toLowerCase();
    const isClosing = full.startsWith("</");

    if (tag === "br") {
      return isClosing ? "" : "<br />";
    }

    if (tag === "span") {
      if (isClosing) return "</span>";
      const colorMatch = String(attrs || "").match(
        /color\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*[0-9.]+)?\s*\)|[a-zA-Z]{3,20})/i
      );
      if (colorMatch && colorMatch[1]) {
        return `<span style="color: ${colorMatch[1].trim()}">`;
      }
      return "<span>";
    }

    // Preserve line breaks from block tags like <div> or <p> when pasted/edited
    if ((tag === "div" || tag === "p") && isClosing) {
      return "<br />";
    }

    return "";
  });

  // Trim trailing <br />
  return normalized.replace(/(<br\s*\/?>\s*)+$/i, "");
}

export function stripHtmlTagsSimple(html: string): string {
  if (!html || typeof html !== "string") return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export const OSVID_BRAND_COLORS = [
  { label: "Osvid Brand Orange", value: "#F76001" },
  { label: "Osvid Brand Navy", value: "#0D1A6B" },
  { label: "Pure White", value: "#FFFFFF" },
  { label: "Deep Black", value: "#000000" },
  { label: "Slate Charcoal", value: "#334155" },
  { label: "Amber Gold", value: "#F59E0B" },
  { label: "Emerald Green", value: "#059669" },
] as const;
