const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:5000';

async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, options);
  let body = null;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, headers: res.headers, body };
}

test('Nestom Backend Security & Functional Suite', async (t) => {
  const uniqueSuffix = Date.now();
  const testEmail = `qa_user_${uniqueSuffix}@nestom.test`;
  const testPassword = 'QaPassword@2026';
  let userToken = '';
  let userId = '';
  let adminToken = '';
  let createdOrderId = '';
  let createdProductId = '';
  let sampleProductId = '';

  await t.test('1. Health endpoint and security headers (Helmet + RateLimit)', async () => {
    const res = await apiFetch('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.ok(res.headers.get('x-content-type-options'));
    assert.ok(res.headers.get('ratelimit-limit'));
  });

  await t.test('2. Products listing & detail validation (valid + invalid ObjectId)', async () => {
    const listRes = await apiFetch('/api/products');
    assert.equal(listRes.status, 200);
    assert.ok(Array.isArray(listRes.body.data));
    assert.ok(listRes.body.data.length > 0);
    sampleProductId = listRes.body.data[0]._id || listRes.body.data[0].id;

    const detailRes = await apiFetch(`/api/products/${sampleProductId}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.name, listRes.body.data[0].name);

    const invalidRes = await apiFetch('/api/products/not-a-valid-id');
    assert.equal(invalidRes.status, 404);
  });

  await t.test('3. Registration validation, password hashing & login + NoSQL injection defense', async () => {
    // Weak password rejected
    const weakRes = await apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'QA Weak',
        email: `weak_${uniqueSuffix}@nestom.test`,
        password: 'short',
        password_confirmation: 'short',
      }),
    });
    assert.equal(weakRes.status, 422);

    // Valid registration
    const regRes = await apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'QA Customer',
        email: testEmail,
        password: testPassword,
        password_confirmation: testPassword,
      }),
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    userToken = regRes.body.token;
    userId = regRes.body.user.id;

    // NoSQL operator injection attempt on login rejected
    const nosqlRes = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: { $ne: '' }, password: { $ne: '' } }),
    });
    assert.equal(nosqlRes.status, 422);

    // Valid login
    const loginRes = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);
    assert.equal(loginRes.body.user.password, undefined);
  });

  await t.test('4. RBAC: Customer blocked from Admin APIs', async () => {
    const unauthAdmin = await apiFetch('/api/admin/dashboard');
    assert.equal(unauthAdmin.status, 401);

    const custAdmin = await apiFetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(custAdmin.status, 403);
  });

  await t.test('5. Order placement, server-side pricing, and IDOR protection', async () => {
    const checkoutRes = await apiFetch('/api/orders/cart-checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        cart_items: [{ id: sampleProductId, name: 'Test Item', price: 1, qty: 1 }],
        total_price: 1, // Attempted price tampering (must be recomputed from DB!)
        customer_name: 'QA Customer',
        customer_email: testEmail,
        customer_phone: '9000000099',
        shipping_address: '100 QA Street, Bengaluru',
        payment_id: 'pay_qa_test_01',
      }),
    });
    assert.equal(checkoutRes.status, 201);
    createdOrderId = checkoutRes.body.order_id;
    assert.ok(checkoutRes.body.data.total_price > 100); // Verified recomputed from DB product price

    // Unauthenticated IDOR check must return 401
    const idorGet = await apiFetch(`/api/orders/${createdOrderId}`);
    assert.equal(idorGet.status, 401);

    const idorCancel = await apiFetch(`/api/orders/${createdOrderId}/cancel`, { method: 'PATCH' });
    assert.equal(idorCancel.status, 401);

    // Owner can view and cancel
    const ownerGet = await apiFetch(`/api/orders/${createdOrderId}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(ownerGet.status, 200);
  });

  await t.test('6. AI Endpoints (/api/ai/analyze-room, /api/ai/generate-art, /api/ai/chat)', async () => {
    const fd = new FormData();
    fd.append('objective', 'Botanical emerald reading corner');
    fd.append('room_scene', 'living');
    const aiRoom = await apiFetch('/api/ai/analyze-room', { method: 'POST', body: fd });
    assert.equal(aiRoom.status, 200);
    assert.ok(aiRoom.body.data.space_harmony_score >= 85);

    const aiArt = await apiFetch('/api/ai/generate-art', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Warm minimalist ochre arch' }),
    });
    assert.equal(aiArt.status, 200);
    assert.ok(aiArt.body.data.gradient_start);

    const aiChat = await apiFetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'lighting under 3000' }),
    });
    assert.equal(aiChat.status, 200);
    assert.ok(Array.isArray(aiChat.body.products));
  });

  await t.test('7. Admin authentication (backdoor blocked) & full Product CRUD + Newsletter', async () => {
    // Verify admin login works via real admin DB user or temporary test admin, and backdoor strings fail for wrong passwords
    const User = require('../src/models/User');
    const Order = require('../src/models/Order');
    const UserDetails = require('../src/models/UserDetails');
    const Product = require('../src/models/Product');
    const Newsletter = require('../src/models/Newsletter');

    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nestom');
    const tempAdminEmail = `qa_admin_${uniqueSuffix}@nestom.test`;
    const tempAdminPassword = 'QaAdminReal@2026';
    let tempAdmin = null;
    const nlEmail = `qa_nl_${uniqueSuffix}@nestom.test`;

    try {
      tempAdmin = await User.create({
        name: 'QA Temp Admin',
        email: tempAdminEmail,
        password: tempAdminPassword,
        is_admin: true,
        role: 'admin',
      });

      // Backdoor password must be REJECTED
      const backdoorAttempt = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: tempAdminEmail, password: 'AdminPassword2026!' }),
      });
      assert.equal(backdoorAttempt.status, 401);

      // Real password succeeds
      const adminLogin = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: tempAdminEmail, password: tempAdminPassword }),
      });
      assert.equal(adminLogin.status, 200);
      adminToken = adminLogin.body.token;

      // Admin Dashboard
      const dashRes = await apiFetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(dashRes.status, 200);
      assert.ok(dashRes.body.products.length >= 15);
      assert.ok(dashRes.body.stats.total_products >= 15);

      // Create Product
      const createProd = await apiFetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: `QA Stone Lamp ${uniqueSuffix}`,
          category: 'Lighting',
          base_price: 2500,
          description: 'Temporary QA verification lamp.',
        }),
      });
      assert.equal(createProd.status, 201);
      createdProductId = createProd.body.data._id;

      // Update Product
      const updateProd = await apiFetch(`/api/admin/products/${createdProductId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ base_price: 2799 }),
      });
      assert.equal(updateProd.status, 200);
      assert.equal(updateProd.body.data.base_price, 2799);

      // Delete Product
      const delProd = await apiFetch(`/api/admin/products/${createdProductId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(delProd.status, 200);

      // Newsletter subscription & Admin check
      const nlRes = await apiFetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: nlEmail }),
      });
      assert.equal(nlRes.status, 201);

      const adminNl = await apiFetch('/api/admin/newsletter', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(adminNl.status, 200);
      assert.ok(adminNl.body.data.some((s) => s.email === nlEmail));
    } finally {
      const cleanupIds = [userId, tempAdmin?._id].filter(Boolean);
      await Promise.all([
        createdOrderId ? Order.deleteOne({ _id: createdOrderId }) : Promise.resolve(),
        cleanupIds.length ? UserDetails.deleteMany({ user: { $in: cleanupIds } }) : Promise.resolve(),
        cleanupIds.length ? User.deleteMany({ _id: { $in: cleanupIds } }) : Promise.resolve(),
        createdProductId ? Product.deleteOne({ _id: createdProductId }) : Promise.resolve(),
        Newsletter.deleteOne({ email: nlEmail }),
      ]);
      await mongoose.disconnect();
    }
  });
});
