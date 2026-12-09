import { Render } from "@puckeditor/core";
import { fireEvent, render, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ArticleSection } from "../library/sections/ArticleSection.tsx";
import { VisualEditorProvider } from "./TestVisualEditorProvider.tsx";

const config = { components: { ArticleSection } };
const defaults = ArticleSection.defaultProps!;
const entityName = "Seasonal Menu & News";

function article(
  content?: string | { markdown: string },
  question?: string,
  field = defaults.data.markdown.field,
  styles = defaults.styles
) {
  return (
    <VisualEditorProvider
      templateProps={{
        path: "articles/seasonal-menu.html",
        document: {
          locale: "en",
          siteDomain: "example.com",
          name: entityName,
          c_content: content,
          c_brandScoutQuery: question,
        },
      }}
    >
      <Render
        config={config}
        data={{
          root: { props: {} },
          content: [
            {
              type: "ArticleSection",
              props: {
                ...defaults,
                data: {
                  ...defaults.data,
                  markdown: { ...defaults.data.markdown, field },
                },
                styles,
                id: "seasonal-menu",
              },
            },
          ],
        }}
      />
    </VisualEditorProvider>
  );
}

describe("Article", () => {
  it("renders the Name as the hero title and converts the Markdown field in static output", () => {
    const source = `
# The seasonal menu & more

**Key Insights:** Try the latest options.

## Menu Comparison

| Item | Status |
| --- | --- |
| Sandwich | Available |

## FAQs

### What is new?

The spring menu. [Read the menu](/menu).

<script>throw new Error('Article script')</script>
<img src="/sandwich.jpg" alt="Sandwich" onerror="alert(1)">
`;
    const markup = renderToStaticMarkup(
      article({ markdown: source }, "What is on the current menu?")
    );
    const doc = new DOMParser().parseFromString(markup, "text/html");
    const title = doc.querySelector('header h1[itemprop="headline"]');
    expect(title?.textContent).toBe(entityName);
    expect(doc.querySelector("article")?.getAttribute("aria-labelledby")).toBe(
      title?.id
    );
    const body = doc.querySelector('[itemprop="articleBody"]');
    expect(body?.querySelector("h1")?.textContent).toBe(
      "The seasonal menu & more"
    );
    expect(body?.querySelector("p strong")?.textContent).toBe("Key Insights:");
    expect(body?.querySelector("table td")?.textContent).toBe("Sandwich");
    expect(body?.querySelector("h3")?.textContent).toBe("What is new?");
    expect(body?.querySelector('a[href="/menu"]')).toBeTruthy();
    expect(body?.querySelector('img[alt="Sandwich"]')).toBeTruthy();
    expect(body?.querySelector("script, [onerror]")).toBeNull();
    expect(markup).toContain("What is on the current menu?");
    expect(markup).toContain("https://example.com/articles/seasonal-menu.html");
  });

  it("navigates to existing headings without changing article markup", () => {
    const source =
      '# Title\n\n<h2 id="section-one">Section one</h2>\n\n## Section two';
    const { container, getByRole } = render(article(source));
    const body = container.querySelector<HTMLDivElement>(
      "[itemprop=articleBody]"
    )!;
    const nav = within(getByRole("navigation", { name: "In this article" }));
    const initialHtml = body.innerHTML;
    const secondHeading = body.querySelectorAll("h2")[1];
    const scrollIntoView = vi.fn();
    secondHeading.scrollIntoView = scrollIntoView;

    expect(
      nav.getByRole("link", { name: "Section one" }).getAttribute("href")
    ).toBe("#section-one");
    fireEvent.click(nav.getByRole("button", { name: "Section two" }));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    expect(body.innerHTML).toBe(initialHtml);
  });

  it("can hide and restore the table of contents without changing the article", () => {
    const source = "## Section one\n\n## Section two";
    const { container, queryByRole, rerender } = render(article(source));
    const contents = () =>
      queryByRole("navigation", { name: "In this article" });
    const bodyHtml = () =>
      container.querySelector('[itemprop="articleBody"]')?.innerHTML;
    const initialHtml = bodyHtml();

    expect(contents()).toBeTruthy();
    rerender(
      article(source, undefined, undefined, {
        ...defaults.styles,
        showTableOfContents: false,
      })
    );
    expect(contents()).toBeNull();
    expect(bodyHtml()).toBe(initialHtml);

    rerender(article(source, undefined, undefined, {}));
    expect(contents()).toBeTruthy();
  });

  it.each(["c_content.markdown", "c_content.html"])(
    "uses the Markdown value for a saved %s mapping",
    (field) => {
      const source = "# Title\n\nArticle body";
      expect(
        renderToStaticMarkup(article({ markdown: source }, undefined, field))
      ).toContain("<p>Article body</p>");
    }
  );

  it("omits the section when the stream has no Markdown", () => {
    const markup = renderToStaticMarkup(article());
    expect(markup).not.toContain("<article");
  });
});
