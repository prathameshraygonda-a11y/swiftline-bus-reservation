import { Armchair, Disc } from 'lucide-react';

export default function SeatLayout({
  seats = [],
  selectedSeats = [],
  onToggleSeat,
  layoutConfig = { cols: 4, aisleAfterCol: 2 },
  adminMode = false,
}) {
  const cols = Number(layoutConfig?.cols) || 4;
  const aisleAfterCol = Number(layoutConfig?.aisleAfterCol) || Math.floor(cols / 2);

  // Group seats by row_num
  const rowsMap = new Map();
  for (const seat of seats) {
    if (!rowsMap.has(seat.row_num)) rowsMap.set(seat.row_num, []);
    rowsMap.get(seat.row_num).push(seat);
  }
  const rows = [...rowsMap.entries()].sort((a, b) => a[0] - b[0]);

  const getSeatStyles = (seat, isSelected) => {
    if (isSelected) {
      return 'bg-amber-400 border-amber-500 text-slate-950 ring-2 ring-amber-300 shadow-sm cursor-pointer scale-[1.03]';
    }
    if (seat.status === 'booked') {
      return 'bg-rose-500 border-rose-600 text-white cursor-not-allowed opacity-90';
    }
    if (seat.status === 'blocked') {
      return adminMode
        ? 'bg-slate-400 border-slate-500 text-white cursor-pointer hover:bg-slate-500'
        : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed';
    }
    // Available = Green
    return 'bg-emerald-500 border-emerald-600 text-white cursor-pointer hover:bg-emerald-600 shadow-sm';
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            {adminMode ? 'Seat Availability Manager' : 'Interactive Bus Seat Layout'}
          </h3>
          <p className="text-xs text-slate-500">
            {adminMode
              ? 'Click any unbooked seat to block or unblock it.'
              : 'Click green seats to select multiple seats for your trip.'}
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded bg-emerald-500 border border-emerald-600" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded bg-rose-500 border border-rose-600" />
            Booked
          </span>
          {!adminMode && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-4 w-4 rounded bg-amber-400 border border-amber-500" />
              Selected
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded bg-slate-400 border border-slate-500" />
            Blocked
          </span>
        </div>
      </div>

      {/* Bus Cabin Container */}
      <div className="mx-auto max-w-sm rounded-3xl border-2 border-slate-300 bg-slate-50 p-4">
        {/* Driver Cabin / Front */}
        <div className="mb-4 flex items-center justify-between border-b-2 border-dashed border-slate-300 pb-3">
          <span className="rounded-md bg-slate-200 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Front Entry
          </span>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Disc className="h-5 w-5 text-slate-700" />
            Driver
          </div>
        </div>

        {/* Seat Rows */}
        <div className="space-y-2.5">
          {rows.map(([rowNum, rowSeats]) => {
            const sortedRow = [...rowSeats].sort((a, b) => a.col_num - b.col_num);
            const leftSeats = sortedRow.filter((s) => s.col_num <= aisleAfterCol);
            const rightSeats = sortedRow.filter((s) => s.col_num > aisleAfterCol);

            const renderSeatBtn = (seat) => {
              const isSelected = selectedSeats.includes(seat.seat_number);
              const disabled = adminMode
                ? seat.status === 'booked'
                : seat.status !== 'available';

              return (
                <button
                  key={seat.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleSeat?.(seat)}
                  title={`Seat ${seat.seat_number} (${seat.seat_type}) - ${
                    isSelected ? 'selected' : seat.status
                  }`}
                  className={`flex h-12 w-12 flex-col items-center justify-center rounded-xl border text-xs font-semibold transition-all ${getSeatStyles(
                    seat,
                    isSelected
                  )}`}
                >
                  <Armchair className="h-3.5 w-3.5 opacity-90" />
                  <span className="mt-0.5 leading-none">{seat.seat_number}</span>
                </button>
              );
            };

            return (
              <div key={rowNum} className="flex items-center justify-between gap-2">
                <div className="flex gap-2">{leftSeats.map(renderSeatBtn)}</div>
                <div className="flex w-8 items-center justify-center text-[10px] font-semibold text-slate-400">
                  R{rowNum}
                </div>
                <div className="flex gap-2">{rightSeats.map(renderSeatBtn)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
