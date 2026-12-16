export default function StoreLoading() {
  return (
    <div className="min-h-[60vh] bg-[#F7F4EF] flex items-center justify-center" aria-label="جاري التحميل">
      <div className="h-1 w-16 overflow-hidden rounded-full bg-[#D8C8B5]/50">
        <div className="h-full w-1/2 rounded-full bg-[#111111] animate-aura-loading" />
      </div>
    </div>
  );
}
