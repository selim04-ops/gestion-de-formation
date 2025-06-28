import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Card, Button, Row, Col, Input, Space, message, Pagination,
  Tag, Modal, Upload, Form, Select, DatePicker, InputNumber,
  Tabs, Popconfirm, Spin, Badge, Tooltip, Divider, Typography
} from 'antd';
import {
  PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined,
  UploadOutlined, LinkOutlined, ShoppingCartOutlined,
  TeamOutlined, StarFilled, CalendarOutlined, DollarOutlined,
  CloseOutlined, CheckOutlined, CreditCardOutlined
} from '@ant-design/icons';
import moment from 'moment';
import './Allformation.css';
import apiClient from '../hooks-personaliser/apiClient';
import ParticipateButton from '../reusable-button/ParticipateButton';
import CartButton from '../reusable-button/CartButton';

const { Meta } = Card;
const { RangePicker } = DatePicker;
const { Text } = Typography;

const AllFormations = ({ user }) => {
  // State declarations
  const [formations, setFormations] = useState([]);
  const [loading, setLoading] = useState({
    table: false,
    modal: false,
    delete: null,
    payment: false
  });
  const [searchValue, setSearchValue] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingFormation, setEditingFormation] = useState(null);
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState([]);
  const [imageUrls, setImageUrls] = useState(['']);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 8,
    total: 0
  });
  const [dateRange, setDateRange] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const abortControllerRef = useRef(new AbortController());

  // Constants
  const levels = [
    { value: 'DEBUTANT', label: 'Débutant' },
    { value: 'INTERMEDIAIRE', label: 'Intermédiaire' },
    { value: 'AVANCE', label: 'Avancé' },
  ];

  // Fetch formations data
  const fetchFormations = useCallback(async (params = {}) => {
    abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    try {
      setLoading(prev => ({ ...prev, table: true }));

      const response = await apiClient.get('/api/formations', {
        params: {
          page: params.page ?? pagination.current - 1,
          size: params.size ?? pagination.pageSize,
          sort: params.sort ?? 'dateDebut',
          direction: params.direction ?? 'desc',
          search: params.search ?? searchValue,
          ...(dateRange.length === 2 && {
            dateFrom: dateRange[0].format('DD-MM-YYYY'),
            dateTo: dateRange[1].format('DD-MM-YYYY')
          })
        },
        signal: abortControllerRef.current.signal
      });

      const responseData = response.data.data?.data || [];
      // Filter to only include active formations
      const activeFormations = responseData.filter(formation => formation.active);
      
      // Process image URLs to ensure they are complete
      const processedFormations = activeFormations.map(formation => ({
        ...formation,
        images: formation.images?.map(img => 
          img.startsWith('http') ? img : `${apiClient.defaults.baseURL}${img}`
        ) || []
      }));

      setFormations(processedFormations);
      setPagination(prev => ({
        ...prev,
        current: response.data.data?.currentPage + 1 || prev.current,
        total: response.data.data?.totalItems || 0,
        pageSize: response.data.data?.pageSize || prev.pageSize
      }));
    } catch (error) {
      if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
        message.error(error.response?.data?.message || error.message || 'Failed to fetch formations');
      }
    } finally {
      setLoading(prev => ({ ...prev, table: false }));
    }
  }, [searchValue, dateRange, pagination.current, pagination.pageSize]);

  // Check if user is owner of formation
  const isOwner = (formation) => {
    if (!user || !formation.formateurs) return false;
    return formation.formateurs.some(formateur => formateur.id === user.id);
  };

  // Initial load and when filters change
  useEffect(() => {
    fetchFormations();

    return () => {
      abortControllerRef.current.abort();
    };
  }, [fetchFormations]);

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFormations({ page: 0 });
    }, 500);

    return () => clearTimeout(timer);
  }, [searchValue, fetchFormations]);

  useEffect(() => {
    const fetchCartItems = async () => {
      if (user) {
        try {
          const response = await apiClient.get('/api/cart');
          setCartItems(response.data.data?.items || []);
        } catch (error) {
          message.error('Failed to fetch cart items');
        }
      }
    };
    
    fetchCartItems();
  }, [user]);

  // Handle date range change
  useEffect(() => {
    if (dateRange.length === 2) {
      fetchFormations({ page: 0 });
    }
  }, [dateRange, fetchFormations]);

  // Handle form submission
  const handleFormSubmit = async (values) => {
    const formData = new FormData();
    const controller = new AbortController();

    try {
      setLoading(prev => ({ ...prev, modal: true }));

      // Process image URLs - remove empty strings and validate
      const validImageUrls = imageUrls
        .filter(url => url.trim() !== '')
        .map(url => {
          // If it's already a full URL, use as is, otherwise assume it's a path
          return url.startsWith('http') ? url : url;
        });

      const formationData = {
        titre: values.titre,
        description: values.description,
        dateDebut: values.dateRange[0].format('DD-MM-YYYY'),
        dateFin: values.dateRange[1].format('DD-MM-YYYY'),
        prix: values.prix,
        niveau: values.niveau.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
        usersIds: [],
        imageUrls: validImageUrls
      };

      formData.append('formationData', new Blob([JSON.stringify(formationData)], {
        type: 'application/json'
      }));

      // Add files to formData
      fileList.forEach(file => {
        if (file.originFileObj) {
          formData.append('images', file.originFileObj);
        }
      });

      const endpoint = editingFormation ? `/api/formations/${editingFormation.id}` : '/api/formations';
      const method = editingFormation ? 'put' : 'post';

      const response = await apiClient[method](endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        signal: controller.signal
      });

      message.success(`Formation ${editingFormation ? 'updated' : 'created'} successfully`);
      fetchFormations();
      setIsModalVisible(false);
      form.resetFields();
      setFileList([]);
      setImageUrls(['']);
    } catch (error) {
      message.error(error.response?.data?.message || error.message ||
        `Failed to ${editingFormation ? 'update' : 'create'} formation`);
    } finally {
      setLoading(prev => ({ ...prev, modal: false }));
      controller.abort();
    }
  };

  // Delete formation
  const handleDelete = async (id) => {
    try {
      setLoading(prev => ({ ...prev, delete: id }));
      await apiClient.delete(`/api/formations/${id}`);
      message.success('Formation deleted successfully');
      fetchFormations();
    } catch (error) {
      message.error(error.response?.data?.message || error.message || 'Failed to delete formation');
    } finally {
      setLoading(prev => ({ ...prev, delete: null }));
    }
  };

  // View formation details
  const handleViewDetails = (formation) => {
    const parseCustomDate = (dateStr) => {
      if (!dateStr) return null;
      const [day, month, year] = dateStr.split('-');
      return new Date(`${year}-${month}-${day}`);
    };

    const formatDate = (date) => {
      if (!date) return 'N/A';
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    };

    Modal.info({
      title: formation.titre,
      content: (
        <div>
          <p><strong>Description:</strong> {formation.description || 'N/A'}</p>
          <p><strong>Start Date:</strong> {formatDate(parseCustomDate(formation.dateDebut))}</p>
          <p><strong>End Date:</strong> {formatDate(parseCustomDate(formation.dateFin))}</p>
          <p><strong>Price:</strong> {formation.prix} DT</p>
          <p><strong>Level:</strong> {formation.niveau}</p>
          <p><strong>Status:</strong> {formation.etatFormation}</p>
          {formation.images?.length > 0 && (
            <div>
              <strong>Images:</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                {formation.images.map((img, index) => (
                  <img
                    key={index}
                    src={img}
                    alt={`Formation ${index}`}
                    style={{ width: '100px', height: 'auto' }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ),
      width: 600,
    });
  };

  // Handle edit click
  const handleEditClick = (formation) => {
    setEditingFormation(formation);
    
    // Process image URLs - remove base URL if present to show just the path
    const processedImageUrls = formation.images?.length > 0 
      ? formation.images.map(img => 
          img.replace(apiClient.defaults.baseURL, '')
        ) 
      : [''];
    
    setImageUrls([...processedImageUrls, '']);

    form.setFieldsValue({
      titre: formation.titre,
      description: formation.description,
      dateRange: [moment(formation.dateDebut, 'DD-MM-YYYY'), moment(formation.dateFin, 'DD-MM-YYYY')],
      prix: formation.prix,
      niveau: formation.niveau
    });
    setIsModalVisible(true);
  };

  // Handle file upload
  const handleUploadChange = ({ fileList }) => {
    setFileList(fileList);
  };

  // Handle URL input changes
  const handleUrlChange = (index, value) => {
    const newUrls = [...imageUrls];
    newUrls[index] = value;
    setImageUrls(newUrls);
  };

  // Add new URL input field
  const addUrlField = () => {
    setImageUrls([...imageUrls, '']);
  };

  // Remove URL input field
  const removeUrlField = (index) => {
    const newUrls = [...imageUrls];
    newUrls.splice(index, 1);
    setImageUrls(newUrls);
  };

  // Handle pagination change
  const handlePaginationChange = (page, pageSize) => {
    setPagination(prev => ({ ...prev, current: page, pageSize }));
    fetchFormations({ page: page - 1, size: pageSize });
  };

  // Format date range display
  const formatDateRange = (start, end) => {
    const startDate = moment(start, 'DD-MM-YYYY');
    const endDate = moment(end, 'DD-MM-YYYY');

    if (startDate.year() === endDate.year()) {
      if (startDate.month() === endDate.month()) {
        return `${startDate.format('DD')}-${endDate.format('DD MMM YYYY')}`;
      }
      return `${startDate.format('DD MMM')}-${endDate.format('DD MMM YYYY')}`;
    }
    return `${startDate.format('DD MMM YYYY')} - ${endDate.format('DD MMM YYYY')}`;
  };

  return (
    <div className="all-formations-container">
      <div className="formations-header">
        <h2>Toutes les formations</h2>

        <Space>
          <CartButton
            user={user}
            cartItems={cartItems}
            onCartUpdate={setCartItems}
            forSessionEvent={false}
          />

          {user?.role === 'FORMATEUR' && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingFormation(null);
                form.resetFields();
                setImageUrls(['']);
                setIsModalVisible(true);
              }}
              loading={loading.table}
            >
              Créer une formation
            </Button>
          )}
        </Space>
      </div>

      <div className="formations-filters">
        <Space size="large">
          <Input
            placeholder="Rechercher des formations"
            prefix={<SearchOutlined />}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            style={{ width: 300 }}
            allowClear
          />

          <RangePicker
            onChange={(dates) => setDateRange(dates)}
            style={{ width: 300 }}
          />
        </Space>
      </div>

      <Spin spinning={loading.table} tip="Chargement...">
        {formations.length === 0 ? (
          <div className="no-formations">
            <Card>
              <Meta
                title="Aucune formation disponible"
                description="Aucune formation ne correspond à vos critères de recherche."
              />
            </Card>
          </div>
        ) : (
          <>
            <Row gutter={[24, 48]} className="formations-grid">
              {formations.map(formation => (
                <Col key={formation.id} xs={24} sm={24} md={12} lg={12} xl={12}>
                  <Badge.Ribbon
                    text={formation.etatFormation}
                    color={
                      formation.etatFormation === 'en cours' ? 'green' :
                        formation.etatFormation === 'terminée' ? 'red' : 'blue'
                    }
                    placement="start"
                  >
                    <Card
                      hoverable
                      className="formation-card"
                      cover={
                        <div className="formation-cover">
                          {formation.images?.length > 0 ? (
                            <img
                              alt={formation.titre}
                              src={formation.images[0]}
                              className="formation-image"
                            />
                          ) : (
                            <div className="formation-image-placeholder">
                              <span>Pas d'image disponible</span>
                            </div>
                          )}
                          <div className="formation-level-tag">
                            <Tag color={
                              formation.niveau === 'DEBUTANT' ? 'blue' :
                                formation.niveau === 'INTERMEDIAIRE' ? 'orange' : 'red'
                            }>
                              {formation.niveau}
                            </Tag>
                          </div>
                        </div>
                      }
                      actions={isOwner(formation) ? [
                        <Tooltip title="Modifier">
                          <EditOutlined key="edit" onClick={() => handleEditClick(formation)} />
                        </Tooltip>,
                        <Tooltip title="Supprimer">
                          <Popconfirm
                            title="Êtes-vous sûr de vouloir supprimer cette formation?"
                            onConfirm={() => handleDelete(formation.id)}
                            okText="Oui"
                            cancelText="Non"
                          >
                            <DeleteOutlined key="delete" style={{ color: 'red' }} />
                          </Popconfirm>
                        </Tooltip>
                      ] : [
                        <ParticipateButton
                          formation={formation}
                          user={user}
                          onCartUpdate={setCartItems}
                          cartItems={cartItems}
                          forSessionEvent={false}
                        />
                      ]}
                    >
                      <div className="formation-content">
                        <h3 className="formation-title">{formation.titre}</h3>

                        <div className="formation-meta">
                          <div className="formation-meta-item">
                            <CalendarOutlined className="meta-icon" />
                            <span>{formatDateRange(formation.dateDebut, formation.dateFin)}</span>
                          </div>
                          <div className="formation-meta-item">
                            <span> 💸
                              {formation.prix} DT
                              {formation.couponResponse && (
                                <span className="discount-badge">
                                  <Tag color="green" style={{ marginLeft: '8px' }}>
                                    -{formation.couponResponse.discount}%
                                  </Tag>
                                </span>
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="formation-description">
                          {formation.description?.length > 100
                            ? `${formation.description.substring(0, 100)}...`
                            : formation.description}
                        </div>

                        <div className="formation-footer">
                          <Button
                            type="link"
                            onClick={() => handleViewDetails(formation)}
                            className="view-details-btn"
                          >
                            Voir détails
                          </Button>
                          <div className="formation-rating">
                            <StarFilled style={{ color: '#faad14' }} />
                            <span>4.8</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </Badge.Ribbon>
                </Col>
              ))}
            </Row>

            <div className="formations-pagination">
              <Pagination
                current={pagination.current}
                pageSize={pagination.pageSize}
                total={pagination.total}
                onChange={handlePaginationChange}
                showSizeChanger
                showQuickJumper
                disabled={loading.table}
              />
            </div>
          </>
        )}
      </Spin>

      {/* Formation Modal (for create/edit) */}
      <Modal
        destroyOnClose
        title={editingFormation ? 'Modifier Formation' : 'Créer Nouvelle Formation'}
        open={isModalVisible}
        onOk={() => form.submit()}
        onCancel={() => {
          setIsModalVisible(false);
          setFileList([]);
          setImageUrls(['']);
        }}
        confirmLoading={loading.modal}
        width={700}
        footer={[
          <Button key="back" onClick={() => setIsModalVisible(false)}>
            Annuler
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={loading.modal}
            onClick={() => form.submit()}
          >
            {editingFormation ? 'Mettre à jour' : 'Créer'}
          </Button>,
        ]}
      >
        <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="titre" label="Titre" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="prix" label="Prix (DT)" rules={[{ required: true, type: 'number', min: 0 }]}>
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="niveau" label="Niveau" rules={[{ required: true }]}>
                <Select options={levels} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="dateRange" label="Période" rules={[{ required: true }]}>
                <RangePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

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
                      fileList={fileList}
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
                  label: 'Ajouter URLs',
                  children: (
                    <>
                      {imageUrls.map((url, index) => (
                        <div key={index} style={{ display: 'flex', marginBottom: 8 }}>
                          <Input
                            placeholder="Entrer URL d'image (ex: /uploads/filename.jpg)"
                            value={url}
                            onChange={(e) => handleUrlChange(index, e.target.value)}
                            prefix={<LinkOutlined />}
                            style={{ flex: 1 }}
                          />
                          {index === imageUrls.length - 1 ? (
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
                      <Text type="secondary">
                        Pour les images uploadées sur le serveur, entrez le chemin commençant par /uploads/
                      </Text>
                    </>
                  ),
                },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AllFormations;