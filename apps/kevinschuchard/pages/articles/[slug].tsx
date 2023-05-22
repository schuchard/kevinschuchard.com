import { readdirSync } from 'fs';
import { GetStaticPaths, GetStaticProps } from 'next';
import { join } from 'path';
import { ParsedUrlQuery } from 'querystring';
import {
  getParsedFileContentBySlug,
  renderMarkdown,
} from '@kevinschuchard/markdown';
import { MDXRemote } from 'next-mdx-remote';

export interface ArticleProps extends ParsedUrlQuery {
  slug: string;
}

export default function Article({ frontMatter, html }) {
  return (
    <div className="m-6">
      <article className="prose prose-xl">
        <h1>{frontMatter.title}</h1>
        <div>by {frontMatter.author.name}</div>
      </article>
      <hr />
      <MDXRemote {...html} />
    </div>
  );
}

const POSTS_PATH = join(process.cwd(), process.env.articleMarkdownPath);

export const getStaticProps: GetStaticProps<ArticleProps> = async ({
  params,
}: {
  params: ArticleProps;
}) => {
  const articlesMarkdownContent = getParsedFileContentBySlug(
    params.slug,
    POSTS_PATH
  );

  const renderHTML = await renderMarkdown(articlesMarkdownContent.content);

  return {
    props: {
      frontMatter: articlesMarkdownContent.frontMatter,
      html: renderHTML,
    },
  };
};

export const getStaticPaths: GetStaticPaths<ArticleProps> = async () => {
  const paths = readdirSync(POSTS_PATH)
    .map((p) => p.replace(/\.mdx?$/, ''))
    .map((slug) => ({ params: { slug } }));

  return {
    paths,
    fallback: false,
  };
};
