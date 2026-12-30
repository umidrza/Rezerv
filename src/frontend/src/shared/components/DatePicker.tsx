
import { useState } from "react";
import { format, isValid, parseISO, startOfDay } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { Calendar } from "./ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "./ui/popover";

interface DatePickerProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    minDate?: Date;
    id?: string;
    ariaLabelledBy?: string;
    className?: string;
}

export default function DatePicker({
    value,
    onChange,
    placeholder,
    minDate,
    id,
    ariaLabelledBy,
    className,
}: DatePickerProps) {
    const [open, setOpen] = useState(false);

    const parsedDate = value ? parseISO(value) : undefined;
    const selectedDate =
        parsedDate && isValid(parsedDate) ? parsedDate : undefined;

    const minimumDate = minDate
        ? startOfDay(minDate)
        : startOfDay(new Date());

    function handleSelect(date: Date | undefined) {
        onChange(date ? format(date, "yyyy-MM-dd") : "");
        setOpen(false);
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    id={id}
                    aria-label={ariaLabelledBy ? undefined : (
                        selectedDate
                            ? format(selectedDate, "dd MMM yyyy")
                            : placeholder
                    )}
                    aria-labelledby={ariaLabelledBy}
                    aria-haspopup="dialog"
                    className={`field-control inline-flex items-center justify-between gap-2 text-left text-sm font-normal leading-normal hover:bg-surface-hover hover:text-foreground ${className ?? ""}`}
                >
                    <span
                        className={`truncate ${selectedDate ? "" : "text-[color:var(--text-muted)]"}`}
                    >
                        {selectedDate
                            ? format(selectedDate, "dd MMM yyyy")
                            : placeholder}
                    </span>
                    <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={handleSelect}
                    disabled={{ before: minimumDate }}
                />
            </PopoverContent>
        </Popover>
    );
}
