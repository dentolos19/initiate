import { escapeAttrValue, FilterXSS, getDefaultWhiteList } from "xss";

const embedSource = /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\//;
const whiteList = getDefaultWhiteList();
whiteList.div = [...(whiteList.div ?? []), "data-youtube-video"];
whiteList.iframe = ["allow", "allowfullscreen", "frameborder", "height", "src", "width"];

const filter = new FilterXSS({
  whiteList,
  stripIgnoreTagBody: ["script", "style"],
  onTagAttr(tag, name, value) {
    // Only the rich text editor's YouTube embeds may load a frame.
    if (tag === "iframe" && name === "src") return embedSource.test(value) ? `src="${escapeAttrValue(value)}"` : "";
  },
});

/** Removes scripts, event handlers, and unsafe URLs from user or notification HTML before it is rendered. */
export function sanitizeHtml(html: string) {
  return filter.process(html);
}

const textFilter = new FilterXSS({
  whiteList: {},
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style"],
  escapeHtml: (text) => text,
});
const entities: Record<string, string> = { amp: "&", apos: "'", gt: ">", lt: "<", nbsp: " ", quot: '"', "#39": "'" };

/** Reads HTML as plain text, for previews that React renders as text. */
export function toPlainText(html: string) {
  return textFilter
    .process(html.replace(/<(br|\/(p|div|li|h[1-6]|blockquote|pre))\b/gi, " $&"))
    .replace(/&(#39|[a-z]+);/g, (entity, name: string) => entities[name] ?? entity)
    .replace(/\s+/g, " ")
    .trim();
}
