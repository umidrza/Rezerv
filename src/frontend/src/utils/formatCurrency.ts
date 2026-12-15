export const PAYMENT_CURRENCY = (
    import.meta.env.VITE_PAYMENT_CURRENCY || "usd"
).toUpperCase();

export function formatCurrency(
    amount: number,
    currency = PAYMENT_CURRENCY
): string {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency.toUpperCase(),
    }).format(amount);
}
