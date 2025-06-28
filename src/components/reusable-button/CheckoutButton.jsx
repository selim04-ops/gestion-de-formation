import React, { useState } from 'react';
import { Button, message } from 'antd';
import { CreditCardOutlined } from '@ant-design/icons';
import apiClient from '../hooks-personaliser/apiClient';

const CheckoutButton = ({ cartItems, onSuccess, forSessionEvent }) => {
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    try {
      setLoading(true);
      const response = await apiClient.post(`/api/transactions?forSessionEvent=${forSessionEvent}`);
      
      if (response.status === 200) {
        message.success('Payment successful! Your transaction has been completed.');
        onSuccess(); // This will close the cart and clear items
      }
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to complete transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button 
      type="primary"
      icon={<CreditCardOutlined />}
      onClick={handleCheckout}
      loading={loading}
      disabled={cartItems.length === 0}
    >
      Checkout
    </Button>
  );
};

export default CheckoutButton;