import LocaleStr from './LocaleStr.js';

function getParams(args, start) {
	const first = args[start];
	// A single object or array already maps placeholder names or indexes to values.
	if (args.length <= start + 1 && (first === undefined || typeof first === 'object')) {
		return first;
	}
	return Array.prototype.slice.call(args, start);
}

/**
 * L10n handles localization and translation
 */
class L10n {

	constructor(eventBus, namespace) {
		this._ns = namespace ? namespace + '.' : '';

		this._eventBus = eventBus;
		this._locale = 'en';
	}

	/**
	 * Currently set locale language tag
	 * @type {string}
	 */
	get locale() {
		return this._locale;
	}

	/**
	 * Translates a string and replaces named or positional placeholders.
	 * @param {string|LocaleString} key Key id of string to translate. It might also be a LocaleString object previously returned from the l method.
	 * @param {string} [defaultStr] Default string translation. Omit when key is a LocaleString.
	 * @param {...*} params A named parameter object or positional placeholder values.
	 * @returns {string} Translated string.
	 */
	t(key, defaultStr, params) {
		let preParams = 2, defaultParams;

		if (this.isLocaleString(key)) {
			defaultStr = key.defaultStr();
			defaultParams = key.defaultParams();
			key = key.translationKey();
			preParams = 1;
		} else {
			if (typeof key !== 'string') {
				console.error(`Translation key is of type ${typeof key} instead of string:`, key);
				return defaultStr;
			}

			// If we only get one argument, we can assume
			// it is an already translated string.
			if (arguments.length <= 1) return key;

			key = this._ns + key;
		}

		let s = defaultStr;
		params = getParams(arguments, preParams);

		if (params != null || defaultParams) {
			if (defaultParams) {
				params = Object.assign({}, defaultParams, params);
			}

			s = s.replace(/{([^}]+)}/g, function (match, idx) {
				if (idx === 'length' && Array.isArray(params)) return '???';
				if (!Object.prototype.hasOwnProperty.call(params, idx)) return '???';

				const value = params[idx];
				return value === undefined ? '???' : value;
			});
		}

		return s;
	}

	/**
	 * Returns a LocaleString that can be passed to the t method for translation.
	 * @param {string} key Key id of string to translate.
	 * @param {string} defaultStr Default string translation.
	 * @param {...*} defaultParams A named parameter object or positional default values.
	 * @returns {LocaleString} LocaleString
	 */
	l(key, defaultStr, defaultParams) {
		if (this.isLocaleString(key)) {
			const overrides = getParams(arguments, 1);
			const defaults = key.defaultParams();
			defaultParams = defaults && overrides
				? Object.assign({}, defaults, overrides)
				: defaults || overrides;
			defaultStr = key.defaultStr();
			key = key.translationKey();
		} else {
			key = this._ns + key;
			defaultParams = getParams(arguments, 2);
		}

		return new LocaleStr(this, key, defaultStr, defaultParams);
	}

	/**
	 * Creates a new L10n instance for the given namespace
	 * @param {string} namespace Dot separated namespace to be added to the current namespace
	 * @returns {L10n} An L10n instance.
	 */
	namespace(namespace = '') {
		// The stored prefix already includes the trailing dot added by the constructor.
		const ns = namespace ? this._ns + namespace : this._ns.slice(0, -1);
		return new L10n(this._eventBus, ns);
	}

	/**
	 * Attaches an event handler function for one or more l10n events.
	 * @param {?string} events One or more space-separated events. Null means any event.
	 * @param {EventBus~eventCallback} handler A function to execute when the event is emitted.
	 */
	on(events, handler) {
		this._eventBus.on(this, events, handler, 'l10n');
	}

	/**
	 * Removes handlers for the specified events.
	 * @param {?string} events One or more space-separated events. Null means any event.
	 * @param {?function} [handler] The handler to remove. Omit or pass null to remove all matching handlers on this instance.
	 */
	off(events, handler) {
		this._eventBus.off(this, events, handler, 'l10n');
	}

	/**
	 * Sets locale
	 * @param {string} locale Locale language tag
	 * @fires "l10n.localeUpdate"
	 */
	setLocale(locale) {
		if (locale === this._locale) return;

		// TODO
		// Load the new locale language pack
		this._locale = locale;

		/**
		 * L10N locale update event with the new locale.
		 * @memberof L10n
		 * @event "l10n.localeUpdate"
		 * @type {object}
		 * @property {string} locale Locale language tag of new locale
		 */
		this._eventBus.emit(this, 'l10n.localeUpdate', {
			locale: this._locale
		});
	}

	/**
	 * Checks if a value implements {@link LocaleString}.
	 * @param {*} str Value to check
	 * @returns {boolean} True if the string implements LocaleString interface, otherwise false.
	 */
	isLocaleString(str) {
		return str && typeof str === 'object' &&
			typeof str.translationKey === 'function' &&
			typeof str.defaultStr === 'function' &&
			typeof str.defaultParams === 'function';
	}
}

export default L10n;
