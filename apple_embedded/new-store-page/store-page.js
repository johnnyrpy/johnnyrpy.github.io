var storeItems = [
    {
        imageURL: 'https://images.unsplash.com/photo-1425082661705-1834bfd09dca?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=3455&q=80',
        title: 'Small ball of happiness',
        tests: 'Sales Tax and Shipping rows vanish after the first answer. Four methods stay.',
        price: '0.5'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1533152162573-93ad94eb20f6?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=3456&q=80',
        title: 'Bigger ball of happiness',
        tests: 'Address answer adds a 1.00 line item and swaps in Fresh New Shipping (0.00).',
        price: '1'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=3450&q=80',
        title: 'Judgmental cat',
        tests: 'Address answer swaps in Fresh New Shipping (0.10). Rows vanish.',
        price: '12'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1548546738-8509cb246ed3?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1534&q=80',
        title: 'Method list sent again',
        tests: 'Every address answer sends the four methods again, in the same order.',
        price: '2'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1552633832-4f5a1b110980?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1534&q=80',
        title: 'Extra line item',
        tests: 'Address answer adds a 1.00 line item and swaps in Fresh New Shipping (0.00).',
        price: '10'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1452570053594-1b985d6ea890?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1534&q=80',
        title: 'Priced new method',
        tests: 'Address answer swaps in Fresh New Shipping (0.10). Rows vanish.',
        price: '1.5'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1483046143115-b056e5287e87?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=3453&q=80',
        title: 'List cut to one method',
        tests: 'Every address answer cuts the list to Free Standard Shipping.',
        price: '12'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1539&q=80',
        title: 'Line items in every answer',
        tests: 'Every answer carries Sales Tax and a Shipping row at the picked method\'s price.',
        price: '2.5'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1505628346881-b72b27e84530?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=5134&q=80',
        title: 'Plain sheet',
        tests: 'Baseline: no extra rows or methods, only the postal code error.',
        price: '3'
    }
];
var storeItemsContainer = document.getElementById('storeItemsContainer');
var SESSION_ID_PATTERN = /^cs_[0-9a-f]{32}$/;
var basket = [];
var applePayButtons = [];
var mainApplePayButton;
var showError = false;
var lastEventTime = null;
var logLines = [];
var hiddenKinds = {};
var applePayReady = false;
var STORE_BUTTON_BASE = {height: '40px'};
var MAIN_BUTTON_BASE = {style: 'white', type: 'check-out', width: '200px', height: '40px'};
var LANGUAGES = ['en', 'da', 'de', 'fr', 'es', 'it', 'nl', 'sv', 'nb', 'fi', 'pl', 'pt-BR', 'ja', 'ko', 'zh-CN', 'ar'];
var LOG_KINDS = [
    {key: 'available', label: 'Available', emoji: '\uD83D\uDFE2'},
    {key: 'request', label: 'Interact request', emoji: '\uD83D\uDCE8'},
    {key: 'completed', label: 'Interact completed', emoji: '\uD83D\uDCEC'},
    {key: 'authorized', label: 'Authorized', emoji: '\uD83D\uDD10'},
    {key: 'success', label: 'Success', emoji: '\u2705'},
    {key: 'error', label: 'Error', emoji: '\u274C'},
    {key: 'cancel', label: 'Cancel', emoji: '\uD83D\uDEAB'},
    {key: 'page', label: 'Page', emoji: '\uD83D\uDCC4'}
];

var shippingMethods = {
    freeShipping: {
        "label": "Free Standard Shipping",
        "amount": "0.00",
        "detail": "Arrives in 5-7 days",
        "identifier": "standardShipping"
    },
    expressShipping: {
        "label": "Express Shipping",
        "amount": "1.00",
        "detail": "Arrives in 2-3 days",
        "identifier": "expressShipping"
    },
    parcelLocker: {
        "label": "Parcel Locker Pickup",
        "amount": "0.50",
        "detail": "Ready in 3-4 days",
        "identifier": "parcelLocker"
    },
    sameDay: {
        "label": "Same-day Delivery",
        "amount": "4.00",
        "detail": "Arrives today if ordered before 14:00",
        "identifier": "sameDay"
    }
};
var shippingMethodList = [shippingMethods.freeShipping, shippingMethods.expressShipping, shippingMethods.parcelLocker, shippingMethods.sameDay];
var MAX_CONFIRM_DELAY_S = 20;
var COUPON_DISCOUNT = 0.10;
var FRESH_SHIPPING_ID = 'freshShipping';
var selectedShipping = {};
var offeredShipping = {};
var abortTimers = {};
var lastCustomer = null;

function freshShipping(buttonIndex) {
    return {
        "label": "Fresh New Shipping",
        "amount": (buttonIndex === 2 || buttonIndex === 5) ? "0.10" : "0.00",
        "detail": "Arrives in 5-7 minutes",
        "identifier": FRESH_SHIPPING_ID
    };
}
var lineItems = {
    salesTax: {
        "label": "Sales Tax",
        "amount": "0.00"
    },
    shipping: {
        "label": "Shipping",
        "amount": "0.00"
    }
};
config = defaultConfig();

function setSessionMessage(text, level) {
    var box = document.getElementById('session-message');
    box.className = 'alert mb-0 alert-' + level;
    box.textContent = text;
}

// shortcut: one pasted session id for every button, call the shop's server here when it exists
function getSessionId(item, quiet) {
    if (!quiet) {
        appendLog('Page / session_requested for "' + item.title + '"', {button: item.title});
    }
    var id = document.getElementById('session-id').value.trim();
    if (quiet) {
        return SESSION_ID_PATTERN.test(id) ? Promise.resolve(id) : Promise.reject(new Error(id ? 'malformed session id' : 'empty session id'));
    }
    if (!id) {
        setSessionMessage('The Session id field is empty. Create a session with the command below and paste its id above, then click again.', 'danger');
        return Promise.reject(new Error('empty session id'));
    }
    if (!SESSION_ID_PATTERN.test(id)) {
        setSessionMessage('"' + id + '" is not a session id: it must be cs_ followed by 32 hex characters.', 'danger');
        return Promise.reject(new Error('malformed session id'));
    }
    setSessionMessage('Using ' + id + ' for "' + item.title + '" (' + toAmount(item.price) + ' DKK).', 'info');
    return Promise.resolve(id);
}

function confirmDelaySeconds() {
    var seconds = parseFloat(document.getElementById('confirm-delay').value);
    return isNaN(seconds) ? 0 : Math.min(MAX_CONFIRM_DELAY_S, Math.max(0, seconds));
}

function offeredMethods(buttonIndex) {
    return offeredShipping[buttonIndex] || config.shippingMethods || [];
}

function pickedShipping(buttonIndex) {
    return selectedShipping[buttonIndex] || offeredMethods(buttonIndex)[0] || shippingMethods.freeShipping;
}

function cancelAborts(buttonIndex) {
    (abortTimers[buttonIndex] || []).forEach(clearTimeout);
    delete abortTimers[buttonIndex];
}

function endAttempt(buttonIndex) {
    delete selectedShipping[buttonIndex];
    delete offeredShipping[buttonIndex];
    cancelAborts(buttonIndex);
}

function orderRows(buttonIndex) {
    if (buttonIndex !== 7) {
        return [lineItems.salesTax, lineItems.shipping];
    }
    return [lineItems.salesTax, {label: 'Shipping', amount: pickedShipping(buttonIndex).amount}];
}

function addOrderRows(resBuilder, buttonIndex) {
    orderRows(buttonIndex).forEach(function (row) {
        resBuilder.addNewLineItems(row);
    });
}

function answerTotal(resBuilder, amount) {
    if (config.answers.newTotal === 'total') {
        resBuilder.setNewTotal({label: config.shopName, amount: amount, type: 'final'});
    } else {
        resBuilder.setNewTotalAmount(amount);
    }
}

function addConfiguredError(resBuilder, error) {
    resBuilder.addNewError(error.code, error.contactField, error.message);
}

function sendAnswer(resBuilder) {
    var answers = config.answers;
    if (resBuilder.builderType === 'PaymentMethodSelected' && answers.paymentMethodError) {
        addConfiguredError(resBuilder, answers.paymentMethodError);
    }
    answers.extraLineItems.forEach(function (row) {
        resBuilder.addNewLineItems(clone(row));
    });
    [['newMultiTokenContexts', 'setNewMultiTokenContexts'], ['newRecurringPaymentRequest', 'setNewRecurringPaymentRequest'],
        ['newAutomaticReloadPaymentRequest', 'setNewAutomaticReloadPaymentRequest'], ['newDeferredPaymentRequest', 'setNewDeferredPaymentRequest']].forEach(function (pair) {
        if (answers[pair[0]]) {
            resBuilder[pair[1]](toDates(answers[pair[0]]));
        }
    });
    resBuilder.sendResponse();
}

function scheduleAbort(buttonIndex) {
    var seconds = config.answers.abortAfterSeconds;
    if (seconds === null) {
        return;
    }
    (abortTimers[buttonIndex] = abortTimers[buttonIndex] || []).push(setTimeout(function () {
        var button = buttonIndex >= 0 ? applePayButtons[buttonIndex] : mainApplePayButton;
        appendLog('Page / abort() after ' + seconds + ' s', {button: buttonLabel(buttonIndex)});
        if (button) {
            button.abort();
        }
    }, seconds * 1000));
}

function abortAllSheets() {
    applePayButtons.concat([mainApplePayButton]).forEach(function (button) {
        if (button) {
            button.abort();
        }
    });
    appendLog('Page / abort() on every button');
}

function handleCouponCode(resBuilder, code, buttonIndex, item) {
    code = (code || '').trim().toUpperCase();
    var reason;
    var extraLines = [];
    if (code === 'EXPIRED') {
        resBuilder.addNewError(ReepayApplePay.ERROR_CODE.COUPON_CODE_EXPIRED, undefined, 'This coupon has expired');
        reason = 'Coupon EXPIRED answered with coupon_code_expired.';
    } else if (code === '' || code === 'DEMO10') {
        addOrderRows(resBuilder, buttonIndex);
        var discount = code === 'DEMO10' ? COUPON_DISCOUNT : 0;
        if (discount) {
            resBuilder.addNewLineItems({label: 'Discount DEMO10', amount: '-' + toAmount(discount)});
            extraLines.push({ordertext: 'Coupon DEMO10', amount: -toMinor(discount), quantity: 1});
        }
        answerTotal(resBuilder, toAmount(parseFloat(item.price) + parseFloat(pickedShipping(buttonIndex).amount) - discount));
        reason = code ? 'Coupon DEMO10 accepted.' : 'Coupon removed.';
    } else {
        resBuilder.addNewError(ReepayApplePay.ERROR_CODE.COUPON_CODE_INVALID, undefined, 'Unknown coupon "' + code + '". Try DEMO10.');
        reason = 'Coupon "' + code + '" answered with coupon_code_invalid.';
    }
    return {reason: reason + ' The shop\'s server would send this order. The session\'s total wins until the server really changes it, so the sheet total stays the session\'s. Nothing is sent from this page.', extraLines: extraLines};
}

function toMinor(amount) {
    return Math.round(parseFloat(amount) * 100);
}

function itemFor(buttonIndex) {
    return buttonIndex >= 0 ? storeItems[buttonIndex] : {title: 'Basket', price: basketTotal()};
}

function findShippingMethod(identifier, buttonIndex) {
    if (identifier === FRESH_SHIPPING_ID) {
        return freshShipping(buttonIndex);
    }
    var offered = offeredMethods(buttonIndex);
    for (var i = 0; i < offered.length; i++) {
        if (offered[i].identifier === identifier) {
            return offered[i];
        }
    }
    return shippingMethods.freeShipping;
}

function currentSessionId() {
    var id = document.getElementById('session-id').value.trim();
    return SESSION_ID_PATTERN.test(id) ? id : 'cs_...';
}

function shellQuote(text) {
    return "'" + text.replace(/'/g, "'\\''") + "'";
}

function showSessionUpdate(item, method, reason, extraLines) {
    var lines = [{ordertext: item.title, amount: toMinor(item.price), quantity: 1}];
    (extraLines || []).forEach(function (line) {
        lines.push(line);
    });
    lines.push({ordertext: method.label, amount: toMinor(method.amount), quantity: 1});
    var body = {order_lines: lines};
    document.getElementById('session-update-preview').textContent =
        reason + '\n\n' +
        'curl -s -X PUT https://checkout-api.reepay.com/v1/session/charge/' + currentSessionId() + ' \\\n' +
        '  -u "$REEPAY_KEY:" -H \'Content-Type: application/json\' \\\n' +
        '  -d ' + shellQuote(JSON.stringify(body));
}

function toCustomerUpdate(billing, shipping) {
    var b = toReepayAddress(billing) || {};
    var s = toReepayAddress(shipping) || {};
    return {
        first_name: b.first_name,
        last_name: b.last_name,
        email: s.email,
        phone: s.phone,
        address: b.address,
        address2: b.address2,
        city: b.city,
        postal_code: b.postal_code,
        country: b.country,
        shipping_first_name: s.first_name,
        shipping_last_name: s.last_name,
        shipping_address: s.address,
        shipping_address2: s.address2,
        shipping_city: s.city,
        shipping_state_or_province: s.state_or_province,
        shipping_postal_code: s.postal_code,
        shipping_country: s.country,
        shipping_email: s.email,
        shipping_phone: s.phone
    };
}

function showAfterPayment(handle) {
    var customer = lastCustomer || {};
    document.getElementById('after-payment').textContent =
        '# 1. Confirm the charge and read its customer handle\n' +
        'curl -s -u "$REEPAY_KEY:" https://api.reepay.com/v1/charge/' + encodeURIComponent(handle) + '\n\n' +
        '# 2. Save the buyer on that customer (handle from step 1, field "customer")\n' +
        'curl -s -X PUT https://api.reepay.com/v1/customer/$CUSTOMER_HANDLE \\\n' +
        '  -u "$REEPAY_KEY:" -H \'Content-Type: application/json\' \\\n' +
        '  -d ' + shellQuote(JSON.stringify(customer));
}

var successTrigger = null;

function sheetTotalText(buttonIndex) {
    var button = buttonIndex >= 0 ? applePayButtons[buttonIndex] : mainApplePayButton;
    var total = button && typeof button.getCurrentTotal === 'function' ? button.getCurrentTotal() : null;
    return total && total.amount ? total.amount + ' DKK' : '';
}

function showSuccessPopup(data, buttonIndex) {
    var modal = window.jQuery('#success-modal');
    document.getElementById('success-product').textContent = buttonIndex >= 0 && storeItems[buttonIndex] ? storeItems[buttonIndex].title : 'Basket';
    document.getElementById('success-handle').textContent = data.handle;
    document.getElementById('success-state').textContent = data.state;
    var totalText = sheetTotalText(buttonIndex);
    document.getElementById('success-total').textContent = totalText;
    document.getElementById('success-total').hidden = !totalText;
    document.getElementById('success-total-label').hidden = !totalText;
    if (!modal.hasClass('show')) {
        successTrigger = document.activeElement;
    }
    modal.modal('show');
}

function toAmount(price) {
    return parseFloat(price).toFixed(2);
}

function buttonIndexOf(eventId) {
    var match = /(\d+)$/.exec(eventId || '');
    return match ? parseInt(match[1], 10) : -1;
}

function safeStringify(value) {
    try {
        return JSON.stringify(value, function (key, val) {
            if (typeof val === 'function') {
                return undefined;
            }
            if (key === 'responseBuilder' && val) {
                return {builderType: val.builderType};
            }
            if (val instanceof Error) {
                return {name: val.name, message: val.message};
            }
            return val;
        });
    } catch (e) {
        return '[unserializable: ' + e.message + ']';
    }
}

function pad(number, width) {
    var text = '' + number;
    while (text.length < width) {
        text = '0' + text;
    }
    return text;
}

function logKind(key) {
    for (var i = 0; i < LOG_KINDS.length; i++) {
        if (LOG_KINDS[i].key === key) {
            return LOG_KINDS[i];
        }
    }
    return LOG_KINDS[LOG_KINDS.length - 1];
}

function eventKind(event) {
    switch (event.type) {
        case 'Available':
            return 'available';
        case 'Interact':
            if (event.message === 'interaction_request') {
                return 'request';
            }
            return event.message === 'interaction_completed' ? 'completed' : 'error';
        case 'Authorized':
            return 'authorized';
        case 'Success':
            return 'success';
        case 'Error':
            return 'error';
        case 'Cancel':
            return 'cancel';
        default:
            return 'page';
    }
}

function buttonLabel(buttonIndex) {
    return buttonIndex >= 0 ? (buttonIndex + 1) + '. ' + storeItems[buttonIndex].title : 'Basket';
}

function logElement(tag, className, text) {
    var element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function renderLogRow(kind, time, delta, button, summary, dataText) {
    var info = logKind(kind);
    var row = document.createElement('div');
    row.className = 'log-row log-' + info.key;
    row.setAttribute('data-kind', info.key);
    row.hidden = !!hiddenKinds[info.key];
    var head = document.createElement('div');
    head.className = 'log-head';
    head.appendChild(logElement('span', 'log-emoji', info.emoji));
    head.appendChild(logElement('span', 'log-kind', info.label));
    head.appendChild(logElement('span', 'log-time', time + ' ' + delta));
    if (button) {
        head.appendChild(logElement('span', 'log-button', button));
    }
    row.appendChild(head);
    if (summary) {
        row.appendChild(logElement('div', 'log-summary', summary));
    }
    if (dataText) {
        var details = document.createElement('details');
        details.appendChild(logElement('summary', '', 'data (' + dataText.length + ' characters)'));
        details.appendChild(logElement('pre', 'log-data', dataText));
        row.appendChild(details);
    }
    return row;
}

function prettyJson(value) {
    var text = safeStringify(value);
    if (text === undefined) {
        return '';
    }
    try {
        return JSON.stringify(JSON.parse(text), null, 2);
    } catch (e) {
        return text;
    }
}

function appendLog(text, meta) {
    meta = meta || {};
    var now = new Date();
    var delta = lastEventTime === null ? '-' : '+' + (now.getTime() - lastEventTime) + ' ms';
    lastEventTime = now.getTime();
    var time = pad(now.getHours(), 2) + ':' + pad(now.getMinutes(), 2) + ':' + pad(now.getSeconds(), 2) + '.' + pad(now.getMilliseconds(), 3);
    logLines.push(time + ' (' + delta + ') ' + text);
    var log = document.getElementById('event-log');
    var empty = log.querySelector('.log-empty');
    if (empty) {
        log.removeChild(empty);
    }
    var summary = meta.summary !== undefined ? meta.summary : text.replace(/^Page \/ /, '');
    log.appendChild(renderLogRow(meta.kind || 'page', time, delta, meta.button, summary, meta.dataText));
    log.scrollTop = log.scrollHeight;
}

function logEvent(event) {
    var data = event.data !== undefined ? event.data : event.error;
    var line = event.type + ' / ' + (event.message || '-') + ' [' + event.id + '] ' + (safeStringify(data) || '');
    var shown = data;
    if (data !== event.error && event.error) {
        line += ' error=' + safeStringify(event.error);
        shown = {data: data, error: event.error};
    }
    appendLog(line, {
        kind: eventKind(event),
        button: buttonLabel(buttonIndexOf(event.id)),
        summary: event.message || event.type,
        dataText: shown === undefined ? '' : prettyJson(shown)
    });
}

function clearLog() {
    logLines = [];
    lastEventTime = null;
    var log = document.getElementById('event-log');
    log.innerHTML = '<p class="log-empty">No events yet.</p>';
    document.getElementById('copy-status').textContent = '';
}

function createLogFilter() {
    var filter = document.getElementById('log-filter');
    LOG_KINDS.forEach(function (info) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'btn btn-sm log-chip log-' + info.key;
        chip.setAttribute('aria-pressed', 'true');
        chip.textContent = info.emoji + ' ' + info.label;
        chip.addEventListener('click', function () {
            hiddenKinds[info.key] = !hiddenKinds[info.key];
            chip.setAttribute('aria-pressed', hiddenKinds[info.key] ? 'false' : 'true');
            var rows = document.querySelectorAll('#event-log .log-row');
            for (var i = 0; i < rows.length; i++) {
                if (rows[i].getAttribute('data-kind') === info.key) {
                    rows[i].hidden = !!hiddenKinds[info.key];
                }
            }
        });
        filter.appendChild(chip);
    });
}

function copyText(text, status) {
    function fallback() {
        var area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        var copied = document.execCommand('copy');
        document.body.removeChild(area);
        status.textContent = copied ? 'Copied.' : 'Copy failed: select the text by hand.';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
            status.textContent = 'Copied.';
        }, fallback);
    } else {
        fallback();
    }
}

function setPanel(name, open) {
    var panel = document.getElementById(name === 'debug' ? 'debug-sidebar' : 'log-panel');
    panel.hidden = !open;
    document.body.classList.toggle(name + '-open', open);
    document.getElementById(name + '-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
}

function panelOpen(name) {
    return document.body.classList.contains(name + '-open');
}

function createPanels() {
    var wide = window.matchMedia('(min-width: 992px)').matches;
    setPanel('debug', wide);
    setPanel('log', wide);
    ['debug', 'log'].forEach(function (name) {
        document.getElementById(name + '-toggle').addEventListener('click', function () {
            setPanel(name, !panelOpen(name));
        });
        document.getElementById(name + '-close').addEventListener('click', function () {
            setPanel(name, false);
        });
    });
    document.getElementById('debug-backdrop').addEventListener('click', function () {
        setPanel('debug', false);
    });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !document.body.classList.contains('modal-open') && panelOpen('debug') && !window.matchMedia('(min-width: 992px)').matches) {
            setPanel('debug', false);
        }
    });
    document.getElementById('abort-all').addEventListener('click', abortAllSheets);
}

function copyLog() {
    copyText(logLines.join('\n'), document.getElementById('copy-status'));
}

// The merchant decides: send customer_handle for a customer they already have, or this object to create a new one.
function toReepayCustomer(billing, shipping) {
    billing = billing || {};
    shipping = shipping || {};
    return {
        generate_handle: true,
        first_name: billing.givenName,
        last_name: billing.familyName,
        email: shipping.emailAddress,
        phone: shipping.phoneNumber
    };
}

function toReepayAddress(contact) {
    if (!contact) {
        return undefined;
    }
    var lines = contact.addressLines || [];
    return {
        first_name: contact.givenName,
        last_name: contact.familyName,
        address: lines[0],
        address2: lines[1],
        city: contact.locality,
        postal_code: contact.postalCode,
        state_or_province: contact.administrativeArea,
        country: contact.countryCode && contact.countryCode.toUpperCase(),
        email: contact.emailAddress,
        phone: contact.phoneNumber
    };
}

function handleAuthorized(data, buttonIndex) {
    scheduleAbort(buttonIndex);
    lastCustomer = toCustomerUpdate(data.billingContact, data.shippingContact);
    document.getElementById('charge-preview').textContent = JSON.stringify({
        customer: toReepayCustomer(data.billingContact, data.shippingContact),
        shipping_address: toReepayAddress(data.shippingContact),
        billing_address: toReepayAddress(data.billingContact)
    }, null, 2);

    if (buttonIndex >= 0 && buttonIndex < 3) {
        var delay = confirmDelaySeconds();
        appendLog('Page / confirm in ' + delay + ' s', {button: buttonLabel(buttonIndex)});
        if (delay > 0) {
            setTimeout(data.confirm, delay * 1000);
        } else {
            data.confirm();
        }
    } else if (config.answers.rejectErrors.length) {
        data.reject(clone(config.answers.rejectErrors));
    } else {
        data.reject();
    }
}

function handleInteractionEvents(data, buttonIndex) {
    scheduleAbort(buttonIndex);
    var resBuilder = data.responseBuilder;
    var item = itemFor(buttonIndex);
    if (resBuilder.builderType === 'ShippingMethodSelected') {
        var picked = findShippingMethod(data.interactionData.identifier, buttonIndex);
        selectedShipping[buttonIndex] = picked;
        showSessionUpdate(item, picked, 'Shipping method picked: ' + picked.label + '. The shop\'s server would send this before the page answers (reepay-checkout PR 928, not merged). Nothing is sent from this page.');
    }
    if (resBuilder.builderType === 'CouponCodeChanged') {
        var coupon = handleCouponCode(resBuilder, data.interactionData, buttonIndex, item);
        showSessionUpdate(item, pickedShipping(buttonIndex), coupon.reason, coupon.extraLines);
        sendAnswer(resBuilder);
        return;
    }
    if (resBuilder.builderType === 'ShippingContactSelected') {
        var price = buttonIndex >= 0 ? parseFloat(item.price) : 0;
        var extraLines = [];
        switch (buttonIndex) {
            case 1:
            case 4:
                resBuilder.addNewLineItems({label: 'New LineItem!', amount: '1.00'});
                answerTotal(resBuilder, toAmount(price + 1));
                resBuilder.addNewShippingMethod(freshShipping(buttonIndex));
                extraLines.push({ordertext: 'New LineItem!', amount: 100, quantity: 1});
                selectedShipping[buttonIndex] = freshShipping(buttonIndex);
                offeredShipping[buttonIndex] = [freshShipping(buttonIndex)];
                break;
            case 2:
            case 5:
                resBuilder.addNewShippingMethod(freshShipping(buttonIndex));
                answerTotal(resBuilder, toAmount(price + 0.1));
                selectedShipping[buttonIndex] = freshShipping(buttonIndex);
                offeredShipping[buttonIndex] = [freshShipping(buttonIndex)];
                break;
            case 3:
                shippingMethodList.forEach(function (method) {
                    resBuilder.addNewShippingMethod(method);
                });
                selectedShipping[buttonIndex] = shippingMethodList[0];
                offeredShipping[buttonIndex] = shippingMethodList;
                break;
            case 6:
                resBuilder.addNewShippingMethod(shippingMethodList[0]);
                selectedShipping[buttonIndex] = shippingMethodList[0];
                offeredShipping[buttonIndex] = [shippingMethodList[0]];
                break;
        }

        if (showError && config.answers.shippingContactError) {
            addConfiguredError(resBuilder, config.answers.shippingContactError);
        }
        showError = !showError;
        showSessionUpdate(item, pickedShipping(buttonIndex), 'Address changed. The method that stays selected (the first of the new list if the answer carries one) is priced. Nothing is sent from this page.', extraLines);
    }

    if (buttonIndex === 7) {
        addOrderRows(resBuilder, buttonIndex);
    }
    sendAnswer(resBuilder);
}

function onEvent(event) {
    try {
        logEvent(event);
        var buttonIndex = buttonIndexOf(event.id);
        var eventType = ReepayApplePay.EVENT_TYPE;
        switch (event.type) {
            case eventType.Interact:
                if (event.message === ReepayApplePay.EVENT_CODE.interaction_request) {
                    handleInteractionEvents(event.data, buttonIndex);
                }
                break;
            case eventType.Authorized:
                handleAuthorized(event.data, buttonIndex);
                break;
            case eventType.Success:
                if (event.data && event.data.handle) {
                    showAfterPayment(event.data.handle);
                    showSuccessPopup(event.data, buttonIndex);
                }
                endAttempt(buttonIndex);
                break;
            case eventType.Cancel:
                showError = false;
                endAttempt(buttonIndex);
                break;
            case eventType.Error:
                cancelAborts(buttonIndex);
                break;
            default:
                break;
        }
    } catch (e) {
        console.error(e);
    }
}

function newBuilder(item, base, session) {
    var builder = new ReepayApplePay.ApplePayBuilder(constructorOptions(config, item, session));
    return applyPlan(builder, planCalls(config, base));
}

function makeButton(item, base, containerId, done) {
    function create(session) {
        try {
            done(newBuilder(item, base, session).createApplePayButton(containerId));
        } catch (e) {
            console.error(e);
            reportBuildProblem(item.title + ': ' + e.message + ' The button made before stays as it was.');
        }
    }
    if (config.session === 'id') {
        getSessionId(item, true).then(create, function (e) {
            reportBuildProblem('Session form "id": no buttons yet (' + e.message + '). Paste a valid session id.');
        });
    } else {
        create(function () {
            return getSessionId(item);
        });
    }
}

function rebuildButtons() {
    if (!applePayReady) {
        return;
    }
    buildProblems = [];
    showBuildProblems(buildProblems);
    storeItems.forEach(function (item, index) {
        makeButton(item, STORE_BUTTON_BASE, 'apple-pay-button-container-' + index, function (button) {
            endAttempt(index);
            applePayButtons[index] = button;
        });
    });
    createMainButton();
}

function basketTotal() {
    return basket.reduce(function (sum, item) {
        return sum + parseFloat(item.price);
    }, 0);
}

function createMainButton() {
    makeButton({title: 'Basket', price: basketTotal()}, MAIN_BUTTON_BASE, 'main-apple-pay-checkout', function (button) {
        endAttempt(-1);
        mainApplePayButton = button;
    });
}

function initApplePay() {
    try {
        ReepayApplePay.eventObserver.subscribe(onEvent);
        createStoreItems();
    } catch (e) {
        console.error(e);
        document.getElementById('storeItemsContainer').innerHTML = '';
        createStoreItemsWithoutApplePay();
    }
}

function createStoreItems() {
    for (var i = 0; i < storeItems.length; i++) {
        createStoreItem(storeItems[i], i);
    }
    applePayReady = true;
    rebuildButtons();
}

function createStoreItemsWithoutApplePay() {
    for (var i = 0; i < storeItems.length; i++) {
        createStoreItem(storeItems[i], i);
    }
}

function methodText(method) {
    return method.label + ' ' + method.amount;
}

function sdkSettings(index, item) {
    var price = parseFloat(item.price);
    var address = {};
    switch (index) {
        case 1:
        case 4:
            address.addNewLineItems = ['New LineItem! 1.00'];
            address.setNewTotalAmount = toAmount(price + 1);
            address.addNewShippingMethod = [methodText(freshShipping(index))];
            break;
        case 2:
        case 5:
            address.addNewShippingMethod = [methodText(freshShipping(index))];
            address.setNewTotalAmount = toAmount(price + 0.1);
            break;
        case 3:
            address.addNewShippingMethod = shippingMethodList.map(methodText);
            break;
        case 6:
            address.addNewShippingMethod = [methodText(shippingMethodList[0])];
            break;
    }
    address.addNewError = 'shippingContactInvalid, postalCode (every 2nd answer)';
    var settings = {builder: {'display.amount': toAmount(item.price)}, addressAnswer: address};
    if (index === 7) {
        settings.everyAnswer = {addNewLineItems: ['Sales Tax 0.00', 'Shipping (picked method amount)']};
    }
    settings.approval = index < 3 ? 'confirm() after the pause' : 'reject()';
    return settings;
}

function createStoreItem(storeItemData, index) {
    var storeItem = document.createElement('div');
    storeItem.classList.add('store-item');

    var itemPicture = document.createElement('img');
    itemPicture.src = storeItemData.imageURL;
    storeItem.appendChild(itemPicture);

    var itemContent = document.createElement('div');
    itemContent.classList.add('content-container');

    var itemTitle = document.createElement('h3');
    itemTitle.innerText = (index + 1) + '. ' + storeItemData.title;
    var confirms = index < 3;
    storeItem.classList.add(confirms ? 'confirms' : 'rejects');
    var itemOutcome = document.createElement('p');
    itemOutcome.className = 'outcome ' + (confirms ? 'outcome-confirm' : 'outcome-reject');
    itemOutcome.textContent = confirms ? '\u2714 Confirms: a real charge' : '\u2716 Rejects: nothing is charged';
    var itemTests = document.createElement('p');
    itemTests.className = 'test-line';
    itemTests.textContent = storeItemData.tests;
    var itemJsonLabel = document.createElement('p');
    itemJsonLabel.className = 'sdk-json-label';
    itemJsonLabel.textContent = 'Differs from the configuration (everything else comes from it):';
    var itemJson = document.createElement('pre');
    itemJson.className = 'sdk-json';
    itemJson.textContent = JSON.stringify(sdkSettings(index, storeItemData), null, 1);
    var itemPrice = document.createElement('p');
    itemPrice.innerText = storeItemData.price + ' DKK';

    itemContent.appendChild(itemTitle);
    itemContent.appendChild(itemOutcome);
    itemContent.appendChild(itemTests);
    itemContent.appendChild(itemJsonLabel);
    itemContent.appendChild(itemJson);
    itemContent.appendChild(itemPrice);
    storeItem.appendChild(itemContent);

    var actionsContainer = document.createElement('div');
    actionsContainer.classList.add('actions-container');
    var addToBasketButton = document.createElement('button');
    addToBasketButton.classList.add('add-to-basket-button');
    addToBasketButton.classList.add('btn');
    addToBasketButton.classList.add('btn-info');
    addToBasketButton.innerHTML = 'Add to basket';

    addToBasketButton.addEventListener('click', function (evt) {
        basket.push(storeItems[index]);
        document.getElementById('item-counter').innerHTML = 'Items: ' + basket.length;
        if (applePayReady) {
            createMainButton();
        }
    });

    actionsContainer.appendChild(addToBasketButton);

    var applePayButton = document.createElement('div');
    applePayButton.id = 'apple-pay-button-container-' + index;

    actionsContainer.appendChild(applePayButton);

    itemContent.appendChild(actionsContainer);
    storeItem.appendChild(itemContent);
    storeItemsContainer.appendChild(storeItem);
}

window.onload = function () {
    initApplePay();
    createConfigPanel();
};

window.jQuery('#success-modal').on('shown.bs.modal', function () {
    document.getElementById('success-close').focus();
}).on('hidden.bs.modal', function () {
    if (successTrigger && document.body.contains(successTrigger)) {
        successTrigger.focus();
    }
    successTrigger = null;
});

createLogFilter();
createPanels();
document.getElementById('copy-log').addEventListener('click', copyLog);
document.getElementById('clear-log').addEventListener('click', clearLog);
document.getElementById('session-id').addEventListener('input', function () {
    var id = this.value.trim();
    if (config.session === 'id') {
        renderConfigViews('session');
        scheduleRebuild();
    }
    if (!id) {
        setSessionMessage('No session id yet. Create one with the command below and paste it here.', 'warning');
    } else if (SESSION_ID_PATTERN.test(id)) {
        setSessionMessage('Session id accepted. Click an Apple Pay button.', 'success');
    } else {
        setSessionMessage('Not a session id yet: it must be cs_ followed by 32 hex characters.', 'warning');
    }
});
