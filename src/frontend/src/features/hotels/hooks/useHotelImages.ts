import { useCallback, useEffect, useState } from "react";

import {
    getHotelImages,
    uploadHotelImage,
    setPrimaryHotelImage,
    deleteHotelImage,
} from "../../../services/hotelImageService";

import type { HotelImage } from "../../../types/hotel";
import { useAsyncData } from "../../../hooks/useAsyncData";
import { getErrorMessage } from "../../../utils/getErrorMessage";

export function useHotelImages(
    hotelId: string,
    initialPrimaryImageId: string | null
) {
    const fetchImages = useCallback(
        () => getHotelImages(hotelId),
        [hotelId],
    );
    const {
        data: images,
        setData: setImages,
        loading,
        error,
        setError,
        load: loadImages,
    } = useAsyncData({
        fetchData: fetchImages,
        fallbackError: "Failed to load hotel images.",
        initialData: [] as HotelImage[],
        enabled: Boolean(hotelId),
    });
    const [primaryImageId, setPrimaryImageId] = useState<string | null>(
        initialPrimaryImageId
    );
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const frame = window.requestAnimationFrame(() => {
            setPrimaryImageId(initialPrimaryImageId);
        });
        return () => window.cancelAnimationFrame(frame);
    }, [initialPrimaryImageId]);

    async function uploadImage(file: File) {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const image = await uploadHotelImage(hotelId, file);

            setImages((current) => [...current, image]);

            if (!primaryImageId) {
                setPrimaryImageId(image.id);
            }

            setSuccess("Image uploaded successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Failed to upload image."));
        } finally {
            setSaving(false);
        }
    }

    async function selectPrimaryImage(imageId: string) {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await setPrimaryHotelImage(hotelId, imageId);

            setPrimaryImageId(imageId);
            setSuccess("Primary image updated successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Failed to update primary image."));
        } finally {
            setSaving(false);
        }
    }

    async function removeImage(imageId: string) {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await deleteHotelImage(hotelId, imageId);

            setImages((current) =>
                current.filter((image) => image.id !== imageId)
            );

            if (primaryImageId === imageId) {
                setPrimaryImageId(null);
            }

            setSuccess("Image deleted successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Failed to delete image."));
        } finally {
            setSaving(false);
        }
    }

    return {
        images,
        primaryImageId,
        loading,
        saving,
        error,
        success,
        loadImages,
        uploadImage,
        selectPrimaryImage,
        removeImage,
    };
}