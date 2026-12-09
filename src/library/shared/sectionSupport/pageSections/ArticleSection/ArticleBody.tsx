import { createElement } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { ElementContent } from "hast";
import type { HeadingLevel, ThemeColor } from "@yext/visual-editor";
import { Body } from "../../atoms/body.tsx";
import { Background } from "../../atoms/background.tsx";
import { Heading } from "../../atoms/heading.tsx";
import { safeArticleUrl } from "./articleMarkdown.ts";

type ArticleBodyStyles = {
  insightsBackground: ThemeColor;
  accentStyle: CSSProperties;
  insightsLabel: string;
  tableLabel: string;
};

const blockSpacing = "my-6 first:mt-0 last:mb-0";
const faqIcon = "h-8 w-8 shrink-0 place-items-center rounded-full text-xl";

export function renderArticleNodes(
  nodes: ElementContent[],
  styles: ArticleBodyStyles
): ReactNode[] {
  return nodes.map((node, index): ReactNode => {
    if (node.type === "text") {
      return node.value;
    }
    if (node.type !== "element") {
      return null;
    }

    const { tagName, properties = {} } = node;
    const children = renderArticleNodes(node.children, styles);
    const heading = /^h([1-6])$/.exec(tagName);
    if (heading) {
      const level = Number(heading[1]) as HeadingLevel;
      return (
        <Heading
          key={index}
          level={level}
          id={typeof properties.id === "string" ? properties.id : undefined}
          className={
            level === 2
              ? "mb-6 mt-12 scroll-mt-28 border-t border-[color:color-mix(in_srgb,currentColor_20%,transparent)] pt-6 first:mt-0 first:border-0 first:pt-0 lg:mt-16"
              : "mb-4 mt-8 first:mt-0"
          }
        >
          {children}
        </Heading>
      );
    }

    switch (tagName) {
      case "p":
        return (
          <Body key={index} className={`${blockSpacing} leading-relaxed`}>
            {children}
          </Body>
        );
      case "a": {
        const href = safeArticleUrl(properties.href);
        return href ? (
          <a
            key={index}
            href={href}
            className="font-semibold underline underline-offset-4"
            title={
              typeof properties.title === "string"
                ? properties.title
                : undefined
            }
          >
            {children}
          </a>
        ) : (
          children
        );
      }
      case "img": {
        const src = safeArticleUrl(properties.src);
        const alt = typeof properties.alt === "string" ? properties.alt : "";
        return src ? (
          <img
            key={index}
            src={src}
            alt={alt}
            itemProp="image"
            loading="lazy"
            decoding="async"
            className="mx-auto my-8 h-auto max-w-full rounded-image-borderRadius"
          />
        ) : (
          alt
        );
      }
      case "section":
        return (
          <Background
            key={index}
            as="section"
            background={styles.insightsBackground}
            className="mb-12 mt-8 rounded-image-borderRadius border-s-[6px] p-6 first:mt-0 sm:p-8 lg:p-10"
            style={{ borderColor: styles.accentStyle.backgroundColor }}
          >
            {children}
          </Background>
        );
      case "insights-label":
        return (
          <Heading
            key={index}
            level={3}
            semanticLevelOverride="span"
            className="mb-4 flex items-center gap-3"
          >
            <span
              aria-hidden="true"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-base"
              style={styles.accentStyle}
            >
              ✓
            </span>
            {styles.insightsLabel}
          </Heading>
        );
      case "details":
        return (
          <details
            key={index}
            open={properties.open === true}
            className="group border-b border-[color:color-mix(in_srgb,currentColor_20%,transparent)]"
          >
            {children}
          </details>
        );
      case "summary":
        return (
          <summary
            className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold focus-visible:outline focus-visible:outline-2 [&::-webkit-details-marker]:hidden"
            key={index}
          >
            <span>{children}</span>
            <span
              aria-hidden="true"
              className={`${faqIcon} grid bg-[color-mix(in_srgb,currentColor_8%,transparent)] group-open:hidden`}
            >
              +
            </span>
            <span
              aria-hidden="true"
              className={`${faqIcon} hidden group-open:grid`}
              style={styles.accentStyle}
            >
              −
            </span>
          </summary>
        );
      case "div":
        return (
          <div key={index} className="pb-5 sm:pe-12">
            {children}
          </div>
        );
      case "table":
        return (
          <div
            key={index}
            role="region"
            aria-label={String(properties.ariaLabel ?? styles.tableLabel)}
            tabIndex={0}
            className={`${blockSpacing} overflow-x-auto rounded-image-borderRadius border border-[color:color-mix(in_srgb,currentColor_20%,transparent)]`}
          >
            <table className="w-full min-w-[32rem] border-collapse text-start text-body-sm-fontSize">
              {children}
            </table>
          </div>
        );
      case "thead":
        return (
          <thead
            key={index}
            className="bg-palette-quaternary text-palette-quaternary-contrast"
          >
            {children}
          </thead>
        );
      case "tbody":
        return (
          <tbody
            key={index}
            className="[&>tr:nth-child(even)]:bg-[color-mix(in_srgb,currentColor_5%,transparent)]"
          >
            {children}
          </tbody>
        );
      case "th":
        return (
          <th key={index} scope="col" className="p-4 text-start align-top">
            {children}
          </th>
        );
      case "td":
        return (
          <td
            key={index}
            className="border-t border-[color:color-mix(in_srgb,currentColor_20%,transparent)] p-4 align-top first:font-semibold"
          >
            {children}
          </td>
        );
      case "ul":
        return (
          <ul
            key={index}
            className={`${blockSpacing} list-disc space-y-2 ps-6`}
          >
            {children}
          </ul>
        );
      case "ol":
        return (
          <ol
            key={index}
            start={
              typeof properties.start === "number"
                ? properties.start
                : undefined
            }
            className={`${blockSpacing} list-decimal space-y-2 ps-6`}
          >
            {children}
          </ol>
        );
      case "blockquote":
        return (
          <blockquote
            key={index}
            className={`${blockSpacing} rounded-e-image-borderRadius border-s-4 border-[color:color-mix(in_srgb,currentColor_20%,transparent)] bg-[color-mix(in_srgb,currentColor_5%,transparent)] p-6`}
          >
            {children}
          </blockquote>
        );
      case "hr":
        return (
          <hr
            key={index}
            className="my-10 border-[color:color-mix(in_srgb,currentColor_20%,transparent)]"
          />
        );
      case "pre":
        return (
          <pre
            key={index}
            className={`${blockSpacing} overflow-x-auto rounded-image-borderRadius bg-[color-mix(in_srgb,currentColor_5%,transparent)] p-5 text-sm`}
          >
            {children}
          </pre>
        );
      case "code":
        return (
          <code
            key={index}
            className="rounded bg-[color-mix(in_srgb,currentColor_5%,transparent)] px-1 py-0.5 [pre>&]:bg-transparent [pre>&]:p-0"
          >
            {children}
          </code>
        );
      case "input":
        return (
          <input
            key={index}
            type="checkbox"
            checked={properties.checked === true}
            disabled
            className="me-2"
          />
        );
      default:
        // Only nodes emitted by the Markdown parser and editorial transforms reach this renderer.
        return createElement(
          tagName,
          { key: index },
          children.length ? children : undefined
        );
    }
  });
}
