import React, { useState } from 'react';
import { Button, Modal, Divider, Space, Tag, Input, message, Tooltip } from 'antd';
import { ShoppingCartOutlined, CheckOutlined, DeleteOutlined } from '@ant-design/icons';
import apiClient from '../hooks-personaliser/apiClient';

const ParticipateButton = ({ formation, user, onCartUpdate, cartItems, sessionEventId, forSessionEvent = false }) => {
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [removeLoading, setRemoveLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  // Check if formation is already in cart
  const cartItem = cartItems.find(item => item.formationId === formation.id);
  const isInCart = !!cartItem;

  const applyCoupon = async () => {
    try {
      if (!couponCode) return;
      
      const response = await apiClient.post(
        `/api/coupons/apply?code=${couponCode}&userId=${user?.id}&formationId=${formation.id}`
      );
      
      const discount = response.data.data?.discount || 0;
      setDiscountAmount(discount);
      setCouponApplied(true);
      message.success(`Coupon appliqué! Réduction de ${discount}%`);
    } catch (error) {
      setCouponApplied(false);
      message.error(error.response?.data?.message || 'Coupon invalide');
    }
  };

  const calculateDiscountedPrice = (price) => {
    if (!couponApplied || !discountAmount) return price;
    return price * (1 - discountAmount / 100);
  };

  const handleAddToCart = async () => {
    try {
      setLoading(true);
      
      const cartItemRequest = {
        formationId: formation.id,
        sessionEventId: sessionEventId,
        couponId: couponApplied ? couponCode : null,
        originalPrice: formation.prix,
        discountedPrice: calculateDiscountedPrice(formation.prix)
      };

      const response = await apiClient.post('/api/cart', cartItemRequest);
      
      if (onCartUpdate) {
        // Get updated cart from server to ensure consistency
        const cartResponse = await apiClient.get(`/api/cart?forSessionEvent=${forSessionEvent}`);	
        onCartUpdate(cartResponse.data.data?.items || []);
      }
      
      setModalVisible(false);
      message.success('Ajouté au panier avec succès');
    } catch (error) {
      message.error(error.response?.data?.message || 'Échec de l\'ajout au panier');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFromCart = async () => {
    try {
      setRemoveLoading(true);
      await apiClient.delete(`/api/cart/${cartItem.id}`);
      
      if (onCartUpdate) {
        const cartResponse = await apiClient.get(`/api/cart?forSessionEvent=${forSessionEvent}`);
        onCartUpdate(cartResponse.data.data?.items || []);
      }
      
      message.success('Retiré du panier');
    } catch (error) {
      message.error(error.response?.data?.message || 'Échec de la suppression');
    } finally {
      setRemoveLoading(false);
    }
  };

  if (isInCart) {
    return (
      <Tooltip title="Retirer du panier">
        <Button 
          danger
          icon={<DeleteOutlined />}
          onClick={handleRemoveFromCart}
          loading={removeLoading}
        >
          Retirer
        </Button>
      </Tooltip>
    );
  }

  return (
    <>
      <Button
        type="primary"
        icon={<ShoppingCartOutlined />}
        onClick={() => setModalVisible(true)}
      >
        Ajouter
      </Button>

      <Modal
        title={`Ajouter au panier: ${formation.titre}`}
        visible={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setCouponCode('');
          setCouponApplied(false);
        }}
        footer={null}
        width={600}
      >
        <div className="purchase-modal-content">
          <div className="formation-details">
            <h4>{formation.titre}</h4>
            <p>{formation.description}</p>

            <div className="price-section">
              <h4>Prix: {formation.prix} DT</h4>
              {couponApplied && (
                <div className="discounted-price">
                  <h4>Prix après réduction: {calculateDiscountedPrice(formation.prix).toFixed(2)} DT</h4>
                  <Tag color="green" icon={<CheckOutlined />}>
                    Réduction: {discountAmount}%
                  </Tag>
                </div>
              )}
            </div>

            <Divider />

            <div className="coupon-section">
              <h4>Code promo</h4>
              <Space.Compact style={{ width: '100%' }}>
                <Input
                  placeholder="Entrez votre code promo"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  disabled={couponApplied}
                />
                <Button
                  type="primary"
                  onClick={applyCoupon}
                  disabled={couponApplied || !couponCode}
                >
                  Appliquer
                </Button>
              </Space.Compact>
            </div>

            <Divider />

            <Button
              type="primary"
              size="large"
              block
              onClick={handleAddToCart}
              loading={loading}
              icon={<ShoppingCartOutlined />}
            >
              Confirmer l'ajout au panier
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ParticipateButton;