
interface DetailItemProps {
    label: string;
    value: string;
}

export default function DetailItem({
    label,
    value,
}: DetailItemProps) {
    return (
        <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 font-medium text-foreground">{value}</p>
        </div>
    );
}
