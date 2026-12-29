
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
        <section className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-semibold text-foreground">
                        Hotel Images
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Manage your hotel's image gallery.
                    </p>
                </div>

                <label className="cursor-pointer rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-5 py-3 font-semibold text-white transition hover:bg-brand-primary-dark focus-within:ring-2 focus-within:ring-orange-300 focus-within:ring-offset-2">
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
                    className="mb-4 rounded-lg bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
                />
            )}

            {success && (
                <SuccessMessage
                    message={success}
                    className="mb-4 rounded-lg bg-green-50 dark:bg-green-950 px-4 py-3 text-sm text-green-700 dark:text-green-200"
                />
            )}

            {uploadLimitError && (
                <ErrorMessage
                    message={uploadLimitError}
                    className="mb-4 rounded-lg bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
                />
            )}

            {images.length === 0 ? (
                <div className="rounded-lg border border-dashed border-input p-10 text-center">
                    <p className="text-muted-foreground">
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
                                className="overflow-hidden rounded-xl border border-border"
                            >
                                <img
                                    src={getAssetUrl(image.imageUrl)}
                                    alt={`${hotelName || "Hotel"} gallery image`}
                                    className="aspect-[4/3] w-full object-cover"
                                />

                                <div className="space-y-3 p-4">
                                    {isPrimary && (
                                        <span className="inline-block rounded-full bg-green-100 dark:bg-green-950 px-3 py-1 text-xs font-semibold text-green-700 dark:text-green-200">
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
                                            className="w-full rounded-lg border border-brand-primary px-3 py-2 text-sm font-semibold text-brand-accent-text hover:bg-brand-subtle disabled:opacity-50"
                                        >
                                            Set as Primary
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => setDeleteImageId(image.id)}
                                        className="w-full rounded-lg bg-red-50 dark:bg-red-950 px-3 py-2 text-sm font-semibold text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950 disabled:opacity-50"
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
