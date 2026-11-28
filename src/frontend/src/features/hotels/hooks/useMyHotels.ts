import { useCallback, useState } from "react";

import {
    getMyHotels,
    updateHotel,
    activateHotel,
    deactivateHotel,
} from "../../../services/hotelService";

import type { Hotel, UpdateHotelRequest } from "../../../types/hotel";
import { useAsyncData } from "../../../hooks/useAsyncData";
import { getErrorMessage } from "../../../utils/getErrorMessage";

interface UseMyHotelsResult {
    hotels: Hotel[];
    loading: boolean;
    saving: boolean;
    error: string;
    success: string;
    setError: (value: string) => void;
    setSuccess: (value: string) => void;
    updateHotelDetails: (
        hotelId: string,
        form: UpdateHotelRequest
    ) => Promise<void>;
    toggleHotelStatus: (hotel: Hotel) => Promise<void>;
}

export function useMyHotels(): UseMyHotelsResult {
    const fetchHotels = useCallback(() => getMyHotels(), []);
    const {
        data: hotels,
        setData: setHotels,
        loading,
        error,
        setError,
    } = useAsyncData({
        fetchData: fetchHotels,
        dependencies: [fetchHotels],
        fallbackError: "Failed to load hotels.",
        initialData: [] as Hotel[],
    });
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState("");

    async function updateHotelDetails(
        hotelId: string,
        form: UpdateHotelRequest
    ) {
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const updatedHotel = await updateHotel(hotelId, form);

            setHotels((current) =>
                current.map((hotel) =>
                    hotel.id === hotelId ? updatedHotel : hotel
                )
            );

            setSuccess("Hotel updated successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Failed to update hotel."));
            throw err;
        } finally {
            setSaving(false);
        }
    }

    async function toggleHotelStatus(hotel: Hotel) {
        const action = hotel.isActive ? "deactivate" : "activate";

        if (!window.confirm(`Are you sure you want to ${action} this hotel?`)) {
            return;
        }

        setError("");
        setSuccess("");

        try {
            if (hotel.isActive) {
                await deactivateHotel(hotel.id);
            } else {
                await activateHotel(hotel.id);
            }

            setHotels((current) =>
                current.map((item) =>
                    item.id === hotel.id
                        ? { ...item, isActive: !item.isActive }
                        : item
                )
            );

            setSuccess(
                `Hotel ${hotel.isActive ? "deactivated" : "activated"} successfully.`
            );
        } catch (err) {
            setError(getErrorMessage(err, "Failed to change hotel status."));
        }
    }

    return {
        hotels,
        loading,
        saving,
        error,
        success,
        setError,
        setSuccess,
        updateHotelDetails,
        toggleHotelStatus,
    };
}
