var storeItems = [
    {
        imageURL: 'https://images.unsplash.com/photo-1425082661705-1834bfd09dca?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=3455&q=80',
        title: 'Small ball of happiness',
        description: 'Quite fluffy. Fragile, handle with care.',
        price: '0.5'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1533152162573-93ad94eb20f6?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=3456&q=80',
        title: 'Bigger ball of happiness',
        description: 'Extra fluff included!',
        price: '1'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=3450&q=80',
        title: 'Judgmental cat',
        description: '5 years experience judging people.',
        price: '12'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1548546738-8509cb246ed3?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1534&q=80',
        title: 'Some Title',
        description: 'Some description, lorem ipsum and so on.',
        price: '2'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1552633832-4f5a1b110980?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1534&q=80',
        title: 'Some Title',
        description: 'Some description, lorem ipsum and so on.',
        price: '10'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1452570053594-1b985d6ea890?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1534&q=80',
        title: 'Some Title',
        description: 'Some description, lorem ipsum and so on.',
        price: '1.5'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1483046143115-b056e5287e87?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=3453&q=80',
        title: 'Some Title',
        description: 'Some description, lorem ipsum and so on.',
        price: '12'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1539&q=80',
        title: 'Some Title',
        description: 'Some description, lorem ipsum and so on.',
        price: '2.5'
    },
    {
        imageURL: 'https://images.unsplash.com/photo-1505628346881-b72b27e84530?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=5134&q=80',
        title: 'Some Title',
        description: 'Some description, lorem ipsum and so on.',
        price: '3'
    }
];
var storeItemsContainer = document.getElementById('storeItemsContainer');
var pubKey = 'pub_380b88c400afe6b030f366b5acab75f4';
var completePaymentSuccessfully = false;
var basket = [];
var applePayButtons = [];
var mainApplePayButton;
var builder;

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
    }
};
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
var showError = false;
function initApplePay() {
    try {
        ReepayApplePay.eventObserver.subscribe(function (event) {
            console.log(event);

            var buttonIndex = parseInt(event.id.substr(event.id.length - 1));
            var eventType = ReepayApplePay.EVENT_TYPE;
            switch (event.type) {
                case eventType.Interact:
                    if (event.message === ReepayApplePay.EVENT_CODE.interaction_request) {
                        handleInteractionEvents(event.data, buttonIndex);
                    }
                    break;
                case eventType.Token:
                    var completeSuccessfully = false;
                    if (buttonIndex < 3) {
                        completeSuccessfully = true;
                    }

                    // A real shop POSTs this to its backend, which creates the charge with its private key.
                    document.getElementById('charge-preview').textContent = JSON.stringify({
                        source: event.data.token,
                        customer: toReepayCustomer(event.data.billingContact, event.data.shippingContact),
                        shipping_address: toReepayAddress(event.data.shippingContact),
                        billing_address: toReepayAddress(event.data.billingContact)
                    }, null, 2);

                    applePayButtons.filter(function (button) {
                        return button._buttonId === event.id;
                    })[0].completePayment(completeSuccessfully);
                    break;
                case eventType.Cancel:
                    showError = false;
                    break;
                default:
                    break;
            }
        });
        builder = new ReepayApplePay.ApplePayBuilder(pubKey, 'Reepay Sandbox Shop');
        createStoreItems();
    } catch (e) {
        console.error(e);
        createStoreItemsWithoutApplePay();
    }
}

function handleInteractionEvents(data, buttonIndex) {
    var resBuilder = data.responseBuilder;
    if (data.responseBuilder.builderType === 'ShippingContactSelected') {
        switch (buttonIndex) {
            case 0:
            case 3:
                break;
            case 1:
            case 4:
                resBuilder.addNewLineItems({label: 'New LineItem!', amount: '1'});
                resBuilder.setNewTotalAmount('' + (parseFloat(storeItems[buttonIndex].price) + 1));
                resBuilder.addNewShippingMethod({
                    "label": "Fresh New Shipping",
                    "amount": "0.00",
                    "detail": "Arrives in 5-7 minutes",
                    "identifier": "freshShipping"
                });
                break;
            case 2:
            case 5:
                resBuilder.addNewShippingMethod({
                    "label": "Fresh New Shipping",
                    "amount": "0.10",
                    "detail": "Arrives in 5-7 minutes",
                    "identifier": "freshShipping"
                });
                resBuilder.setNewTotalAmount('' + (parseFloat(storeItems[buttonIndex].price) + 0.1));
                break;
        }

        if (showError) {
            resBuilder.addNewError("shippingContactInvalid", "postalCode", "Invalid postal code" );
        }
        showError = !showError;
    }

    resBuilder.sendResponse();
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

function createStoreItems() {
    builder.setButtonHeight('40px');
    setupExtraData(builder);
    for(var i = 0; i < storeItems.length; i++) {
        createStoreItem(storeItems[i], i);
        var session = builder.setTransactionAmount(storeItems[i].price).createApplePayButton('apple-pay-button-container-' + i);
        applePayButtons.push(session);
    }
    builder.setButtonStyle('white').setButtonType('check-out').setButtonWidth('200px').setTransactionAmount('0');
    mainApplePayButton = builder.createApplePayButton('main-apple-pay-checkout');
}

function createStoreItemsWithoutApplePay() {
    for(var i = 0; i < storeItems.length; i++) {
        createStoreItem(storeItems[i], i);
    }
}

function setupExtraData(builder) {
    var contactField = ReepayApplePay.CONTACT_FIELD;
    var shippingType = ReepayApplePay.SHIPPING_TYPE;
    builder.addShippingMethod(shippingMethods.freeShipping)
        .addShippingMethod(shippingMethods.expressShipping)
        .setShippingType(shippingType.SHIPPING)
        .addRequiredBillingContactField(contactField.POSTAL_ADDRESS)
        .addRequiredBillingContactField(contactField.NAME)
        .addRequiredBillingContactField(contactField.PHONETIC_NAME)
        .addRequiredShippingContactField(contactField.POSTAL_ADDRESS)
        .addRequiredShippingContactField(contactField.NAME)
        .addRequiredShippingContactField(contactField.PHONE)
        .addRequiredShippingContactField(contactField.EMAIL)
        .addLineItem(lineItems.salesTax)
        .addLineItem(lineItems.shipping)
        .listenForPaymentMethodChanges(true)
        .listenForShippingMethodChanges(true)
        .listenForShippingContactChanges(true);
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
    itemTitle.innerText = storeItemData.title;
    var itemDescription = document.createElement('p');
    itemDescription.innerText = storeItemData.description;
    var itemPrice = document.createElement('p');
    itemPrice.innerText = storeItemData.price + ' DKK - ';

    var itemTransactionState = document.createElement('span');
    if (index < 3) {
        itemTransactionState.innerText += 'Payment will succeed';
        itemTransactionState.style.color = '#048951';
    } else {
        itemTransactionState.innerText += 'Payment will fail';
        itemTransactionState.style.color = '#ff0000';
    }
    itemTransactionState.style.fontWeight = '500';
    itemPrice.appendChild(itemTransactionState);

    itemContent.appendChild(itemTitle);
    itemContent.appendChild(itemDescription);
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
        var newTotalAmount = 0;
        basket.forEach(function (item) {
            newTotalAmount = newTotalAmount + parseFloat(item.price);
        });
        if (mainApplePayButton) {
            mainApplePayButton.updateTotalAmount("" + newTotalAmount)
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
};
