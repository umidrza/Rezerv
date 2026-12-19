import { useEffect, useRef, useState } from "react";
import { getAssetUrl } from "../../../services/api";
import { deleteRoomImage, getRoomImages, reorderRoomImages, setPrimaryRoomImage, uploadRoomImages } from "../../../services/roomImageService";
import type { RoomImage } from "../../../types/room";

interface Props {
    roomId: string;
    roomNumber: string;
}

export default function RoomImagesManager({ roomId, roomNumber }: Props) {
    const [images, setImages] = useState<RoomImage[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState("");
    const [uploading, setUploading] = useState(false);
    const [draggedId, setDraggedId] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    async function load() {
        setImages(await getRoomImages(roomId));
    }

    useEffect(() => {
        getRoomImages(roomId)
            .then(setImages)
            .catch(() => setError("Failed to load room images."));
    }, [roomId]);

    function selectFiles(selected: FileList | null) {
        if (!selected) return;
        const next = Array.from(selected);
        const invalid = next.find(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024);
        if (invalid) {
            setError("Use JPG, PNG, or WebP images smaller than 5 MB.");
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
            await uploadRoomImages(roomId, files);
            await load();
            previews.forEach(url => URL.revokeObjectURL(url));
            setFiles([]);
            setPreviews([]);
            if (inputRef.current) inputRef.current.value = "";
        } catch (e) {
            setError(e instanceof Error ? e.message : "Upload failed.");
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
        await reorderRoomImages(roomId, next.map(image => image.id));
    }

    return (
        <div className="mt-5 border-t border-slate-200 pt-4">
            <h4 className="mb-3 font-semibold text-slate-900">Images for room {roomNumber}</h4>
            {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={event => selectFiles(event.target.files)} className="block w-full text-sm" />
            {previews.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                    {previews.map((url, index) => <img key={url} src={url} alt={`Upload preview ${index + 1}`} className="aspect-square rounded-lg object-cover" />)}
                </div>
            )}
            <button type="button" onClick={upload} disabled={uploading || files.length === 0} className="mt-3 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {uploading ? "Uploading..." : "Upload"}
            </button>
            <div className="mt-4 grid grid-cols-2 gap-3">
                {images.map(image => (
                    <div key={image.id} draggable onDragStart={() => setDraggedId(image.id)} onDragOver={event => event.preventDefault()} onDrop={() => void drop(image.id)} className="rounded-lg border border-slate-200 p-2">
                        <img src={getAssetUrl(image.imageUrl)} alt={image.altText || `Room ${roomNumber}`} loading="lazy" className="aspect-square w-full rounded-md object-cover" />
                        <div className="mt-2 flex gap-1">
                            <button type="button" onClick={async () => { await setPrimaryRoomImage(roomId, image.id); await load(); }} className="flex-1 text-xs text-orange-700">{image.isPrimary ? "Primary" : "Set primary"}</button>
                            <button type="button" onClick={async () => { await deleteRoomImage(roomId, image.id); await load(); }} className="text-xs text-red-600">Delete</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
