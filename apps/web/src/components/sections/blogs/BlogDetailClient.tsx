"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  fetchPublishedBlogBySlug,
  fetchPublishedBlogs,
  trackBlogView,
  type FullBlogPost,
} from "@/lib/blogs-api";
import { BlogInnerSection } from "./BlogInnerSection";
import { FeaturedReadsSection } from "./FeaturedReadsSection";

export function BlogDetailClient({ initialSlug }: { initialSlug?: string }) {
  const searchParams = useSearchParams();
  const slug = initialSlug || searchParams.get("slug") || "";

  const [post, setPost] = React.useState<FullBlogPost | null>(null);
  const [related, setRelated] = React.useState<FullBlogPost[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    if (!slug) {
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.all([fetchPublishedBlogBySlug(slug), fetchPublishedBlogs()])
      .then(([found, all]) => {
        if (!active) return;
        setPost(found);
        setRelated(all.filter((p) => p.slug !== slug).slice(0, 3));
        if (found) {
          trackBlogView(found.slug || found.id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-10 lg:px-20 py-20 text-center text-[#FFF0DB]/70 font-lato">
        Loading article...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-10 lg:px-20 py-20 text-center font-lato">
        <h1 className="font-heading text-3xl text-[#FFD8A2] mb-3">
          Article Not Found
        </h1>
        <p className="text-[#FFF0DB]/80 text-base">
          This article may have been moved or is not published yet.
        </p>
      </div>
    );
  }

  return (
    <>
      <BlogInnerSection
        title={post.title}
        imageSrc={post.innerImage}
        author={post.author}
        date={post.date}
        paragraphs={post.content}
      />

      <FeaturedReadsSection
        data={{ heading: "You May Also Like", posts: related }}
        showStars
        className="min-h-[771px]"
      />
    </>
  );
}
