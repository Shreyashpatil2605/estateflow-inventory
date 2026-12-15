"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PROJECT_IMAGE } from "@/lib/project-images";

interface ProjectCoverImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function ProjectCoverImage({
  src,
  alt,
  className = "h-full w-full object-cover",
}: ProjectCoverImageProps) {
  const resolvedInitial = src && src.trim().length > 0 ? src.trim() : DEFAULT_PROJECT_IMAGE;
  const [imgSrc, setImgSrc] = useState(resolvedInitial);

  useEffect(() => {
    setImgSrc(src && src.trim().length > 0 ? src.trim() : DEFAULT_PROJECT_IMAGE);
  }, [src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (imgSrc !== DEFAULT_PROJECT_IMAGE) {
          setImgSrc(DEFAULT_PROJECT_IMAGE);
        }
      }}
    />
  );
}
