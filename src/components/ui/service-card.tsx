import * as React from "react";

import { NotchedProjectCard } from "@/components/ui/notched-project-card";

interface ServiceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  listingId: string;
  imageUrl: string;
  photos?: string[];
  service: string;
  person: string;
  meta: string;
  price: string;
  rating: string;
  themeColor: string;
  verifiedAuthor?: string | null;
  tags?: string[];
  onOpen?: (photo: number) => void;
}

const ServiceCard = React.forwardRef<HTMLDivElement, ServiceCardProps>(
  (
    {
      className,
      listingId,
      imageUrl,
      photos,
      service,
      person,
      meta,
      price,
      rating,
      themeColor,
      verifiedAuthor,
      tags = [],
      onOpen,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        style={{ "--theme-color": themeColor } as React.CSSProperties}
        className={className}
        {...props}
      >
        <NotchedProjectCard listingId={listingId}
          onClick={onOpen}
          image={imageUrl}
          photos={photos}
          imageAlt={`${service} — ${person}`}
          title={service}
          description={person}
          meta={meta}
          price={price}
          rating={rating}
          verifiedAuthor={verifiedAuthor}
          tags={tags}
          surface="hsl(var(--background))"
          ariaLabel={`Открыть ${service} — ${person}`}
        />
      </div>
    );
  }
);

ServiceCard.displayName = "ServiceCard";

export { ServiceCard };
