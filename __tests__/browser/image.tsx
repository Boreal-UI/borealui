import React from "react";

// The Vite fixture exercises component styles without Next's image runtime.
export default function Image({ src, alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  return <img src={src} alt={alt} {...props} />;
}
