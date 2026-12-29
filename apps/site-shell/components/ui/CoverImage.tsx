import type { ProcessedImage } from '@/lib/mdx/types';

export interface CoverImageProps {
  image: ProcessedImage;
  sizes: string;
  className?: string;
  /** For the one large picture at the top of a page. */
  priority?: boolean;
}

/** A picture from the CMS, with its smaller sizes and its blurred stand-in. */
export function CoverImage({ image, sizes, className, priority = false }: CoverImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the export has no image server; sizes come from the CMS
    <img
      src={image.src}
      alt={image.alt}
      width={image.width || undefined}
      height={image.height || undefined}
      srcSet={image.srcSet || undefined}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      {...(priority ? { fetchPriority: 'high' as const } : {})}
      decoding="async"
      className={className}
      style={
        image.blurDataURL
          ? { backgroundSize: 'cover', backgroundImage: `url(${image.blurDataURL})` }
          : undefined
      }
    />
  );
}
