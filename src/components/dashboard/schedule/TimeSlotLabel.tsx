interface TimeSlotLabelProps {
  timeSlot: string;
  nextHour: string;
}

export default function TimeSlotLabel({ timeSlot, nextHour }: TimeSlotLabelProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#0E0E0E] py-3 text-xs font-mono text-[#9CA3AF]">
      <span className="font-bold text-[#F9FAFB]">{timeSlot}</span>
      <span className="text-[10px] text-[#4B5563]">{nextHour}</span>
    </div>
  );
}
