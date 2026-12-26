
import { useHotelImages } from "../hooks/useHotelImages";
import { getAssetUrl } from "../../../shared/api/client";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import { useState } from "react";
import LoadingState from "../../../shared/components/LoadingState";
import { validateImageFiles } from "../utils/imageValidation";

interface HotelImagesManagerProps {
    hotelId: string;
    hotelName?: string;
    primaryImageId: string | null;
}

export default function HotelImagesManager({
    hotelId,
    hotelName,
    primaryImageId,
}: HotelImagesManagerProps) {
    const [deleteImageId, setDeleteImageId] = useState<string | null>(null);
    const [uploadLimitError, setUploadLimitError] = useState("");
    const {
        images,
        primaryImageId: selectedPrimaryImageId,
        loading,
        saving,
        error,
        success,
        uploadImage,
        selectPrimaryImage,
        removeImage,
    } = useHotelImages(hotelId, primaryImageId);

    async function handleFileChange(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = event.target.files?.[0];

        if (!file) return;

        const validationError = validateImageFiles([file]);
        if (validationError) {
            setUploadLimitError(
                file.size > 5 * 1024 * 1024
                    ? "Image size cannot exceed 5 MB."
                    : validationError,
            );
            event.target.value = "";
            return;
        }

        setUploadLimitError("");
        await uploadImage(file);
        event.target.value = "";
    }

    async function handleDelete() {
        if (!deleteImageId) return;
        const imageId = deleteImageId;
        setDeleteImageId(null);
        await removeImage(imageId);
    }

    if (loading) {
        return <LoadingState message="Loading images..." />;
    }

    return (
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-semibold text-slate-900">
                        Hotel Images
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage your hotel's image gallery.
                    </p>
                </div>

                <label className="cursor-pointer rounded-lg bg-orange-700 px-5 py-3 font-semibold text-white transition hover:bg-orange-800 focus-within:ring-2 focus-within:ring-orange-300 focus-within:ring-offset-2">
                    {saving ? "Processing..." : "Upload Image"}

                    <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={handleFileChange}
                        disabled={saving}
                        className="sr-only"
                    />
                </label>
            </div>

            {error && (
                <ErrorMessage
                    message={error}
                    className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
                />
            )}

            {success && (
                <SuccessMessage
                    message={success}
                    className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700"
                />
            )}

            {uploadLimitError && (
                <ErrorMessage
                    message={uploadLimitError}
                    className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
                />
            )}

            {images.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center">
                    <p className="text-slate-500">
                        No images uploaded yet.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {images.map((image) => {
                        const isPrimary =
                            selectedPrimaryImageId === image.id;

                        return (
                            <div
                                key={image.id}
                                className="overflow-hidden rounded-xl border border-slate-200"
                            >
                                <img
                                    src={getAssetUrl(image.imageUrl)}
                                    alt={`${hotelName || "Hotel"} gallery image`}
                                    className="aspect-[4/3] w-full object-cover"
                                />

                                <div className="space-y-3 p-4">
                                    {isPrimary && (
                                        <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                                            Primary Image
                                        </span>
                                    )}

                                    {!isPrimary && (
                                        <button
                                            type="button"
                                            disabled={saving}
                                            onClick={() =>
                                                selectPrimaryImage(image.id)
                                            }
                                            className="w-full rounded-lg border border-orange-500 px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50 disabled:opacity-50"
                                        >
                                            Set as Primary
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => setDeleteImageId(image.id)}
                                        className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                                    >
                                        Delete Image
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            <ConfirmDialog
                open={deleteImageId !== null}
                title="Delete this image?"
                description="This image will be removed from the hotel gallery."
                confirmLabel="Delete image"
                tone="danger"
                onCancel={() => setDeleteImageId(null)}
                onConfirm={() => void handleDelete()}
            />
        </section>
    );
}
