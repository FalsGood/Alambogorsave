export interface DepartureDayOption {
  label: "Hari Ini" | "Besok" | "Lusa";
  value: string; // YYYY-MM-DD
  formattedDate: string; // e.g., Minggu, 29 Nov
}

export interface DepartureDateConfig {
  upcomingDays: DepartureDayOption[];
  minDate: string; // YYYY-MM-DD (today)
  maxDate: string; // YYYY-MM-DD (+7 days)
}

const DAY_LABELS: readonly ["Hari Ini", "Besok", "Lusa"] = [
  "Hari Ini",
  "Besok",
  "Lusa",
];

export function getDepartureDateConfig(): DepartureDateConfig {
  const now = new Date();
  const isoFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const displayFormatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  const upcomingDays = DAY_LABELS.map((label, offset) => {
    const target = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
    return {
      label,
      value: isoFormatter.format(target),
      formattedDate: displayFormatter.format(target),
    };
  });

  const plus7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  return {
    upcomingDays,
    minDate: upcomingDays[0].value,
    maxDate: isoFormatter.format(plus7),
  };
}
