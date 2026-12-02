import { Suspense } from "react";
import type { Metadata } from "next";
import { BlogDetailClient } from "@/components/sections/blogs/BlogDetailClient";
import { CtaBanner } from "@/components/shared";
import { blogsCtaBanner } from "@/data/cta-banner";

interface BlogDetailsPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  return [{ slug: "index" }];
}

export const metadata: Metadata = {
  title: "Blog Article | Divine Infinity Numerology",
  description:
    "Read articles on Numerology, Astrology, Bhrigu Nandi Nadi Astrology, and Manifestation.",
};

export default async function BlogDetailsPage({
  params,
}: BlogDetailsPageProps) {
  const { slug } = await params;

  return (
    <main className="relative flex min-h-[calc(100vh+1px)] flex-col overflow-x-clip bg-page-gradient">
      <div className="relative z-10 flex min-h-[50vh] w-full flex-1 flex-col pt-[82px] lg:pt-[117px]">
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-10 lg:px-20 py-20 text-center text-[#FFF0DB]/70 font-lato">
              Loading article...
            </div>
          }
        >
          <BlogDetailClient initialSlug={slug} />
        </Suspense>
      </div>

      <CtaBanner data={blogsCtaBanner} />
    </main>
  );
}
