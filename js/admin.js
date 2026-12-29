const STORAGE_KEY = 'starline-admin-data-v1';
const SESSION_KEY = 'starline-demo-session-v1';
const ADMIN_EMAIL = 'admin@starline.demo';
const ADMIN_PASSWORD = 'starline123';
const adminLogin = document.getElementById('adminLogin');
function isAdminSession() {
  try { const session = JSON.parse(localStorage.getItem(SESSION_KEY)); return session?.role === 'admin' && session.email === ADMIN_EMAIL; } catch (_) { return false; }
}
function updateAccess() { const allowed = isAdminSession(); adminLogin.classList.toggle('hidden', allowed); document.querySelector('.sidebar').classList.toggle('hidden', !allowed); document.querySelector('.main-area').classList.toggle('hidden', !allowed); }
document.getElementById('adminLoginForm').addEventListener('submit', event => {
  event.preventDefault(); const email = document.getElementById('adminEmail').value.trim().toLowerCase(); const password = document.getElementById('adminPassword').value;
  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) { document.getElementById('adminLoginError').textContent = 'Email or password is incorrect.'; return; }
  localStorage.setItem(SESSION_KEY, JSON.stringify({ role: 'admin', name: 'Administrator', email })); document.getElementById('adminLoginError').textContent = ''; updateAccess();
});
document.getElementById('adminLogout').addEventListener('click', () => { localStorage.removeItem(SESSION_KEY); updateAccess(); });
updateAccess();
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
const money = amount => `TSh ${Number(amount || 0).toLocaleString('en-TZ')}`;
const dateText = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const timeText = value => value ? new Date(`2000-01-01T${value}`).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
function getData() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && Array.isArray(data.bookings) && Array.isArray(data.sales)) return { bookings: [], sales: [], equipment: seedEquipment, facilities: seedFacilities, ...data };
  } catch (_) { /* use fresh local data */ }
  return { bookings: [], sales: [], equipment: seedEquipment, facilities: seedFacilities };
}
let data = getData(); let bookingFilter = 'All'; let salesFilter = 'All';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const id = prefix => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
function persist(message) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); render(); if (message) toast(message); }
function toast(message) { const element = $('#toast'); element.textContent = message; element.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => element.classList.remove('show'), 2600); }
function safeStatus(status) { return String(status).toLowerCase().replace(/[^a-z]/g, ''); }
function statusPill(status) { return `<span class="status ${safeStatus(status)}">${escapeHtml(status)}</span>`; }
function nextReference(prefix) { return `${prefix}-${Date.now().toString().slice(-6)}`; }
function recordSale({ customer, description, amount, method, type, bookingId = null }) {
  data.sales.unshift({ id: nextReference('SL'), date: new Date().toISOString(), customer, description, amount: Number(amount), method, type, bookingId });
}
function changeView(view) {
  if (!$('#view-' + view)) return;
  $$('.view').forEach(section => section.classList.toggle('active', section.id === `view-${view}`));
  $$('.side-link').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('#crumbCurrent').textContent = ({ overview: 'Overview', bookings: 'Bookings', sales: 'Sales & payments', inventory: 'Equipment', facilities: 'Facilities' })[view];
  $('#sidebar').classList.remove('open');
}
function renderOverview() {
  const paid = data.sales.reduce((sum, sale) => sum + Number(sale.amount || 0), 0);
  const pending = data.bookings.filter(booking => booking.status === 'Pending').length;
  $('#metricRevenue').textContent = money(paid); $('#metricBookings').textContent = data.bookings.length;
  $('#metricSales').textContent = data.sales.length; $('#metricFacilities').textContent = data.facilities.filter(facility => facility.status === 'Open').length;
  $('#bookingNote').textContent = `${pending} awaiting confirmation`;
  $('#pendingBadge').textContent = pending; $('#pendingBadge').classList.toggle('hidden', pending === 0);
  const recentBookings = data.bookings.slice(0, 5);
  $('#overviewBookings').innerHTML = recentBookings.length ? `<table class="mini-table"><thead><tr><th>Customer</th><th>Facility</th><th>Date</th><th>Status</th></tr></thead><tbody>${recentBookings.map(booking => `<tr><td><strong>${escapeHtml(booking.customer)}</strong></td><td>${escapeHtml(booking.facility)}</td><td class="muted-cell">${dateText(booking.date)}</td><td>${statusPill(booking.status)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-table">No bookings yet. New requests from your website will show here.</div>';
  const recentSales = data.sales.slice(0, 5);
  $('#overviewSales').innerHTML = recentSales.length ? `<table class="mini-table"><thead><tr><th>Reference</th><th>Customer</th><th>Type</th><th>Amount</th></tr></thead><tbody>${recentSales.map(sale => `<tr><td class="reference">${escapeHtml(sale.id)}</td><td><strong>${escapeHtml(sale.customer)}</strong></td><td class="muted-cell">${escapeHtml(sale.type)}</td><td><strong>${money(sale.amount)}</strong></td></tr>`).join('')}</tbody></table>` : '<div class="empty-table">No payments recorded yet.</div>';
}
function renderBookings() {
  $('#allBookingCount').textContent = data.bookings.length;
  const term = ($('#bookingSearch').value || '').trim().toLowerCase();
  const rows = data.bookings.filter(booking => (bookingFilter === 'All' || booking.status === bookingFilter) && `${booking.id} ${booking.customer} ${booking.email} ${booking.facility}`.toLowerCase().includes(term));
  $('#bookingRows').innerHTML = rows.map(booking => {
    const actions = booking.status === 'Pending' ? `<button class="mini-action" data-booking="${escapeHtml(booking.id)}" data-do="confirm">Confirm</button><button class="mini-action danger" data-booking="${escapeHtml(booking.id)}" data-do="cancel">Cancel</button>` : booking.status === 'Confirmed' ? `<button class="mini-action" data-booking="${escapeHtml(booking.id)}" data-do="paid">Mark paid</button><button class="mini-action" data-booking="${escapeHtml(booking.id)}" data-do="complete">Complete</button>` : booking.status === 'Completed' && !booking.paid ? `<button class="mini-action" data-booking="${escapeHtml(booking.id)}" data-do="paid">Mark paid</button>` : '—';
    return `<tr><td><span class="reference">${escapeHtml(booking.id)}</span></td><td><strong>${escapeHtml(booking.customer)}</strong><br><span class="muted-cell">${escapeHtml(booking.email || 'Staff booking')}</span></td><td><strong>${escapeHtml(booking.facility)}</strong><br><span class="muted-cell">${dateText(booking.date)} · ${timeText(booking.time)} · ${Number(booking.duration || 1)} hr</span></td><td><strong>${money(booking.amount)}</strong></td><td>${statusPill(booking.status)}${booking.paid ? '<br><small class="muted-cell">Paid</small>' : ''}</td><td><div class="action-group">${actions}</div></td></tr>`;
  }).join('');
  $('#bookingEmpty').classList.toggle('hidden', rows.length > 0);
}
function renderSales() {
  const total = data.sales.reduce((sum, sale) => sum + Number(sale.amount || 0), 0);
  $('#salesTotal').textContent = money(total); $('#salesCount').textContent = data.sales.length;
  $('#salesAverage').textContent = money(data.sales.length ? Math.round(total / data.sales.length) : 0);
  const term = ($('#salesSearch').value || '').trim().toLowerCase();
  const sales = data.sales.filter(sale => (salesFilter === 'All' || sale.type === salesFilter) && `${sale.id} ${sale.customer} ${sale.description}`.toLowerCase().includes(term));
  $('#salesRows').innerHTML = sales.map(sale => `<tr><td class="reference">${escapeHtml(sale.id)}</td><td>${new Date(sale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td><td><strong>${escapeHtml(sale.customer)}</strong></td><td>${escapeHtml(sale.description)}</td><td>${escapeHtml(sale.method)}</td><td><strong>${money(sale.amount)}</strong></td></tr>`).join('');
  $('#salesEmpty').classList.toggle('hidden', sales.length > 0);
}
function renderInventory() {
  const term = ($('#inventorySearch').value || '').trim().toLowerCase();
  const rows = data.equipment.filter(item => `${item.name} ${item.category}`.toLowerCase().includes(term));
  $('#inventorySummary').textContent = `${data.equipment.length} items · ${data.equipment.reduce((sum, item) => sum + Number(item.stock), 0)} units available`;
  $('#equipmentRows').innerHTML = rows.map(item => {
    const state = Number(item.stock) === 0 ? 'out' : Number(item.stock) < 5 ? 'low' : 'open';
    const label = state === 'out' ? 'Out of stock' : state === 'low' ? 'Low stock' : 'In stock';
    return `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.category)}</td><td>${Number(item.stock)}</td><td><strong>${money(item.price)}</strong></td><td>${statusPill(label)}</td><td><div class="action-group"><button class="mini-action" data-edit-equipment="${escapeHtml(item.id)}">Edit</button><button class="mini-action" data-sell-equipment="${escapeHtml(item.id)}">Sell / hire</button><button class="mini-action danger" data-delete-equipment="${escapeHtml(item.id)}">Remove</button></div></td></tr>`;
  }).join('');
  $('#equipmentEmpty').classList.toggle('hidden', rows.length > 0);
}
function renderFacilities() {
  $('#facilityRows').innerHTML = data.facilities.map(item => `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.type)}</td><td><strong>${money(item.price)}</strong> <span class="muted-cell">/ hr</span></td><td>${statusPill(item.status)}</td><td><div class="action-group"><button class="mini-action" data-edit-facility="${escapeHtml(item.id)}">Edit</button><button class="mini-action" data-toggle-facility="${escapeHtml(item.id)}">${item.status === 'Open' ? 'Close' : 'Reopen'}</button><button class="mini-action danger" data-delete-facility="${escapeHtml(item.id)}">Remove</button></div></td></tr>`).join('');
}
function render() { renderOverview(); renderBookings(); renderSales(); renderInventory(); renderFacilities(); }
function showDialog(title, hint, fields, submitLabel, onSubmit) {
  $('#dialogContent').innerHTML = `<h2 id="dialogTitle">${escapeHtml(title)}</h2><p class="hint">${escapeHtml(hint)}</p><form id="dialogForm">${fields}<button class="button button-dark dialog-submit" type="submit">${escapeHtml(submitLabel)}</button></form>`;
  $('#modalBackdrop').classList.remove('hidden');
  $('#dialogForm').addEventListener('submit', event => { event.preventDefault(); if (!event.currentTarget.reportValidity()) return; const values = Object.fromEntries(new FormData(event.currentTarget)); onSubmit(values); $('#modalBackdrop').classList.add('hidden'); });
  $('#dialogContent input, #dialogContent select').item(0)?.focus();
}
const field = (name, label, type = 'text', value = '', required = true, extra = '') => `<div class="field"><label for="f-${name}">${escapeHtml(label)}</label><input id="f-${name}" name="${name}" type="${type}" value="${escapeHtml(value)}" ${required ? 'required' : ''} ${extra}></div>`;
const selectField = (name, label, options, value = '') => `<div class="field"><label for="f-${name}">${escapeHtml(label)}</label><select id="f-${name}" name="${name}" required>${options.map(option => `<option ${option === value ? 'selected' : ''}>${escapeHtml(option)}</option>`).join('')}</select></div>`;
function bookingDialog() {
  const today = new Date().toISOString().slice(0, 10);
  showDialog('Create a booking', 'Add a reservation for a customer.', `<div class="form-grid">${field('customer', 'Customer name')}${field('email', 'Email address', 'email', '', false)}</div>${selectField('facility', 'Facility', data.facilities.filter(item => item.status === 'Open').map(item => item.name))}<div class="form-grid">${field('date', 'Booking date', 'date', today, true, `min="${today}"`)}${field('time', 'Start time', 'time')}</div><div class="form-grid">${field('duration', 'Duration (hours)', 'number', '1', true, 'min="1" max="12"')}${selectField('status', 'Status', ['Pending', 'Confirmed'], 'Confirmed')}</div>`, 'Save booking', values => {
    const facility = data.facilities.find(item => item.name === values.facility);
    data.bookings.unshift({ id: nextReference('BK'), customer: values.customer.trim(), email: values.email.trim(), facility: values.facility, date: values.date, time: values.time, duration: Number(values.duration), amount: Number(facility?.price || 0) * Number(values.duration), status: values.status, paid: false, createdAt: new Date().toISOString() });
    persist('Booking added');
  });
}
function saleDialog(equipmentId = '') {
  const options = data.equipment.filter(item => item.stock > 0);
  if (!options.length) return toast('Add available equipment before recording a hire.');
  showDialog('Record an equipment sale', 'Save a payment and deduct the hired quantity from stock.', `${field('customer', 'Customer name')}<div class="form-grid">${selectField('equipmentId', 'Equipment', options.map(item => item.id), equipmentId || options[0].id)}${field('quantity', 'Quantity', 'number', '1', true, 'min="1"')}</div><div class="form-grid">${selectField('method', 'Payment method', ['Cash', 'Mobile money', 'Bank transfer', 'Card'])}${field('amount', 'Amount (TSh)', 'number', '', true, 'min="0"')}</div>`, 'Save sale', values => {
    const item = data.equipment.find(row => row.id === values.equipmentId); const quantity = Number(values.quantity);
    if (!item || quantity > item.stock) return toast('There is not enough stock for that quantity.');
    item.stock -= quantity;
    recordSale({ customer: values.customer.trim(), description: `${item.name} × ${quantity}`, amount: Number(values.amount), method: values.method, type: 'Equipment' });
    persist('Sale recorded and stock updated');
  });
  const equipmentSelect = $('#f-equipmentId');
  const amountInput = $('#f-amount');
  const setAmount = () => { const item = data.equipment.find(row => row.id === equipmentSelect.value); amountInput.value = item ? item.price * Number($('#f-quantity').value || 1) : 0; };
  equipmentSelect.addEventListener('change', setAmount); $('#f-quantity').addEventListener('input', setAmount); setAmount();
}
function equipmentDialog(item = null) {
  showDialog(item ? 'Edit equipment' : 'Add equipment', 'Set the item details, hire price, and available stock.', `${field('name', 'Equipment name', 'text', item?.name || '')}${selectField('category', 'Category', ['Football', 'Basketball', 'Volleyball', 'Tennis', 'Badminton', 'Swimming', 'Fitness', 'Other'], item?.category || 'Football')}<div class="form-grid">${field('stock', 'Units available', 'number', item?.stock ?? '0', true, 'min="0"')}${field('price', 'Hire price (TSh)', 'number', item?.price ?? '', true, 'min="0"')}</div>`, item ? 'Save changes' : 'Add equipment', values => {
    if (item) Object.assign(item, { name: values.name.trim(), category: values.category, stock: Number(values.stock), price: Number(values.price) });
    else data.equipment.push({ id: id('eq'), name: values.name.trim(), category: values.category, stock: Number(values.stock), price: Number(values.price) });
    persist(item ? 'Equipment updated' : 'Equipment added');
  });
}
function facilityDialog(item = null) {
  showDialog(item ? 'Edit facility' : 'Add facility', 'Set the facility name, category, and hourly booking price.', `${field('name', 'Facility name', 'text', item?.name || '')}${selectField('type', 'Type', ['Indoor', 'Outdoor', 'Fitness', 'Pitch', 'Other'], item?.type || 'Outdoor')}<div class="form-grid">${field('price', 'Hourly price (TSh)', 'number', item?.price ?? '', true, 'min="0"')}${selectField('status', 'Availability', ['Open', 'Closed'], item?.status || 'Open')}</div>`, item ? 'Save changes' : 'Add facility', values => {
    if (item) Object.assign(item, { name: values.name.trim(), type: values.type, price: Number(values.price), status: values.status });
    else data.facilities.push({ id: id('fa'), name: values.name.trim(), type: values.type, price: Number(values.price), status: values.status });
    persist(item ? 'Facility updated' : 'Facility added');
  });
}
function saleBooking(booking) {
  if (booking.paid) return toast('This booking is already marked as paid.');
  showDialog('Record booking payment', `Collect payment for ${booking.customer} · ${booking.facility}.`, `${selectField('method', 'Payment method', ['Cash', 'Mobile money', 'Bank transfer', 'Card'])}<div class="field"><label>Amount</label><input value="${escapeHtml(money(booking.amount))}" disabled></div>`, 'Confirm payment', values => {
    booking.paid = true; recordSale({ customer: booking.customer, description: `${booking.facility} booking · ${dateText(booking.date)}`, amount: booking.amount, method: values.method, type: 'Booking', bookingId: booking.id }); persist('Payment recorded');
  });
}
function handleClick(event) {
  const viewButton = event.target.closest('[data-view]'); if (viewButton) { changeView(viewButton.dataset.view); return; }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'new-booking') bookingDialog();
  if (action === 'new-sale') saleDialog();
  if (action === 'new-equipment') equipmentDialog();
  if (action === 'new-facility') facilityDialog();
  const bookingAction = event.target.closest('[data-booking]');
  if (bookingAction) {
    const booking = data.bookings.find(item => item.id === bookingAction.dataset.booking); const kind = bookingAction.dataset.do;
    if (!booking) return;
    if (kind === 'confirm') { booking.status = 'Confirmed'; persist('Booking confirmed'); }
    if (kind === 'cancel') { booking.status = 'Cancelled'; persist('Booking cancelled'); }
    if (kind === 'complete') { booking.status = 'Completed'; persist('Booking completed'); }
    if (kind === 'paid') saleBooking(booking);
    return;
  }
  const editEquipment = event.target.closest('[data-edit-equipment]'); if (editEquipment) return equipmentDialog(data.equipment.find(item => item.id === editEquipment.dataset.editEquipment));
  const sellEquipment = event.target.closest('[data-sell-equipment]'); if (sellEquipment) return saleDialog(sellEquipment.dataset.sellEquipment);
  const deleteEquipment = event.target.closest('[data-delete-equipment]'); if (deleteEquipment) { data.equipment = data.equipment.filter(item => item.id !== deleteEquipment.dataset.deleteEquipment); return persist('Equipment removed'); }
  const editFacility = event.target.closest('[data-edit-facility]'); if (editFacility) return facilityDialog(data.facilities.find(item => item.id === editFacility.dataset.editFacility));
  const toggleFacility = event.target.closest('[data-toggle-facility]'); if (toggleFacility) { const item = data.facilities.find(row => row.id === toggleFacility.dataset.toggleFacility); item.status = item.status === 'Open' ? 'Closed' : 'Open'; return persist(`Facility ${item.status.toLowerCase()}`); }
  const deleteFacility = event.target.closest('[data-delete-facility]'); if (deleteFacility) { data.facilities = data.facilities.filter(item => item.id !== deleteFacility.dataset.deleteFacility); return persist('Facility removed'); }
}
document.addEventListener('click', handleClick);
$('#dialogClose').addEventListener('click', () => $('#modalBackdrop').classList.add('hidden'));
$('#modalBackdrop').addEventListener('click', event => { if (event.target === $('#modalBackdrop')) $('#modalBackdrop').classList.add('hidden'); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') $('#modalBackdrop').classList.add('hidden'); });
window.addEventListener('storage', event => {
  if (event.key === STORAGE_KEY && event.newValue) {
    try { data = JSON.parse(event.newValue); render(); } catch (_) { /* ignore an incomplete storage update */ }
  }
});
$('#menuToggle').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
$$('[data-tabs="bookings"] button').forEach(button => button.addEventListener('click', () => { $$('[data-tabs="bookings"] button').forEach(tab => tab.classList.remove('active')); button.classList.add('active'); bookingFilter = button.dataset.status; renderBookings(); }));
$$('[data-tabs="sales"] button').forEach(button => button.addEventListener('click', () => { $$('[data-tabs="sales"] button').forEach(tab => tab.classList.remove('active')); button.classList.add('active'); salesFilter = button.dataset.status; renderSales(); }));
$('#bookingSearch').addEventListener('input', renderBookings); $('#salesSearch').addEventListener('input', renderSales); $('#inventorySearch').addEventListener('input', renderInventory);
$('#todayLabel').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
render();
