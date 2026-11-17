import { NextResponse } from 'next/server';
import { getAllPlaceholders, getPlaceholderBySlug, isPlaceholderSlug } from '@/lib/placeholders';

// Finite, known set of placeholder pages — pre-render them so the route is
// compatible with `output: 'export'` (the static public build).
export const dynamic = 'force-static';

export function generateStaticParams(): { slug: string }[] {
  return getAllPlaceholders().map((p) => ({ slug: p.slug }));
}

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;

  if (!isPlaceholderSlug(slug)) {
    return NextResponse.json(
      { message: `Placeholder not found for slug "${slug}"` },
      { status: 404 },
    );
  }

  return NextResponse.json(getPlaceholderBySlug(slug));
}
