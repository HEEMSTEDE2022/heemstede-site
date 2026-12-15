const form = document.querySelector('#stay-form');
const { arrival, departure, adults, children, rooms, preference } = form.elements;
const stepFree = document.querySelector('#step-free');
const roomLinks = document.querySelectorAll('.room-link');
const summaryDates = document.querySelector('#summary-dates');
const summaryGuests = document.querySelector('#summary-guests');
const summaryRoomLabel = document.querySelector('#summary-room-label');
const summaryRoom = document.querySelector('#summary-room');
const summaryAccessRow = document.querySelector('#summary-access-row');
const roomNote = document.querySelector('#room-note');

const roomTypes = {
  single: { name: 'Single Room', guests: 1, maxGuests: 2 },
  double: { name: 'Double Room', guests: 2 },
  family: { name: 'Family Room', guests: 4 },
};

const dayLength = 86_400_000;
const dateLabel = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const propertyDate = new Intl.DateTimeFormat('en-GB', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Kolkata',
});

function todayInShillong() {
  const dateParts = propertyDate.formatToParts();
  return ['year', 'month', 'day']
    .map((type) => dateParts.find((part) => part.type === type).value)
    .join('-');
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function suggestedRooms(guests, count) {
  if (guests > count * roomTypes.family.guests || guests < count) return '';

  const distribution = { single: 0, double: 0, family: 0 };
  for (let index = 0; index < count; index++) {
    const occupants = Math.floor(guests / count) + Number(index < guests % count);
    const type = Object.keys(roomTypes).find((key) => roomTypes[key].guests >= occupants);
    distribution[type]++;
  }

  return Object.entries(distribution)
    .filter(([, quantity]) => quantity)
    .map(([type, quantity]) => count === 1
      ? roomTypes[type].name
      : plural(quantity, roomTypes[type].name))
    .join(' + ');
}

function updateDateBounds() {
  const today = todayInShillong();
  arrival.min = today;
  const start = arrival.validity.valid && arrival.value ? arrival.value : today;
  departure.min = new Date(Date.parse(start) + dayLength).toISOString().slice(0, 10);
}

function refreshSummary() {
  updateDateBounds();
  const adultCount = Number(adults.value);
  const childCount = Number(children.value);
  const roomCount = Number(rooms.value);
  const guestCount = adultCount + childCount;
  const selected = roomTypes[preference.value];
  const suggestion = suggestedRooms(guestCount, roomCount);
  const datesReady = arrival.value && departure.value && arrival.validity.valid && departure.validity.valid;
  const checkIn = datesReady ? dateLabel.format(arrival.valueAsNumber) : '';
  const checkOut = datesReady ? dateLabel.format(departure.valueAsNumber) : '';
  const nights = datesReady ? (departure.valueAsNumber - arrival.valueAsNumber) / dayLength : 0;

  summaryDates.textContent = datesReady
    ? `${checkIn} – ${checkOut} · ${plural(nights, 'night')}`
    : departure.validity.rangeUnderflow
      ? 'Choose a later check-out date'
      : 'Choose your dates';
  summaryGuests.textContent = [
    plural(adultCount, 'adult'),
    childCount ? (childCount === 1 ? '1 child' : `${childCount} children`) : '',
    plural(roomCount, 'room'),
  ].filter(Boolean).join(' · ');
  summaryRoomLabel.textContent = selected ? 'Room preference' : roomCount === 1 ? 'Suggested room' : 'Suggested room mix';
  summaryRoom.textContent = selected?.name ?? (suggestion || 'Ask HEEMSTEDE');
  summaryAccessRow.hidden = !stepFree.checked;

  let note = '';
  if (selected && guestCount > (selected.maxGuests ?? selected.guests) * roomCount) {
    note = suggestion
      ? `This room choice cannot fit everyone in your group. Consider ${suggestion}, or ask about options for your group.`
      : 'Ask about extra guests or splitting your group across more rooms.';
  } else if (!selected && !suggestion) {
    note = 'Ask HEEMSTEDE how best to arrange rooms for your group.';
  }

  roomNote.textContent = note;
  roomNote.hidden = !note;
  for (const link of roomLinks) link.dataset.selected = String(link.dataset.room === preference.value);

  return { adultCount, childCount, roomCount, selected, suggestion, checkIn, checkOut, nights };
}

form.addEventListener('input', refreshSummary);

for (const link of roomLinks) {
  link.addEventListener('click', () => {
    preference.value = link.dataset.room;
    refreshSummary();
    document.querySelector('#plan-title').focus({ preventScroll: true });
  });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const { adultCount, childCount, roomCount, selected, suggestion, checkIn, checkOut, nights } = refreshSummary();
  if (!form.reportValidity()) return;

  const message = [
    'Hello HEEMSTEDE, I’d like to enquire about a stay in Shillong.',
    '',
    `Check-in: ${checkIn}`,
    `Check-out: ${checkOut} (${plural(nights, 'night')})`,
    `Adults: ${adultCount}`,
    `Children: ${childCount}`,
    `Rooms requested: ${roomCount}`,
    `Room preference: ${selected?.name ?? 'Please recommend'}`,
    !selected && suggestion ? `Suggested room setup: ${suggestion}` : '',
    stepFree.checked ? 'Please confirm whether a step-free room is available.' : '',
    'Could you share availability, rates and booking terms?',
  ].filter((line, index) => line || index === 1).join('\n');

  window.open(`https://wa.me/917005965300?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
});

refreshSummary();
form.hidden = false;
