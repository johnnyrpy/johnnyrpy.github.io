var builder;
var applePayButtonRef;
var pubKey = 'pub_380b88c400afe6b030f366b5acab75f4';
var buttonStyles = {
    style: 'black',
    type: 'plain',
    language: 'en',
    height: '30px',
    width: '150px'
};

var entryColours = {backgroundColor: '#f1f1f1', color: '#6c757d'};
var exitColours = {backgroundColor: '#ffffff', color: '#6c757d'};

function updateButtonStyle(targetStyle, newStyleValue) {
    buttonStyles[targetStyle] = newStyleValue;
    if (targetStyle === 'style') {
        if (newStyleValue === 'white') {
            entryColours = {backgroundColor: '#165164', color: '#f1f1f1'};
            document.getElementsByClassName('full-width-container')[0].style.backgroundColor = 'rgb(22, 81, 100)';
        } else {
            entryColours = {backgroundColor: '#f1f1f1', color: '#6c757d'};
            document.getElementsByClassName('full-width-container')[0].style.backgroundColor = 'rgb(241, 241, 241)';
        }
    }
    setupApplePayButton();
    applePayButtonRef = builder.createApplePayButton('apple-pay-button-container');
    document.getElementById('button-styles-code').innerHTML = JSON.stringify(buttonStyles, null, 2);
}

function updateRangeDisplay(targetDisplay, newValue) {
    document.getElementById(targetDisplay).innerHTML = newValue;
    if (targetDisplay === 'heightRangeDisplay') {
        buttonStyles['height'] = newValue + 'px';
    } else {
        buttonStyles['width'] = newValue + 'px';
    }
    setupApplePayButton();
    applePayButtonRef = builder.createApplePayButton('apple-pay-button-container');
}

function initApplePay() {
    try {
        ReepayApplePay.eventObserver.subscribe(function (event) {
            if (event.type === 'Token') {
                applePayButtonRef.completePayment(false);
            }
        });

        builder = new ReepayApplePay.ApplePayBuilder(pubKey, 'Reepay Sandbox Shop');
        builder.setTransactionAmount(1);
        setupApplePayButton();
        applePayButtonRef = builder.createApplePayButton('apple-pay-button-container');
    } catch (e) {
        console.warn(e);
    }

}

function setupApplePayButton() {
    builder.setButtonHeight(buttonStyles.height)
        .setButtonWidth(buttonStyles.width)
        .setButtonStyle(buttonStyles.style)
        .setButtonType(buttonStyles.type)
        .setButtonLanguage(buttonStyles.language);
}

window.onload = function (ev) {
    document.getElementById('button-styles-code').innerText = JSON.stringify(buttonStyles, null, 2);
    initApplePay();
};
