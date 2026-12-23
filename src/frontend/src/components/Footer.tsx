export default function Footer() {
  return (
    <footer id="footer" className="mt-12 border-t border-[#e4e4e7] bg-white">
      <div className="mx-auto max-w-[1280px] px-6 py-8">
        <div className="flex min-h-7 flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <img src="/images/icon.png" alt="" className="h-7 w-7 object-contain" />
            <span className="text-[18px] font-semibold leading-[26px] text-[#f97316]">Rezerv</span>
          </div>
          <p className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#71717a]">
            © 2026 Rezerv Hospitality Inc. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
