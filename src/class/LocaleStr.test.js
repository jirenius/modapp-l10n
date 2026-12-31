import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from 'modapp-eventbus';
import L10n from './L10n.js';

describe('LocaleStr', () => {
	let l10n;

	beforeEach(() => {
		l10n = new L10n(new EventBus());
	});

	describe('translate', () => {

		it('preserves placeholders or uses stored defaults when passed null', () => {
			const greeting = l10n.l('greeting', 'Hello {name}');
			const welcome = l10n.l('welcome', 'Welcome {name}', { name: 'Sam' });

			assert.equal(greeting.translate(null), 'Hello {name}');
			assert.equal(welcome.translate(null), 'Welcome Sam');
		});

		it('forwards all positional arguments in order', () => {
			const message = l10n.l('progress', '{0} completed {1} of {2} tasks');

			assert.equal(message.translate('Sam', 2, 5), 'Sam completed 2 of 5 tasks');
		});

		it('accepts named overrides and preserves defaults between calls', () => {
			const message = l10n.l('greeting', '{greeting}, {name}!', { greeting: 'Hello', name: 'Sam' });

			assert.equal(message.translate({ name: 'Jo' }), 'Hello, Jo!');
			assert.equal(message.translate(), 'Hello, Sam!');
		});
	});
});
