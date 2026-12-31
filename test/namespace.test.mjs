import assert from 'node:assert/strict';
import test from 'node:test';
import { EventBus } from 'modapp-eventbus';
import L10n from '../src/class/L10n.js';

test('namespace prefixes keys without changing the parent', () => {
	const root = new L10n(new EventBus());
	const cart = root.namespace('cart');
	const totals = cart.namespace('order.totals');

	assert.equal(totals.l('tax', 'Tax').translationKey(), 'cart.order.totals.tax');
	assert.equal(cart.l('tax', 'Tax').translationKey(), 'cart.tax');
	assert.equal(root.l('tax', 'Tax').translationKey(), 'tax');
});

test('an empty namespace preserves the current prefix', () => {
	const root = new L10n(new EventBus());
	const cart = root.namespace('cart');

	assert.equal(root.namespace().l('tax', 'Tax').translationKey(), 'tax');
	assert.equal(cart.namespace('').l('tax', 'Tax').translationKey(), 'cart.tax');
});

test('nested namespaces use the original event bus for locale updates', async () => {
	const bus = new EventBus();
	const child = new L10n(bus).namespace('cart').namespace('totals');
	const update = new Promise(resolve => bus.on(child, 'l10n.localeUpdate', resolve));
	const locales = [];
	const handler = () => locales.push(child.locale);

	child.on('localeUpdate', handler);
	child.setLocale('sv');
	await update;
	child.off('localeUpdate', handler);
	assert.deepEqual(locales, [ 'sv' ]);
});
