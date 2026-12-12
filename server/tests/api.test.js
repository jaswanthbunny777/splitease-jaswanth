import 'dotenv/config';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../server.js';
import Person from '../models/Person.js';
import Expense from '../models/Expense.js';
import GroupState from '../models/GroupState.js';

function getTestMongoUri() {
  const base = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/spliteasy';
  return base.replace(/\/([^/?]+)(\?.*)?$/, '/spliteasy_test$2');
}

async function runTests() {
  const testUri = getTestMongoUri();
  await mongoose.connect(testUri);
  await Promise.all([
    Person.deleteMany({}),
    Expense.deleteMany({}),
    GroupState.deleteMany({}),
  ]);

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const request = async (path, options = {}) => {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };

  let passed = 0;
  let failed = 0;

  async function test(label, fn) {
    try {
      await fn();
      console.log(`PASS  ${label}`);
      passed += 1;
    } catch (error) {
      console.error(`FAIL  ${label}: ${error.message}`);
      failed += 1;
    }
  }

  let amanId;
  let riyaId;
  let expenseId;
  let secondExpenseId;

  await test('1. GET /api/people returns 200 and empty array initially', async () => {
    const { status, data } = await request('/api/people');
    assert.equal(status, 200);
    assert.ok(Array.isArray(data));
    assert.equal(data.length, 0);
  });

  await test('2. POST /api/people creates people with 201', async () => {
    const res1 = await request('/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: 'Aman' }),
    });
    assert.equal(res1.status, 201);
    assert.equal(res1.data.name, 'Aman');
    assert.ok(res1.data._id);
    amanId = res1.data._id;

    const res2 = await request('/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: 'Riya' }),
    });
    assert.equal(res2.status, 201);
    riyaId = res2.data._id;
  });

  await test('3. POST /api/people rejects empty and duplicate names with 400', async () => {
    const emptyRes = await request('/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: '   ' }),
    });
    assert.equal(emptyRes.status, 400);

    const dupRes = await request('/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: 'aman' }),
    });
    assert.equal(dupRes.status, 400);
  });

  await test('4. POST /api/expenses rejects missing description with 400', async () => {
    const { status } = await request('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ description: '   ', amount: 500, paidBy: amanId }),
    });
    assert.equal(status, 400);
  });

  await test('5. POST /api/expenses rejects amount <= 0 with 400', async () => {
    const zeroRes = await request('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ description: 'Dinner', amount: 0, paidBy: amanId }),
    });
    assert.equal(zeroRes.status, 400);

    const negRes = await request('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ description: 'Dinner', amount: -100, paidBy: amanId }),
    });
    assert.equal(negRes.status, 400);
  });

  await test('6. POST /api/expenses rejects invalid or nonexistent paidBy', async () => {
    const badIdRes = await request('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ description: 'Dinner', amount: 500, paidBy: 'not-an-id' }),
    });
    assert.equal(badIdRes.status, 400);

    const fakeObjectId = new mongoose.Types.ObjectId().toString();
    const missingPersonRes = await request('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ description: 'Dinner', amount: 500, paidBy: fakeObjectId }),
    });
    assert.equal(missingPersonRes.status, 404);
  });

  await test('7. POST /api/expenses creates expenses with 201 and populates paidBy', async () => {
    const res1 = await request('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        description: 'Dinner',
        amount: 900,
        paidBy: amanId,
        date: '2026-12-10',
      }),
    });
    assert.equal(res1.status, 201);
    assert.equal(res1.data.description, 'Dinner');
    assert.equal(res1.data.amount, 900);
    assert.equal(res1.data.paidBy._id, amanId);
    assert.equal(res1.data.paidBy.name, 'Aman');
    expenseId = res1.data._id;

    const res2 = await request('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        description: 'Snacks',
        amount: 300,
        paidBy: riyaId,
        date: '2026-12-12',
      }),
    });
    assert.equal(res2.status, 201);
    secondExpenseId = res2.data._id;
  });

  await test('8. GET /api/expenses returns 200 sorted newest-first with populated paidBy', async () => {
    const { status, data } = await request('/api/expenses');
    assert.equal(status, 200);
    assert.equal(data.length, 2);
    assert.equal(data[0]._id, secondExpenseId);
    assert.equal(data[0].paidBy.name, 'Riya');
    assert.equal(data[1]._id, expenseId);
    assert.equal(data[1].paidBy.name, 'Aman');
  });

  await test('9. PUT /api/expenses/:id updates expense with 200 and validates inputs', async () => {
    const updateRes = await request(`/api/expenses/${expenseId}`, {
      method: 'PUT',
      body: JSON.stringify({
        description: 'Team Dinner',
        amount: 1200,
        paidBy: riyaId,
      }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.data.description, 'Team Dinner');
    assert.equal(updateRes.data.amount, 1200);
    assert.equal(updateRes.data.paidBy._id, riyaId);

    const fakeId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await request(`/api/expenses/${fakeId}`, {
      method: 'PUT',
      body: JSON.stringify({ description: 'X', amount: 10, paidBy: riyaId }),
    });
    assert.equal(notFoundRes.status, 404);
  });

  await test('10. DELETE /api/expenses/:id deletes expense with 200 and returns 404 when missing', async () => {
    const delRes = await request(`/api/expenses/${secondExpenseId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const missingRes = await request(`/api/expenses/${secondExpenseId}`, { method: 'DELETE' });
    assert.equal(missingRes.status, 404);
  });

  await test('11. DELETE /api/people/:id deletes person and associated expenses with 200 (404 when missing)', async () => {
    // Remaining expense is now paidBy riyaId
    const delPersonRes = await request(`/api/people/${riyaId}`, { method: 'DELETE' });
    assert.equal(delPersonRes.status, 200);
    assert.equal(delPersonRes.data.deletedExpensesCount, 1);

    const expensesAfter = await request('/api/expenses');
    assert.equal(expensesAfter.status, 200);
    assert.equal(expensesAfter.data.length, 0);

    const missingPersonRes = await request(`/api/people/${riyaId}`, { method: 'DELETE' });
    assert.equal(missingPersonRes.status, 404);
  });

  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
