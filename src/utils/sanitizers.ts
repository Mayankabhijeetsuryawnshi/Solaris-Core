import dompurify from "dompurify";

/**
 * Helper to resolve DOMPurify instance across both browser and Node/TSX environments.
 */
const getPurifier = () => {
  if (typeof (dompurify as any)?.sanitize === "function") {
    return dompurify;
  }
  if (typeof (dompurify as any)?.default?.sanitize === "function") {
    return (dompurify as any).default;
  }
  return dompurify;
};

/**
 * Utility to sanitize raw HTML strings to prevent XSS attacks while preserving
 * allowed formatting tags for markdown and code blocks.
 */
export const sanitizeHtml = (dirty: string): string => {
  if (!dirty) return "";
  try {
    const purifier = getPurifier();
    if (typeof purifier?.sanitize === "function") {
      return purifier.sanitize(dirty, {
        ALLOWED_TAGS: [
          "b", "i", "em", "strong", "code", "pre", "span", 
          "sup", "sub", "br", "p", "ul", "ol", "li", "a",
          "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "img", "div"
        ],
        ALLOWED_ATTR: ["class", "href", "target", "src", "alt", "referrerpolicy"],
        ALLOW_DATA_ATTR: false,
      });
    }
  } catch (err) {
    console.warn("HTML sanitization unavailable");
  }
  // Without a DOM, preserve text while preventing it from becoming markup.
  return dirty.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
};
