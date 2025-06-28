import React, { useState } from 'react';
import { 
  Modal, 
  Table, 
  Button, 
  Space, 
  Popconfirm, 
  Typography, 
  Form, 
  Input,
  InputNumber, 
  DatePicker, 
  Select, 
  message,
  Tooltip
} from 'antd';
import { EditOutlined, DeleteOutlined, PercentageOutlined, SyncOutlined } from '@ant-design/icons';
import moment from 'moment';
import apiClient from '../hooks-personaliser/apiClient';

const { Text } = Typography;

const generateRandomCode = () => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
  let result = '';
  const charactersLength = characters.length;
  
  for (let i = 0; i < 15; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  
  return result;
};

const CouponManagement = ({ 
  coupons, 
  formations, 
  fetchCoupons, 
  fetchFormations,
  canManageCoupons,
  onClose
}) => {
  const [couponManagement, setCouponManagement] = useState({
    isCouponManagementOpen: false,
    isCouponModalOpen: false,
    editingCoupon: null,
    couponFormLoading: false
  });

  const [couponForm] = Form.useForm();

  const handleOpenCouponManagement = () => {
    setCouponManagement(prev => ({ ...prev, isCouponManagementOpen: true }));
  };

  const handleModalClose = () => {
    setCouponManagement(prev => ({ ...prev, isCouponManagementOpen: false }));
    fetchFormations(); // Refresh formations data
    fetchCoupons(); // Refresh coupons data
    onClose?.();
  };

  const handleCreateCoupon = () => {
    couponForm.resetFields();
    setCouponManagement(prev => ({
      ...prev,
      isCouponModalOpen: true,
      editingCoupon: null
    }));
  };

  const handleEditCoupon = (coupon) => {
    couponForm.setFieldsValue({
      code: coupon.code,
      discount: coupon.discount,
      maxUsage: coupon.maxUsage,
      expireAt: coupon.expireAt ? moment(coupon.expireAt, 'DD-MM-YYYY') : null,
      formationIds: coupon.formations?.map(f => f.id) || []
    });
    setCouponManagement(prev => ({
      ...prev,
      isCouponModalOpen: true,
      editingCoupon: coupon
    }));
  };

  const handleDeleteCoupon = async (couponId) => {
    try {
      await apiClient.delete(`/api/coupons/${couponId}`);
      message.success('Coupon deleted successfully');
      fetchCoupons();
      fetchFormations(); // Refresh formations after deletion
      onClose?.();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to delete coupon');
    }
  };

  const handleGenerateCode = () => {
    couponForm.setFieldsValue({
      code: generateRandomCode()
    });
  };

  const handleCouponFormSubmit = async (values) => {
    try {
      setCouponManagement(prev => ({ ...prev, couponFormLoading: true }));
      
      const couponData = {
        code: values.code,
        discount: values.discount,
        maxUsage: values.maxUsage,
        expireAt: values.expireAt ? values.expireAt.format('DD-MM-YYYY') : null,
        formationIds: values.formationIds || []
      };

      const config = {
        params: {}
      };

      if (couponManagement.editingCoupon) {
        config.params.couponId = couponManagement.editingCoupon.id;
      }

      const response = await apiClient.post('/api/coupons', couponData, config);

      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to save coupon');
      }

      message.success(`Coupon ${couponManagement.editingCoupon ? 'updated' : 'created'} successfully`);
      fetchCoupons();
      fetchFormations(); // Refresh formations after creating/updating
      onClose?.();
      
      setCouponManagement(prev => ({
        ...prev,
        isCouponModalOpen: false,
        couponFormLoading: false,
        editingCoupon: null
      }));
    } catch (error) {
      message.error(error.response?.data?.message || 
        `Failed to ${couponManagement.editingCoupon ? 'update' : 'create'} coupon`);
      setCouponManagement(prev => ({ ...prev, couponFormLoading: false }));
    }
  };

  return (
    <>
      {canManageCoupons && (
        <Button 
          icon={<PercentageOutlined />}
          onClick={handleOpenCouponManagement}
        >
          Manage Coupons
        </Button>
      )}

      <Modal
        title="Coupon Management"
        open={couponManagement.isCouponManagementOpen}
        onCancel={handleModalClose}
        width={1000}
        footer={[
          <Button 
            key="create" 
            type="primary" 
            onClick={handleCreateCoupon}
          >
            Create New Coupon
          </Button>
        ]}
      >
        <Table
          columns={[
            {
              title: 'Code',
              dataIndex: 'code',
              key: 'code',
              render: (code) => <Text code>{code}</Text>
            },
            {
              title: 'Discount',
              dataIndex: 'discount',
              key: 'discount',
              render: discount => `${discount}%`
            },
            {
              title: 'Usage',
              dataIndex: 'usageCount',
              key: 'usageCount',
              render: (usageCount, record) => `${usageCount}/${record.maxUsage}`
            },
            {
              title: 'Expires',
              dataIndex: 'expireAt',
              key: 'expireAt',
              render: expireAt => expireAt ? moment(expireAt, 'DD-MM-YYYY').format('LL') : 'Never'
            },
            {
              title: 'Formations',
              dataIndex: 'formations',
              key: 'formations',
              render: (formations) => (
                <Text ellipsis style={{ maxWidth: 200 }}>
                  {formations?.map(f => f.titre).join(', ') || '-'}
                </Text>
              )
            },
            {
              title: 'Actions',
              key: 'actions',
              render: (_, coupon) => (
                <Space>
                  <Button 
                    icon={<EditOutlined />}
                    onClick={() => handleEditCoupon(coupon)}
                  />
                  <Popconfirm
                    title="Are you sure to delete this coupon?"
                    onConfirm={() => handleDeleteCoupon(coupon.id)}
                  >
                    <Button danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              )
            }
          ]}
          dataSource={coupons}
          rowKey="id"
          pagination={false}
        />
      </Modal>

      <Modal
        title={couponManagement.editingCoupon ? 'Edit Coupon' : 'Create Coupon'}
        open={couponManagement.isCouponModalOpen}
        onCancel={() => setCouponManagement(prev => ({ ...prev, isCouponModalOpen: false }))}
        onOk={() => couponForm.submit()}
        confirmLoading={couponManagement.couponFormLoading}
        width={600}
      >
        <Form form={couponForm} layout="vertical" onFinish={handleCouponFormSubmit}>
          <Form.Item
            name="code"
            label="Coupon Code"
            rules={[
              { required: true, message: 'Please input coupon code!' },
              { min: 15, message: 'Code must be at least 15 characters!' }
            ]}
          >
            <Input 
              placeholder="Enter coupon code or generate one"
              addonAfter={
                <Tooltip title="Generate random code">
                  <Button 
                    icon={<SyncOutlined />} 
                    onClick={handleGenerateCode}
                    style={{ border: 'none' }}
                  />
                </Tooltip>
              }
            />
          </Form.Item>

          <Form.Item
            name="discount"
            label="Discount (%)"
            rules={[
              { required: true, message: 'Please input discount!' },
              { type: 'number', min: 1, max: 100 }
            ]}
          >
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="maxUsage"
            label="Maximum Usage"
            rules={[
              { required: true, message: 'Please input maximum usage!' },
              { type: 'number', min: 0 }
            ]}
          >
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="expireAt"
            label="Expiration Date"
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="formationIds"
            label="Applicable Formations"
            tooltip="Leave empty to apply to all formations"
          >
            <Select
              mode="multiple"
              placeholder="Select applicable formations"
              style={{ width: '100%' }}
              options={formations.map(f => ({
                value: f.id,
                label: f.titre
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default CouponManagement;