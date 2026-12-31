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

	describe('t', () => {

		it('treats a single null parameter as omitted', () => {
			assert.equal(root.t('greeting', 'Hello {name}', null), 'Hello {name}');
			assert.equal(root.t('pair', '{0} and {1}', null, 2), 'null and 2');
		});

		it('accepts numbers and booleans as the first positional value', () => {
			assert.equal(root.t('count', '{0} of {1}', 0, 5), '0 of 5');
			assert.equal(root.t('enabled', '{0}', false), 'false');
		});

		it('preserves named parameters and arrays passed as a single argument', () => {
			assert.equal(root.t('count', '{count}', { count: 0 }), '0');
			assert.equal(root.t('count', '{0} of {1}', [ 2, 5 ]), '2 of 5');
		});

		it('ignores inherited placeholders and preserves explicit named values', () => {
			const params = Object.create({ name: 'Sam' });
			params.hasOwnProperty = false;
			params.length = 0;

			assert.equal(root.t('user', '{name} {constructor} {toString}', params), '??? ??? ???');
			assert.equal(root.t('values', '{hasOwnProperty} {length}', params), 'false 0');
		});

		it('ignores array methods and length for positional parameters', () => {
			const format = '{0} {map} {length}';

			assert.equal(root.t('count', format, 2), '2 ??? ???');
			assert.equal(root.t('count', format, [ 2 ]), '2 ??? ???');
			assert.equal(root.l('count', format, 2).translate(), '2 ??? ???');
		});
	});

	describe('l', () => {

		it('uses positional defaults and accepts partial overrides', () => {
			const count = root.l('count', '{0} of {1}', 1, 5);

			assert.equal(count.translate(), '1 of 5');
			assert.equal(count.translate(0), '0 of 5');
			assert.equal(count.translate(), '1 of 5');
		});

		it('accepts positional defaults when extending a locale string', () => {
			const status = root.l('status', '{0} ({1})', 'unknown', 'offline');
			const updated = root.l(status, false, 'disabled');

			assert.equal(updated.translate(), 'false (disabled)');
			assert.equal(status.translate(), 'unknown (offline)');
		});

		it('preserves the translation key when extending a namespaced locale string', () => {
			const cart = root.namespace('cart');
			const price = cart.l('price', '{0}', 1);
			const updated = cart.l(price, 2);

			assert.equal(updated.translationKey(), 'cart.price');
			assert.equal(updated.translate(), '2');
			assert.equal(root.namespace('checkout').l(price, 3).translationKey(), 'cart.price');
		});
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
