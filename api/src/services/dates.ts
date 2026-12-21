const IST_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in India as YYYY-MM-DD (the shop's business day). */
export function todayInIndia(now: Date = new Date()): string {
  return IST_DATE.format(now);
}
