/** K6: "hôm nay" theo múi giờ Asia/Ho_Chi_Minh (D5), dạng YYYY-MM-DD. `now` truyền vào để test được. */
export function todayInVietnam(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
