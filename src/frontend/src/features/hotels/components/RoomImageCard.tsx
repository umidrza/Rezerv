import { getAssetUrl } from "../../../shared/api/client";
import type { RoomImage } from "../types/room";

interface RoomImageCardProps {
  image: RoomImage;
  roomNumber: string;
  isDragged: boolean;
  onDragStart: () => void;
  onDragOver: (event: React.DragEvent<HTMLDivElement>) => void;
  onDrop: () => void;
  onMoveEarlier: () => void;
  onMoveLater: () => void;
  onSetPrimary: () => void;
  onDelete: () => void;
}

export default function RoomImageCard({
  image,
  roomNumber,
  isDragged,
  onDragStart,
  onDragOver,
  onDrop,
  onMoveEarlier,
  onMoveLater,
  onSetPrimary,
  onDelete,
}: RoomImageCardProps) {
  const label = image.altText || `room image ${image.id}`;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`rounded-lg border border-border p-2 ${isDragged ? "opacity-60" : ""}`}
    >
      <img
        src={getAssetUrl(image.imageUrl)}
        alt={image.altText || `Room ${roomNumber}`}
        loading="lazy"
        className="aspect-square w-full rounded-md object-cover"
      />
      <div className="mt-2 flex gap-1">
        <button type="button" aria-label={`Move ${label} earlier`} onClick={onMoveEarlier} className="text-xs text-foreground">Earlier</button>
        <button type="button" aria-label={`Move ${label} later`} onClick={onMoveLater} className="text-xs text-foreground">Later</button>
        <button type="button" aria-label={image.isPrimary ? "Primary image" : `Set ${label} as primary`} onClick={onSetPrimary} className="flex-1 text-xs text-brand-accent-text">
          {image.isPrimary ? "Primary" : "Set primary"}
        </button>
        <button type="button" aria-label={`Delete ${label}`} onClick={onDelete} className="text-xs text-red-600 dark:text-red-300">Delete</button>
      </div>
    </div>
  );
}
