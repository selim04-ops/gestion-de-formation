import React, { useState, useEffect } from 'react';
import { Button, Badge, Divider, Modal, Space, message, Typography } from 'antd';
import { ShoppingCartOutlined, DeleteOutlined } from '@ant-design/icons';
import apiClient from '../hooks-personaliser/apiClient';
import '../participant/Allformation.css';
import CheckoutButton from './CheckoutButton';

const { Text } = Typography;

const CartButton = ({ user, cartItems, onCartUpdate, forSessionEvent = false }) => {
  const [showCart, setShowCart] = useState(false);
  const [cartAnimation, setCartAnimation] = useState(false);
  const [loading, setLoading] = useState({
    remove: null,
    clear: false
  });

  // Group cart items by sessionEventTitre
  const groupedCartItems = cartItems.reduce((acc, item) => {
    const sessionTitle = item.sessionEventTitre || 'Other Formations';
    if (!acc[sessionTitle]) {
      acc[sessionTitle] = [];
    }
    acc[sessionTitle].push(item);
    return acc;
  }, {});

  // Remove item from cart
  const removeFromCart = async (cartItemId) => {
    try {
      setLoading(prev => ({ ...prev, remove: cartItemId }));
      await apiClient.delete(`/api/cart/${cartItemId}`);
      const response = await apiClient.get('/api/cart');
      onCartUpdate(response.data.data?.items || []);
      message.success('Item removed from cart');
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to remove item');
    } finally {
      setLoading(prev => ({ ...prev, remove: null }));
    }
  };

  // Clear entire cart
  const clearCart = async () => {
    try {
      setLoading(prev => ({ ...prev, clear: true }));
      await apiClient.delete(`/api/cart?forSessionEvent=${forSessionEvent}`);
      onCartUpdate([]);
      message.success('Cart cleared successfully');
      setShowCart(false);
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to clear cart');
    } finally {
      setLoading(prev => ({ ...prev, clear: false }));
    }
  };

  // Handle successful checkout
  const handleCheckoutSuccess = () => {
    setShowCart(false);
    onCartUpdate([]);
  };

  useEffect(() => {
    if (cartItems.length > 0) {
      setCartAnimation(true);
      const timer = setTimeout(() => setCartAnimation(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [cartItems.length]);

  const calculateTotal = () => {
    return cartItems.reduce((sum, item) => sum + item.finalPrice, 0);
  };

  return (
    <>
      <Badge 
        count={cartItems.length} 
        overflowCount={9}
        style={{ 
          cursor: 'pointer',
          position: 'relative',
          display: 'inline-block',
          marginRight: 16
        }}
      >
        <Button
          icon={<ShoppingCartOutlined />}
          onClick={() => setShowCart(!showCart)}
          className={cartAnimation ? 'cart-animate' : ''}
        />
      </Badge>

      <Modal
        title="Votre Panier"
        visible={showCart}
        onCancel={() => setShowCart(false)}
        footer={null}
        width={600}
        className="cart-modal"
      >
        <Divider />
        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <ShoppingCartOutlined style={{ fontSize: '48px', color: '#ccc' }} />
            <p>Votre panier est vide</p>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {Object.entries(groupedCartItems).map(([sessionTitle, items]) => (
                <div key={sessionTitle} style={{ marginBottom: 16 }}>
                  <Divider orientation="left" plain>
                    <Text strong style={{ fontSize: 16 }}>
                      {sessionTitle}:
                    </Text>
                  </Divider>
                  
                  {items.map(item => (
                    <div key={item.id} style={{ margin: '16px 0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <Text strong>Titre de Formation: {item.formationName}</Text>
                          <div style={{ marginTop: 4 }}>
                            <Text strong>Prix : 💸 {item.finalPrice} DT</Text>
                            {item.originalPrice !== item.finalPrice && (
                              <Text delete type="secondary" style={{ marginLeft: 8 }}>
                                {item.originalPrice} DT
                              </Text>
                            )}
                          </div>
                        </div>
                        <Button 
                          type="text" 
                          danger 
                          icon={<DeleteOutlined />} 
                          onClick={() => removeFromCart(item.id)}
                          loading={loading.remove === item.id}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            
            <Divider />
            
            <div style={{ textAlign: 'right', marginBottom: 16 }}>
              <Text strong style={{ fontSize: 18 }}>
                Totale Prix: 💸 {calculateTotal()} DT
              </Text>
            </div>
            
            <Divider />
            
            <Space style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Button 
                danger 
                onClick={clearCart}
                loading={loading.clear}
              >
                Vider le panier
              </Button>
              <CheckoutButton 
                cartItems={cartItems}
                onSuccess={handleCheckoutSuccess}
                forSessionEvent={forSessionEvent}
              />
            </Space>
          </>
        )}
      </Modal>
    </>
  );
};

export default CartButton;