import React, { useState, useEffect, useCallback, useRef, useContext } from 'react';
import {
  Table, Space, Button, message, Input, Row, Col, Modal,
  Form, Select, Popconfirm, Tag, Upload, DatePicker,
  InputNumber, Tabs, Spin, Typography, List, Popover, Card, Tooltip,
  Switch
} from 'antd';
import {
  EditOutlined, DeleteOutlined, SearchOutlined,
  PlusOutlined, UploadOutlined, LinkOutlined,
  CloseOutlined, CheckOutlined, InfoCircleOutlined
} from '@ant-design/icons';
import apiClient from '../hooks-personaliser/apiClient';
import "./Formation.css";
import moment from 'moment';
import CouponManagement from '../reusable-button/CouponManagement';
import AddCouponButton from '../reusable-button/AddCouponButton';
import UsersByIds from '../reusable-button/UsersByIds';

const { RangePicker } = DatePicker;
const { Text } = Typography;

const Formations = ({ user }) => {
  // State declarations
  const [state, setState] = useState({
    formations: [],
    searchValue: '',
    loading: {
      table: false,
      modal: false,
      delete: null,
      coupons: false,
      applyingCoupon: false,
      validatingCoupon: false,
      removingCoupon: null
    },
    isModalOpen: false,
    editingFormation: null,
    fileList: [],
    imageUrls: [''],
    pagination: {
      current: 1,
      pageSize: 10,
      total: 0
    },
    coupons: [],
    selectedFormationForCoupon: null,
    showCouponList: false,
    couponCodeInput: '',
    couponValidationResult: null
  });


  const [form] = Form.useForm();
  const abortControllerRef = useRef(new AbortController());
  const searchDebounceRef = useRef(null);
  const userRole = user?.role || '';

  // Constants
  const statuses = [
    { value: 'en cours', label: 'En cours' },
    { value: 'terminée', label: 'Terminée' },
    { value: 'à venir', label: 'À venir' },
  ];

  const levels = [
    { value: 'DEBUTANT', label: 'Débutant' },
    { value: 'INTERMEDIAIRE', label: 'Intermédiaire' },
    { value: 'AVANCE', label: 'Avancé' },
  ];

  const types = [
    { value: 'PRESENTIEL', label: 'Présentiel' },
    { value: 'DISTANCIEL', label: 'Distanciel' },
    { value: 'HYBRIDE', label: 'Hybride' },
  ];

  // Clean up on unmount
  useEffect(() => {
    const controller = abortControllerRef.current;
    return () => {
      controller.abort();
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, []);

  // Fetch formations data
  const fetchFormations = useCallback(async (params = {}) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setState(prev => ({ ...prev, loading: { ...prev.loading, table: true } }));
      const response = await apiClient.get('/api/formations', {
        params: {
          page: params.page ?? state.pagination.current - 1,
          size: params.size ?? state.pagination.pageSize,
          sort: params.sort ?? 'dateDebut',
          direction: params.direction ?? 'desc',
          search: params.search ?? state.searchValue,
          ...params
        },
        signal: controller.signal
      });

      if (!response.data.success) {
        throw new Error(response.data.message || 'Invalid response format');
      }

      const responseData = response.data.data?.data || [];

      if (!Array.isArray(responseData)) {
        throw new Error('Invalid data format received from API');
      }

      const formattedData = responseData.map(formation => {
        const coupon = formation.coupon || formation.couponResponse;

        return {
          ...formation,
          couponResponse: coupon ? {
            id: coupon.id,
            code: coupon.code,
            discount: coupon.discount,
            maxUsage: coupon.maxUsage,
            usageCount: coupon.usageCount || 0,
            expireAt: coupon.expireAt,
            createdAt: coupon.createdAt
          } : null
        };
      });

      setState(prev => ({
        ...prev,
        formations: formattedData,
        pagination: {
          ...prev.pagination,
          current: (response.data.data?.currentPage || 0) + 1,
          total: response.data.data?.totalItems || 0,
          pageSize: response.data.data?.pageSize || prev.pagination.pageSize
        },
        loading: { ...prev.loading, table: false }
      }));
    } catch (error) {
      if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
        message.error(error.response?.data?.message || error.message || 'Failed to fetch formations');
        console.error('API Error:', error);
        setState(prev => ({ ...prev, formations: [], loading: { ...prev.loading, table: false } }));
      }
    }
  }, [state.pagination.current, state.pagination.pageSize, state.searchValue]);

  // Fetch coupons with formations
  const fetchCoupons = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: { ...prev.loading, coupons: true } }));

      const response = await apiClient.get('/api/coupons', {
        params: {
          page: 0,
          size: 100
        }
      });

      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to fetch coupons');
      }

      const couponsData = response.data.data?.data || [];

      const formattedCoupons = couponsData.map(coupon => ({
        ...coupon,
        formations: coupon.formations || []
      }));

      setState(prev => ({
        ...prev,
        coupons: formattedCoupons,
        loading: { ...prev.loading, coupons: false }
      }));
    } catch (error) {
      console.error('Failed to fetch coupons:', error);
      message.error(error.response?.data?.message || 'Failed to fetch coupons');
      setState(prev => ({ ...prev, loading: { ...prev.loading, coupons: false } }));
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchFormations();
    fetchCoupons();
  }, [fetchFormations, fetchCoupons]);

  // Handle search with debounce
  const handleSearch = useCallback((value) => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    searchDebounceRef.current = setTimeout(() => {
      setState(prev => ({ ...prev, searchValue: value }));
      fetchFormations({ page: 0 });
    }, 500);
  }, [fetchFormations]);

  // Handle upload change
  const handleUploadChange = ({ fileList: newFileList }) => {
    setState(prev => ({ ...prev, fileList: newFileList }));
  };

  // Handle URL change
  const handleUrlChange = (index, value) => {
    setState(prev => {
      const newImageUrls = [...prev.imageUrls];
      newImageUrls[index] = value;
      return { ...prev, imageUrls: newImageUrls };
    });
  };

  // Add URL field
  const addUrlField = () => {
    setState(prev => ({ ...prev, imageUrls: [...prev.imageUrls, ''] }));
  };

  // Remove URL field
  const removeUrlField = (index) => {
    setState(prev => {
      const newImageUrls = [...prev.imageUrls];
      newImageUrls.splice(index, 1);
      return { ...prev, imageUrls: newImageUrls };
    });
  };

  // Handle form submission
  const handleFormSubmit = async (values) => {
    const controller = new AbortController();

    try {
      setState(prev => ({ ...prev, loading: { ...prev.loading, modal: true } }));

      if (!values.dateRange || values.dateRange.length !== 2) {
        throw new Error('Please select a valid date range');
      }
      if (values.dateRange[1].isBefore(values.dateRange[0])) {
        throw new Error('End date must be after start date');
      }
      const formData = new FormData();
      const formationData = {
        titre: values.titre,
        type: values.type,
        description: values.description,
        dateDebut: values.dateRange[0].format('DD-MM-YYYY'),
        dateFin: values.dateRange[1].format('DD-MM-YYYY'),
        prix: values.prix,
        niveau: values.niveau.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
        usersIds: [],
        imageUrls: state.imageUrls.filter(url => url.trim() !== '')
      };

      formData.append('formationData', new Blob([JSON.stringify(formationData)], {
        type: 'application/json'
      }));

      state.fileList.forEach(file => {
        if (file.originFileObj) {
          formData.append('images', file.originFileObj);
        }
      });

      const endpoint = state.editingFormation
        ? `/api/formations/${state.editingFormation.id}`
        : '/api/formations';
      const method = state.editingFormation ? 'put' : 'post';

      const response = await apiClient[method](endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        signal: controller.signal
      });

      if (!response.data.success) {
        throw new Error(response.data.message);
      }

      message.success(`Formation ${state.editingFormation ? 'updated' : 'created'} successfully`);
      fetchFormations();

      setState(prev => ({
        ...prev,
        isModalOpen: false,
        fileList: [],
        imageUrls: [''],
        loading: { ...prev.loading, modal: false }
      }));
      form.resetFields();
    } catch (error) {
      if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
        message.error(error.response?.data?.message || error.message ||
          `Failed to ${state.editingFormation ? 'update' : 'create'} formation`);
        console.error('Error:', error);
        setState(prev => ({ ...prev, loading: { ...prev.loading, modal: false } }));
      }
    } finally {
      controller.abort();
    }
  };

  // Handle delete
  const handleDelete = async (id) => {
    const controller = new AbortController();

    try {
      setState(prev => ({ ...prev, loading: { ...prev.loading, delete: id } }));
      await apiClient.delete(`/api/formations/${id}`, {
        signal: controller.signal
      });

      message.success('Formation deleted successfully');
      fetchFormations();
    } catch (error) {
      if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
        message.error(error.response?.data?.message || error.message || 'Failed to delete formation');
        console.error('Error:', error);
      }
    } finally {
      setState(prev => ({ ...prev, loading: { ...prev.loading, delete: null } }));
      controller.abort();
    }
  };

  // Handle edit click
  const handleEditClick = (formation) => {
    setState(prev => ({
      ...prev,
      editingFormation: formation,
      imageUrls: Array.isArray(formation.images) && formation.images.length > 0 ? [...formation.images, ''] : [''],
      isModalOpen: true
    }));

    form.setFieldsValue({
      titre: formation.titre,
      type: formation.type,
      description: formation.description,
      dateRange: [
        moment(formation.dateDebut, 'DD-MM-YYYY'),
        moment(formation.dateFin, 'DD-MM-YYYY')
      ],
      prix: formation.prix,
      niveau: formation.niveau
    });
  };

  // Handle applying coupon to formation
  const handleApplyCoupon = async (couponId) => {
    try {
      setState(prev => ({ ...prev, loading: { ...prev.loading, applyingCoupon: true } }));

      const coupon = state.coupons.find(c => c.id === couponId);
      if (!coupon) {
        throw new Error('Coupon not found');
      }

      const response = await apiClient.post('/api/coupons', {
        code: coupon.code,
        discount: coupon.discount,
        maxUsage: coupon.maxUsage,
        expireAt: coupon.expireAt,
        formationIds: [state.selectedFormationForCoupon.id]
      }, {
        params: { couponId }
      });

      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to apply coupon');
      }

      message.success('Coupon applied to formation successfully');

      // Update the local state immediately
      setState(prev => {
        const updatedFormations = prev.formations.map(formation => {
          if (formation.id === state.selectedFormationForCoupon.id) {
            return {
              ...formation,
              couponResponse: {
                id: response.data.data.id,
                code: response.data.data.code,
                discount: response.data.data.discount,
                maxUsage: response.data.data.maxUsage,
                usageCount: response.data.data.usageCount || 0,
                expireAt: response.data.data.expireAt,
                createdAt: response.data.data.createdAt
              }
            };
          }
          return formation;
        });

        return {
          ...prev,
          formations: updatedFormations,
          selectedFormationForCoupon: null,
          showCouponList: false,
          loading: { ...prev.loading, applyingCoupon: false }
        };
      });

      // Refresh data from server
      await Promise.all([fetchFormations(), fetchCoupons()]);
    } catch (error) {
      console.error('Error applying coupon:', error);
      message.error(error.response?.data?.message || 'Failed to apply coupon');
      setState(prev => ({
        ...prev,
        loading: { ...prev.loading, applyingCoupon: false }
      }));
    }
  };

  // Handle removing coupon from formation
  const handleRemoveCoupon = async (formationId) => {
    try {
      setState(prev => ({
        ...prev,
        loading: { ...prev.loading, removingCoupon: formationId }
      }));

      const formation = state.formations.find(f => f.id === formationId);
      if (!formation?.couponResponse) {
        throw new Error('No coupon applied to this formation');
      }

      // Optimistically update the UI
      setState(prev => ({
        ...prev,
        formations: prev.formations.map(f =>
          f.id === formationId ? { ...f, couponResponse: null } : f
        )
      }));

      // Call the API to remove the coupon
      const removeResponse = await apiClient.put(
        `/api/coupons/${formation.couponResponse.id}/remove-formation`,
        { formationId: formation.id }
      );

      if (!removeResponse.data.success) {
        throw new Error(removeResponse.data.message || 'Failed to remove coupon');
      }

      message.success('Coupon removed from formation successfully');

      // Refresh data from server to ensure consistency
      await Promise.all([fetchFormations(), fetchCoupons()]);
    } catch (error) {
      console.error('Error removing coupon:', error);
      message.error(error.response?.data?.message || 'Failed to remove coupon');

      // Revert the optimistic update on error
      setState(prev => {
        const formation = prev.formations.find(f => f.id === formationId);
        return {
          ...prev,
          formations: prev.formations.map(f =>
            f.id === formationId ? { ...f, couponResponse: formation?.couponResponse } : f
          ),
          loading: { ...prev.loading, removingCoupon: null }
        };
      });
    } finally {
      setState(prev => ({
        ...prev,
        loading: { ...prev.loading, removingCoupon: null }
      }));
    }
  };

  // Validate coupon
  const handleValidateCoupon = async () => {
    try {
      setState(prev => ({ ...prev, loading: { ...prev.loading, validatingCoupon: true } }));

      const response = await apiClient.get('/api/coupons/validate', {
        params: {
          code: state.couponCodeInput,
          formationId: state.selectedFormationForCoupon?.id
        }
      });

      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to validate coupon');
      }

      const validationData = response.data.data;

      // Additional checks
      if (validationData.isValid) {
        const coupon = validationData.coupon;

        // Check if maxUsage is 0 or null
        if (coupon.maxUsage === 0 || coupon.maxUsage === null) {
          validationData.isValid = false;
          validationData.message = 'This coupon has no available usages';
        }
        // Check if usage count has reached max usage
        else if (coupon.usageCount >= coupon.maxUsage) {
          validationData.isValid = false;
          validationData.message = 'This coupon has reached its maximum usage limit';
        }
        // Check if already applied to another formation
        else if (coupon.formations && coupon.formations.length > 0) {
          validationData.isValid = false;
          validationData.message = 'This coupon is already applied to another formation';
        }
      }

      setState(prev => ({
        ...prev,
        couponValidationResult: validationData.isValid,
        couponValidationMessage: validationData.message || '',
        loading: { ...prev.loading, validatingCoupon: false }
      }));

      if (!validationData.isValid && validationData.message) {
        message.error(validationData.message);
      }
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to validate coupon');
      setState(prev => ({
        ...prev,
        couponValidationResult: false,
        couponValidationMessage: error.response?.data?.message || 'Invalid coupon',
        loading: { ...prev.loading, validatingCoupon: false }
      }));
    }
  };

  // Check if user can manage coupons
  const canManageCoupons = () => {
    return userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';
  };

  // Table columns configuration
  const columns = [
    {
      title: 'Title',
      dataIndex: 'titre',
      key: 'titre',
      render: (text, record) => (
        <Button type="link" onClick={() => handleEditClick(record)}>
          {text}
        </Button>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: type => <Tag color="blue">{type}</Tag>,
      filters: types.map(type => ({ text: type.label, value: type.value })),
      onFilter: (value, record) => record.type === value,
    },
    {
      title: 'Price',
      dataIndex: 'prix',
      key: 'prix',
      render: (prix, record) => {
        const originalPrice = (
          <Text delete={!!record.couponResponse} style={{ color: 'rgba(0, 0, 0, 0.45)' }}>
            {prix} DT
          </Text>
        );

        if (record.couponResponse) {
          const discountedPrice = prix * (1 - record.couponResponse.discount / 100);
          return (
            <div>
              {originalPrice}
              <Text strong style={{ marginLeft: 8, color: 'green' }}>
                {discountedPrice.toFixed(2)} DT
              </Text>
            </div>
          );
        }

        return originalPrice;
      },
      sorter: true
    },
    {
      title: 'Level',
      dataIndex: 'niveau',
      key: 'niveau',
      render: niveau => (
        <Tag color={
          niveau === 'DEBUTANT' ? 'blue' :
            niveau === 'INTERMEDIAIRE' ? 'orange' : 'red'
        }>
          {niveau}
        </Tag>
      ),
      filters: levels.map(level => ({ text: level.label, value: level.value })),
      onFilter: (value, record) => record.niveau === value,
    },
    {
      title: 'Participants',
      dataIndex: 'participantIds',
      key: 'participants',
      render: (participantIds, record) => (
        <Popover
          title="Liste des participants"
          content={<UsersByIds userIds={participantIds} />}
          trigger="click"
        >
          <Button type="link">
            {participantIds?.length || 0} participants
          </Button>
        </Popover>
      )
    },
    {
      title: 'Coupon',
      dataIndex: 'couponResponse',
      key: 'coupon',
      render: (coupon, record) => (
        <AddCouponButton
          record={record}
          loading={state.loading}
          couponCodeInput={state.couponCodeInput}
          couponValidationResult={state.couponValidationResult}
          onAddCouponClick={(formation) => setState(prev => ({
            ...prev,
            selectedFormationForCoupon: formation,
            showCouponList: true
          }))}
          onCouponCodeChange={(e) => setState(prev => ({
            ...prev,
            couponCodeInput: e.target.value
          }))}
          onValidateCoupon={handleValidateCoupon}
          onRemoveCoupon={handleRemoveCoupon}
          canManageCoupons={canManageCoupons()}
        />
      )
    },
    {
      title: 'Active',
      dataIndex: 'active',
      key: 'active',
      render: (active, record) => (
        <Switch
          checked={active}
          onChange={(checked) => handleToggleStatus(record.id, checked)}
          loading={state.loading.delete === record.id}
          disabled={!canManageCoupons()}
        />
      )
    },
    {
      title: 'Actions',
      key: 'actions',
      fixed: 'right',
      width: 120,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => handleEditClick(record)}
              disabled={state.loading.delete === record.id || state.loading.removingCoupon === record.id}
              style={{ color: '#1890ff' }}
            />
          </Tooltip>
          <Popconfirm
            title="Are you sure to delete this formation?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
            disabled={state.loading.delete === record.id || state.loading.removingCoupon === record.id}
          >
            <Tooltip title="Delete">
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                loading={state.loading.delete === record.id}
                disabled={state.loading.removingCoupon === record.id}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // Add new function to handle toggle status
  const handleToggleStatus = async (id, active) => {
    try {
      setState(prev => ({
        ...prev,
        loading: { ...prev.loading, delete: id }
      }));

      const response = await apiClient.post(`/api/formations/toggle-status/${id}`, null, {
        params: { suprimeFormation: !active }
      });

      if (!response.data.success) {
        throw new Error(response.data.message);
      }

      message.success(`Formation ${active ? 'deactivated' : 'activated'} successfully`);

      // Update the local state immediately
      setState(prev => ({
        ...prev,
        formations: prev.formations.map(formation =>
          formation.id === id ? {
            ...formation,
            active: response.data.data.suprimeFormation // Use the updated status from response
          } : formation
        ),
        loading: { ...prev.loading, delete: null }
      }));
    } catch (error) {
      message.error(error.response?.data?.message || `Failed to toggle formation status`);
      console.error('Error:', error);
      setState(prev => ({
        ...prev,
        loading: { ...prev.loading, delete: null }
      }));
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Input
          placeholder="Search formations..."
          prefix={<SearchOutlined />}
          onChange={e => handleSearch(e.target.value)}
          defaultValue={state.searchValue}
          style={{ width: 300 }}
          allowClear
        />

        <Space>
          {canManageCoupons() && (
            <CouponManagement
              coupons={state.coupons}
              formations={state.formations}
              fetchCoupons={fetchCoupons}
              fetchFormations={fetchFormations} // Add this prop
              canManageCoupons={canManageCoupons()}
            />
          )}

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setState(prev => ({
                ...prev,
                editingFormation: null,
                isModalOpen: true,
                fileList: [],
                imageUrls: ['']
              }));
              form.resetFields();
            }}
            disabled={state.loading.table}
          >
            Add Formation
          </Button>
        </Space>
      </div>

      <Spin spinning={state.loading.table} tip="Loading...">
        <Table
          columns={columns}
          dataSource={state.formations}
          loading={state.loading.table}
          rowKey="id"
          pagination={{
            ...state.pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['10', '20', '50', '100']
          }}
          onChange={(pagination, filters, sorter) => {
            setState(prev => ({ ...prev, pagination }));
            fetchFormations({
              page: pagination.current - 1,
              size: pagination.pageSize,
              sort: sorter.field,
              direction: sorter.order === 'ascend' ? 'asc' : 'desc'
            });
          }}
          scroll={{ x: 'max-content' }}
          sticky
          locale={{
            emptyText: (
              <div style={{ padding: '40px 0' }}>
                <Text type="secondary">No formations found</Text>
              </div>
            )
          }}
        />
      </Spin>

      {/* Formation Modal */}
      <Modal
        destroyOnClose
        title={state.editingFormation ? 'Edit Formation' : 'Add New Formation'}
        open={state.isModalOpen}
        onOk={() => form.submit()}
        onCancel={() => {
          setState(prev => ({
            ...prev,
            isModalOpen: false,
            fileList: [],
            imageUrls: ['']
          }));
        }}
        confirmLoading={state.loading.modal}
        width={700}
        footer={[
          <Button key="back" onClick={() => {
            setState(prev => ({
              ...prev,
              isModalOpen: false,
              fileList: [],
              imageUrls: ['']
            }));
          }}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={state.loading.modal}
            onClick={() => form.submit()}
          >
            {state.editingFormation ? 'Update' : 'Create'}
          </Button>,
        ]}
      >
        <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="titre" label="Title" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="type" label="Type" rules={[{ required: true }]}>
                <Select options={types} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="prix" label="Price (DT)" rules={[{ required: true, type: 'number', min: 0 }]}>
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="niveau" label="Level" rules={[{ required: true }]}>
                <Select options={levels} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="dateRange"
            label="Date Range"
            rules={[
              {
                required: true,
                validator: (_, value) => {
                  if (!value || value.length < 2) {
                    return Promise.reject('Please select both start and end dates');
                  }
                  if (value[1].isBefore(value[0])) {
                    return Promise.reject('End date must be after start date');
                  }
                  return Promise.resolve();
                }
              }
            ]}
          >
            <RangePicker
              style={{ width: '100%' }}
              format="DD-MM-YYYY"
              disabledDate={current => {
                // Disable dates before today
                return current && current < moment().endOf('day');
              }}
              getPopupContainer={trigger => trigger.parentElement}
              popupClassName="custom-calendar-popup"
            />
          </Form.Item>

          <Form.Item name="description" label="Description">
            <Input.TextArea rows={4} />
          </Form.Item>

          <Form.Item label="Images">
            <Tabs
              defaultActiveKey="1"
              items={[
                {
                  key: '1',
                  label: 'Upload',
                  children: (
                    <Upload
                      multiple
                      fileList={state.fileList}
                      onChange={handleUploadChange}
                      beforeUpload={() => false}
                      listType="picture"
                    >
                      <Button icon={<UploadOutlined />}>Upload Images</Button>
                    </Upload>
                  ),
                },
                {
                  key: '2',
                  label: 'update images',
                  children: (
                    <>
                      {state.imageUrls.map((url, index) => (
                        <div key={`url-${index}-${url}`} style={{ display: 'flex', marginBottom: 8 }}>
                          <Input
                            placeholder="Enter image URL"
                            value={url}
                            onChange={(e) => handleUrlChange(index, e.target.value)}
                            prefix={<LinkOutlined />}
                            style={{ flex: 1 }}
                          />
                          {index === state.imageUrls.length - 1 ? (
                            <Button
                              type="dashed"
                              onClick={addUrlField}
                              style={{ marginLeft: 8 }}
                            >
                              +
                            </Button>
                          ) : (
                            <Button
                              danger
                              onClick={() => removeUrlField(index)}
                              style={{ marginLeft: 8 }}
                            >
                              -
                            </Button>
                          )}
                        </div>
                      ))}
                    </>
                  ),
                },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Coupon Selection Modal */}
      <Modal
        title={`Select Coupon for ${state.selectedFormationForCoupon?.titre || 'Formation'}`}
        open={state.showCouponList}
        onCancel={() => setState(prev => ({
          ...prev,
          showCouponList: false,
          selectedFormationForCoupon: null
        }))}
        footer={null}
        width={800}
      >
        <Spin spinning={state.loading.coupons}>
          <List
            grid={{ gutter: 16, column: 2 }}
            dataSource={state.coupons}
            loading={state.loading.coupons}
            renderItem={coupon => {
              // Check if this coupon is already applied to the current formation
              const isAlreadyUsed = state.selectedFormationForCoupon?.couponResponse?.id === coupon.id;
              const isUsedOnOtherFormation = coupon.formations && coupon.formations.length > 0;

              return (
                <List.Item>
                  <Card
                    title={
                      <Space>
                        <Text strong>{coupon.discount}% OFF</Text>
                        <Text code>{coupon.code}</Text>
                        {isAlreadyUsed && <Tag color="green">Applied</Tag>}
                        {isUsedOnOtherFormation && !isAlreadyUsed && <Tag color="orange">Used</Tag>}
                      </Space>
                    }
                    extra={
                      isAlreadyUsed ? (
                        <Button disabled icon={<CheckOutlined />}>
                          Already Used
                        </Button>
                      ) : (
                        <Button
                          type="primary"
                          onClick={() => handleApplyCoupon(coupon.id)}
                          loading={state.loading.applyingCoupon}
                          icon={<CheckOutlined />}
                          disabled={
                            isAlreadyUsed ||
                            isUsedOnOtherFormation ||
                            coupon.maxUsage === 0 ||
                            coupon.maxUsage === null ||
                            (coupon.usageCount >= coupon.maxUsage)
                          }
                        >
                          {isAlreadyUsed ? 'Already Used' :
                            isUsedOnOtherFormation ? 'Used on other formation' :
                              coupon.maxUsage === 0 || coupon.maxUsage === null ? 'No usages left' :
                                coupon.usageCount >= coupon.maxUsage ? 'Usage limit reached' : 'Apply'}
                        </Button>
                      )
                    }
                  >
                    <p>
                      <Text strong>Usages:</Text> {coupon.usageCount}/{coupon.maxUsage}
                    </p>
                    {coupon.expireAt && (
                      <p>
                        <Text strong>Expires:</Text> {moment(coupon.expireAt, 'DD-MM-YYYY').format('LL')}
                      </p>
                    )}
                    {coupon.formations && coupon.formations.length > 0 && (
                      <p>
                        <Text strong>Applied to:</Text> {coupon.formations.length} formation(s)
                        <br />
                        <Text type="secondary">
                          {coupon.formations.map(f => f.titre).join(', ')}
                        </Text>
                      </p>
                    )}
                  </Card>
                </List.Item>
              );
            }}
            locale={{
              emptyText: (
                <div style={{ padding: 16, textAlign: 'center' }}>
                  <Text type="secondary">No coupons available</Text>
                </div>
              )
            }}
          />
        </Spin>
      </Modal>
    </div>
  );
};

export default Formations;