'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const tax = require('../lib/tax');
const invoice = require('../lib/invoice');
const reports = require('../lib/reports');

function orderWith(item, coupon = '') {
  return {
    id: 77,
    date: '01/04/2024',
    customer: 'Test Customer',
    paymentMode: 'cash',
    status: 'completed',
    items: [item],
    coupon,
    total: 0,
    tax: 0,
    subtotal: 0,
    discount: 0
  };
}

test('CURRENT BEHAVIOUR: invoice GST breakdown and total match the billed HSN-slab order', () => {
  const item = { id: 11, name: 'Rice', hsn: '1006', price: 100, qty: 1 };
  const billed = pricing.computeTotals([item], '');
  const order = {
    ...orderWith(item),
    total: billed.total,
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax
  };
  const invoiceFigures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    {
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total
    },
    {
      subtotal: billed.subtotal,
      discount: billed.discount,
      tax: billed.tax,
      cgst: billed.cgst,
      sgst: billed.sgst,
      total: billed.total
    }
  );
});

test('CURRENT BEHAVIOUR: invoice applies the same capped, pre-tax percent coupon as checkout', () => {
  const item = { id: 2, name: 'Tea', hsn: '0902', price: 2000, qty: 1 };
  const billed = pricing.computeTotals([item], 'SAVE10');
  const invoiceFigures = invoice.computeInvoiceFigures(orderWith(item, 'SAVE10'));

  assert.deepEqual(
    { discount: billed.discount, tax: billed.tax, total: billed.total },
    { discount: 150, tax: 333, total: 2183 }
  );
  assert.deepEqual(
    { discount: invoiceFigures.discount, tax: invoiceFigures.tax, total: invoiceFigures.total },
    { discount: billed.discount, tax: billed.tax, total: billed.total }
  );
  assert.equal(invoiceFigures.rows[0].lineTax, billed.lines[0].tax);
});

test('CURRENT BEHAVIOUR: invoice enforces the flat coupon minimum order threshold', () => {
  const item = { id: 3, name: 'Poha', hsn: '1104', price: 100, qty: 1 };
  const billed = pricing.computeTotals([item], 'FLAT50');
  const invoiceFigures = invoice.computeInvoiceFigures(orderWith(item, 'FLAT50'));

  assert.equal(billed.discount, 0);
  assert.equal(invoiceFigures.discount, 0);
  assert.equal(invoiceFigures.tax, billed.tax);
  assert.equal(invoiceFigures.total, billed.total);
});

test('CURRENT BEHAVIOUR: invoice resolves decimal gstRate the same way as checkout', () => {
  const item = { id: 4, name: 'Custom rate item', gstRate: 0.18, price: 100, qty: 1 };
  const billed = pricing.computeTotals([item], '');
  const invoiceFigures = invoice.computeInvoiceFigures(orderWith(item));

  assert.equal(tax.getRateForItem(item), 0.18);
  assert.equal(billed.tax, 18);
  assert.equal(invoiceFigures.rows[0].gstPercent, 18);
  assert.equal(invoiceFigures.tax, billed.tax);
});

test('CURRENT BEHAVIOUR: invoice HTML omits a false mismatch notice when totals match checkout', () => {
  const item = { id: 5, name: 'Rice', hsn: '1006', price: 100, qty: 1 };
  const billed = pricing.computeTotals([item], '');
  const order = { ...orderWith(item), total: billed.total, tax: billed.tax };
  const html = invoice.render(order);

  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});

test('CURRENT BEHAVIOUR: GST reconciliation matches pricing and skips cancelled orders', () => {
  const item = { id: 6, name: 'Rice', hsn: '1006', price: 100, qty: 1 };
  const billed = pricing.computeTotals([item], '');
  const activeOrder = {
    ...orderWith(item),
    total: billed.total,
    tax: billed.tax,
    subtotal: billed.subtotal,
    discount: billed.discount
  };
  const db = {
    products: [],
    customers: [],
    orders: [
      activeOrder,
      { ...activeOrder, id: 78, status: 'cancelled', total: 999, tax: 999 }
    ]
  };

  const result = reports.getGstReconciliation(db);

  assert.equal(result.totalChecked, 1);
  assert.equal(result.mismatchCount, 0);
  assert.equal(result.rows[0].delta, 0);
  assert.equal(result.rows[0].invoiceTax, 5);
  assert.equal(result.rows[0].ledgerTax, 5);
});
