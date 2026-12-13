import { DetailBackLink } from "@/components/detail-back-link";
import { DraftBadge } from "@/components/draft-badge";
import { ProseContent } from "@/components/prose-content";
import type { Post } from "@/lib/blog-types";
import type React from "react";
import { writingTitleVtName } from "@/lib/page-view-transition";

type WritingPostPageProps = {
  post: Post;
};

function formatDate(dateString: string): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function WritingPostPage({ post }: WritingPostPageProps) {
  return (
    <article className="page-panel-vt text-[17px] md:flex md:gap-4">
      <DetailBackLink href="/writing" placement="article" />

      <div className="min-w-0 flex-1">
        <header className="mb-8">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <h1
              className="page-title-vt text-2xl font-semibold"
              style={
                {
                  "--page-title-vt": writingTitleVtName(post.slug),
                } as React.CSSProperties
              }
            >
              {post.title}
            </h1>
            {post.draft ? <DraftBadge /> : null}
          </div>
          {post.description && (
            <p className="text-muted-foreground text-sm mb-2">{post.description}</p>
          )}
          <time className="text-muted-foreground text-sm">
            Updated {formatDate(post.date)}
          </time>
        </header>

        <ProseContent client:load html={post.contentHtml} />
      </div>
    </article>
  );
}
