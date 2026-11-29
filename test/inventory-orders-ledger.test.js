'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');
const ledger = require('../lib/ledger');

test('Checkout accepts a quantity equal to the remaining sellable stock', () => {
  const products = [
    { id: 6, name: 'A2 Gir Cow Ghee 500ml', stock: 1, reserved: 0 },
    { id: 11, name: 'Byadgi Chilli Powder', stock: 4, reserved: 3 }
  ];

  assert.deepEqual(inventory.check(products, [{ id: 6, qty: 1 }]), { ok: true });
  assert.deepEqual(inventory.check(products, [{ id: 11, qty: 1 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 11, qty: 2 }]).ok, false);
});

test('Cancelling an order restores physical stock for its id-based line items', () => {
  const db = {
    products: [{ id: 6, name: 'A2 Gir Cow Ghee 500ml', stock: 0, reserved: 0 }],
    customers: [],
    orders: [{
      id: 1007,
      status: 'pending',
      paymentMode: 'cash',
      items: [{ id: 6, name: 'A2 Gir Cow Ghee 500ml', qty: 2 }],
      total: 900
    }]
  };

  const result = orders.cancel(db, 1007, 'Test cancellation');

  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.equal(db.products[0].stock, 2);
});

test('Order history sorts DD/MM/YYYY dates in newest-first calendar order', () => {
  const db = { orders: [
    { id: 1001, date: '28/12/2021' },
    { id: 1004, date: '30/01/2022' },
    { id: 1007, date: '04/03/2022' },
    { id: 1008, date: '15/03/2022' }
  ] };

  assert.deepEqual(orders.list(db, {}).map(order => order.id), [1008, 1007, 1004, 1001]);
});

test('Order history date filters include only dates inside the requested range', () => {
  const db = { orders: [
    { id: 1001, date: '28/12/2021' },
    { id: 1004, date: '30/01/2022' },
    { id: 1007, date: '04/03/2022' },
    { id: 1008, date: '15/03/2022' }
  ] };

  assert.deepEqual(
    orders.list(db, { from: '2022-02-01', to: '2022-03-31' }).map(order => order.id),
    [1008, 1007]
  );
});

test('Recording a string settlement amount adds numerically and recalculates Khata balance', () => {
  const customer = {
    id: 1,
    name: 'Meera Joshi',
    openingBalance: 450,
    totalBilled: 1982.01,
    totalSettled: 1200,
    creditLimit: 5000
  };
  const db = { customers: [customer], settlements: [], nextSettlementId: 505 };

  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'Part payment');

  assert.equal(result.ok, true);
  assert.equal(customer.totalSettled, 1700);
  assert.equal(customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});
