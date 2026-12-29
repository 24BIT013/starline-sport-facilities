const STORAGE_KEY = 'starline-admin-data-v1';
const SESSION_KEY = 'starline-demo-session-v1';
const seedEquipment = [
  { id: 'eq-1', name: 'Match ball', category: 'Football', stock: 18, price: 8000 },
  { id: 'eq-2', name: 'Bib set (10)', category: 'Football', stock: 8, price: 15000 },
  { id: 'eq-3', name: 'Basketball', category: 'Basketball', stock: 12, price: 8000 },
  { id: 'eq-4', name: 'Volleyball', category: 'Volleyball', stock: 10, price: 8000 },
  { id: 'eq-5', name: 'Tennis racket', category: 'Tennis', stock: 14, price: 12000 },
  { id: 'eq-6', name: 'Yoga mat', category: 'Fitness', stock: 20, price: 5000 },
];
const seedFacilities = [
  { id: 'fa-1', name: 'Summit Football Arena', type: 'Outdoor', price: 80000, status: 'Open' },
  { id: 'fa-2', name: 'The Courts Club', type: 'Indoor', price: 65000, status: 'Open' },
  { id: 'fa-3', name: 'Apex Training Lab', type: 'Fitness', price: 50000, status: 'Open' },
  { id: 'fa-4', name: 'Baseline Tennis Centre', type: 'Outdoor', price: 45000, status: 'Open' },
  { id: 'fa-5', name: 'Bluewater Aquatic Centre', type: 'Indoor', price: 55000, status: 'Open' },
  { id: 'fa-6', name: '5-a-side Football Pitch', type: 'Pitch', price: 80000, status: 'Open' },
  { id: 'fa-7', name: 'Basketball Full Court', type: 'Pitch', price: 65000, status: 'Open' },
  { id: 'fa-8', name: 'Championship Tennis Court', type: 'Pitch', price: 45000, status: 'Open' },
];
function initialData() { return { bookings: [], sales: [], equipment: seedEquipment, facilities: seedFacilities }; }
function getData() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (value && Array.isArray(value.bookings) && Array.isArray(value.sales)) return { ...initialData(), ...value };
  } catch (_) { /* Recover with an empty working set if saved data is unreadable. */ }
  return initialData();
}
function saveData(data) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

const nav = document.getElementById('mainNav');
if (nav) addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 35));
const filters = document.querySelectorAll('.filter');
const items = document.querySelectorAll('.facility-item');
const search = document.getElementById('facilitySearch');
const empty = document.getElementById('emptyState');
let active = 'all';
function displayFacilities() {
  if (!search || !empty) return;
  const term = search.value.toLowerCase().trim(); let shown = 0;
  items.forEach(item => {
    const visible = (active === 'all' || item.dataset.category === active) && item.dataset.name.toLowerCase().includes(term);
    item.classList.toggle('d-none', !visible); if (visible) shown++;
  });
  empty.classList.toggle('d-none', shown > 0);
}
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(b => b.classList.remove('active')); button.classList.add('active'); active = button.dataset.filter; displayFacilities();
}));
if (search) search.addEventListener('input', displayFacilities);

const bookingModalElement = document.getElementById('bookingModal');
if (bookingModalElement && window.bootstrap) {
  const bookingModal = new bootstrap.Modal(bookingModalElement);
  const bookingTitle = document.getElementById('bookingTitle');
  const bookingDate = document.getElementById('bookingDate');
  bookingDate.min = new Date().toISOString().split('T')[0];
  document.querySelectorAll('.book-link').forEach(button => button.addEventListener('click', () => {
    bookingTitle.textContent = `Book ${button.dataset.facility}`;
    document.getElementById('bookingStatus').textContent = '';
    bookingModal.show();
  }));
  document.getElementById('bookingForm').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = getData();
    const facility = bookingTitle.textContent.replace(/^Book /, '');
    const item = data.facilities.find(row => row.name === facility);
    let session = null; try { session = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (_) { /* guest booking is still available */ }
    data.bookings.unshift({
      id: `BK-${Date.now().toString().slice(-6)}`, customer: session?.role === 'customer' ? session.name : document.getElementById('bookingName').value.trim(),
      email: document.getElementById('bookingEmail').value.trim(), facility,
      date: bookingDate.value, time: document.getElementById('bookingTime').value,
      duration: Number(document.getElementById('bookingDuration').value), amount: item ? item.price * Number(document.getElementById('bookingDuration').value) : 0,
      status: 'Pending', createdAt: new Date().toISOString(),
    });
    saveData(data);
    document.getElementById('bookingStatus').textContent = 'Thanks! Your request has been received. We will confirm your slot shortly.';
    form.reset(); bookingDate.min = new Date().toISOString().split('T')[0];
  });
}
const contactForm = document.getElementById('contactForm');
if (contactForm) contactForm.addEventListener('submit', event => {
  event.preventDefault(); if (!contactForm.reportValidity()) return;
  document.getElementById('formStatus').textContent = 'Thanks! We will get back to you shortly.'; contactForm.reset();
});
