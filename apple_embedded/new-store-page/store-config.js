var config = null;
var configTimer = null;
var rebuildTimer = null;
var configControls = [];
var buildProblems = [];

var BUTTON_SETTERS = [
    {key: 'style', method: 'setButtonStyle', label: 'Style', enumName: 'BUTTON_STYLE'},
    {key: 'type', method: 'setButtonType', label: 'Type', enumName: 'BUTTON_TYPE'},
    {key: 'language', method: 'setButtonLanguage', label: 'Language'},
    {key: 'width', method: 'setButtonWidth', label: 'Width'},
    {key: 'height', method: 'setButtonHeight', label: 'Height'},
    {key: 'borderRadius', method: 'setButtonBorderRadius', label: 'Corner radius'},
    {key: 'padding', method: 'setButtonPadding', label: 'Padding'},
    {key: 'boxSizing', method: 'setButtonBoxSizing', label: 'Box sizing', enumName: 'BUTTON_BOX_SIZING'}
];
var SELECT_KEYS = ['style', 'type', 'language', 'boxSizing'];
var PADDING_PATTERN = /^(\d+(?:\.\d+)?)px(?: (\d+(?:\.\d+)?)px)?$/;
var SIZE_PATTERN = /^\d+(\.\d+)?(px|%|em|rem)$/;
var AMOUNT_PATTERN = /^-?\d+(\.\d+)?$/;
var DATE_PATTERN = /^\d{4}-\d{2}-\d{2}(T[0-9:.]+Z?)?$/;
var DATE_KEYS = ['recurringPaymentStartDate', 'recurringPaymentEndDate', 'deferredPaymentDate', 'freeCancellationDate'];
var CONFIG_SECTIONS = ['display', 'button', 'listen', 'answers'];
var NETWORK_CHOICES = ['visa', 'mastercard', 'masterCard', 'amex', 'discover', 'dankort'];
var SLIDERS = [
    {key: 'width', label: 'Width', min: 50, max: 400, rest: 150, unset: 'page default', note: 'SDK default 150px, basket button 200px'},
    {key: 'height', label: 'Height', min: 20, max: 80, rest: 40, unset: 'page default', note: 'page default 40px'},
    {key: 'borderRadius', label: 'Corner radius', min: 0, max: 30, rest: 3, unset: 'not set', note: 'the SDK leaves the button untouched'}
];
var PADDING_SLIDERS = [
    {axis: 'y', label: 'Padding Y', min: 0, max: 30},
    {axis: 'x', label: 'Padding X', min: 0, max: 30}
];
var CLEAR_METHODS = {
    shippingMethods: 'clearShippingMethods',
    requiredBillingContactFields: 'clearRequiredBillingContactFields',
    billingContact: 'clearBillingContact',
    requiredShippingContactFields: 'clearRequiredShippingContactFields',
    shippingContact: 'clearShippingContact',
    applicationData: 'clearApplicationData',
    lineItems: 'clearLineItems',
    couponCode: 'clearCouponCode',
    multiTokenContexts: 'clearMultiTokenContexts',
    automaticReloadPaymentRequest: 'clearAutomaticReloadPaymentRequest',
    recurringPaymentRequest: 'clearRecurringPaymentRequest',
    deferredPaymentRequest: 'clearDeferredPaymentRequest'
};

var EXAMPLES = {
    contact: {givenName: 'Test', familyName: 'Buyer', emailAddress: 'buyer@example.com', phoneNumber: '+4512345678', addressLines: ['Test Street 1'], locality: 'Copenhagen', postalCode: '1000', countryCode: 'DK'},
    multiTokenContexts: [
        {merchantIdentifier: 'merchant.example.one', externalIdentifier: 'one', merchantName: 'Shop One', amount: '0.30'},
        {merchantIdentifier: 'merchant.example.two', externalIdentifier: 'two', merchantName: 'Shop Two', amount: '0.20'}
    ],
    automaticReloadPaymentRequest: {
        paymentDescription: 'Top up when low',
        automaticReloadBilling: {label: 'Reload', amount: '10.00', paymentTiming: 'automaticReload', automaticReloadPaymentThresholdAmount: '5.00'},
        managementURL: 'https://example.com/manage'
    },
    recurringPaymentRequest: {
        paymentDescription: 'Monthly plan',
        regularBilling: {label: 'Plan', amount: '1.00', paymentTiming: 'recurring', recurringPaymentIntervalUnit: 'month', recurringPaymentIntervalCount: 1, recurringPaymentStartDate: '2027-01-01'},
        managementURL: 'https://example.com/manage'
    },
    deferredPaymentRequest: {
        paymentDescription: 'Pay later',
        deferredBilling: {label: 'Later', amount: '1.00', paymentTiming: 'deferred', deferredPaymentDate: '2027-02-01'},
        managementURL: 'https://example.com/manage',
        freeCancellationDate: '2027-01-15',
        freeCancellationDateTimeZone: 'Europe/Copenhagen'
    },
    extraLineItems: [{label: 'Gift wrap', amount: '0.00'}]
};

function hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
}

function isPlainObject(value) {
    return Object.prototype.toString.call(value) === '[object Object]';
}

function clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function enumList(name) {
    var values = ReepayApplePay[name] || {};
    return Object.keys(values).map(function (key) {
        return values[key];
    });
}

function defaultConfig() {
    return {
        session: 'function',
        shopName: 'Reepay Sandbox Shop',
        display: {currencyCode: 'DKK', countryCode: 'DK', supportedNetworks: null},
        button: {},
        shippingType: 'shipping',
        shippingMethods: clone(shippingMethodList),
        requiredBillingContactFields: ['postalAddress', 'name', 'phoneticName'],
        billingContact: null,
        requiredShippingContactFields: ['postalAddress', 'name', 'phone', 'email'],
        shippingContact: null,
        applicationData: null,
        lineItems: [clone(lineItems.salesTax), clone(lineItems.shipping)],
        supportsCouponCode: true,
        couponCode: null,
        shippingContactEditingMode: null,
        listen: {paymentMethodChanges: true, shippingMethodChanges: true, shippingContactChanges: true},
        multiTokenContexts: null,
        automaticReloadPaymentRequest: null,
        recurringPaymentRequest: null,
        deferredPaymentRequest: null,
        clearAfter: [],
        answers: {
            newTotal: 'amount',
            shippingContactError: {code: 'shippingContactInvalid', contactField: 'postalCode', message: 'Invalid postal code'},
            paymentMethodError: null,
            rejectErrors: [],
            extraLineItems: [],
            newMultiTokenContexts: null,
            newRecurringPaymentRequest: null,
            newAutomaticReloadPaymentRequest: null,
            newDeferredPaymentRequest: null,
            abortAfterSeconds: null
        }
    };
}

function exampleFor(path) {
    var key = path[path.length - 1];
    switch (key) {
        case 'shippingMethods':
            return clone(shippingMethodList);
        case 'lineItems':
            return [clone(lineItems.salesTax), clone(lineItems.shipping)];
        case 'billingContact':
        case 'shippingContact':
            return clone(EXAMPLES.contact);
        case 'newMultiTokenContexts':
            return clone(EXAMPLES.multiTokenContexts);
        case 'newRecurringPaymentRequest':
            return clone(EXAMPLES.recurringPaymentRequest);
        case 'newAutomaticReloadPaymentRequest':
            return clone(EXAMPLES.automaticReloadPaymentRequest);
        case 'newDeferredPaymentRequest':
            return clone(EXAMPLES.deferredPaymentRequest);
        default:
            return clone(EXAMPLES[key]);
    }
}

var S = {t: 'string'};
var NUM = {t: 'number'};
var AMT = {t: 'amount'};
var DAT = {t: 'date'};

function enumShape(name) {
    return {t: 'enum', e: name};
}

function listShape(item) {
    return {t: 'list', of: item};
}

function objectShape(keys, notNull) {
    return {t: 'object', keys: keys, notNull: notNull};
}

function configShape() {
    var contact = objectShape({
        phoneNumber: S, emailAddress: S, givenName: S, familyName: S, phoneticGivenName: S, phoneticFamilyName: S,
        addressLines: listShape(S), subLocality: S, locality: S, postalCode: S, subAdministrativeArea: S,
        administrativeArea: S, country: S, countryCode: S
    });
    var lineItem = objectShape({
        type: enumShape('LINE_ITEM_TYPE'), label: S, amount: AMT, paymentTiming: enumShape('PAYMENT_TIMING'),
        recurringPaymentStartDate: DAT, recurringPaymentIntervalUnit: enumShape('RECURRING_PAYMENT_DATE_UNIT'),
        recurringPaymentIntervalCount: NUM, recurringPaymentEndDate: DAT, deferredPaymentDate: DAT,
        automaticReloadPaymentThresholdAmount: AMT
    });
    var components = objectShape({years: NUM, months: NUM, days: NUM, hours: NUM});
    var method = objectShape({
        label: S, amount: AMT, detail: S, identifier: S,
        dateComponentsRange: objectShape({startDateComponents: components, endDateComponents: components})
    });
    var error = objectShape({code: enumShape('ERROR_CODE'), contactField: enumShape('ERROR_CONTACT_FIELD'), message: S});
    var contexts = listShape(objectShape({merchantIdentifier: S, externalIdentifier: S, merchantName: S, merchantDomain: S, amount: AMT}));
    var reload = objectShape({paymentDescription: S, automaticReloadBilling: lineItem, billingAgreement: S, managementURL: S, tokenNotificationURL: S});
    var recurring = objectShape({paymentDescription: S, regularBilling: lineItem, trialBilling: lineItem, billingAgreement: S, managementURL: S, tokenNotificationURL: S});
    var deferred = objectShape({
        billingAgreement: S, deferredBilling: lineItem, freeCancellationDate: DAT, freeCancellationDateTimeZone: S,
        managementURL: S, paymentDescription: S, tokenNotificationURL: S
    });
    var bool = {t: 'boolean', notNull: true};
    return objectShape({
        session: {t: 'values', values: ['function', 'id'], notNull: true},
        shopName: {t: 'string', notNull: true},
        display: objectShape({currencyCode: S, countryCode: S, supportedNetworks: listShape(S)}, true),
        button: objectShape({
            style: enumShape('BUTTON_STYLE'), type: enumShape('BUTTON_TYPE'), language: S, width: {t: 'size'}, height: {t: 'size'},
            borderRadius: {t: 'size'}, padding: S, boxSizing: {t: 'values', values: ['border-box', 'content-box']}
        }, true),
        shippingType: enumShape('SHIPPING_TYPE'),
        shippingMethods: listShape(method),
        requiredBillingContactFields: listShape(enumShape('CONTACT_FIELD')),
        billingContact: contact,
        requiredShippingContactFields: listShape(enumShape('CONTACT_FIELD')),
        shippingContact: contact,
        applicationData: S,
        lineItems: listShape(lineItem),
        supportsCouponCode: bool,
        couponCode: S,
        shippingContactEditingMode: enumShape('SHIPPING_CONTACT_EDITING_MODE'),
        listen: objectShape({paymentMethodChanges: bool, shippingMethodChanges: bool, shippingContactChanges: bool}, true),
        multiTokenContexts: contexts,
        automaticReloadPaymentRequest: reload,
        recurringPaymentRequest: recurring,
        deferredPaymentRequest: deferred,
        clearAfter: {t: 'list', of: {t: 'values', values: Object.keys(CLEAR_METHODS)}, notNull: true},
        answers: objectShape({
            newTotal: {t: 'values', values: ['amount', 'total'], notNull: true},
            shippingContactError: error,
            paymentMethodError: error,
            rejectErrors: listShape(error),
            extraLineItems: listShape(lineItem),
            newMultiTokenContexts: contexts,
            newRecurringPaymentRequest: recurring,
            newAutomaticReloadPaymentRequest: reload,
            newDeferredPaymentRequest: deferred,
            abortAfterSeconds: NUM
        }, true)
    }, true);
}

function typeName(value) {
    if (value === null) {
        return 'null';
    }
    return Array.isArray(value) ? 'a list' : typeof value;
}

function checkShape(value, shape, path) {
    if (value === null) {
        return shape.notNull ? path + ' cannot be null.' : null;
    }
    switch (shape.t) {
        case 'string':
            return typeof value === 'string' ? null : path + ' must be text, not ' + typeName(value) + '.';
        case 'boolean':
            return typeof value === 'boolean' ? null : path + ' must be true or false, not ' + typeName(value) + '.';
        case 'number':
            return typeof value === 'number' && isFinite(value) && value >= 0 ? null : path + ' must be a number from 0 up.';
        case 'amount':
            return typeof value === 'string' && AMOUNT_PATTERN.test(value) ? null : path + ' must be an amount as text, such as "1.00".';
        case 'date':
            return typeof value === 'string' && DATE_PATTERN.test(value) && !isNaN(Date.parse(value)) ? null : path + ' must be a date as text, such as "2027-01-31".';
        case 'size':
            return typeof value === 'string' && SIZE_PATTERN.test(value) ? null : path + ' must be a size such as "200px".';
        case 'values':
            return shape.values.indexOf(value) >= 0 ? null : path + ' must be one of: ' + shape.values.join(', ') + '.';
        case 'enum':
            var allowed = enumList(shape.e);
            return allowed.indexOf(value) >= 0 ? null : path + ' must be one of: ' + allowed.join(', ') + '.';
        case 'list':
            if (!Array.isArray(value)) {
                return path + ' must be a list, not ' + typeName(value) + '.';
            }
            for (var i = 0; i < value.length; i++) {
                var itemError = checkShape(value[i], shape.of, path + '[' + i + ']');
                if (itemError) {
                    return itemError;
                }
            }
            return null;
        case 'object':
            if (!isPlainObject(value)) {
                return path + ' must be an object, not ' + typeName(value) + '.';
            }
            var keys = Object.keys(value);
            for (var k = 0; k < keys.length; k++) {
                var name = keys[k];
                var where = path ? path + '.' + name : name;
                if (!hasOwn(shape.keys, name)) {
                    return 'Unknown option "' + where + '". Known here: ' + Object.keys(shape.keys).join(', ') + '.';
                }
                var error = checkShape(value[name], shape.keys[name], where);
                if (error) {
                    return error;
                }
            }
            return null;
        default:
            return path + ' has an unknown shape.';
    }
}

function fillConfig(parsed) {
    var result = defaultConfig();
    Object.keys(parsed).forEach(function (key) {
        if (CONFIG_SECTIONS.indexOf(key) < 0) {
            result[key] = parsed[key];
            return;
        }
        Object.keys(parsed[key]).forEach(function (name) {
            if (key === 'button' && parsed[key][name] === null) {
                delete result[key][name];
            } else {
                result[key][name] = parsed[key][name];
            }
        });
    });
    ['rejectErrors', 'extraLineItems'].forEach(function (name) {
        if (result.answers[name] === null) {
            result.answers[name] = [];
        }
    });
    return result;
}

function toDates(value, key) {
    if (Array.isArray(value)) {
        return value.map(function (item) {
            return toDates(item);
        });
    }
    if (isPlainObject(value)) {
        var copy = {};
        Object.keys(value).forEach(function (name) {
            copy[name] = toDates(value[name], name);
        });
        return copy;
    }
    return typeof value === 'string' && DATE_KEYS.indexOf(key) >= 0 ? new Date(value) : value;
}

function codeOf(value) {
    return JSON.stringify(value, function (key, val) {
        return typeof val === 'string' && DATE_KEYS.indexOf(key) >= 0 ? '@@date:' + val : val;
    }).replace(/"@@date:([^"]+)"/g, "new Date('$1')");
}

function enumConstant(enumName, value) {
    var values = ReepayApplePay[enumName];
    for (var name in values) {
        if (values[name] === value) {
            return 'ReepayApplePay.' + enumName + '.' + name;
        }
    }
    return JSON.stringify(value);
}

function effectiveLook(base) {
    var look = {};
    BUTTON_SETTERS.forEach(function (setter) {
        look[setter.key] = config.button[setter.key] !== undefined ? config.button[setter.key] : base[setter.key];
    });
    return look;
}

function buttonCalls(base) {
    var look = effectiveLook(base);
    return BUTTON_SETTERS.filter(function (setter) {
        return look[setter.key] !== undefined;
    }).map(function (setter) {
        return {method: setter.method, args: [look[setter.key]], code: setter.enumName ? enumConstant(setter.enumName, look[setter.key]) : JSON.stringify(look[setter.key])};
    });
}

function planCalls(cfg, base) {
    var calls = [];
    function add(method, arg, code) {
        calls.push({method: method, args: arg === undefined ? [] : [toDates(arg)], code: arg === undefined ? '' : (code !== undefined ? code : codeOf(arg))});
    }
    function addEnum(method, enumName, value) {
        add(method, value, enumConstant(enumName, value));
    }
    (cfg.shippingMethods || []).forEach(function (method) {
        add('addShippingMethod', method);
    });
    if (cfg.shippingType) {
        addEnum('setShippingType', 'SHIPPING_TYPE', cfg.shippingType);
    }
    (cfg.requiredBillingContactFields || []).forEach(function (field) {
        addEnum('addRequiredBillingContactField', 'CONTACT_FIELD', field);
    });
    (cfg.requiredShippingContactFields || []).forEach(function (field) {
        addEnum('addRequiredShippingContactField', 'CONTACT_FIELD', field);
    });
    (cfg.lineItems || []).forEach(function (item) {
        add('addLineItem', item);
    });
    add('setSupportsCouponCode', cfg.supportsCouponCode);
    add('listenForPaymentMethodChanges', cfg.listen.paymentMethodChanges);
    add('listenForShippingMethodChanges', cfg.listen.shippingMethodChanges);
    add('listenForShippingContactChanges', cfg.listen.shippingContactChanges);
    if (cfg.billingContact) {
        add('setBillingContact', cfg.billingContact);
    }
    if (cfg.shippingContact) {
        add('setShippingContact', cfg.shippingContact);
    }
    if (cfg.applicationData !== null) {
        add('setApplicationData', cfg.applicationData);
    }
    if (cfg.couponCode !== null) {
        add('setCouponCode', cfg.couponCode);
    }
    if (cfg.shippingContactEditingMode) {
        addEnum('setShippingContactEditingMode', 'SHIPPING_CONTACT_EDITING_MODE', cfg.shippingContactEditingMode);
    }
    if (cfg.multiTokenContexts) {
        add('setMultiTokenContexts', cfg.multiTokenContexts);
    }
    if (cfg.automaticReloadPaymentRequest) {
        add('setAutomaticReloadPaymentRequest', cfg.automaticReloadPaymentRequest);
    }
    if (cfg.recurringPaymentRequest) {
        add('setRecurringPaymentRequest', cfg.recurringPaymentRequest);
    }
    if (cfg.deferredPaymentRequest) {
        add('setDeferredPaymentRequest', cfg.deferredPaymentRequest);
    }
    Object.keys(CLEAR_METHODS).forEach(function (name) {
        if (cfg.clearAfter.indexOf(name) >= 0) {
            add(CLEAR_METHODS[name]);
        }
    });
    return calls.concat(buttonCalls(base));
}

function constructorOptions(cfg, item, session) {
    var options = {session: session, shopName: cfg.shopName};
    if (typeof session === 'function') {
        options.display = {amount: toAmount(item.price), currencyCode: cfg.display.currencyCode, countryCode: cfg.display.countryCode};
        if (cfg.display.supportedNetworks) {
            options.display.supportedNetworks = cfg.display.supportedNetworks;
        }
    }
    return options;
}

function applyPlan(builder, calls) {
    calls.forEach(function (call) {
        builder[call.method].apply(builder, call.args);
    });
    return builder;
}

function configCode(cfg, base) {
    var lines = ['var builder = new ReepayApplePay.ApplePayBuilder({'];
    if (cfg.session === 'id') {
        lines.push('    session: ' + JSON.stringify(currentSessionId()) + ',');
        lines.push('    shopName: ' + JSON.stringify(cfg.shopName));
    } else {
        lines.push('    session: function () { return idFromYourServer(); },');
        lines.push('    shopName: ' + JSON.stringify(cfg.shopName) + ',');
        var display = {currencyCode: cfg.display.currencyCode, countryCode: cfg.display.countryCode};
        if (cfg.display.supportedNetworks) {
            display.supportedNetworks = cfg.display.supportedNetworks;
        }
        lines.push('    display: ' + JSON.stringify(display).replace('{', '{amount: <the product price>, '));
    }
    lines.push('});');
    var calls = planCalls(cfg, base);
    lines.push('builder');
    calls.forEach(function (call) {
        lines.push('    .' + call.method + '(' + call.code + ')');
    });
    lines.push("    .createApplePayButton('apple-pay-container');");
    return lines.join('\n');
}

function errorCode(error) {
    return enumConstant('ERROR_CODE', error.code) + ', ' +
        (error.contactField ? enumConstant('ERROR_CONTACT_FIELD', error.contactField) : 'undefined') + ', ' + JSON.stringify(error.message);
}

function answersCode(cfg) {
    var a = cfg.answers;
    var lines = [];
    if (a.newTotal === 'total') {
        lines.push('// wherever the page sets a total, in every answer');
        lines.push("responseBuilder.setNewTotal({label: " + JSON.stringify(cfg.shopName) + ", amount: <the new amount>, type: 'final'});");
    }
    a.extraLineItems.forEach(function (item) {
        lines.push('responseBuilder.addNewLineItems(' + codeOf(item) + ');');
    });
    [['newMultiTokenContexts', 'setNewMultiTokenContexts'], ['newRecurringPaymentRequest', 'setNewRecurringPaymentRequest'],
        ['newAutomaticReloadPaymentRequest', 'setNewAutomaticReloadPaymentRequest'], ['newDeferredPaymentRequest', 'setNewDeferredPaymentRequest']].forEach(function (pair) {
        if (a[pair[0]]) {
            lines.push('responseBuilder.' + pair[1] + '(' + codeOf(a[pair[0]]) + ');');
        }
    });
    if (lines.length) {
        lines.unshift('// every Interact answer, before sendResponse()');
    }
    if (a.paymentMethodError) {
        lines.push('// PaymentMethodSelected');
        lines.push('responseBuilder.addNewError(' + errorCode(a.paymentMethodError) + ');');
    }
    if (a.shippingContactError) {
        lines.push('// ShippingContactSelected, every second answer');
        lines.push('responseBuilder.addNewError(' + errorCode(a.shippingContactError) + ');');
    }
    lines.push('// Authorized, for the products that reject');
    lines.push(a.rejectErrors.length ? 'data.reject(' + codeOf(a.rejectErrors) + ');' : 'data.reject();');
    if (a.abortAfterSeconds !== null) {
        lines.push('// ' + a.abortAfterSeconds + ' s after each Interact request and each Authorized event');
        lines.push('applePayButton.abort();');
    }
    return lines.join('\n');
}

function configNotes(cfg) {
    var notes = [];
    var kinds = ['multiTokenContexts', 'automaticReloadPaymentRequest', 'recurringPaymentRequest', 'deferredPaymentRequest'].filter(function (key) {
        return cfg[key];
    });
    if (kinds.length > 1) {
        notes.push('More than one of ' + kinds.join(', ') + ' is set: the SDK emits not_available and shows no button.');
    }
    if (cfg.automaticReloadPaymentRequest || cfg.recurringPaymentRequest || cfg.deferredPaymentRequest) {
        notes.push('The SDK refuses recurring and subscription sessions, so a recurring, deferred or automatic reload request may not lead to a payable sheet.');
    }
    if ((cfg.shippingMethods || []).length > 1 && !cfg.listen.shippingMethodChanges) {
        notes.push('Several shipping methods need shippingMethodChanges: true, or createApplePayButton throws.');
    }
    if (cfg.session === 'id') {
        notes.push('Session form "id": the buttons are made once the Session id field holds a valid id, and display is ignored. A paid id cannot be paid again.');
    }
    if (cfg.display.currencyCode !== 'DKK' && cfg.session === 'function') {
        notes.push('A session in another currency than display.currencyCode closes the sheet with session_error.');
    }
    return notes;
}

function pathGet(object, path) {
    for (var i = 0; i < path.length; i++) {
        object = object[path[i]];
    }
    return object;
}

function pathSet(object, path, value) {
    for (var i = 0; i < path.length - 1; i++) {
        object = object[path[i]];
    }
    object[path[path.length - 1]] = value;
}

function node(tag, className, text) {
    var element = document.createElement(tag);
    if (className) {
        element.className = className;
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

function optionValues(option) {
    return option.enumName ? enumList(option.enumName) : option.values;
}

function isOn(value) {
    return value !== null && value !== undefined && !(Array.isArray(value) && !value.length);
}

function fieldWrap(label, control, id) {
    var group = node('div', 'form-group mb-2');
    var labelElement = node('label', 'config-label mb-1', label);
    if (id) {
        labelElement.setAttribute('for', id);
    }
    group.appendChild(labelElement);
    group.appendChild(control);
    return group;
}

function optionId(path) {
    return 'config-' + path.join('-');
}

function selectField(id, values, emptyLabel) {
    var select = node('select', 'custom-select custom-select-sm');
    select.id = id;
    if (emptyLabel) {
        select.appendChild(new Option(emptyLabel, ''));
    }
    values.forEach(function (value) {
        select.appendChild(new Option(value, value));
    });
    return select;
}

function buildControl(option) {
    var path = option.path;
    var id = optionId(path);
    var holder;
    var sync;
    function put(value) {
        pathSet(config, path, value);
        commitConfig('control');
    }
    switch (option.ctl) {
        case 'select':
            holder = selectField(id, optionValues(option), option.empty);
            holder.addEventListener('change', function () {
                put(holder.value === '' ? null : holder.value);
            });
            sync = function () {
                var value = pathGet(config, path);
                holder.value = value === null ? '' : value;
            };
            break;
        case 'text':
        case 'number':
            holder = node('input', 'form-control form-control-sm');
            holder.id = id;
            holder.type = option.ctl === 'number' ? 'number' : 'text';
            holder.autocomplete = 'off';
            holder.spellcheck = false;
            if (option.ctl === 'number') {
                holder.min = '0';
                holder.step = '1';
            }
            holder.addEventListener('input', function () {
                if (holder.value === '') {
                    put(option.ctl === 'text' && option.keepEmpty ? '' : null);
                } else {
                    put(option.ctl === 'number' ? Math.max(0, parseFloat(holder.value) || 0) : holder.value);
                }
            });
            sync = function () {
                var value = pathGet(config, path);
                holder.value = value === null ? '' : value;
            };
            break;
        case 'bool':
            holder = node('input');
            holder.type = 'checkbox';
            holder.id = id;
            holder.addEventListener('change', function () {
                put(holder.checked);
            });
            sync = function () {
                holder.checked = !!pathGet(config, path);
            };
            return {option: option, sync: sync, element: checkWrap(holder, option.label, option.hint)};
        case 'example':
            holder = node('input');
            holder.type = 'checkbox';
            holder.id = id;
            holder.addEventListener('change', function () {
                put(holder.checked ? exampleFor(path) : option.off);
            });
            sync = function () {
                holder.checked = isOn(pathGet(config, path));
            };
            return {option: option, sync: sync, element: checkWrap(holder, option.label, 'use an example, edit it in the JSON')};
        case 'checks':
            holder = node('div', 'config-checks');
            var boxes = optionValues(option).map(function (value) {
                var box = node('input');
                box.type = 'checkbox';
                box.value = value;
                box.id = id + '-' + value;
                var label = node('label', 'config-check');
                label.appendChild(box);
                label.appendChild(document.createTextNode(' ' + value));
                holder.appendChild(label);
                box.addEventListener('change', function () {
                    var chosen = boxes.filter(function (other) {
                        return other.checked;
                    }).map(function (other) {
                        return other.value;
                    });
                    put(chosen.length ? chosen : option.off);
                });
                return box;
            });
            sync = function () {
                var value = pathGet(config, path) || [];
                boxes.forEach(function (box) {
                    box.checked = value.indexOf(box.value) >= 0;
                });
            };
            break;
        case 'error':
            return buildErrorControl(option, put);
        default:
            return null;
    }
    return {option: option, sync: sync, element: fieldWrap(option.label, holder, id), hint: option.hint};
}

function checkWrap(box, label, hint) {
    var wrap = node('div', 'config-check-row');
    var text = node('label', 'config-check mb-0');
    text.setAttribute('for', box.id);
    text.appendChild(box);
    text.appendChild(document.createTextNode(' ' + label));
    wrap.appendChild(text);
    if (hint) {
        wrap.appendChild(node('div', 'config-hint', hint));
    }
    return wrap;
}

function buildErrorControl(option, put) {
    var id = optionId(option.path);
    var code = selectField(id, enumList('ERROR_CODE'), '(none)');
    var field = selectField(id + '-field', enumList('ERROR_CONTACT_FIELD'), '(no contact field)');
    var message = node('input', 'form-control form-control-sm');
    message.id = id + '-message';
    message.type = 'text';
    message.placeholder = 'message';
    message.autocomplete = 'off';
    var wrap = node('div', 'form-group mb-2');
    wrap.appendChild(node('label', 'config-label mb-1', option.label));
    var row = node('div', 'config-error');
    [code, field, message].forEach(function (part) {
        row.appendChild(part);
    });
    wrap.appendChild(row);
    code.setAttribute('aria-label', option.label + ' code');
    field.setAttribute('aria-label', option.label + ' contact field');
    message.setAttribute('aria-label', option.label + ' message');
    function current() {
        var value = pathGet(config, option.path);
        return option.list ? (value && value[0]) : value;
    }
    function change() {
        var rest = option.list ? (pathGet(config, option.path) || []).slice(1) : [];
        var error = null;
        if (code.value) {
            error = {code: code.value};
            if (field.value) {
                error.contactField = field.value;
            }
            if (message.value) {
                error.message = message.value;
            }
        }
        put(option.list ? (error ? [error].concat(rest) : rest) : error);
        if (option.list && !error && rest.length) {
            sync();
        }
    }
    function sync() {
        var error = current() || {};
        code.value = error.code || '';
        field.value = error.contactField || '';
        message.value = error.message || '';
    }
    code.addEventListener('change', change);
    field.addEventListener('change', change);
    message.addEventListener('input', change);
    return {
        option: option,
        element: wrap,
        sync: sync
    };
}

var CONFIG_GROUPS = [
    {title: 'Constructor', options: [
        {path: ['session'], label: 'session', ctl: 'select', values: ['function', 'id'], hint: 'function: the SDK asks on every click. id: one id, read when the buttons are made.'},
        {path: ['shopName'], label: 'shopName', ctl: 'text', keepEmpty: true},
        {path: ['display', 'currencyCode'], label: 'display.currencyCode', ctl: 'text', keepEmpty: true},
        {path: ['display', 'countryCode'], label: 'display.countryCode', ctl: 'text', keepEmpty: true},
        {path: ['display', 'supportedNetworks'], label: 'display.supportedNetworks', ctl: 'checks', values: NETWORK_CHOICES, off: null}
    ]},
    {title: 'Shipping and contacts', options: [
        {path: ['shippingType'], label: 'setShippingType', ctl: 'select', enumName: 'SHIPPING_TYPE', empty: '(not set)'},
        {path: ['shippingContactEditingMode'], label: 'setShippingContactEditingMode', ctl: 'select', enumName: 'SHIPPING_CONTACT_EDITING_MODE', empty: '(not set)'},
        {path: ['shippingMethods'], label: 'addShippingMethod: the four methods', ctl: 'example', off: []},
        {path: ['requiredBillingContactFields'], label: 'addRequiredBillingContactField', ctl: 'checks', enumName: 'CONTACT_FIELD', off: []},
        {path: ['requiredShippingContactFields'], label: 'addRequiredShippingContactField', ctl: 'checks', enumName: 'CONTACT_FIELD', off: []},
        {path: ['billingContact'], label: 'setBillingContact', ctl: 'example', off: null},
        {path: ['shippingContact'], label: 'setShippingContact', ctl: 'example', off: null}
    ]},
    {title: 'Order and coupon', options: [
        {path: ['lineItems'], label: 'addLineItem: Sales Tax and Shipping', ctl: 'example', off: []},
        {path: ['supportsCouponCode'], label: 'setSupportsCouponCode', ctl: 'bool'},
        {path: ['couponCode'], label: 'setCouponCode', ctl: 'text'},
        {path: ['applicationData'], label: 'setApplicationData', ctl: 'text'}
    ]},
    {title: 'Listeners', options: [
        {path: ['listen', 'paymentMethodChanges'], label: 'listenForPaymentMethodChanges', ctl: 'bool'},
        {path: ['listen', 'shippingMethodChanges'], label: 'listenForShippingMethodChanges', ctl: 'bool'},
        {path: ['listen', 'shippingContactChanges'], label: 'listenForShippingContactChanges', ctl: 'bool'}
    ]},
    {title: 'Payment requests', options: [
        {path: ['multiTokenContexts'], label: 'setMultiTokenContexts', ctl: 'example', off: null},
        {path: ['automaticReloadPaymentRequest'], label: 'setAutomaticReloadPaymentRequest', ctl: 'example', off: null, hint: 'may not be payable'},
        {path: ['recurringPaymentRequest'], label: 'setRecurringPaymentRequest', ctl: 'example', off: null, hint: 'may not be payable'},
        {path: ['deferredPaymentRequest'], label: 'setDeferredPaymentRequest', ctl: 'example', off: null, hint: 'may not be payable'}
    ]},
    {title: 'Clear after setting', options: [
        {path: ['clearAfter'], label: 'Call these clear methods after the set calls', ctl: 'checks', values: Object.keys(CLEAR_METHODS), off: []}
    ]},
    {title: 'Answers', options: [
        {path: ['answers', 'newTotal'], label: 'Total in answers', ctl: 'select', values: ['amount', 'total'], hint: 'amount: setNewTotalAmount. total: setNewTotal.'},
        {path: ['answers', 'shippingContactError'], label: 'addNewError on ShippingContactSelected, every second answer', ctl: 'error'},
        {path: ['answers', 'paymentMethodError'], label: 'addNewError on PaymentMethodSelected', ctl: 'error'},
        {path: ['answers', 'rejectErrors'], label: 'reject(errors) at approval', ctl: 'error', list: true},
        {path: ['answers', 'extraLineItems'], label: 'addNewLineItems on every answer', ctl: 'example', off: []},
        {path: ['answers', 'newMultiTokenContexts'], label: 'setNewMultiTokenContexts', ctl: 'example', off: null},
        {path: ['answers', 'newRecurringPaymentRequest'], label: 'setNewRecurringPaymentRequest', ctl: 'example', off: null, hint: 'may not be payable'},
        {path: ['answers', 'newAutomaticReloadPaymentRequest'], label: 'setNewAutomaticReloadPaymentRequest', ctl: 'example', off: null, hint: 'may not be payable'},
        {path: ['answers', 'newDeferredPaymentRequest'], label: 'setNewDeferredPaymentRequest', ctl: 'example', off: null, hint: 'may not be payable'},
        {path: ['answers', 'abortAfterSeconds'], label: 'abort() after N seconds', ctl: 'number'}
    ]}
];

function setConfigStatus(text, level) {
    var box = document.getElementById('config-status');
    box.className = 'config-status config-status-' + level;
    box.textContent = text;
}

function showBuildProblems(problems) {
    var box = document.getElementById('config-build');
    if (!box) {
        return;
    }
    box.textContent = problems.length ? problems.join('\n') : '';
    box.hidden = !problems.length;
}

function reportBuildProblem(text) {
    if (buildProblems.indexOf(text) < 0) {
        buildProblems.push(text);
    }
    showBuildProblems(buildProblems);
}

function scheduleRebuild() {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(rebuildButtons, 250);
}

function renderConfigViews(source) {
    var text = JSON.stringify(config, null, 2);
    if (source !== 'json') {
        document.getElementById('config-json').value = text;
    }
    document.getElementById('config-code').textContent = configCode(config, STORE_BUTTON_BASE) + '\n\n' + answersCode(config);
    var notes = document.getElementById('config-notes');
    notes.textContent = '';
    configNotes(config).forEach(function (note) {
        notes.appendChild(node('li', '', note));
    });
    notes.hidden = !notes.childNodes.length;
    showButtonCode();
    syncSliders();
}

function commitConfig(source) {
    clearTimeout(configTimer);
    renderConfigViews(source);
    if (source !== 'control') {
        configControls.forEach(function (control) {
            control.sync();
        });
        syncButtonControls();
    }
    if (source === 'json') {
        setConfigStatus('JSON applied. The buttons are made again.', 'ok');
    } else {
        setConfigStatus('The buttons are made again.', 'ok');
    }
    scheduleRebuild();
}

function applyJsonText(text) {
    var parsed;
    try {
        parsed = JSON.parse(text);
    } catch (e) {
        setConfigStatus('Not valid JSON, nothing applied: ' + e.message, 'error');
        return;
    }
    var error = checkShape(parsed, configShape(), '');
    if (error) {
        setConfigStatus('Refused, nothing applied: ' + error, 'error');
        return;
    }
    config = fillConfig(parsed);
    commitConfig('json');
}

function setButtonLook(key, value) {
    if (value === null || value === '') {
        delete config.button[key];
    } else {
        config.button[key] = value;
    }
    commitConfig('control');
}

function buttonCode(base) {
    var calls = buttonCalls(base);
    return 'builder\n' + calls.map(function (call) {
        return '    .' + call.method + '(' + call.code + ')';
    }).concat(["    .createApplePayButton('apple-pay-container');"]).join('\n');
}

function showButtonCode() {
    document.getElementById('button-code').textContent = buttonCode(STORE_BUTTON_BASE);
}

function sliderPixels(key) {
    var match = /^(\d+(\.\d+)?)px$/.exec(config.button[key] || '');
    return match ? parseFloat(match[1]) : null;
}

function paddingParts() {
    var match = PADDING_PATTERN.exec(config.button.padding || '');
    return match ? {y: parseFloat(match[1]), x: parseFloat(match[2] !== undefined ? match[2] : match[1])} : null;
}

function syncSliders() {
    SLIDERS.forEach(function (slider) {
        var input = document.getElementById('button-' + slider.key);
        if (!input) {
            return;
        }
        var pixels = sliderPixels(slider.key);
        var set = config.button[slider.key] !== undefined;
        input.value = pixels !== null ? pixels : slider.rest;
        document.getElementById('button-' + slider.key + '-value').textContent = set ? config.button[slider.key] : slider.unset + ' (' + slider.note + ')';
        document.getElementById('button-' + slider.key + '-unset').hidden = !set;
    });
    var padding = config.button.padding;
    var parts = paddingParts();
    PADDING_SLIDERS.forEach(function (slider) {
        var input = document.getElementById('button-padding-' + slider.axis);
        if (input) {
            input.value = parts ? parts[slider.axis] : 0;
        }
    });
    if (document.getElementById('button-padding-value')) {
        document.getElementById('button-padding-value').textContent = padding !== undefined ? padding : 'not set (the SDK leaves the button untouched)';
        document.getElementById('button-padding-unset').hidden = padding === undefined;
    }
}

function syncButtonControls() {
    SELECT_KEYS.forEach(function (key) {
        var select = document.getElementById('button-' + key);
        if (select) {
            var value = config.button[key];
            if (value !== undefined && !select.querySelector('option[value="' + value + '"]')) {
                select.appendChild(new Option(value, value));
            }
            select.value = value === undefined ? '' : value;
        }
    });
}

function setterFor(key) {
    return BUTTON_SETTERS.filter(function (setter) {
        return setter.key === key;
    })[0];
}

function createSelectControl(controls, key) {
    var setter = setterFor(key);
    var values = setter.enumName ? enumList(setter.enumName) : LANGUAGES;
    var select = selectField('button-' + key, values, key === 'boxSizing' ? '(not set)' : '(page default)');
    select.addEventListener('change', function () {
        setButtonLook(key, select.value);
    });
    controls.appendChild(fieldWrap(setter.label + ' (' + setter.method + ')', select, select.id));
}

function sliderGroup(controls, id, labelText, min, max, onInput) {
    var group = node('div', 'form-group mb-2');
    var label = node('label', 'config-label mb-1', labelText);
    label.setAttribute('for', id);
    var input = node('input', 'custom-range');
    input.type = 'range';
    input.id = id;
    input.min = min;
    input.max = max;
    input.step = 1;
    input.addEventListener('input', function () {
        onInput(input.value);
    });
    group.appendChild(label);
    group.appendChild(input);
    controls.appendChild(group);
    return group;
}

function sliderLine(group, valueId, unsetId, unsetText, onUnset) {
    var value = node('span', 'config-slider-value');
    value.id = valueId;
    var unset = node('button', 'btn btn-link btn-sm p-0 ml-2', unsetText);
    unset.type = 'button';
    unset.id = unsetId;
    unset.addEventListener('click', onUnset);
    var line = node('div', 'small');
    line.appendChild(value);
    line.appendChild(unset);
    group.appendChild(line);
}

function createSliderControl(controls, slider) {
    var group = sliderGroup(controls, 'button-' + slider.key, slider.label + ' (' + setterFor(slider.key).method + ')', slider.min, slider.max, function (pixels) {
        setButtonLook(slider.key, pixels + 'px');
    });
    sliderLine(group, 'button-' + slider.key + '-value', 'button-' + slider.key + '-unset', slider.unset, function () {
        setButtonLook(slider.key, null);
    });
}

function joinPadding() {
    return document.getElementById('button-padding-y').value + 'px ' + document.getElementById('button-padding-x').value + 'px';
}

function createPaddingControls(controls) {
    var last;
    PADDING_SLIDERS.forEach(function (slider, index) {
        last = sliderGroup(controls, 'button-padding-' + slider.axis, slider.label + (index === 0 ? ' (setButtonPadding, Y first)' : ' (joined with Y into one value)'), slider.min, slider.max, function () {
            setButtonLook('padding', joinPadding());
        });
    });
    sliderLine(last, 'button-padding-value', 'button-padding-unset', 'not set', function () {
        setButtonLook('padding', null);
    });
}

function createButtonControls() {
    var controls = document.getElementById('button-controls');
    ['style', 'type', 'language'].forEach(function (key) {
        createSelectControl(controls, key);
    });
    SLIDERS.forEach(function (slider) {
        createSliderControl(controls, slider);
    });
    createPaddingControls(controls);
    createSelectControl(controls, 'boxSizing');
}

function createConfigPanel() {
    if (typeof ReepayApplePay === 'undefined') {
        document.getElementById('config-status').textContent = 'The SDK did not load, so there is nothing to configure.';
        document.getElementById('button-code').textContent = 'The SDK did not load, so there are no buttons to style.';
        ['button-reset', 'button-code-copy', 'config-reset', 'config-copy', 'config-code-copy', 'config-json'].forEach(function (id) {
            document.getElementById(id).disabled = true;
        });
        return;
    }
    createButtonControls();
    var holder = document.getElementById('config-controls');
    CONFIG_GROUPS.forEach(function (group) {
        var details = node('details', 'config-group');
        details.appendChild(node('summary', '', group.title));
        var body = node('div', 'config-group-body');
        group.options.forEach(function (option) {
            var control = buildControl(option);
            if (option.hint && control.element && !control.element.querySelector('.config-hint')) {
                control.element.appendChild(node('div', 'config-hint', option.hint));
            }
            configControls.push(control);
            body.appendChild(control.element);
        });
        details.appendChild(body);
        holder.appendChild(details);
    });
    var json = document.getElementById('config-json');
    json.addEventListener('input', function () {
        clearTimeout(configTimer);
        setConfigStatus('Checking the JSON...', 'wait');
        configTimer = setTimeout(function () {
            applyJsonText(json.value);
        }, 400);
    });
    document.getElementById('config-copy').addEventListener('click', function () {
        copyText(JSON.stringify(config, null, 2), document.getElementById('config-copy-status'));
    });
    document.getElementById('config-code-copy').addEventListener('click', function () {
        copyText(document.getElementById('config-code').textContent, document.getElementById('config-copy-status'));
    });
    document.getElementById('config-reset').addEventListener('click', function () {
        config = defaultConfig();
        commitConfig('reset');
        setConfigStatus('Configuration reset. The buttons are made again.', 'ok');
    });
    document.getElementById('button-reset').addEventListener('click', function () {
        config.button = {};
        commitConfig('reset');
    });
    document.getElementById('button-code-copy').addEventListener('click', function () {
        copyText(document.getElementById('button-code').textContent, document.getElementById('button-code-status'));
    });
    configControls.forEach(function (control) {
        control.sync();
    });
    syncButtonControls();
    renderConfigViews('reset');
    setConfigStatus('Same as the page started: nothing changed yet.', 'ok');
}
