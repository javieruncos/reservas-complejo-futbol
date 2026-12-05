import type { Court } from "@/types/dashboard";

interface CourtTabsProps {
  courts: Court[];
  selectedCourtId: string;
  onSelectCourt: (id: string) => void;
  matchCounts?: Record<string, number>;
  searchQuery: string;
}

export default function CourtTabs({
  courts,
  selectedCourtId,
  onSelectCourt,
  matchCounts = {},
  searchQuery,
}: CourtTabsProps) {
  const query = searchQuery.trim();

  return (
    <div
      role="tablist"
      aria-label="Selección de canchas"
      className="flex items-center gap-2 overflow-x-auto pb-2 xl:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {courts.map((court) => {
        const isSelected = court._id === selectedCourtId;
        const count = matchCounts[court._id] || 0;

        return (
          <button
            key={court._id}
            role="tab"
            aria-selected={isSelected}
            aria-controls={`court-panel-${court._id}`}
            id={`court-tab-${court._id}`}
            type="button"
            onClick={() => onSelectCourt(court._id)}
            className={`flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]/60 ${
              isSelected
                ? "border-[#06B6D4]/40 bg-[#06B6D4]/15 text-[#22D3EE]"
                : "border-[#262626] bg-[#141414] text-[#9CA3AF] hover:bg-[#1C1C1C] hover:text-white"
            }`}
          >
            <span className="font-semibold">{court.name}</span>
            {query !== "" && count > 0 && (
              <span className="inline-flex items-center justify-center rounded-full bg-[#06B6D4]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#22D3EE]">
                {count}
              </span>
            )}
            {query !== "" && count === 0 && (
              <span className="inline-flex items-center justify-center rounded-full bg-[#262626] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3AF]">
                0
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
