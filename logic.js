function slotBusy(h, length, list, editing, day) {
  const start = h * 60;
  return (
    start + length > 18 * 60 ||
    list.some(
      (a) =>
        a.id !== editing &&
        a.day === day &&
        a.hour * 60 < start + length &&
        a.hour * 60 + a.length > start,
    )
  );
}

module.exports = { slotBusy };
