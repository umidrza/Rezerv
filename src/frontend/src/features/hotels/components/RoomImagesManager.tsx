import { useState } from "react";
import { validateImageFiles } from "../utils/imageValidation";
import { useRoomImagePreviews } from "../hooks/useRoomImagePreviews";
import RoomImageCard from "./RoomImageCard";
import { useRoomImages } from "../hooks/useRoomImages";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";

interface Props {
    roomId: string;
    roomNumber: string;
}

export default function RoomImagesManager({ roomId, roomNumber }: Props) {
    const [uploading, setUploading] = useState(false);
    const [draggedId, setDraggedId] = useState<string | null>(null);
    const {
        files,
        setFiles,
        previews,
        setPreviews,
        error,
        setError,
        inputRef,
        clearPreviews,
    } = useRoomImagePreviews();
    const roomImages = useRoomImages(roomId);
    const { images, setImages } = roomImages;

    function selectFiles(selected: FileList | null) {
        if (!selected) return;
        const next = Array.from(selected);
        const validationError = validateImageFiles(next);
        if (validationError) {
            setError(validationError);
            return;
        }
        setError("");
        setFiles(next);
        setPreviews(next.map(file => URL.createObjectURL(file)));
    }

    async function upload() {
        if (files.length === 0) return;
        setUploading(true);
        setError("");
        try {
            await roomImages.upload(files);
            clearPreviews();
        } catch (e) {
            setError(getErrorMessage(e, "Upload failed."));
        } finally {
            setUploading(false);
        }
    }

    async function drop(targetId: string) {
        if (!draggedId || draggedId === targetId) return;
        const next = [...images];
        const from = next.findIndex(image => image.id === draggedId);
        const to = next.findIndex(image => image.id === targetId);
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        setImages(next);
        setDraggedId(null);
        await roomImages.reorder(next);
    }

    async function move(imageId: string, offset: -1 | 1) {
        const next = [...images];
        const from = next.findIndex(image => image.id === imageId);
        const to = from + offset;
        if (from < 0 || to < 0 || to >= next.length) return;
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        setImages(next);
        await roomImages.reorder(next);
    }

    return (
        <div className="mt-5 border-t border-border pt-4">
            <h4 className="mb-3 font-semibold text-foreground">Images for room {roomNumber}</h4>
            {error && <p role="alert" className="mb-3 text-sm text-red-600 dark:text-red-300">{error}</p>}
            <label htmlFor={`room-image-upload-${roomId}`} className="block text-sm font-medium text-foreground">
                Upload room images
            </label>
            <input id={`room-image-upload-${roomId}`} ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={event => selectFiles(event.target.files)} className="mt-2 block w-full text-sm" />
            {previews.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                    {previews.map((url, index) => <img key={url} src={url} alt={`Upload preview ${index + 1}`} className="aspect-square rounded-lg object-cover" />)}
                </div>
            )}
            <button type="button" onClick={upload} disabled={uploading || files.length === 0} className="mt-3 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {uploading ? "Uploading..." : "Upload"}
            </button>
            <div className="mt-4 grid grid-cols-2 gap-3">
                {images.map(image => (
                    <RoomImageCard
                        key={image.id}
                        image={image}
                        roomNumber={roomNumber}
                        isDragged={draggedId === image.id}
                        onDragStart={() => setDraggedId(image.id)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={() => void drop(image.id)}
                        onMoveEarlier={() => void move(image.id, -1)}
                        onMoveLater={() => void move(image.id, 1)}
                        onSetPrimary={() => void roomImages.setPrimary(image.id)}
                        onDelete={() => void roomImages.remove(image.id)}
                    />
                ))}
            </div>
        </div>
    );
}
