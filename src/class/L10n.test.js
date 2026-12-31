import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from 'modapp-eventbus';
import L10n from './L10n.js';

describe('L10n', () => {
	let bus, root;

	beforeEach(() => {
		bus = new EventBus();
		root = new L10n(bus);
	});

	describe('namespace', () => {

		it('prefixes keys without changing the parent', () => {
			const cart = root.namespace('cart');
			const totals = cart.namespace('order.totals');

			assert.equal(totals.l('tax', 'Tax').translationKey(), 'cart.order.totals.tax');
			assert.equal(cart.l('tax', 'Tax').translationKey(), 'cart.tax');
			assert.equal(root.l('tax', 'Tax').translationKey(), 'tax');
		});

		it('preserves the current prefix for an empty namespace', () => {
			const cart = root.namespace('cart');

			assert.equal(root.namespace().l('tax', 'Tax').translationKey(), 'tax');
			assert.equal(cart.namespace('').l('tax', 'Tax').translationKey(), 'cart.tax');
		});

		it('uses the original event bus for nested locale updates', t => {
			t.mock.timers.enable({ apis: [ 'setTimeout' ] });
			const child = root.namespace('cart').namespace('totals');
			const update = t.mock.fn();
			const handler = t.mock.fn();

			bus.on(child, 'l10n.localeUpdate', update);
			child.on('localeUpdate', handler);
			child.setLocale('sv');
			t.mock.timers.runAll();

			assert.equal(child.locale, 'sv');
			assert.equal(update.mock.callCount(), 1);
			assert.equal(handler.mock.callCount(), 1);

			child.off('localeUpdate', handler);
			child.setLocale('en');
			t.mock.timers.runAll();
			assert.equal(handler.mock.callCount(), 1);
		});
	});
});
