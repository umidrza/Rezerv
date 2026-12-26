interface SeasonalOfferProps {
  onClaim: () => void;
}

export default function SeasonalOffer({ onClaim }: SeasonalOfferProps) {
  return (
    <section className="mt-8 bg-white">
      <div className="mx-auto max-w-[1280px] px-6 py-10">
        <div className="rounded-[16px] border border-[#e4e4e7] bg-[#fff7ed] px-5 py-4 sm:flex sm:items-center sm:justify-between">
          <div>
            <span className="rounded-full bg-[#c84b09] px-2 py-1 text-[11px] font-semibold text-white">Seasonal Offer</span>
            <h2 className="mt-2 text-[20px] font-bold text-[#18181b]">Save 20% on Early Summer Escapes</h2>
            <p className="mt-1 max-w-xl text-[12px] text-[#52525b]">Book stays in May for select beach and boutique properties.</p>
          </div>
          <button type="button" onClick={onClaim} className="mt-4 rounded-[10px] bg-[#c84b09] px-4 py-2 text-[12px] font-semibold text-white sm:mt-0">
            Claim Offer
          </button>
        </div>
      </div>
    </section>
  );
}
