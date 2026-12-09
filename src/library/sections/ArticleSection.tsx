import { useId } from "react";
import type { PuckComponent } from "@puckeditor/core";
import {
  backgroundColors,
  EntityField,
  getCanonicalUrl,
  getThemeColorCssValue,
  msg,
  pt,
  resolveComponentData,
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
import { useTranslation } from "react-i18next";
import { Background } from "../shared/sectionSupport/atoms/background.tsx";
import { Body, bodyVariants } from "../shared/sectionSupport/atoms/body.tsx";
import { Heading } from "../shared/sectionSupport/atoms/heading.tsx";
import { PageSection } from "../shared/sectionSupport/atoms/pageSection.tsx";
import { VisibilityWrapper } from "../shared/sectionSupport/atoms/visibilityWrapper.tsx";
import { renderArticleNodes } from "../shared/sectionSupport/pageSections/ArticleSection/ArticleBody.tsx";
import {
  getArticleText,
  parseArticleMarkdown,
} from "../shared/sectionSupport/pageSections/ArticleSection/articleMarkdown.ts";

export type ArticleSectionProps = {
  data: {
    markdown: YextEntityField<TranslatableString>;
    audienceQuestion: YextEntityField<TranslatableString>;
    eyebrow: TranslatableString;
    flatTableColumns: number;
  };
  styles: {
    backgroundColor?: ThemeColor;
    heroBackgroundColor?: ThemeColor;
    accentColor?: ThemeColor;
    insightsBackgroundColor?: ThemeColor;
  };
  liveVisibility: boolean;
};

const articleFields: YextFields<ArticleSectionProps> = {
  data: {
    type: "object",
    label: msg("fields.data", "Data"),
    objectFields: {
      markdown: {
        type: "entityField",
        label: msg("fields.articleMarkdown", "Article Markdown"),
        filter: { types: ["type.string"] },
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
      flatTableColumns: {
        type: "number",
        label: msg(
          "fields.flatTableColumns",
          "Flattened Table Columns (0 to disable)"
        ),
        min: 0,
        max: 8,
        step: 1,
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
      insightsBackgroundColor: {
        type: "basicSelector",
        label: msg(
          "fields.insightsBackgroundColor",
          "Insights Background Color"
        ),
        options: "BACKGROUND_COLOR",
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
  const markdown = getArticleText(
    resolveComponentData(data.markdown, i18n.language, streamDocument)
  );
  const article = parseArticleMarkdown(
    markdown,
    articleId,
    data.flatTableColumns
  );

  if (!article.title && !article.content.length) {
    return puck.isEditing ? (
      <PageSection background={styles.backgroundColor}>
        <Body>
          {pt(
            "article.empty",
            "Select a Knowledge Graph field or enter Markdown to display an article."
          )}
        </Body>
      </PageSection>
    ) : (
      <></>
    );
  }

  const question = getArticleText(
    resolveComponentData(data.audienceQuestion, i18n.language, streamDocument)
  );
  const eyebrow = getArticleText(
    resolveComponentData(data.eyebrow, i18n.language, streamDocument)
  );
  const accent = styles.accentColor ?? backgroundColors.color2.value;
  const accentColor = getThemeColorCssValue(accent);
  const bodyStyles = {
    accentStyle: {
      backgroundColor: accentColor,
      color: getThemeColorCssValue(accent.contrastingColor),
    },
    insightsBackground:
      styles.insightsBackgroundColor ?? backgroundColors.color3.value,
    insightsLabel: t("article.keyInsights", "Key Insights"),
    tableLabel: t("article.comparisonTable", "Comparison table"),
  };
  const showContents = article.headings.length > 1;
  const canonicalUrl =
    streamDocument.siteDomain && templateProps.path
      ? getCanonicalUrl(templateProps)
      : undefined;
  return (
    <article
      id={articleId}
      aria-labelledby={article.title ? `${articleId}-title` : undefined}
      itemScope={!!article.title}
      itemType={article.title ? "https://schema.org/Article" : undefined}
    >
      {article.title && (
        <>
          <meta
            itemProp="inLanguage"
            content={streamDocument.locale ?? i18n.language}
          />
          {article.description && (
            <meta itemProp="description" content={article.description} />
          )}
          {canonicalUrl && (
            <link itemProp="mainEntityOfPage" href={canonicalUrl} />
          )}
        </>
      )}
      {article.title && (
        <PageSection
          as="header"
          background={
            styles.heroBackgroundColor ?? backgroundColors.color1.value
          }
          outerClassName="border-b-8"
          outerStyle={{ borderColor: accentColor }}
        >
          {eyebrow && (
            <Background
              background={accent}
              className="mb-6 inline-flex rounded-full px-4 py-2 font-body-fontFamily text-body-xs-fontSize font-bold uppercase tracking-wider"
            >
              {eyebrow}
            </Background>
          )}
          <Heading
            level={1}
            id={`${articleId}-title`}
            itemProp="headline"
            className="max-w-[26ch] text-balance break-words"
          >
            {renderArticleNodes(article.title.children, bodyStyles)}
          </Heading>
          {question && (
            <div className="mt-6 max-w-[65ch] border-t border-[color:color-mix(in_srgb,currentColor_30%,transparent)] pt-6 sm:mt-8 sm:pt-7">
              <EntityField
                displayName={pt("fields.audienceQuestion", "Audience Question")}
                fieldId={data.audienceQuestion.field}
                constantValueEnabled={
                  data.audienceQuestion.constantValueEnabled
                }
              >
                <div className="mb-3 font-body-fontFamily text-body-xs-fontSize font-bold uppercase tracking-wider">
                  {t("article.questionLabel", "The question we're answering")}
                </div>
                <Body variant="lg" className="break-words">
                  {question}
                </Body>
              </EntityField>
            </div>
          )}
          <div className="mt-7 flex items-center gap-6 font-body-fontFamily text-body-sm-fontSize font-semibold">
            <span>
              {t("article.readingTime", "{{count}} min read", {
                count: article.minutes,
              })}
            </span>
            <span
              aria-hidden="true"
              className="h-1 w-16 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
          </div>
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
                {article.headings.map(({ id, label }) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className="block rounded-button-borderRadius px-3 py-2 text-body-sm-fontSize hover:bg-[color-mix(in_srgb,currentColor_5%,transparent)] focus-visible:outline focus-visible:outline-2"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        )}

        <div
          itemProp={article.title ? "articleBody" : undefined}
          className="min-w-0 max-w-[85ch] [overflow-wrap:anywhere] lg:col-start-1 lg:row-start-1"
        >
          <EntityField
            displayName={pt("fields.articleMarkdown", "Article Markdown")}
            fieldId={data.markdown.field}
            constantValueEnabled={data.markdown.constantValueEnabled}
          >
            {renderArticleNodes(article.content, bodyStyles)}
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
      markdown: {
        field: "c_content.markdown",
        constantValue: "",
        constantValueEnabled: false,
      },
      audienceQuestion: {
        field: "c_brandScoutQuery",
        constantValue: "",
        constantValueEnabled: false,
      },
      eyebrow: "",
      flatTableColumns: 3,
    },
    styles: {
      backgroundColor: backgroundColors.background1.value,
      heroBackgroundColor: backgroundColors.color1.value,
      accentColor: backgroundColors.color2.value,
      insightsBackgroundColor: backgroundColors.color3.value,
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
    "Renders a Markdown article with a hero, contents navigation, and editorial formatting.",
  pageSetTypes: ["ENTITY"],
  category: "Page Sections",
};
