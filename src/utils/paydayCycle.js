export const getPaydayCycleRange = (payday = 1, referenceDate = new Date()) => {
  const validPayday = Math.min(Math.max(Number(payday) || 1, 1), 31);
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth();
  const currentDate = referenceDate.getDate();

  // Sesuaikan tanggal gajian jika melebihi jumlah hari di bulan berjalan (misal 31 di Feb -> 28/29)
  const maxDaysCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const effectivePaydayCurrent = Math.min(validPayday, maxDaysCurrentMonth);

  let startYear = currentYear;
  let startMonth = currentMonth;

  // Jika hari ini belum mencapai tanggal gajian efektif bulan ini, siklus dimulai bulan lalu
  if (currentDate < effectivePaydayCurrent) {
    startMonth -= 1;
    if (startMonth < 0) {
      startMonth = 11;
      startYear -= 1;
    }
  }

  const maxDaysStart = new Date(startYear, startMonth + 1, 0).getDate();
  const actualStartDay = Math.min(validPayday, maxDaysStart);
  const startDate = new Date(startYear, startMonth, actualStartDay, 0, 0, 0, 0);

  let endMonth = startMonth + 1;
  let endYear = startYear;
  if (endMonth > 11) {
    endMonth = 0;
    endYear += 1;
  }

  const maxDaysEnd = new Date(endYear, endMonth + 1, 0).getDate();
  const actualEndDay = Math.min(validPayday, maxDaysEnd);
  const endDate = new Date(endYear, endMonth, actualEndDay, 0, 0, 0, 0);

  return { startDate, endDate };
};