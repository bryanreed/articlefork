import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { PuckComponent } from "@puckeditor/core";
import {
  backgroundColors,
  EntityField,
  getCanonicalUrl,
  getThemeColorCssValue,
  msg,
  pt,
  resolveComponentData,
  ThemeOptions,
  themeManagerCn,
  useTemplateProps,
} from "@yext/visual-editor";
import type {
  SectionConfig,
  ThemeColor,
  TranslatableString,
  YextComponentConfig,
  YextEntityField,
  YextFields,
} from "@yext/visual-editor";
import {
  findField,
  MaybeRTF,
} from "@yext/visual-editor/section-library-support";
import { useTranslation } from "react-i18next";
import sanitizeHtml from "sanitize-html";
import showdown from "showdown";
import { Background } from "../shared/sectionSupport/atoms/background.tsx";
import { Body, bodyVariants } from "../shared/sectionSupport/atoms/body.tsx";
import { Heading } from "../shared/sectionSupport/atoms/heading.tsx";
import { PageSection } from "../shared/sectionSupport/atoms/pageSection.tsx";
import { VisibilityWrapper } from "../shared/sectionSupport/atoms/visibilityWrapper.tsx";

export type ArticleSectionProps = {
  data: {
    title: YextEntityField<TranslatableString>;
    markdown: YextEntityField<TranslatableString>;
    audienceQuestion: YextEntityField<TranslatableString>;
    eyebrow: TranslatableString;
  };
  styles: {
    backgroundColor?: ThemeColor;
    heroBackgroundColor?: ThemeColor;
    accentColor?: ThemeColor;
    showTableOfContents?: boolean;
  };
  liveVisibility: boolean;
};

const defaultTitle: YextEntityField<TranslatableString> = {
  field: "name",
  constantValue: "",
  constantValueEnabled: false,
};

const markdownConverter = new showdown.Converter();
markdownConverter.setFlavor("github");
markdownConverter.setOption("noHeaderId", true);

const articleHtmlOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    "del",
    "details",
    "img",
    "summary",
  ],
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    a: ["href", "name", "title"],
    details: ["open"],
    h2: ["id"],
    ol: ["start"],
  },
};

const articleFields: YextFields<ArticleSectionProps> = {
  data: {
    type: "object",
    label: msg("fields.data", "Data"),
    objectFields: {
      title: {
        type: "entityField",
        label: msg("fields.articleTitle", "Article Title"),
        filter: { types: ["type.string"] },
      },
      markdown: {
        type: "entityField",
        label: msg("fields.articleMarkdown", "Article Markdown"),
        filter: {},
        disableConstantValueToggle: true,
      },
      audienceQuestion: {
        type: "entityField",
        label: msg("fields.audienceQuestion", "Audience Question"),
        filter: { types: ["type.string"] },
      },
      eyebrow: {
        type: "translatableString",
        label: msg("fields.articleEyebrow", "Eyebrow"),
      },
    },
  },
  styles: {
    type: "object",
    label: msg("fields.styles", "Styles"),
    objectFields: {
      backgroundColor: {
        type: "basicSelector",
        label: msg("fields.backgroundColor", "Background Color"),
        options: "BACKGROUND_COLOR",
      },
      heroBackgroundColor: {
        type: "basicSelector",
        label: msg(
          "fields.articleHeroBackgroundColor",
          "Hero Background Color"
        ),
        options: "BACKGROUND_COLOR",
      },
      accentColor: {
        type: "basicSelector",
        label: msg("fields.accentColor", "Accent Color"),
        options: "BACKGROUND_COLOR",
      },
      showTableOfContents: {
        type: "radio",
        label: msg("fields.showTableOfContents", "Show Table of Contents"),
        options: ThemeOptions.SHOW_HIDE,
      },
    },
  },
  liveVisibility: {
    type: "radio",
    label: msg("fields.visibleOnLivePage", "Visible on Live Page"),
    options: [
      { label: msg("fields.options.show", "Show"), value: true },
      { label: msg("fields.options.hide", "Hide"), value: false },
    ],
  },
};

const contentsLinkClass =
  "block w-full rounded-button-borderRadius px-3 py-2 text-start text-body-sm-fontSize hover:bg-[color:color-mix(in_srgb,currentColor_5%,transparent)] focus-visible:outline focus-visible:outline-2";

function getArticleValue(value: unknown): string {
  if (
    typeof value !== "string" ||
    /^(?:null$|undefined$|\[object Object\]$|\{\{)/.test(value.trim())
  ) {
    return "";
  }
  return value;
}

const ArticleComponent: PuckComponent<ArticleSectionProps> = ({
  data,
  styles,
  id,
  puck,
}) => {
  const { t, i18n } = useTranslation();
  const templateProps = useTemplateProps<{
    document: Record<string, unknown> & {
      siteDomain?: string;
      locale?: string;
    };
    path?: string;
  }>();
  const streamDocument = templateProps.document;
  const sectionId = useId();
  const articleId = `article-${(id || sectionId).replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const articleField = (data.markdown.field ?? "").replace(/\.html$/, "");
  const content = articleField
    ? findField<unknown>(streamDocument, articleField)
    : undefined;
  const markdown =
    content && typeof content === "object" && "markdown" in content
      ? content.markdown
      : content;
  const html = useMemo(
    () =>
      typeof markdown === "string" && markdown.trim()
        ? sanitizeHtml(markdownConverter.makeHtml(markdown), articleHtmlOptions)
        : "",
    [markdown]
  );
  const contentRef = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<HTMLHeadingElement[]>([]);
  const showTableOfContents = styles.showTableOfContents ?? true;

  useEffect(() => {
    if (!showTableOfContents) {
      setHeadings([]);
      return;
    }
    const sectionHeadings = Array.from(
      contentRef.current?.querySelectorAll<HTMLHeadingElement>(
        ".ve-article-content h2"
      ) ?? []
    ).filter((heading) => heading.textContent?.trim());
    setHeadings(sectionHeadings);
  }, [html, showTableOfContents]);

  if (!html.trim()) {
    return puck.isEditing ? (
      <PageSection background={styles.backgroundColor}>
        <Body>
          {pt(
            "article.empty",
            "Select a Knowledge Graph Markdown field to display an article."
          )}
        </Body>
      </PageSection>
    ) : (
      <></>
    );
  }

  const titleField = data.title ?? defaultTitle;
  const title = getArticleValue(
    resolveComponentData(titleField, i18n.language, streamDocument)
  ).trim();
  const titleId = `${articleId}-title`;
  const question = getArticleValue(
    resolveComponentData(data.audienceQuestion, i18n.language, streamDocument)
  ).trim();
  const eyebrow = getArticleValue(
    resolveComponentData(data.eyebrow, i18n.language, streamDocument)
  ).trim();
  const accent = styles.accentColor ?? backgroundColors.color2.value;
  const accentColor = getThemeColorCssValue(accent);
  const showContents = showTableOfContents && headings.length > 1;
  const canonicalUrl =
    streamDocument.siteDomain && templateProps.path
      ? getCanonicalUrl(templateProps)
      : undefined;
  return (
    <article
      id={articleId}
      aria-labelledby={title ? titleId : undefined}
      itemScope
      itemType="https://schema.org/Article"
    >
      <meta
        itemProp="inLanguage"
        content={streamDocument.locale ?? i18n.language}
      />
      {canonicalUrl && <link itemProp="mainEntityOfPage" href={canonicalUrl} />}
      {(eyebrow || title || question) && (
        <PageSection
          as="header"
          background={
            styles.heroBackgroundColor ?? backgroundColors.color1.value
          }
          className="space-y-6"
          outerClassName="border-b-8"
          outerStyle={{ borderColor: accentColor }}
        >
          {eyebrow && (
            <Background
              background={accent}
              className="inline-flex rounded-full px-4 py-2 font-body-fontFamily text-body-xs-fontSize font-bold uppercase tracking-wider"
            >
              {eyebrow}
            </Background>
          )}
          {title && (
            <EntityField
              displayName={pt("fields.articleTitle", "Article Title")}
              fieldId={titleField.field}
              constantValueEnabled={titleField.constantValueEnabled}
            >
              <Heading
                level={1}
                id={titleId}
                itemProp="headline"
                className="max-w-[26ch] text-balance break-words"
              >
                {title}
              </Heading>
            </EntityField>
          )}
          {question && (
            <div
              className={themeManagerCn(
                "max-w-[60rem]",
                title &&
                  "border-t border-[color:color-mix(in_srgb,currentColor_30%,transparent)] pt-6 sm:pt-7"
              )}
            >
              <EntityField
                displayName={pt("fields.audienceQuestion", "Audience Question")}
                fieldId={data.audienceQuestion.field}
                constantValueEnabled={
                  data.audienceQuestion.constantValueEnabled
                }
              >
                <div
                  className="mb-2.5 font-body-fontFamily text-body-xs-fontSize font-bold uppercase leading-snug tracking-widest sm:mb-3"
                  style={{
                    color: `color-mix(in srgb, ${accentColor} 65%, currentColor)`,
                  }}
                >
                  {t("article.questionLabel", "The question we're answering")}
                </div>
                <Body
                  variant="lg"
                  className="max-w-[56rem] font-medium leading-snug tracking-tight [overflow-wrap:anywhere] [text-wrap:pretty] lg:text-[length:calc((var(--fontSize-body-fontSize)_+_2px)*1.25)]"
                >
                  {question}
                </Body>
              </EntityField>
            </div>
          )}
        </PageSection>
      )}

      <PageSection
        as="div"
        background={styles.backgroundColor}
        className={themeManagerCn(
          bodyVariants(),
          "grid items-start gap-8",
          showContents &&
            "lg:grid-cols-[minmax(0,1fr)_minmax(13rem,17rem)] lg:gap-12"
        )}
      >
        {showContents && (
          <aside className="rounded-image-borderRadius border border-[color:color-mix(in_srgb,currentColor_20%,transparent)] p-5 lg:sticky lg:top-8 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:rounded-none lg:border-0 lg:border-s-2 lg:py-5">
            <nav aria-labelledby={`${articleId}-contents`}>
              <Heading
                level={4}
                semanticLevelOverride="span"
                id={`${articleId}-contents`}
                className="mb-3"
              >
                {t("article.contents", "In this article")}
              </Heading>
              <ol className="space-y-1">
                {headings.map((heading, index) => (
                  <li key={index}>
                    {heading.id ? (
                      <a
                        href={`#${encodeURIComponent(heading.id)}`}
                        className={contentsLinkClass}
                      >
                        {heading.textContent}
                      </a>
                    ) : (
                      <button
                        type="button"
                        className={contentsLinkClass}
                        onClick={() =>
                          heading.scrollIntoView({ block: "start" })
                        }
                      >
                        {heading.textContent}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        )}

        <div
          ref={contentRef}
          className="min-w-0 max-w-[85ch] lg:col-start-1 lg:row-start-1"
        >
          <EntityField
            displayName={pt("fields.articleMarkdown", "Article Markdown")}
            fieldId={articleField}
            constantValueEnabled={false}
          >
            <MaybeRTF
              data={{ html }}
              itemProp="articleBody"
              className="ve-article-content"
            />
          </EntityField>
        </div>
      </PageSection>
    </article>
  );
};

export const ArticleSection: YextComponentConfig<ArticleSectionProps> = {
  label: msg("components.article", "Article"),
  fields: articleFields,
  defaultProps: {
    data: {
      title: defaultTitle,
      markdown: {
        field: "c_content",
        constantValue: "",
        constantValueEnabled: false,
      },
      audienceQuestion: {
        field: "c_brandScoutQuery",
        constantValue: "",
        constantValueEnabled: false,
      },
      eyebrow: "",
    },
    styles: {
      backgroundColor: backgroundColors.background1.value,
      heroBackgroundColor: backgroundColors.color1.value,
      accentColor: backgroundColors.color2.value,
      showTableOfContents: true,
    },
    liveVisibility: true,
  },
  render: (props) => (
    <VisibilityWrapper
      liveVisibility={props.liveVisibility}
      isEditing={props.puck.isEditing}
    >
      <ArticleComponent {...props} />
    </VisibilityWrapper>
  ),
};

export const config: SectionConfig = {
  id: "ArticleSection",
  displayName: "Article",
  description:
    "Displays a Markdown article with theme styling and contents navigation.",
  pageSetTypes: ["ENTITY"],
  category: "Page Sections",
};
