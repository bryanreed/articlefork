import { Render } from "@puckeditor/core";
import { backgroundColors } from "@yext/visual-editor";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArticleSection } from "../library/sections/ArticleSection.tsx";
import { VisualEditorProvider } from "./TestVisualEditorProvider.tsx";

const config = { components: { ArticleSection } };

function renderArticle(
  markdown?: string,
  question?: string,
  styles = ArticleSection.defaultProps!.styles
) {
  const html = renderToStaticMarkup(
    <VisualEditorProvider
      templateProps={{
        path: "articles/seasonal-menu.html",
        document: {
          locale: "en",
          siteDomain: "example.com",
          c_content: { markdown },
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
                ...ArticleSection.defaultProps!,
                styles,
                id: "seasonal-menu",
              },
            },
          ],
        }}
      />
    </VisualEditorProvider>
  );
  return new DOMParser().parseFromString(html, "text/html").body;
}

describe("Article static render", () => {
  it("renders mapped Markdown, editorial content, and matching anchors in the initial HTML", () => {
    const article = renderArticle(
      `The **seasonal** menu
=====================

**Key Insights:** Try the *latest* options.

## Menu Comparison

Menu

Season

Availability

Item A

Spring

Today

Item B

Summer

Soon

## FAQs

### What is new?

The spring menu.

### Where can I find it?

Check the [menu](/menu), or [this unsafe URL](javascript:alert%281%29).

## Menu Comparison

| Item | Status |
| ---- | ------ |
| A | Available |
`,
      "What is on the current menu?"
    );

    expect(article.querySelector("h1 strong")?.textContent).toBe("seasonal");
    expect(article.querySelector("header")?.textContent).toContain(
      "What is on the current menu?"
    );
    expect(article.querySelector("header")?.textContent).toContain(
      "1 min read"
    );
    expect(article.querySelector("section em")?.textContent).toBe("latest");
    expect(
      article.querySelector("article section.bg-palette-tertiary")
    ).toBeTruthy();
    expect(article.querySelector("thead.bg-palette-quaternary")).toBeTruthy();
    expect(article.querySelectorAll("table")).toHaveLength(2);
    expect(article.querySelectorAll("table th[scope=col]")).toHaveLength(5);
    expect(
      article.querySelectorAll("[aria-label='Menu Comparison'] tbody tr")
    ).toHaveLength(2);
    expect(article.querySelectorAll("details")).toHaveLength(2);
    expect(
      article.querySelector("details[open] summary")?.textContent
    ).toContain("What is new?");
    expect(article.querySelector("a[href='/menu']")?.textContent).toBe("menu");
    expect(article.querySelector("a[href^='javascript:']")).toBeNull();
    expect(
      article.querySelector("[itemprop=articleBody]")?.textContent
    ).toContain("The spring menu.");
    expect(
      article.querySelector("[itemprop=mainEntityOfPage]")?.getAttribute("href")
    ).toBe("https://example.com/articles/seasonal-menu.html");
    const targets = [...article.querySelectorAll("nav a")].map((link) =>
      link.getAttribute("href")?.slice(1)
    );
    expect(targets).toHaveLength(3);
    expect(new Set(targets).size).toBe(targets.length);
    for (const id of targets) {
      expect(article.querySelector(`h2[id='${id}']`)).toBeTruthy();
    }
    expect(article.querySelector("script")).toBeNull();
  });

  it("omits empty mappings and optional navigation from live markup", () => {
    expect(
      renderArticle("{{c_content.markdown}}").querySelector("article")
    ).toBeNull();
    const article = renderArticle(
      "# Title\n\n## One section\n\nArticle body",
      "{{c_brandScoutQuery}}"
    );
    expect(article.querySelector("header")?.textContent).toBe(
      "Title1 min read"
    );
    expect(article.querySelector("nav")).toBeNull();
  });

  it("uses the selected Insights background when provided", () => {
    const markdown = "# Title\n\n**Key Insights:** Try the latest options.";
    const article = renderArticle(markdown, undefined, {
      insightsBackgroundColor: backgroundColors.background3.value,
    });
    expect(
      article.querySelector("article section.bg-palette-secondary-light")
    ).toBeTruthy();
  });
});
