import { img } from "@/lib/tmdb";

interface MetadataBackdropProps {
  fallbackPath?: string | null;
  className?: string;
}

const MetadataBackdrop = ({
  fallbackPath,
  className = "",
}: MetadataBackdropProps) => (
  <div className={`absolute inset-0 overflow-hidden ${className}`}>
    {fallbackPath && (
      <img
        src={img(fallbackPath, "original")}
        alt=""
        className="h-full w-full object-cover"
      />
    )}
  </div>
);

export default MetadataBackdrop;
