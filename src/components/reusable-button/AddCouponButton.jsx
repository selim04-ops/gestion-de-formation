import React from 'react';
import { Button, Space, Input, Tag, Tooltip, Popconfirm } from 'antd';
import { CloseOutlined, CheckOutlined } from '@ant-design/icons';
import moment from 'moment';

const AddCouponButton = ({ 
  record, 
  loading, 
  couponCodeInput, 
  couponValidationResult,
  onAddCouponClick,
  onCouponCodeChange,
  onValidateCoupon,
  onRemoveCoupon,
  canManageCoupons,
  onClose
}) => {
  if (record.couponResponse) {
    return (
      <Space>
        <Tooltip title={
          <div>
            <div>Code: {record.couponResponse.code}</div>
            <div>Discount: {record.couponResponse.discount}%</div>
            <div>Usages: {record.couponResponse.usageCount}/{record.couponResponse.maxUsage}</div>
            {record.couponResponse.expireAt && <div>Expires: {moment(record.couponResponse.expireAt, 'DD-MM-YYYY').format('LL')}</div>}
          </div>
        }>
          <Tag color="green">{record.couponResponse.discount}% OFF</Tag>
        </Tooltip>
        {canManageCoupons && (
          <Popconfirm
            title="Are you sure to remove this coupon?"
            onConfirm={() => {
              onRemoveCoupon(record.id);
              onClose?.();
            }}
            okText="Yes"
            cancelText="No"
          >
            <Button 
              size="small" 
              type="text" 
              icon={<CloseOutlined />} 
              loading={loading.delete === record.id}
            />
          </Popconfirm>
        )}
      </Space>
    );
  }

  if (canManageCoupons) {
    return (
      <Button 
        size="small" 
        onClick={() => {
          onAddCouponClick(record);
          onClose?.();
        }}
      >
        Add Coupon
      </Button>
    );
  }

  return (
    <Space>
      <Input 
        size="small" 
        placeholder="Coupon code" 
        value={couponCodeInput}
        onChange={onCouponCodeChange}
        style={{ width: 100 }}
      />
      <Button 
        size="small" 
        onClick={() => {
          onValidateCoupon();
          onClose?.();
        }}
        loading={loading.validatingCoupon}
        icon={<CheckOutlined />}
        disabled={!couponCodeInput.trim()}
      >
        Validate
      </Button>
      {couponValidationResult !== null && (
        <Tag color={couponValidationResult ? 'green' : 'red'}>
          {couponValidationResult ? 'Valid' : 'Invalid'}
        </Tag>
      )}
    </Space>
  );
};

export default AddCouponButton;