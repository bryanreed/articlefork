import type { Element, ElementContent, Root } from "hast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import unified from "unified";

const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .freeze();

const isHeading = /^h[1-6]$/;
const isSectionHeading = /^h[12]$/;
const isInsights = /^key insights\b/i;
const isFaq =
  /^(commonly asked questions|frequently asked questions|faqs?|questions and answers)\b/i;

export function getArticleText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  const text = value.trim();
  return /^(?:null$|undefined$|\[object Object\]$|\{\{)/.test(text) ? "" : text;
}

export function safeArticleUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }
  try {
    const url = new URL(value, "https://example.com/");
    if (url.protocol === "https:" || url.protocol === "http:") {
      return value.trim();
    }
  } catch {
    return undefined;
  }
}

function element(
  tagName: string,
  children: ElementContent[],
  properties: Element["properties"] = {}
): Element {
  return { type: "element", tagName, properties, children };
}

function rawText(node: ElementContent): string {
  if (node.type === "text") {
    return node.value;
  }
  if (node.type === "element") {
    return node.tagName === "br" ? " " : node.children.map(rawText).join("");
  }
  return "";
}

function text(node: Element): string {
  return rawText(node).replace(/\s+/g, " ").trim();
}

function* descendants(nodes: ElementContent[]): Generator<Element> {
  for (const node of nodes) {
    if (node.type === "element") {
      yield node;
      yield* descendants(node.children);
    }
  }
}

// Some Knowledge Graph exports store each table cell as its own paragraph.
function recoverComparisonTables(blocks: Element[], columns: number) {
  if (!Number.isInteger(columns) || columns < 2 || columns > 8) {
    return;
  }
  for (let index = 0; index < blocks.length; index++) {
    const heading = blocks[index];
    if (
      !/^h[234]$/.test(heading.tagName) ||
      !/\b(comparison|chart|table)\b/i.test(text(heading))
    ) {
      continue;
    }

    const cells: Element[] = [];
    let end = index + 1;
    while (blocks[end]?.tagName === "p") {
      const value = text(blocks[end]);
      if (!value || value.length > 180) {
        break;
      }
      cells.push(blocks[end++]);
    }

    if (
      cells.length < columns * 3 ||
      cells.length % columns !== 0 ||
      (blocks[end] && !isHeading.test(blocks[end].tagName)) ||
      cells
        .slice(0, columns)
        .some((cell) => text(cell).length > 65 || /[.!?]$/.test(text(cell)))
    ) {
      continue;
    }

    const rows: Element[] = [];
    for (let offset = 0; offset < cells.length; offset += columns) {
      rows.push(
        element(
          "tr",
          cells
            .slice(offset, offset + columns)
            .map((cell) => element(offset === 0 ? "th" : "td", cell.children))
        )
      );
    }
    blocks.splice(
      index + 1,
      cells.length,
      element(
        "table",
        [element("thead", rows.slice(0, 1)), element("tbody", rows.slice(1))],
        { ariaLabel: text(heading) }
      )
    );
  }
}

function formatInlineInsights(block: Element): Element {
  const prefix =
    block.tagName === "p" && rawText(block).match(/^\s*key insights\s*:\s*/i);
  if (!prefix) {
    return block;
  }

  let remaining = prefix[0].length;
  function stripPrefix(nodes: ElementContent[]): ElementContent[] {
    return nodes.flatMap((node) => {
      if (!remaining) {
        return [node];
      }
      if (node.type === "text") {
        const value = node.value.slice(remaining);
        remaining = Math.max(0, remaining - node.value.length);
        return value ? [{ ...node, value }] : [];
      }
      if (node.type === "element" && node.children.length) {
        const children = stripPrefix(node.children);
        return children.length ? [{ ...node, children }] : [];
      }
      return [node];
    });
  }

  const children = stripPrefix(block.children);
  return element("section", [
    element("insights-label", []),
    ...(children.length ? [{ ...block, children }] : []),
  ]);
}

function formatSection(section: Element[]): Element[] {
  const [heading, ...body] = section;
  if (heading.tagName === "h2" && isInsights.test(text(heading))) {
    return [element("section", section)];
  }
  if (heading.tagName !== "h2" || !isFaq.test(text(heading))) {
    return section.map(formatInlineInsights);
  }

  const blocks = [heading];
  let firstQuestion = true;
  for (let index = 0; index < body.length; index++) {
    const question = body[index];
    if (question.tagName !== "h3" || !text(question).endsWith("?")) {
      blocks.push(formatInlineInsights(question));
      continue;
    }

    let end = index + 1;
    while (body[end] && body[end].tagName !== "h3") {
      end++;
    }
    if (end === index + 1) {
      blocks.push(question);
      continue;
    }

    blocks.push(
      element(
        "details",
        [
          element("summary", question.children),
          element("div", body.slice(index + 1, end).map(formatInlineInsights)),
        ],
        { open: firstQuestion }
      )
    );
    firstQuestion = false;
    index = end - 1;
  }
  return blocks;
}

export function parseArticleMarkdown(
  markdown: string,
  articleId: string,
  flatTableColumns: number
) {
  const source = markdown.replace(/\u00a0/g, " ");
  const tree = markdownProcessor.runSync(
    markdownProcessor.parse(source)
  ) as Root;
  const blocks = tree.children.filter(
    (node): node is Element => node.type === "element"
  );
  const title = blocks[0]?.tagName === "h1" ? blocks.shift() : undefined;
  if (title) {
    for (const node of descendants(blocks)) {
      if (node.tagName === "h1") {
        node.tagName = "h2";
      }
    }
  }
  const words = blocks.map(rawText).join(" ").trim().split(/\s+/).length;

  recoverComparisonTables(blocks, flatTableColumns);

  const sections: Element[][] = [];
  for (const block of blocks) {
    if (!sections.length || isSectionHeading.test(block.tagName)) {
      sections.push([]);
    }
    sections[sections.length - 1].push(block);
  }
  const content = sections.flatMap(formatSection);
  const elements = [...descendants(content)];
  const headings = elements
    .filter((node) => node.tagName === "h2")
    .map((node, index) => {
      const label = text(node);
      const slug = label
        .toLowerCase()
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .slice(0, 70)
        .replace(/^-|-$/g, "");
      const id = `${articleId}-${index + 1}${slug ? `-${slug}` : ""}`;
      node.properties = { ...node.properties, id };
      return { label, id };
    });

  const description = elements.find((node) => node.tagName === "p");

  return {
    title,
    content,
    headings,
    minutes: Math.max(1, Math.ceil(words / 220)),
    description: description ? text(description) : "",
  };
}
