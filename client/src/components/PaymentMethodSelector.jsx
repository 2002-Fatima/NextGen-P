import React, { useState, useEffect } from 'react';
import { FaCreditCard, FaPaypal, FaApple, FaGoogle, FaMoneyBillWave, FaLock, FaShieldAlt, FaCheck } from 'react-icons/fa';

const PAYMENT_METHODS = {
  stripe: {
    id: 'stripe',
    name: 'Credit/Debit Card',
    description: 'Pay securely with your card',
    icon: FaCreditCard,
    color: 'bg-blue-600',
    hoverColor: 'hover:bg-blue-700',
    borderColor: 'border-blue-200',
    textColor: 'text-blue-600',
    supported: true,
    features: ['Secure encryption', 'Wide acceptance', 'Instant processing'],
  },
  paypal: {
    id: 'paypal',
    name: 'PayPal',
    description: 'Pay with your PayPal account',
    icon: FaPaypal,
    color: 'bg-blue-500',
    hoverColor: 'hover:bg-blue-600',
    borderColor: 'border-blue-200',
    textColor: 'text-blue-500',
    supported: true,
    features: ['Buyer protection', 'No card required', 'Fast checkout'],
  },
  apple_pay: {
    id: 'apple_pay',
    name: 'Apple Pay',
    description: 'Pay with Apple Pay',
    icon: FaApple,
    color: 'bg-black',
    hoverColor: 'hover:bg-gray-800',
    borderColor: 'border-gray-200',
    textColor: 'text-black',
    supported: false, // Will be detected dynamically
    features: ['Touch ID/Face ID', 'Secure', 'Fast'],
  },
  google_pay: {
    id: 'google_pay',
    name: 'Google Pay',
    description: 'Pay with Google Pay',
    icon: FaGoogle,
    color: 'bg-green-600',
    hoverColor: 'hover:bg-green-700',
    borderColor: 'border-green-200',
    textColor: 'text-green-600',
    supported: false, // Will be detected dynamically
    features: ['Fingerprint/PIN', 'Secure', 'Fast'],
  },
  cod: {
    id: 'cod',
    name: 'Cash on Delivery',
    description: 'Pay when you receive your order',
    icon: FaMoneyBillWave,
    color: 'bg-green-600',
    hoverColor: 'hover:bg-green-700',
    borderColor: 'border-green-200',
    textColor: 'text-green-600',
    supported: true,
    features: ['No upfront payment', 'Pay on delivery', 'Available in select regions'],
  },
};

const PaymentMethodSelector = ({ 
  selectedMethod, 
  onMethodChange, 
  className = '',
  showIcons = true,
  disabled = false,
  showFeatures = false,
  compact = false
}) => {
  const [supportedMethods, setSupportedMethods] = useState(PAYMENT_METHODS);
  const [isDetecting, setIsDetecting] = useState(true);

  useEffect(() => {
    const detectPaymentMethods = async () => {
      const updatedMethods = { ...PAYMENT_METHODS };
      
      // Detect Apple Pay
      try {
        if (window.ApplePaySession && ApplePaySession.canMakePayments()) {
          updatedMethods.apple_pay.supported = true;
        }
      } catch (error) {
        console.log('Apple Pay not supported');
      }

      // Detect Google Pay
      try {
        if (window.google && window.google.payments) {
          const client = new google.payments.api.PaymentsClient({
            environment: process.env.NODE_ENV === 'production' ? 'PRODUCTION' : 'TEST'
          });
          
          const isReadyToPayRequest = {
            apiVersion: 2,
            apiVersionMinor: 0,
            allowedPaymentMethods: [{
              type: 'CARD',
              parameters: {
                allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
                allowedCardNetworks: ['MASTERCARD', 'VISA'],
              },
              tokenizationSpecification: {
                type: 'PAYMENT_GATEWAY',
                parameters: {
                  gateway: 'example',
                  gatewayMerchantId: 'exampleGatewayMerchantId',
                },
              },
            }],
            merchantInfo: {
              merchantId: '12345678901234567890',
              merchantName: 'AISmartMall',
            },
            transactionInfo: {
              totalPriceStatus: 'FINAL',
              totalPriceLabel: 'Total',
              totalPrice: '0.00',
              currencyCode: 'USD',
              countryCode: 'US',
            },
          };

          const response = await client.isReadyToPay(isReadyToPayRequest);
          if (response.result) {
            updatedMethods.google_pay.supported = true;
          }
        }
      } catch (error) {
        console.log('Google Pay not supported');
      }

      setSupportedMethods(updatedMethods);
      setIsDetecting(false);
    };

    detectPaymentMethods();
  }, []);

  const handleMethodSelect = (methodId) => {
    if (!disabled && supportedMethods[methodId]?.supported) {
      onMethodChange(methodId);
    }
  };

  if (isDetecting) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-gray-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {Object.values(supportedMethods).map((method) => (
        <div
          key={method.id}
          onClick={() => handleMethodSelect(method.id)}
          className={`
            relative p-4 rounded-lg border-2 cursor-pointer transition-all duration-200
            ${method.supported 
              ? 'hover:shadow-md hover:scale-[1.02]' 
              : 'opacity-50 cursor-not-allowed'
            }
            ${selectedMethod === method.id 
              ? `${method.borderColor} ${method.color} text-white` 
              : 'border-gray-200 bg-white hover:border-gray-300'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {showIcons && (
                <div className={`
                  p-2 rounded-lg
                  ${selectedMethod === method.id 
                    ? 'bg-white bg-opacity-20' 
                    : method.color
                  }
                `}>
                  <method.icon className={`
                    text-lg
                    ${selectedMethod === method.id 
                      ? 'text-white' 
                      : 'text-white'
                    }
                  `} />
                </div>
              )}
              
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h3 className={`font-semibold ${selectedMethod === method.id ? 'text-white' : 'text-gray-900'}`}>
                    {method.name}
                  </h3>
                  {!method.supported && (
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                      Not Available
                    </span>
                  )}
                </div>
                
                {!compact && (
                  <p className={`text-sm mt-1 ${selectedMethod === method.id ? 'text-white text-opacity-90' : 'text-gray-600'}`}>
                    {method.description}
                  </p>
                )}

                {showFeatures && method.features && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {method.features.map((feature, index) => (
                      <span
                        key={index}
                        className={`
                          text-xs px-2 py-1 rounded-full
                          ${selectedMethod === method.id 
                            ? 'bg-white bg-opacity-20 text-white' 
                            : 'bg-gray-100 text-gray-600'
                          }
                        `}
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {method.supported && (
                <div className="flex items-center space-x-1">
                  <FaLock className="text-xs text-green-500" />
                  <FaShieldAlt className="text-xs text-green-500" />
                </div>
              )}
              
              {selectedMethod === method.id && (
                <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                  <FaCheck className="text-green-600 text-sm" />
                </div>
              )}
            </div>
          </div>

          {!method.supported && (
            <div className="absolute inset-0 bg-gray-50 bg-opacity-50 rounded-lg flex items-center justify-center">
              <span className="text-sm text-gray-500 font-medium">
                Not available on this device
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default PaymentMethodSelector; 