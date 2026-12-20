import assert from 'node:assert/strict';
import { once } from 'node:events';
import test, { after, before } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration-test-secret-key-please-change';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/forever_moments_api_test';
process.env.CORS_ORIGINS = 'http://localhost:5173';
process.env.BUSINESS_OPEN_TIME = '10:00';
process.env.BUSINESS_CLOSE_TIME = '22:00';
process.env.BUSINESS_SLOT_INTERVAL_MINUTES = '60';

const { default: app } = await import('../app.js');
const { connectDB, disconnectDB } = await import('../config/db.js');
const { signAccessToken } = await import('../utils/jwt.js');
const { User, Package, Booking, Gallery, Enquiry, Review, AddOn, Customer, AdminAuditLog } =
  await import('../models/index.js');

let server;
let baseUrl;
let adminToken;
let adminId;
let customerToken;
let customerId;
let standardPackageId;
let premiumPackageId;
let inactivePackageId;
let anonymousBookingId;
let anonymousBookingRef;
let customerBookingId;
let galleryItemId;
let enquiryId;
let reviewId;

const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10);
const futureMonth = futureDate.slice(0, 7);

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }
  return { status: response.status, body: payload };
}

function auth(token) {
  return { token };
}

function assertNoPassword(payload) {
  const serialized = JSON.stringify(payload);
  assert.equal(serialized.includes('"password"'), false, 'password leaked in response');
}

before(async () => {
  await connectDB();
  await mongoose.connection.dropDatabase();

  const seededAdmin = await User.create({
    fullName: 'Test Administrator',
    email: 'admin@test.local',
    phone: '9876543210',
    password: 'AdminPass123',
    role: 'admin',
  });
  adminId = seededAdmin._id.toString();

  const seededNonAdmin = await User.create({
    fullName: 'Test Customer',
    email: 'customer@test.local',
    phone: '9876511111',
    password: 'NewCustomerPass1',
    role: 'customer',
  });
  customerId = seededNonAdmin._id.toString();
  customerToken = signAccessToken(seededNonAdmin);

  await AddOn.create({
    key: 'fog-entry',
    name: 'Fog entry',
    price: 300,
    pricingType: 'fixed',
    includedPackageNames: ['Platinum'],
    isActive: true,
  });

  await AddOn.create({
    key: 'photography-videography',
    name: 'Photography add-on',
    price: 0,
    pricingType: 'quote',
    isActive: true,
  });

  server = app.listen(0);
  await once(server, 'listening');
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api/v1`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await disconnectDB();
});

test('health endpoint reports a connected database', async () => {
  const response = await request('/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.database.state, 'connected');
});

test('auth: admin-only login, public registration disabled, lockout, CSRF origin check & password rotation', async () => {
  const apiRoot = baseUrl.replace(/\/api\/v1$/, '/api');

  // Public customer registration & admin registration are strictly disabled
  for (const regPath of [
    `${baseUrl}/auth/register`,
    `${apiRoot}/public/register`,
    `${apiRoot}/admin/auth/register`,
  ]) {
    const res = await fetch(regPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Blocked Register',
        email: 'blocked@test.local',
        password: 'Password123',
      }),
    });
    assert.ok([401, 404].includes(res.status), `${regPath} must be disabled`);
  }

  // Ordinary/non-admin users cannot log in to admin or auth endpoints
  const nonAdminAuthLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'customer@test.local', password: 'NewCustomerPass1' },
  });
  assert.equal(nonAdminAuthLogin.status, 403);

  const badLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'admin@test.local', password: 'wrong-password' },
  });
  assert.equal(badLogin.status, 401);

  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'admin@test.local', password: 'AdminPass123' },
  });
  assert.equal(adminLogin.status, 200);
  adminToken = adminLogin.body.data.accessToken;
  assertNoPassword(adminLogin.body);

  const me = await request('/auth/me', auth(adminToken));
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.email, 'admin@test.local');

  const noToken = await request('/auth/me');
  assert.equal(noToken.status, 401);

  // Non-admin token is rejected on all /auth profile/password endpoints
  const nonAdminMe = await request('/auth/me', auth(customerToken));
  assert.equal(nonAdminMe.status, 403);

  // Untrusted external origin cannot call /api/admin/* via CORS
  const untrustedOriginAdminAttempt = await fetch(`${apiRoot}/admin/dashboard`, {
    headers: { Origin: 'https://untrusted.example.com' },
  });
  assert.equal(untrustedOriginAdminAttempt.status, 403);

  // Unified frontend origin (http://localhost:5173) still requires admin authentication
  const unauthUnifiedAdminAttempt = await fetch(`${apiRoot}/admin/dashboard`, {
    headers: { Origin: 'http://localhost:5173' },
  });
  assert.equal(unauthUnifiedAdminAttempt.status, 401);

  // Cookie session + CSRF header check + logout invalidation
  const cookieLogin = await fetch(`${apiRoot}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@test.local', password: 'AdminPass123' }),
  });
  assert.equal(cookieLogin.status, 200);
  const setCookie = cookieLogin.headers.get('set-cookie') || '';
  assert.match(setCookie, /fm_access_token=/);
  assert.match(setCookie.toLowerCase(), /httponly/);
  const sessionCookie = setCookie.split(';')[0];

  const missingCsrfHeader = await fetch(`${apiRoot}/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5173',
      Cookie: sessionCookie,
    },
    body: JSON.stringify({ businessName: 'CSRF Probe' }),
  });
  assert.equal(missingCsrfHeader.status, 403);

  const logoutRes = await fetch(`${apiRoot}/admin/auth/logout`, {
    method: 'POST',
    headers: {
      Origin: 'http://localhost:5173',
      'X-Admin-Client': 'forever-moments-admin',
      Cookie: sessionCookie,
    },
  });
  assert.equal(logoutRes.status, 200);

  const staleAfterLogout = await fetch(`${apiRoot}/admin/auth/me`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(staleAfterLogout.status, 401);

  // Re-login to refresh adminToken after logout bumped tokenVersion
  const relogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'admin@test.local', password: 'AdminPass123' },
  });
  assert.equal(relogin.status, 200);
  adminToken = relogin.body.data.accessToken;

  // Repeated failed login attempts trigger temporary account lockout (423 Locked)
  await User.create({
    fullName: 'Lockout Test Admin',
    email: 'lockout@test.local',
    password: 'LockoutPass123',
    role: 'admin',
  });
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const failed = await fetch(`${apiRoot}/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'lockout@test.local', password: 'wrong-pass' }),
    });
    assert.equal(failed.status, 401);
  }
  const lockedRes = await fetch(`${apiRoot}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'lockout@test.local', password: 'wrong-pass' }),
  });
  assert.equal(lockedRes.status, 423);

  const lockedValidPass = await fetch(`${apiRoot}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'lockout@test.local', password: 'LockoutPass123' }),
  });
  assert.equal(lockedValidPass.status, 423);
  await User.deleteOne({ email: 'lockout@test.local' });
});

test('users: admin CRUD, self access and role protection', async () => {
  const anonymous = await request('/users');
  assert.equal(anonymous.status, 401);

  const forbidden = await request('/users', auth(customerToken));
  assert.equal(forbidden.status, 403);

  const list = await request('/users?limit=1', auth(adminToken));
  assert.equal(list.status, 200);
  assert.equal(list.body.data.items.length, 1);
  assert.equal(list.body.data.pagination.limit, 1);
  assertNoPassword(list.body);

  const created = await request('/users', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      fullName: 'Managed User',
      email: 'managed@test.local',
      phone: '9876522222',
      password: 'ManagedPass1',
      role: 'customer',
    },
  });
  assert.equal(created.status, 201);
  const managedId = created.body.data.user._id;
  assertNoPassword(created.body);

  const byId = await request(`/users/${managedId}`, auth(adminToken));
  assert.equal(byId.status, 200);

  const self = await request(`/users/${customerId}`, auth(customerToken));
  assert.equal(self.status, 403);

  const other = await request(`/users/${managedId}`, auth(customerToken));
  assert.equal(other.status, 403);

  const selfRoleChange = await request(`/users/${customerId}`, {
    method: 'PATCH',
    ...auth(customerToken),
    body: { role: 'admin' },
  });
  assert.equal(selfRoleChange.status, 403);

  const update = await request(`/users/${managedId}`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { fullName: 'Managed User Updated' },
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.data.user.fullName, 'Managed User Updated');

  const putUpdate = await request(`/users/${managedId}`, {
    method: 'PUT',
    ...auth(adminToken),
    body: { phone: '9876577777' },
  });
  assert.equal(putUpdate.status, 200);
  assert.equal(putUpdate.body.data.user.phone, '9876577777');

  const selfDelete = await request(`/users/${adminId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(selfDelete.status, 400);

  const removed = await request(`/users/${managedId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(removed.status, 204);

  const missing = await request(`/users/${managedId}`, auth(adminToken));
  assert.equal(missing.status, 404);

  const invalidId = await request('/users/not-an-id', auth(adminToken));
  assert.equal(invalidId.status, 400);
});

test('packages: public listing and admin CRUD', async () => {
  const anonymousCreate = await request('/packages', {
    method: 'POST',
    body: {
      name: 'Unauthorized',
      price: 100,
      durationMinutes: 60,
      maxGuests: 5,
    },
  });
  assert.equal(anonymousCreate.status, 401);

  const customerCreate = await request('/packages', {
    method: 'POST',
    ...auth(customerToken),
    body: {
      name: 'Unauthorized',
      price: 100,
      durationMinutes: 60,
      maxGuests: 5,
    },
  });
  assert.equal(customerCreate.status, 403);

  const invalidBounds = await request('/packages', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      name: 'Invalid Bounds',
      price: 100,
      durationMinutes: 60,
      minGuests: 6,
      maxGuests: 5,
    },
  });
  assert.equal(invalidBounds.status, 400);

  const standard = await request('/packages', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      name: 'Test Standard Package',
      description: 'Test package for integration tests',
      price: 1999,
      originalPrice: 2299,
      durationMinutes: 60,
      durationLabel: '1 hour',
      minGuests: 1,
      maxGuests: 5,
      features: ['AC hall', 'Bubble entry'],
      image: '/images/hero-celebration.jpg',
    },
  });
  assert.equal(standard.status, 201);
  standardPackageId = standard.body.data.package._id;

  const duplicate = await request('/packages', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      name: 'Test Standard Package',
      price: 100,
      durationMinutes: 60,
      maxGuests: 5,
    },
  });
  assert.equal(duplicate.status, 409);

  const premium = await request('/packages', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      name: 'Test Premium Package',
      price: 2999,
      durationMinutes: 120,
      minGuests: 2,
      maxGuests: 10,
    },
  });
  assert.equal(premium.status, 201);
  premiumPackageId = premium.body.data.package._id;

  const inactive = await request('/packages', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      name: 'Test Inactive Package',
      price: 999,
      durationMinutes: 30,
      maxGuests: 3,
      isActive: false,
    },
  });
  assert.equal(inactive.status, 201);
  inactivePackageId = inactive.body.data.package._id;

  const publicList = await request('/packages?limit=2');
  assert.equal(publicList.status, 200);
  assert.equal(publicList.body.data.items.length, 2);
  assert.equal(publicList.body.data.pagination.total, 2);
  assert.ok(publicList.body.data.items.every((item) => item.isActive));

  const filtered = await request('/packages?minPrice=2500&maxPrice=3000');
  assert.equal(filtered.status, 200);
  assert.equal(filtered.body.data.items.length, 1);
  assert.equal(filtered.body.data.items[0]._id, premiumPackageId);

  const publicGet = await request(`/packages/${standardPackageId}`);
  assert.equal(publicGet.status, 200);

  const hidden = await request(`/packages/${inactivePackageId}`);
  assert.equal(hidden.status, 404);

  const adminHidden = await request(`/packages/${inactivePackageId}`, auth(adminToken));
  assert.equal(adminHidden.status, 200);

  const adminList = await request('/packages?includeInactive=true', auth(adminToken));
  assert.equal(adminList.body.data.pagination.total, 3);

  const update = await request(`/packages/${standardPackageId}`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { price: 2099, features: ['AC hall', 'Bubble entry', 'LED tag'] },
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.data.package.price, 2099);
  assert.equal(update.body.data.package.features.length, 3);

  const putUpdate = await request(`/packages/${premiumPackageId}`, {
    method: 'PUT',
    ...auth(adminToken),
    body: { durationLabel: '2 hours' },
  });
  assert.equal(putUpdate.status, 200);
  assert.equal(putUpdate.body.data.package.durationLabel, '2 hours');

  const removed = await request(`/packages/${inactivePackageId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(removed.status, 204);
});

test('bookings: create, conflicts, capacity, ownership and admin workflow', async () => {
  const created = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Guest User',
      phoneNumber: '9876533333',
      email: 'guest@example.com',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: futureDate,
      startTime: '10:00',
      numberOfGuests: 2,
      cakePreference: 'With cake',
      additionalServices: [
        { name: 'Fog entry', price: 300 },
        'Photography add-on',
      ],
      customerMessage: 'Please arrange a surprise entry',
    },
  });
  assert.equal(created.status, 201);
  const anonymousBooking = created.body.data.booking;
  const anonymousBookingDoc = await Booking.findOne({ bookingId: anonymousBooking.bookingId });
  anonymousBookingId = anonymousBookingDoc._id.toString();
  anonymousBookingRef = anonymousBooking.bookingId;
  assert.match(anonymousBooking.bookingId, /^FM-\d{8}-[A-F0-9]{4}$/);
  assert.equal(anonymousBooking._id, undefined, 'public booking receipt must omit MongoDB _id');
  assert.equal(anonymousBooking.phoneNumber, undefined, 'public booking receipt must omit raw phone');
  assert.equal(anonymousBooking.email, undefined, 'public booking receipt must omit email');
  assert.equal(anonymousBooking.maskedPhone, '******3333');
  assert.equal(anonymousBooking.bookingStatus, 'Pending');
  assert.equal(anonymousBooking.paymentStatus, 'Unpaid');
  assert.equal(anonymousBooking.endTime, '11:00');
  assert.equal(anonymousBooking.selectedPackageName, 'Test Standard Package');
  assert.equal(anonymousBooking.totalAmount, 2399);

  const conflict = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Guest Two',
      phoneNumber: '9876533334',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: futureDate,
      startTime: '10:30',
      numberOfGuests: 2,
    },
  });
  assert.equal(conflict.status, 409);

  const tooManyGuests = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Guest Three',
      phoneNumber: '9876533335',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: futureDate,
      startTime: '14:00',
      numberOfGuests: 50,
    },
  });
  assert.equal(tooManyGuests.status, 400);

  const pastDate = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Guest Three',
      phoneNumber: '9876533335',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: '2020-01-01',
      startTime: '14:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(pastDate.status, 400);

  const missingPackage = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Guest Three',
      phoneNumber: '9876533335',
      occasion: 'Birthday',
      packageId: new mongoose.Types.ObjectId().toString(),
      bookingDate: futureDate,
      startTime: '14:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(missingPackage.status, 404);

  const customerBooking = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Test Customer',
      phoneNumber: '9876511111',
      email: 'customer@test.local',
      occasion: 'Anniversary',
      packageId: premiumPackageId,
      bookingDate: futureDate,
      startTime: '12:00',
      numberOfGuests: 4,
    },
  });
  assert.equal(customerBooking.status, 201);
  const customerBookingDoc = await Booking.findOne({
    bookingId: customerBooking.body.data.booking.bookingId,
  });
  customerBookingId = customerBookingDoc._id.toString();

  const noAuthList = await request('/bookings');
  assert.equal(noAuthList.status, 401);

  const forbiddenList = await request('/bookings', auth(customerToken));
  assert.equal(forbiddenList.status, 403);

  const adminList = await request('/bookings?bookingStatus=Pending', auth(adminToken));
  assert.equal(adminList.status, 200);
  assert.equal(adminList.body.data.pagination.total, 2);

  const searched = await request('/bookings?search=Guest', auth(adminToken));
  assert.equal(searched.status, 200);
  assert.equal(searched.body.data.items.length, 1);

  // Customer self-service booking list and direct single-booking access are disabled
  const myBookingsRemoved = await request('/bookings/my', auth(customerToken));
  assert.equal(myBookingsRemoved.status, 403);

  const nonAdminGet = await request(`/bookings/${customerBookingId}`, auth(customerToken));
  assert.equal(nonAdminGet.status, 403);

  const unauthGet = await request(`/bookings/${anonymousBookingId}`);
  assert.equal(unauthGet.status, 401);

  // Knowing a guest's bookingId or email/phone must never grant direct booking access.
  const refGuessAttempt = await request(`/bookings/${anonymousBookingRef}`);
  assert.equal(refGuessAttempt.status, 401);
  const nonAdminRefAttempt = await request(`/bookings/${anonymousBookingRef}`, auth(customerToken));
  assert.equal(nonAdminRefAttempt.status, 403);

  const byReference = await request(`/bookings/${anonymousBookingRef}`, auth(adminToken));
  assert.equal(byReference.status, 200);
  assert.equal(byReference.body.data.booking._id, anonymousBookingId);

  const invalidId = await request('/bookings/not-a-booking', auth(adminToken));
  assert.equal(invalidId.status, 404);

  const confirmed = await request(`/bookings/${anonymousBookingId}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Confirmed', adminNotes: 'Deposit received' },
  });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.data.booking.bookingStatus, 'Confirmed');

  const invalidStatus = await request(`/bookings/${anonymousBookingId}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Maybe' },
  });
  assert.equal(invalidStatus.status, 400);

  const paid = await request(`/bookings/${anonymousBookingId}/payment`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { paymentStatus: 'Paid' },
  });
  assert.equal(paid.status, 200);
  assert.equal(paid.body.data.booking.paymentStatus, 'Paid');

  const adminUpdate = await request(`/bookings/${anonymousBookingId}`, {
    method: 'PUT',
    ...auth(adminToken),
    body: { numberOfGuests: 3, adminNotes: 'Extra guest approved' },
  });
  assert.equal(adminUpdate.status, 200);
  assert.equal(adminUpdate.body.data.booking.numberOfGuests, 3);

  const emptyUpdate = await request(`/bookings/${anonymousBookingId}`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: {},
  });
  assert.equal(emptyUpdate.status, 400);

  const patchBooking = await request(`/bookings/${anonymousBookingId}`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { adminNotes: 'Final confirmation call completed' },
  });
  assert.equal(patchBooking.status, 200);
  assert.match(patchBooking.body.data.booking.adminNotes, /confirmation call/);

  const customerDirectCancel = await request(`/bookings/${customerBookingId}/cancel`, {
    method: 'PATCH',
    ...auth(customerToken),
    body: { reason: 'Plans changed' },
  });
  assert.equal(customerDirectCancel.status, 403);

  const removedCancelRequest = await request(
    `/bookings/${customerBookingId}/cancellation`,
    {
      method: 'PATCH',
      ...auth(customerToken),
      body: { reason: 'Plans changed' },
    }
  );
  assert.equal(removedCancelRequest.status, 403);

  const customerCancel = await request(`/bookings/${customerBookingId}/cancel`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { reason: 'Plans changed' },
  });
  assert.equal(customerCancel.status, 200);
  assert.equal(customerCancel.body.data.booking.bookingStatus, 'Cancelled');
  assert.match(customerCancel.body.data.booking.adminNotes, /Plans changed/);
  assert.equal(customerCancel.body.data.booking.cancellationRequested, false);

  const cancelAgain = await request(`/bookings/${customerBookingId}/cancel`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: {},
  });
  assert.equal(cancelAgain.status, 400);

  const unpaidRevenue = await request(
    `/bookings?paymentStatus=Paid&bookingStatus=Confirmed`,
    auth(adminToken)
  );
  assert.equal(unpaidRevenue.status, 200);
  assert.equal(unpaidRevenue.body.data.pagination.total, 1);
});

test('gallery: public visibility and admin CRUD', async () => {
  const anonymousCreate = await request('/gallery', {
    method: 'POST',
    body: { imageUrl: '/images/test.jpg', title: 'No auth', category: 'Test' },
  });
  assert.equal(anonymousCreate.status, 401);

  const customerCreate = await request('/gallery', {
    method: 'POST',
    ...auth(customerToken),
    body: { imageUrl: '/images/test.jpg', title: 'No auth', category: 'Test' },
  });
  assert.equal(customerCreate.status, 403);

  const created = await request('/gallery', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      imageUrl: '/images/gallery-balloons.jpg',
      title: 'Test Balloon Setup',
      category: 'Decor',
      description: 'Integration test gallery item',
    },
  });
  assert.equal(created.status, 201);
  galleryItemId = created.body.data.image._id;

  const list = await request('/gallery');
  assert.equal(list.status, 200);
  assert.equal(list.body.data.items.length, 1);

  const categories = await request('/gallery/categories');
  assert.equal(categories.status, 200);
  assert.deepEqual(categories.body.data.categories, ['Decor']);

  const byId = await request(`/gallery/${galleryItemId}`);
  assert.equal(byId.status, 200);

  const updated = await request(`/gallery/${galleryItemId}`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { title: 'Updated Balloon Setup' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.image.title, 'Updated Balloon Setup');

  const putUpdated = await request(`/gallery/${galleryItemId}`, {
    method: 'PUT',
    ...auth(adminToken),
    body: { description: 'Updated through PUT' },
  });
  assert.equal(putUpdated.status, 200);
  assert.equal(putUpdated.body.data.image.description, 'Updated through PUT');

  const hidden = await request('/gallery', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      imageUrl: '/images/hidden.jpg',
      title: 'Hidden Gallery Item',
      category: 'Venue',
      isActive: false,
    },
  });
  assert.equal(hidden.status, 201);
  const hiddenId = hidden.body.data.image._id;

  const publicList = await request('/gallery');
  assert.equal(publicList.body.data.items.length, 1);

  const publicHiddenGet = await request(`/gallery/${hiddenId}`);
  assert.equal(publicHiddenGet.status, 404);

  const adminList = await request('/gallery?includeInactive=true', auth(adminToken));
  assert.equal(adminList.body.data.items.length, 2);

  const removed = await request(`/gallery/${galleryItemId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(removed.status, 204);

  const missing = await request(`/gallery/${galleryItemId}`);
  assert.equal(missing.status, 404);
});

test('enquiries: public submission and admin workflow', async () => {
  const invalid = await request('/enquiries', {
    method: 'POST',
    body: { customerName: '', phone: '123', message: 'short' },
  });
  assert.equal(invalid.status, 400);

  const created = await request('/enquiries', {
    method: 'POST',
    body: {
      customerName: 'Enquiry Guest',
      phone: '9876544444',
      email: 'enquiry@example.com',
      subject: 'Birthday availability',
      message: 'Do you have availability for a birthday celebration next month?',
    },
  });
  assert.equal(created.status, 201);
  enquiryId = created.body.data.enquiry._id;
  assert.equal(created.body.data.enquiry.status, 'New');

  const anonymousList = await request('/enquiries');
  assert.equal(anonymousList.status, 401);

  const list = await request('/enquiries?status=New', auth(adminToken));
  assert.equal(list.status, 200);
  assert.equal(list.body.data.pagination.total, 1);

  const byId = await request(`/enquiries/${enquiryId}`, auth(adminToken));
  assert.equal(byId.status, 200);

  const updated = await request(`/enquiries/${enquiryId}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { status: 'In Progress' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.enquiry.status, 'In Progress');

  const invalidStatus = await request(`/enquiries/${enquiryId}`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { status: 'Unknown' },
  });
  assert.equal(invalidStatus.status, 400);

  const putUpdated = await request(`/enquiries/${enquiryId}`, {
    method: 'PUT',
    ...auth(adminToken),
    body: { status: 'Resolved', adminNotes: 'Called customer and shared availability' },
  });
  assert.equal(putUpdated.status, 200);
  assert.equal(putUpdated.body.data.enquiry.status, 'Resolved');
  assert.equal(
    putUpdated.body.data.enquiry.adminNotes,
    'Called customer and shared availability'
  );

  const removed = await request(`/enquiries/${enquiryId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(removed.status, 204);
});

test('reviews: moderation gate, approval and summary', async () => {
  const invalid = await request('/reviews', {
    method: 'POST',
    body: { customerName: 'Bad Review', rating: 6, review: 'This should fail' },
  });
  assert.equal(invalid.status, 400);

  const created = await request('/reviews', {
    method: 'POST',
    body: {
      customerName: 'Review Guest',
      rating: 5,
      review: 'A wonderful celebration experience with excellent service.',
    },
  });
  assert.equal(created.status, 201);
  reviewId = created.body.data.review._id;
  assert.equal(created.body.data.review.approvalStatus, 'Pending');

  const publicList = await request('/reviews');
  assert.equal(publicList.status, 200);
  assert.equal(publicList.body.data.items.length, 0);

  const publicDetail = await request(`/reviews/${reviewId}`);
  assert.equal(publicDetail.status, 404);

  const adminPending = await request('/reviews?approvalStatus=Pending', auth(adminToken));
  assert.equal(adminPending.status, 200);
  assert.equal(adminPending.body.data.items.length, 1);

  const adminDetail = await request(`/reviews/${reviewId}`, auth(adminToken));
  assert.equal(adminDetail.status, 200);

  const approved = await request(`/reviews/${reviewId}/approval`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { approvalStatus: 'Approved' },
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.body.data.review.approvalStatus, 'Approved');

  const visibleList = await request('/reviews');
  assert.equal(visibleList.body.data.items.length, 1);

  const summary = await request('/reviews/summary');
  assert.equal(summary.status, 200);
  assert.equal(summary.body.data.totalReviews, 1);
  assert.equal(summary.body.data.averageRating, 5);
  assert.equal(summary.body.data.distribution['5'], 1);

  const genericUpdate = await request(`/reviews/${reviewId}`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { review: 'Updated review text after moderation.' },
  });
  assert.equal(genericUpdate.status, 200);
  assert.match(genericUpdate.body.data.review.review, /Updated review text/);

  const putUpdate = await request(`/reviews/${reviewId}`, {
    method: 'PUT',
    ...auth(adminToken),
    body: { rating: 4 },
  });
  assert.equal(putUpdate.status, 200);
  assert.equal(putUpdate.body.data.review.rating, 4);

  const removed = await request(`/reviews/${reviewId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(removed.status, 204);
});

test('availability: day, month and slot check endpoints', async () => {
  const missingDate = await request('/availability');
  assert.equal(missingDate.status, 400);

  const day = await request(
    `/availability?date=${futureDate}&packageId=${standardPackageId}`
  );
  assert.equal(day.status, 200);
  assert.equal(day.body.data.date, futureDate);
  assert.ok(Array.isArray(day.body.data.slots));
  assert.ok(day.body.data.bookedRanges.length >= 1);
  assert.equal(
    day.body.data.bookedRanges.some(
      (range) => range.startTime === '10:00' && range.endTime === '11:00'
    ),
    true
  );
  assert.equal(JSON.stringify(day.body).includes('Guest User'), false);

  const month = await request(
    `/availability/month?month=${futureMonth}&packageId=${standardPackageId}`
  );
  assert.equal(month.status, 200);
  assert.ok(Array.isArray(month.body.data.days));
  assert.ok(month.body.data.days.length >= 28);
  assert.ok(month.body.data.days.some((item) => item.status === 'limited'));

  const invalidMonth = await request('/availability/month?month=2026-13');
  assert.equal(invalidMonth.status, 400);

  const freeSlot = await request('/availability/check', {
    method: 'POST',
    body: {
      date: futureDate,
      startTime: '15:00',
      packageId: standardPackageId,
      numberOfGuests: 2,
    },
  });
  assert.equal(freeSlot.status, 200);
  assert.equal(freeSlot.body.data.available, true);
  assert.equal(freeSlot.body.data.endTime, '16:00');

  const conflictSlot = await request('/availability/check', {
    method: 'POST',
    body: {
      date: futureDate,
      startTime: '10:30',
      endTime: '11:30',
    },
  });
  assert.equal(conflictSlot.status, 200);
  assert.equal(conflictSlot.body.data.available, false);
  assert.ok(conflictSlot.body.data.conflict);

  const outsideHours = await request('/availability/check', {
    method: 'POST',
    body: {
      date: futureDate,
      startTime: '21:30',
      packageId: premiumPackageId,
    },
  });
  assert.equal(outsideHours.status, 200);
  assert.equal(outsideHours.body.data.available, false);
  assert.match(outsideHours.body.data.reason, /Outside business hours/);

  const invalidBody = await request('/availability/check', {
    method: 'POST',
    body: { date: 'not-a-date', startTime: '99:99' },
  });
  assert.equal(invalidBody.status, 400);
});

test('admin: dashboard, booking stats and revenue stats', async () => {
  const forbidden = await request('/admin/dashboard', auth(customerToken));
  assert.equal(forbidden.status, 403);

  const dashboard = await request('/admin/dashboard', auth(adminToken));
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.body.data.overview.totalBookings, 2);
  assert.equal(dashboard.body.data.overview.totalCustomers, 1);
  assert.equal(dashboard.body.data.overview.totalDirectoryCustomers, 3);
  assert.equal(dashboard.body.data.overview.paidRevenue, 2399);
  assert.equal(dashboard.body.data.bookingsByStatus.Confirmed, 1);
  assert.equal(dashboard.body.data.bookingsByPaymentStatus.Paid, 1);

  const bookingStats = await request('/admin/stats/bookings', auth(adminToken));
  assert.equal(bookingStats.status, 200);
  assert.equal(bookingStats.body.data.summary.total, 2);
  assert.equal(bookingStats.body.data.summary.active, 1);
  assert.ok(Array.isArray(bookingStats.body.data.byPackage));

  const revenue = await request('/admin/stats/revenue?months=3', auth(adminToken));
  assert.equal(revenue.status, 200);
  assert.equal(revenue.body.data.timeline.length, 3);
  assert.equal(revenue.body.data.totalRevenue, 2399);

  const invalidMonths = await request('/admin/stats/revenue?months=99', auth(adminToken));
  assert.equal(invalidMonths.status, 400);

  assert.equal(typeof dashboard.body.data.overview.totalEnquiries, 'number');

  const analytics = await request('/admin/analytics?months=3', auth(adminToken));
  assert.equal(analytics.status, 200);
  assert.equal(analytics.body.data.monthlyTimeline.length, 3);
  assert.equal(analytics.body.data.summary.totalPaidRevenue, 2399);
  assert.ok(Array.isArray(analytics.body.data.packagePopularity));
  assert.ok(Array.isArray(analytics.body.data.statusDistribution));

  const customerBookings = await request(`/users/${customerId}/bookings`, auth(adminToken));
  assert.equal(customerBookings.status, 200);
  assert.ok(Array.isArray(customerBookings.body.data.items));
  assert.ok(customerBookings.body.data.items.length >= 1);

  const crmForbidden = await request('/admin/customers', auth(customerToken));
  assert.equal(crmForbidden.status, 403);

  const crmDirectory = await request('/admin/customers', auth(adminToken));
  assert.equal(crmDirectory.status, 200);
  assert.ok(Array.isArray(crmDirectory.body.data.items));
  assert.ok(crmDirectory.body.data.items.length >= 1);
  const firstCrmKey = crmDirectory.body.data.items[0].customerKey;
  const crmHistory = await request(
    `/admin/customers/${encodeURIComponent(firstCrmKey)}/bookings`,
    auth(adminToken)
  );
  assert.equal(crmHistory.status, 200);
  assert.ok(Array.isArray(crmHistory.body.data.items));

  const tinyPngBase64 =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const uploaded = await request('/gallery/upload', {
    method: 'POST',
    ...auth(adminToken),
    body: { dataUrl: tinyPngBase64 },
  });
  assert.equal(uploaded.status, 201);
  assert.match(uploaded.body.data.imageUrl, /^\/uploads\/gallery\/.*\.png$/);

  const badUpload = await request('/gallery/upload', {
    method: 'POST',
    ...auth(adminToken),
    body: { dataUrl: 'data:text/plain;base64,SGVsbG8=' },
  });
  assert.equal(badUpload.status, 400);

  // Media endpoints: status, folder upload, role guard, and zero secret exposure.
  const mediaStatus = await request('/media/status', auth(adminToken));
  assert.equal(mediaStatus.status, 200);
  assert.equal(JSON.stringify(mediaStatus.body).includes('apiSecret'), false);
  assert.equal(JSON.stringify(mediaStatus.body).includes('apiKey'), false);

  const customerMediaUpload = await request('/media/upload', {
    method: 'POST',
    ...auth(customerToken),
    body: { dataUrl: tinyPngBase64, folder: 'packages' },
  });
  assert.equal(customerMediaUpload.status, 403);

  const packageMediaUpload = await request('/media/upload', {
    method: 'POST',
    ...auth(adminToken),
    body: { dataUrl: tinyPngBase64, folder: 'packages' },
  });
  assert.equal(packageMediaUpload.status, 201);
  assert.match(packageMediaUpload.body.data.imageUrl, /^\/uploads\/packages\/.*\.png$/);

  // Business WhatsApp setting persists and is exposed publicly without secrets.
  const waSaved = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { whatsappNumber: '919876543210' },
  });
  assert.equal(waSaved.status, 200);

  const publicConfig = await request('/availability/config');
  assert.equal(publicConfig.status, 200);
  assert.equal(publicConfig.body.data.settings.whatsappNumber, '919876543210');

  // Guest booking emails remain gracefully skipped when SMTP is unconfigured,
  // and legacy customer notification routes are disabled (404).
  const notifDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const notifBooking1 = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Email Check Guest',
      phoneNumber: '9876511111',
      email: 'customer@test.local',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: notifDate,
      startTime: '10:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(notifBooking1.status, 201);
  assert.equal(notifBooking1.body.data.emailStatus, 'skipped_unconfigured');
  const nb1Ref = notifBooking1.body.data.booking.bookingId;

  const confirmNb1 = await request(`/bookings/${nb1Ref}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Confirmed' },
  });
  assert.equal(confirmNb1.status, 200);

  const completeNb1 = await request(`/bookings/${nb1Ref}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Completed' },
  });
  assert.equal(completeNb1.status, 200);

  const removedNotifs = await request('/notifications', auth(customerToken));
  assert.equal(removedNotifs.status, 404);

  await request(`/bookings/${nb1Ref}`, { method: 'DELETE', ...auth(adminToken) });
  await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { whatsappNumber: '' },
  });

  // Business Settings module: business info, booking policy, website settings, validation & auth.
  const customerSettingsDeny = await request('/settings', {
    method: 'PATCH',
    ...auth(customerToken),
    body: { businessName: 'Unauthorized Edit' },
  });
  assert.equal(customerSettingsDeny.status, 403);

  const invalidSettingsEmail = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { contactEmail: 'not-an-email' },
  });
  assert.equal(invalidSettingsEmail.status, 400);

  const invalidSettingsUrl = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { googleMapsUrl: 'javascript:alert(1)' },
  });
  assert.equal(invalidSettingsUrl.status, 400);

  const fullSettingsUpdate = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: {
      businessName: 'Forever Moments Studio',
      businessDescription: 'Private luxury celebration venue.',
      whatsappNumber: '919876543210',
      contactNumber: '+91 98765 43210',
      contactEmail: 'hello@forevermoments.test',
      businessAddress: '123 Celebration Lane, Bengaluru 560001',
      googleMapsUrl: 'https://maps.google.com/?q=12.9716,77.5946',
      instagramUrl: 'https://instagram.com/forevermoments',
      facebookUrl: 'https://facebook.com/forevermoments',
      cancellationPolicy: 'Free rescheduling up to 24 hours before slot.',
      logoUrl: '/images/brand.svg',
      heroImageUrl: '/images/hero-celebration.jpg',
      aboutContent: 'Crafted private celebrations for couples and families.',
      showGallery: false,
    },
  });
  assert.equal(fullSettingsUpdate.status, 200);

  const publicBusinessSettings = await request('/settings/public');
  assert.equal(publicBusinessSettings.status, 200);
  const pub = publicBusinessSettings.body.data.settings;
  assert.equal(pub.businessName, 'Forever Moments Studio');
  assert.equal(pub.contactEmail, 'hello@forevermoments.test');
  assert.equal(pub.businessAddress, '123 Celebration Lane, Bengaluru 560001');
  assert.equal(pub.googleMapsUrl, 'https://maps.google.com/?q=12.9716,77.5946');
  assert.equal(pub.instagramUrl, 'https://instagram.com/forevermoments');
  assert.equal(pub.cancellationPolicy, 'Free rescheduling up to 24 hours before slot.');
  assert.equal(pub.showGallery, false);

  await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { showGallery: true, whatsappNumber: '' },
  });
});

test('security audit: injection, headers, rate limit, RBAC, magic bytes, duplicate confirm & DB checks', async () => {
  // 1. Helmet security headers & disabled X-Powered-By + CORS rejection
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('x-powered-by'), null);
  assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(healthRes.headers.get('ratelimit-limit'), 'RateLimit header should be present');

  const blockedCors = await fetch(`${baseUrl}/health`, {
    headers: { Origin: 'https://evil.example.com' },
  });
  assert.equal(blockedCors.status, 403);

  // 2. MongoDB injection protection ($ne / $gt operators stripped)
  const nosqlLogin = await request('/auth/login', {
    method: 'POST',
    body: {
      email: { $ne: '' },
      password: { $gt: '' },
    },
  });
  assert.equal(nosqlLogin.status, 400);

  const nosqlQuery = await request('/bookings?packageId[$ne]=invalid', auth(adminToken));
  assert.equal(nosqlQuery.status, 200, 'dollar-prefixed query operators must be stripped safely');

  const badPackageFilter = await request('/bookings?packageId=not-an-id', auth(adminToken));
  assert.equal(badPackageFilter.status, 400);

  // 3. Password hashing check directly in MongoDB
  const dbUser = await User.findOne({ email: 'customer@test.local' }).select('+password').lean();
  assert.ok(dbUser.password.startsWith('$2'), 'password must be bcrypt-hashed in MongoDB');
  assert.notEqual(dbUser.password, 'NewCustomerPass1');

  // 4. Disguised non-image upload rejected via magic-byte check
  const fakePng = await request('/media/upload', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      dataUrl: 'data:image/png;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
      folder: 'gallery',
    },
  });
  assert.equal(fakePng.status, 400);

  // 5. Duplicate booking confirmation & cross-customer tampering blocked
  const secDate = new Date(Date.now() + 70 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const created = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Security Customer',
      phoneNumber: '9876511111',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: secDate,
      startTime: '11:00',
      numberOfGuests: 2,
      totalAmount: 1,
    },
  });
  assert.equal(created.status, 201);
  const secBookingRef = created.body.data.booking.bookingId;
  assert.ok(created.body.data.booking.totalAmount >= 1999, 'price tamper must be ignored');

  // Ordinary/non-admin user cannot view or modify another customer's booking
  const otherView = await request(`/bookings/${secBookingRef}`, auth(customerToken));
  assert.equal(otherView.status, 403);

  const otherStatusAttempt = await request(`/bookings/${secBookingRef}/status`, {
    method: 'PATCH',
    ...auth(customerToken),
    body: { bookingStatus: 'Confirmed' },
  });
  assert.equal(otherStatusAttempt.status, 403);

  // Confirm once succeeds; duplicate confirmation is rejected with 409
  const firstConfirm = await request(`/bookings/${secBookingRef}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Confirmed' },
  });
  assert.equal(firstConfirm.status, 200);

  const dupConfirm = await request(`/bookings/${secBookingRef}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Confirmed' },
  });
  assert.equal(dupConfirm.status, 409, 'duplicate booking confirmation must be rejected');

  // 6. Rate limiter middleware returns 429 once threshold exceeded
  const express = (await import('express')).default;
  const { rateLimit } = await import('express-rate-limit');
  const probeApp = express();
  probeApp.use(
    rateLimit({
      windowMs: 60000,
      max: 2,
      handler: (_req, res) => res.status(429).json({ success: false }),
    })
  );
  probeApp.get('/ping', (_req, res) => res.json({ ok: true }));
  const probeServer = probeApp.listen(0);
  await once(probeServer, 'listening');
  const probeUrl = `http://127.0.0.1:${probeServer.address().port}/ping`;
  const r1 = await fetch(probeUrl);
  const r2 = await fetch(probeUrl);
  const r3 = await fetch(probeUrl);
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);
  assert.equal(r3.status, 429);
  await new Promise((resolve) => probeServer.close(resolve));

  await request(`/bookings/${secBookingRef}`, { method: 'DELETE', ...auth(adminToken) });
});

test('booking engine: DB pricing, variants, holds, holidays and race safety', async () => {
  const offsetDate = (days) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const variantDate = offsetDate(40);
  const holdDate = offsetDate(42);
  const holidayDate = offsetDate(44);
  const raceDate = offsetDate(46);

  const variantPackage = await request('/packages', {
    method: 'POST',
    ...auth(adminToken),
    body: {
      name: 'Variant Engine Package',
      price: 1500,
      durationMinutes: 60,
      minGuests: 1,
      maxGuests: 6,
      variants: [
        { id: 'basic', label: 'Basic', price: 1500, originalPrice: 1800 },
        { id: 'deluxe', label: 'Deluxe', price: 2200, originalPrice: 2600 },
      ],
    },
  });
  assert.equal(variantPackage.status, 201);
  const variantPackageId = variantPackage.body.data.package._id;

  const addOnList = await request('/add-ons');
  assert.equal(addOnList.status, 200);
  const fogAddOn = addOnList.body.data.items.find((item) => item.key === 'fog-entry');
  assert.ok(fogAddOn, 'fog add-on should be seeded');

  const pricedWithAddOnId = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Variant Guest',
      phoneNumber: '9876590001',
      occasion: 'Anniversary',
      packageId: variantPackageId,
      variantId: 'deluxe',
      addOnIds: [fogAddOn._id],
      bookingDate: variantDate,
      startTime: '10:00',
      numberOfGuests: 2,
      totalAmount: 1,
      additionalServices: [{ name: 'Fog entry', price: 1 }],
    },
  });
  assert.equal(pricedWithAddOnId.status, 201);
  const pricedBooking = pricedWithAddOnId.body.data.booking;
  assert.equal(pricedBooking.packageVariantId, 'deluxe');
  assert.equal(pricedBooking.baseAmount, 2200);
  assert.equal(pricedBooking.addOnAmount, 300);
  assert.equal(pricedBooking.totalAmount, 2500, 'server pricing must ignore client totals');
  assert.equal(pricedBooking.bookingStatus, 'Pending');
  assert.ok(pricedBooking.holdExpiresAt, 'pending bookings must hold the slot temporarily');

  const forgedLegacyPrice = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Legacy Guest',
      phoneNumber: '9876590002',
      occasion: 'Birthday',
      packageId: variantPackageId,
      variantId: 'basic',
      additionalServices: [{ name: 'Fog entry', price: 1 }],
      bookingDate: variantDate,
      startTime: '12:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(forgedLegacyPrice.status, 201);
  assert.equal(
    forgedLegacyPrice.body.data.booking.totalAmount,
    1800,
    'legacy add-on prices must be re-read from the database'
  );

  const invalidVariant = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Variant Guest',
      phoneNumber: '9876590003',
      occasion: 'Birthday',
      packageId: variantPackageId,
      variantId: 'missing',
      bookingDate: variantDate,
      startTime: '14:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(invalidVariant.status, 400);

  // Pending holds expire and stop blocking availability.
  const holdSettings = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { pendingHoldMinutes: 1 },
  });
  assert.equal(holdSettings.status, 200);

  const heldBooking = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Hold Guest',
      phoneNumber: '9876590004',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: holdDate,
      startTime: '10:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(heldBooking.status, 201);
  const heldBookingRef = heldBooking.body.data.booking.bookingId;

  const heldDay = await request(
    `/availability?date=${holdDate}&packageId=${standardPackageId}`
  );
  assert.equal(heldDay.status, 200);
  const heldSlot = heldDay.body.data.slots.find((slot) => slot.startTime === '10:00');
  assert.equal(heldSlot.available, false);
  assert.equal(heldSlot.status, 'hold', 'active pending booking must mark slot status as hold');

  await Booking.updateOne(
    { bookingId: heldBookingRef },
    { $set: { holdExpiresAt: new Date(Date.now() - 60000) } }
  );

  const releasedDay = await request(
    `/availability?date=${holdDate}&packageId=${standardPackageId}`
  );
  assert.equal(releasedDay.status, 200);
  const releasedSlot = releasedDay.body.data.slots.find(
    (slot) => slot.startTime === '10:00'
  );
  assert.equal(releasedSlot.available, true, 'expired pending hold must release the slot');

  const replacedBooking = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Replacement Guest',
      phoneNumber: '9876590005',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: holdDate,
      startTime: '10:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(replacedBooking.status, 201);
  const replacedBookingRef = replacedBooking.body.data.booking.bookingId;

  const staleConfirmation = await request(`/bookings/${heldBookingRef}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Confirmed' },
  });
  assert.equal(
    staleConfirmation.status,
    409,
    'confirmation must re-check availability and reject the stale booking'
  );

  const liveConfirmation = await request(`/bookings/${replacedBookingRef}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Confirmed' },
  });
  assert.equal(liveConfirmation.status, 200);
  assert.equal(liveConfirmation.body.data.booking.holdExpiresAt, null);

  const confirmedDay = await request(
    `/availability?date=${holdDate}&packageId=${standardPackageId}`
  );
  assert.equal(confirmedDay.status, 200);
  const confirmedSlot = confirmedDay.body.data.slots.find((slot) => slot.startTime === '10:00');
  assert.equal(confirmedSlot.available, false);
  assert.equal(confirmedSlot.status, 'booked');

  const zeroHoldSettings = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { pendingHoldMinutes: 0 },
  });
  assert.equal(zeroHoldSettings.status, 200);

  const zeroHoldBooking = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Indefinite Hold Guest',
      phoneNumber: '9876590019',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: holdDate,
      startTime: '12:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(zeroHoldBooking.status, 201);
  assert.equal(
    zeroHoldBooking.body.data.booking.holdExpiresAt,
    null,
    'pendingHoldMinutes=0 must keep the slot held until admin review'
  );

  // Admin-configured holidays close the calendar entirely.
  const holidaySettings = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { holidays: [{ date: holidayDate, label: 'Venue maintenance' }] },
  });
  assert.equal(holidaySettings.status, 200);

  const holidayDay = await request(
    `/availability?date=${holidayDate}&packageId=${standardPackageId}`
  );
  assert.equal(holidayDay.status, 200);
  assert.equal(holidayDay.body.data.bookable, false);
  assert.equal(holidayDay.body.data.reason, 'holiday');
  assert.match(holidayDay.body.data.message, /maintenance/i);

  const holidayBooking = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Holiday Guest',
      phoneNumber: '9876590006',
      occasion: 'Birthday',
      packageId: standardPackageId,
      bookingDate: holidayDate,
      startTime: '10:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(holidayBooking.status, 409);

  // Simultaneous requests for the same slot: exactly one may win.
  const [raceA, raceB] = await Promise.all([
    request('/bookings', {
      method: 'POST',
      body: {
        customerName: 'Race Guest A',
        phoneNumber: '9876590007',
        occasion: 'Birthday',
        packageId: standardPackageId,
        bookingDate: raceDate,
        startTime: '14:00',
        numberOfGuests: 2,
      },
    }),
    request('/bookings', {
      method: 'POST',
      body: {
        customerName: 'Race Guest B',
        phoneNumber: '9876590008',
        occasion: 'Birthday',
        packageId: standardPackageId,
        bookingDate: raceDate,
        startTime: '14:00',
        numberOfGuests: 2,
      },
    }),
  ]);
  const raceStatuses = [raceA.status, raceB.status].sort();
  assert.deepEqual(raceStatuses, [201, 409], 'concurrent booking must be serialized');

  // Restore settings and clean up this test's data.
  await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { pendingHoldMinutes: 30, holidays: [] },
  });

  // Buffer time blocks adjacent slots and /availability/dates matches /availability/month.
  const bufferDate = offsetDate(50);
  const bufferSettings = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bufferMinutes: 30, timezone: 'Asia/Kolkata' },
  });
  assert.equal(bufferSettings.status, 200);

  const invalidTz = await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { timezone: 'Invalid/Timezone_XYZ' },
  });
  assert.equal(invalidTz.status, 400);

  const bufferBooking = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Buffer Guest',
      phoneNumber: '9876590012',
      occasion: 'Anniversary',
      packageId: standardPackageId,
      bookingDate: bufferDate,
      startTime: '12:00',
      numberOfGuests: 2,
    },
  });
  assert.equal(bufferBooking.status, 201);

  const bufferedSlot = await request('/availability/check', {
    method: 'POST',
    body: {
      date: bufferDate,
      startTime: '13:00',
      packageId: standardPackageId,
    },
  });
  assert.equal(bufferedSlot.status, 200);
  assert.equal(bufferedSlot.body.data.available, false, 'buffer must block adjacent slot');

  const datesAlias = await request(
    `/availability/dates?month=${bufferDate.slice(0, 7)}&packageId=${standardPackageId}`
  );
  assert.equal(datesAlias.status, 200);
  assert.ok(Array.isArray(datesAlias.body.data.days));

  // Restore bufferMinutes and clean up all bookings created in this suite.
  await request('/settings', {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bufferMinutes: 0 },
  });

  const cleanupRefs = [
    pricedBooking.bookingId,
    forgedLegacyPrice.body.data.booking.bookingId,
    heldBookingRef,
    replacedBookingRef,
    zeroHoldBooking.body.data.booking.bookingId,
    bufferBooking.body.data.booking.bookingId,
    raceA.status === 201
      ? raceA.body.data.booking.bookingId
      : raceB.body.data.booking.bookingId,
  ];
  for (const ref of cleanupRefs) {
    await request(`/bookings/${ref}`, {
      method: 'DELETE',
      ...auth(adminToken),
    });
  }
  await request(`/packages/${variantPackageId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
});

test('cleanup rules: referenced package, booking deletion and 404 handling', async () => {
  const referencedDelete = await request(`/packages/${standardPackageId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(referencedDelete.status, 409);

  const deletedBooking = await request(`/bookings/${anonymousBookingId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(deletedBooking.status, 204);

  const missingBooking = await request(`/bookings/${anonymousBookingId}`, auth(adminToken));
  assert.equal(missingBooking.status, 404);

  const deletedPackage = await request(`/packages/${standardPackageId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(deletedPackage.status, 204);

  // Premium package still referenced by the cancelled customer booking.
  const premiumDelete = await request(`/packages/${premiumPackageId}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
  assert.equal(premiumDelete.status, 409);

  const unknownRoute = await request('/does-not-exist');
  assert.equal(unknownRoute.status, 404);
  assert.equal(unknownRoute.body.success, false);

  const serialized = JSON.stringify(
    await Promise.all([
      Gallery.find().lean(),
      Enquiry.find().lean(),
      Review.find().lean(),
      Booking.find().lean(),
    ])
  );
  assert.equal(serialized.includes('AdminPass123'), false);
});

test('public status link: private token status access without customer login', async () => {
  const pkgList = await request('/packages');
  assert.equal(pkgList.status, 200);
  const activePkg = pkgList.body.data.items[0];
  assert.ok(activePkg?._id);

  const day = new Date(Date.now() + 19 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const created = await request('/bookings', {
    method: 'POST',
    body: {
      customerName: 'Private Link Guest',
      phoneNumber: '9876500112',
      email: 'private-guest@example.com',
      occasion: 'Birthday',
      packageId: activePkg._id,
      bookingDate: day,
      startTime: '14:00',
      numberOfGuests: activePkg.minGuests || 2,
    },
  });
  assert.equal(created.status, 201);
  const createdBooking = created.body.data.booking;
  const createdRef = createdBooking.bookingId;
  const statusToken = created.body.data.accessToken;
  assert.match(statusToken, /^[a-f0-9]{48}$/i);
  assert.equal(createdBooking.accessTokenHash, undefined);
  assert.equal(createdBooking._id, undefined);
  assert.ok(createdBooking.accessTokenExpiresAt);

  const statusLookup = await request(`/bookings/status/${statusToken}`);
  assert.equal(statusLookup.status, 200);
  const statusItem = statusLookup.body.data.booking;
  assert.equal(statusItem.bookingId, createdRef);
  assert.equal(statusItem.bookingStatus, 'Pending');
  assert.equal(statusItem.maskedPhone, '******0112');
  assert.equal(statusItem.phoneNumber, undefined);
  assert.equal(statusItem.email, undefined);
  assert.equal(statusItem.adminNotes, undefined);

  const confirmed = await request(`/bookings/${createdRef}/status`, {
    method: 'PATCH',
    ...auth(adminToken),
    body: { bookingStatus: 'Confirmed', adminNotes: 'Internal confirmation note' },
  });
  assert.equal(confirmed.status, 200);

  const refreshed = await request(`/bookings/status/${statusToken}`);
  assert.equal(refreshed.status, 200);
  assert.equal(refreshed.body.data.booking.bookingStatus, 'Confirmed');
  assert.equal(refreshed.body.data.booking.adminNotes, undefined);

  const invalidToken = await request('/bookings/status/not-a-valid-token');
  assert.equal(invalidToken.status, 404);

  const unknownToken = await request(`/bookings/status/${'a'.repeat(48)}`);
  assert.equal(unknownToken.status, 404);

  // Predictable identifiers (bookingId or phone number) never authorize status lookups
  const refAsToken = await request(`/bookings/status/${createdRef}`);
  assert.equal(refAsToken.status, 404);

  // Expired access tokens are rejected
  await Booking.updateOne(
    { bookingId: createdRef },
    { $set: { accessTokenExpiresAt: new Date(Date.now() - 60000) } }
  );
  const expiredLookup = await request(`/bookings/status/${statusToken}`);
  assert.equal(expiredLookup.status, 404);

  await Booking.updateOne(
    { bookingId: createdRef },
    { $set: { accessTokenExpiresAt: new Date(Date.now() + 86400000) } }
  );

  // Admin can revoke a private token immediately
  const revoked = await request(`/bookings/${createdRef}/revoke-token`, {
    method: 'PATCH',
    ...auth(adminToken),
  });
  assert.equal(revoked.status, 200);

  const afterRevokeLookup = await request(`/bookings/status/${statusToken}`);
  assert.equal(afterRevokeLookup.status, 404);

  await request(`/bookings/${createdRef}`, {
    method: 'DELETE',
    ...auth(adminToken),
  });
});

test('two-website API split: /api/public & /api/admin isolation, Customer CRM upsert, RBAC & audit log', async () => {
  const apiRoot = baseUrl.replace(/\/api\/v1$/, '/api');

  // Public customer list & public booking list endpoints do not exist
  const publicCustomersAttempt = await fetch(`${apiRoot}/public/customers`);
  assert.equal(publicCustomersAttempt.status, 404);
  const publicBookingsListAttempt = await fetch(`${apiRoot}/public/bookings`);
  assert.equal(publicBookingsListAttempt.status, 404);

  const pubPackages = await fetch(`${apiRoot}/public/packages`);
  assert.equal(pubPackages.status, 200);
  const pubPackagesBody = await pubPackages.json();
  const activePkg = pubPackagesBody.data.items[0];
  assert.ok(activePkg?._id);

  const pubFacilities = await fetch(`${apiRoot}/public/facilities`);
  assert.equal(pubFacilities.status, 200);
  const pubFacilitiesBody = await pubFacilities.json();
  assert.ok(Array.isArray(pubFacilitiesBody.data.facilities));
  assert.ok(pubFacilitiesBody.data.facilities.length >= 9);

  // Public gallery & packages never expose inactive items even when requested via query
  const pubGallery = await fetch(`${apiRoot}/public/gallery?includeInactive=true`);
  assert.equal(pubGallery.status, 200);
  const pubGalleryBody = await pubGallery.json();
  assert.equal(
    pubGalleryBody.data.items.every((item) => item.isActive === true),
    true
  );

  // Public booking & enquiry automatically upsert Customer CRM records without passwords or PII echo
  const splitDate = new Date(Date.now() + 24 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const pubBooking = await fetch(`${apiRoot}/public/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Split Public Guest',
      phoneNumber: '9876544444',
      email: 'split-guest@example.com',
      occasion: 'Birthday',
      packageId: activePkg._id,
      bookingDate: splitDate,
      startTime: '12:00',
      numberOfGuests: activePkg.minGuests || 2,
    }),
  });
  assert.equal(pubBooking.status, 201);
  const pubBookingBody = await pubBooking.json();
  const createdRef = pubBookingBody.data.booking.bookingId;
  const accessToken = pubBookingBody.data.accessToken;
  assert.ok(accessToken);
  assert.equal(pubBookingBody.data.booking._id, undefined);
  assert.equal(pubBookingBody.data.booking.phoneNumber, undefined);
  assert.equal(pubBookingBody.data.booking.email, undefined);
  assert.equal(pubBookingBody.data.booking.maskedPhone, '******4444');

  const tokenStatus = await fetch(`${apiRoot}/public/bookings/access/${accessToken}`);
  assert.equal(tokenStatus.status, 200);
  const tokenStatusBody = await tokenStatus.json();
  assert.equal(tokenStatusBody.data.booking.bookingId, createdRef);
  assert.equal(tokenStatusBody.data.booking.maskedPhone, '******4444');
  assert.equal(tokenStatusBody.data.booking.email, undefined);

  // Mutated/wrong access token cannot read that booking
  const wrongToken = `${accessToken.slice(0, 44)}abcd`;
  const wrongStatus = await fetch(`${apiRoot}/public/bookings/access/${wrongToken}`);
  assert.equal(wrongStatus.status, 404);

  const pubEnquiry = await fetch(`${apiRoot}/public/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Split Enquiry Guest',
      phone: '9876555555',
      occasion: 'Anniversary',
      message: 'Please share availability for Saturday evening.',
    }),
  });
  assert.equal(pubEnquiry.status, 201);
  const pubEnquiryBody = await pubEnquiry.json();
  assert.equal(pubEnquiryBody.data.enquiry.phone, undefined);
  assert.equal(pubEnquiryBody.data.enquiry.email, undefined);

  const crmRecords = await Customer.find({
    normalizedPhone: { $in: ['9876544444', '9876555555'] },
  }).lean();
  assert.equal(crmRecords.length, 2);
  assert.equal(crmRecords.every((r) => r.password === undefined), true);

  // Admin auth enforces role === 'admin'
  const nonAdminLogin = await fetch(`${apiRoot}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'customer@test.local',
      password: 'NewCustomerPass1',
    }),
  });
  assert.equal(nonAdminLogin.status, 403);

  const adminLoginRes = await fetch(`${apiRoot}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@test.local',
      password: 'AdminPass123',
    }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminLoginBody = await adminLoginRes.json();
  const splitAdminToken = adminLoginBody.data.accessToken;

  // Unauthenticated admin access & ordinary user access rejected across admin APIs
  for (const protectedPath of [
    `${apiRoot}/admin/dashboard`,
    `${apiRoot}/admin/bookings`,
    `${apiRoot}/admin/customers`,
    `${apiRoot}/admin/settings`,
    `${apiRoot}/admin/analytics`,
    `${apiRoot}/admin/audit-logs`,
  ]) {
    const anonRes = await fetch(protectedPath);
    assert.equal(anonRes.status, 401, `${protectedPath} must reject unauthenticated callers`);

    const userRes = await fetch(protectedPath, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(userRes.status, 403, `${protectedPath} must reject non-admin callers`);
  }

  // Authenticated admin can read Customer CRM, confirm booking, check audit logs, and delete
  const adminCustomers = await fetch(`${apiRoot}/admin/customers`, {
    headers: { Authorization: `Bearer ${splitAdminToken}` },
  });
  assert.equal(adminCustomers.status, 200);
  const adminCustomersBody = await adminCustomers.json();
  assert.equal(
    adminCustomersBody.data.items.some((c) => c.phone === '9876544444'),
    true
  );

  const confirmRes = await fetch(`${apiRoot}/admin/bookings/${createdRef}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${splitAdminToken}`,
    },
    body: JSON.stringify({ bookingStatus: 'Confirmed' }),
  });
  assert.equal(confirmRes.status, 200);

  const auditRes = await fetch(`${apiRoot}/admin/audit-logs?limit=20`, {
    headers: { Authorization: `Bearer ${splitAdminToken}` },
  });
  assert.equal(auditRes.status, 200);
  const auditBody = await auditRes.json();
  assert.ok(auditBody.data.items.some((log) => log.action === 'ADMIN_LOGIN_SUCCESS'));
  assert.ok(auditBody.data.items.some((log) => log.action === 'BOOKING_STATUS_UPDATED'));

  await fetch(`${apiRoot}/admin/bookings/${createdRef}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${splitAdminToken}` },
  });
});

test('full workflow: customer-to-admin-to-customer booking, availability, WhatsApp settings & lifecycle', async () => {
  const apiRoot = baseUrl.replace(/\/api\/v1$/, '/api');

  // 1. Customer browses public packages and availability without login
  const pkgRes = await fetch(`${apiRoot}/public/packages`);
  assert.equal(pkgRes.status, 200);
  const pkgList = (await pkgRes.json()).data.items;
  const targetPkg = pkgList[0];
  assert.ok(targetPkg?._id);

  const workflowDate = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const availBefore = await fetch(
    `${apiRoot}/public/availability?date=${workflowDate}&packageId=${targetPkg._id}`
  );
  assert.equal(availBefore.status, 200);
  const availBeforeBody = await availBefore.json();
  const openSlot = availBeforeBody.data.slots.find((slot) => slot.available);
  assert.ok(openSlot, 'expected an available slot on workflow date');

  // 2. Customer submits booking request (with tampered totalAmount ignored by backend)
  const submitRes = await fetch(`${apiRoot}/public/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'E2E Celebration Guest',
      phoneNumber: '9876599887',
      email: 'e2e-guest@example.com',
      occasion: 'Anniversary',
      packageId: targetPkg._id,
      bookingDate: workflowDate,
      startTime: openSlot.startTime,
      numberOfGuests: targetPkg.minGuests || 2,
      cakePreference: 'Half kg truffle cake',
      customerMessage: 'Rose petal walkway requested',
      totalAmount: 1,
    }),
  });
  assert.equal(submitRes.status, 201);
  const submitBody = await submitRes.json();
  const receipt = submitBody.data.booking;
  const accessToken = submitBody.data.accessToken;
  assert.match(receipt.bookingId, /^FM-\d{8}-[A-F0-9]{4}$/);
  assert.equal(receipt.bookingStatus, 'Pending');
  assert.equal(receipt.endTime, openSlot.endTime);
  assert.ok(receipt.totalAmount >= targetPkg.price);
  assert.equal(receipt.maskedPhone, '******9887');
  assert.equal(receipt.phoneNumber, undefined);

  // 3. Customer checks initial status via private access link
  const initialPrivateRes = await fetch(
    `${apiRoot}/public/bookings/access/${accessToken}`
  );
  assert.equal(initialPrivateRes.status, 200);
  const initialPrivateBody = await initialPrivateRes.json();
  assert.equal(initialPrivateBody.data.booking.bookingStatus, 'Pending');

  // 4. Admin logs in from admin origin, configures WhatsApp business number, inspects booking & customer CRM
  const adminLoginRes = await fetch(`${apiRoot}/admin/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ email: 'admin@test.local', password: 'AdminPass123' }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminJwt = (await adminLoginRes.json()).data.accessToken;

  const waUpdate = await fetch(`${apiRoot}/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminJwt}`,
    },
    body: JSON.stringify({ whatsappNumber: '919876500001' }),
  });
  assert.equal(waUpdate.status, 200);

  const adminBookingsRes = await fetch(
    `${apiRoot}/admin/bookings?search=${encodeURIComponent(receipt.bookingId)}`,
    { headers: { Authorization: `Bearer ${adminJwt}` } }
  );
  assert.equal(adminBookingsRes.status, 200);
  const adminBookingItem = (await adminBookingsRes.json()).data.items[0];
  assert.equal(adminBookingItem.phoneNumber, '9876599887');
  assert.equal(adminBookingItem.email, 'e2e-guest@example.com');

  const adminCalRes = await fetch(
    `${apiRoot}/admin/availability?date=${workflowDate}&packageId=${targetPkg._id}`,
    { headers: { Authorization: `Bearer ${adminJwt}` } }
  );
  assert.equal(adminCalRes.status, 200);
  const heldSlot = (await adminCalRes.json()).data.slots.find(
    (slot) => slot.startTime === openSlot.startTime
  );
  assert.equal(heldSlot.available, false);

  // 5. Admin confirms the booking & marks payment Paid
  const approveRes = await fetch(
    `${apiRoot}/admin/bookings/${adminBookingItem._id}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminJwt}`,
      },
      body: JSON.stringify({
        bookingStatus: 'Confirmed',
        adminNotes: 'Confirmed over call with guest',
      }),
    }
  );
  assert.equal(approveRes.status, 200);

  const payRes = await fetch(
    `${apiRoot}/admin/bookings/${adminBookingItem._id}/payment`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminJwt}`,
      },
      body: JSON.stringify({ paymentStatus: 'Paid' }),
    }
  );
  assert.equal(payRes.status, 200);

  // 6. Overlapping reservation attempt is permanently blocked by confirmed slot
  const overlapRes = await fetch(`${apiRoot}/public/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Overlap Challenger',
      phoneNumber: '9876512399',
      occasion: 'Birthday',
      packageId: targetPkg._id,
      bookingDate: workflowDate,
      startTime: openSlot.startTime,
      numberOfGuests: targetPkg.minGuests || 2,
    }),
  });
  assert.equal(overlapRes.status, 409);

  // 7. Customer reloads their private receipt link & public settings and sees Confirmed + Paid + business WhatsApp
  const refreshedPrivateRes = await fetch(
    `${apiRoot}/public/bookings/access/${accessToken}`
  );
  assert.equal(refreshedPrivateRes.status, 200);
  const refreshedPrivate = (await refreshedPrivateRes.json()).data.booking;
  assert.equal(refreshedPrivate.bookingStatus, 'Confirmed');
  assert.equal(refreshedPrivate.paymentStatus, 'Paid');
  assert.equal(refreshedPrivate.adminNotes, undefined);

  const pubSettingsRes = await fetch(`${apiRoot}/public/settings`);
  assert.equal(pubSettingsRes.status, 200);
  assert.equal(
    (await pubSettingsRes.json()).data.settings.whatsappNumber,
    '919876500001'
  );

  // 8. Admin completes booking & cleans up test state
  const completeRes = await fetch(
    `${apiRoot}/admin/bookings/${adminBookingItem._id}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminJwt}`,
      },
      body: JSON.stringify({ bookingStatus: 'Completed' }),
    }
  );
  assert.equal(completeRes.status, 200);

  await fetch(`${apiRoot}/admin/bookings/${adminBookingItem._id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminJwt}` },
  });
});

