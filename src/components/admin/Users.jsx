import React, { useState, useEffect, useCallback } from 'react';
import {
  Table,
  Space,
  Button,
  message,
  Input,
  Row,
  Col,
  Modal,
  Form,
  Select,
  Upload,
  Typography,
  Popconfirm,
  Switch,
  Tag,
  Image
} from 'antd';
import {
  UserOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  PlusOutlined,
  CheckOutlined,
  CloseOutlined,
  UploadOutlined
} from '@ant-design/icons';
import apiClient from '../hooks-personaliser/apiClient';
import { useLocation } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';

const { Option } = Select;
const { Text } = Typography;

export const Users = ({ user }) => {
  const { addNotification } = useNotifications();
  const location = useLocation();
  const [roleFilter, setRoleFilter] = useState(null);
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState({
    table: false,
    modal: false,
    delete: null,
    toggle: null
  });
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form] = Form.useForm();
  const [previewImage, setPreviewImage] = useState('');
  const [previewVisible, setPreviewVisible] = useState(false);
  const [fileList, setFileList] = useState([]);

  // Role options
  const roles = [
    { value: 'ADMIN', label: 'Admin' },
    { value: 'FORMATEUR', label: 'Formateur' },
    { value: 'PARTICIPANT', label: 'Participant' },
  ];

  // Fetch users from API
  const fetchUsers = useCallback(async (filter) => {
    let isMounted = true;
    const controller = new AbortController();

    try {
      setLoading(prev => ({ ...prev, table: true }));

      const response = filter
        ? await apiClient.post('/api/users/allByRole', filter, {
          headers: { 'Content-Type': 'text/plain' },
        })
        : await apiClient.get('/api/users/all', {
          signal: controller.signal
        });

      if (!isMounted) return;

      const users = response.data.data || [];

      if (filter && users.length === 0) {
        message.info({
          content: `No ${filter.toLowerCase()}s found`,
          key: 'emptyResults'
        });
      }

      // Process image URLs to ensure they are complete
      const processedUsers = users.map(user => ({
        ...user,
        imgUrl: user.imgUrl ?
          (user.imgUrl.startsWith('http') ? user.imgUrl : `${apiClient.defaults.baseURL}${user.imgUrl}`)
          : null
      }));

      setUsers(processedUsers);
      setFilteredUsers(processedUsers);

    } catch (error) {
      if (!isMounted || error.name === 'AbortError') return;
      message.error(error.response?.data?.message || 'Failed to fetch users');
    } finally {
      if (isMounted) setLoading(prev => ({ ...prev, table: false }));
    }

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  // Set role filter from location state
  useEffect(() => {
    const role = location.state?.role || null;
    setRoleFilter(role);
    fetchUsers(role);
  }, [location.state, fetchUsers]);

  // Handle image upload
  const handleUploadChange = ({ fileList }) => {
    setFileList(fileList);
  };

  // Handle image preview
  const handlePreview = async (file) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj);
    }
    setPreviewImage(file.url || file.preview);
    setPreviewVisible(true);
  };

  // Helper function to convert file to base64
  const getBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  };

  // Update the table title based on the role filter
  const getTableTitle = () => {
    switch (roleFilter) {
      case 'ADMIN': return 'Admin Management';
      case 'FORMATEUR': return 'Formateur Management';
      case 'PARTICIPANT': return 'Participant Management';
      default: return 'User Management';
    }
  };

  // Table columns
  const columns = [
    {
      title: 'Avatar',
      dataIndex: 'imgUrl',
      key: 'avatar',
      render: (imgUrl, record) => (
        <Image
          src={imgUrl || `https://ui-avatars.com/api/?name=${record.nomEtPrenom}&background=random`}
          alt="User Avatar"
          width={32}
          height={32}
          style={{ borderRadius: '50%' }}
          preview={false}
        />
      ),
    },
    {
      title: 'Name',
      dataIndex: 'nomEtPrenom',
      key: 'name',
      sorter: (a, b) => a.nomEtPrenom.localeCompare(b.nomEtPrenom),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      filters: roles.map(role => ({ text: role.label, value: role.value })),
      onFilter: (value, record) => record.role === value,
      render: (role) => (
        <Tag color={
          role === 'ADMIN' ? 'red' :
            role === 'FORMATEUR' ? 'orange' : 'green'
        }>
          {role}
        </Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'isActive',
      key: 'status',
      render: (isActive, record) => (
        <Switch
          checked={isActive}
          onChange={(checked) => handleToggleUser(record.email, checked)}
          loading={loading.toggle === record.email}
          checkedChildren={<CheckOutlined />}
          unCheckedChildren={<CloseOutlined />}
          style={{
            backgroundColor: isActive ? '#27BBE2' : undefined,
          }}
        />
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Space size="middle">
          <Button
            icon={<EditOutlined />}
            onClick={() => handleEditClick(record)}
            disabled={!record.isActive}
          />
          <Popconfirm
            title="Are you sure to delete this user?"
            onConfirm={() => handleDelete(record.email)}
            okText="Yes"
            cancelText="No"
            placement="topRight"
            disabled={!record.isActive}
          >
            <Button
              danger
              icon={<DeleteOutlined />}
              loading={loading.delete === record.email}
              disabled={!record.isActive || loading.delete === record.email}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // Search handler
  const handleSearch = (e) => {
    const value = e.target.value;
    if (value) {
      const filtered = users.filter(user =>
        user.nomEtPrenom.toLowerCase().includes(value.toLowerCase()) ||
        user.email.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredUsers(filtered);
    } else {
      setFilteredUsers(users);
    }
  };

  // Toggle user active status
  const handleToggleUser = async (email, isActive) => {
    try {
      setLoading((prev) => ({ ...prev, toggle: email }));

      // Optimistically update the UI
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.email === email ? { ...user, isActive } : user
        )
      );
      setFilteredUsers(prevUsers =>
        prevUsers.map(user =>
          user.email === email ? { ...user, isActive } : user
        )
      );

      const response = await apiClient.put('/api/users/userState', {
        email,
        isActive,
      });

      if (response.status === 200) {
        const action = isActive ? 'activated' : 'deactivated';
        message.success(`User ${action} successfully`);
        addNotification({
          message: `User ${email} was ${action}`,
          timestamp: new Date().toISOString(),
          data: {
            userEmail: email,
            isActive
          },
        });
      } else {
        throw new Error(response.data.message || 'Failed to update user status');
      }

    } catch (error) {
      message.error(error.response?.data?.message || error.message || 'Failed to update user status');
      console.error('Error:', error);
      fetchUsers(roleFilter);
    } finally {
      setLoading((prev) => ({ ...prev, toggle: null }));
    }
  };

  // Handle edit button click
  const handleEditClick = (user) => {
    setEditingUser(user);
    form.setFieldsValue({
      ...user,
      password: undefined,
    });

    // Set the fileList with the current user's image if it exists
    if (user.imgUrl) {
      setFileList([{
        uid: '-1',
        name: 'current-image',
        status: 'done',
        url: user.imgUrl,
      }]);
    } else {
      setFileList([]);
    }

    setIsModalVisible(true);
  };

  // Handle delete user
  const handleDelete = async (email) => {
    try {
      setLoading((prev) => ({ ...prev, delete: email }));
      const response = await apiClient.delete(`/api/users/${email}`);
      if (response.status === 200) {
        message.success('User deleted successfully');
        addNotification({
          message: `User ${email} was deleted`,
          timestamp: new Date().toISOString(),
          data: {
            userEmail: email,
            action: 'delete'
          }
        });
        fetchUsers(roleFilter);
      } else {
        throw new Error(response.data.message || 'Failed to delete user');
      }
    } catch (error) {
      message.error(error.response?.data?.message || error.message || 'Failed to delete user');
      console.error('Error:', error);
    } finally {
      setLoading((prev) => ({ ...prev, delete: null }));
    }
  };

  // Validation functions
  const validateName = (_, value) => {
    if (!value) return Promise.reject('Please input the full name!');
    if (value.length < 3) return Promise.reject('Name must be at least 3 characters!');
    if (/[0-9]/.test(value)) return Promise.reject('Numbers are not allowed!');
    if (/[^a-zA-Z\s]/.test(value)) return Promise.reject('Special characters are not allowed!');
    return Promise.resolve();
  };

  const validateEmail = (_, value) => {
    const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
    if (!value) return Promise.reject('Please input the email!');
    if (!emailRegex.test(value)) return Promise.reject('Invalid email format!');
    return Promise.resolve();
  };

  const validatePassword = (_, value) => {
    if (editingUser && !value) return Promise.resolve();
    if (!value) return Promise.reject('Please input the password!');
    if (value.length < 8) return Promise.reject('Minimum 8 characters!');
    if (!/[0-9]/.test(value)) return Promise.reject('At least one number!');
    if (!/[A-Z]/.test(value)) return Promise.reject('At least one uppercase!');
    if (!/[a-z]/.test(value)) return Promise.reject('At least one lowercase!');
    if (!/[^A-Za-z0-9]/.test(value)) return Promise.reject('At least one special character!');
    return Promise.resolve();
  };

  // Handle form submission
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading((prev) => ({ ...prev, modal: true }));

      const formData = new FormData();

      // Prepare userDTO with imgUrl (null if image was removed)
      const userDTO = {
        email: values.email,
        nomEtPrenom: values.nomEtPrenom,
        role: values.role,
        password: values.password || undefined,
        imgUrl: fileList.length === 0 ? null : editingUser?.imgUrl
      };

      formData.append('userDTO', new Blob([JSON.stringify(userDTO)], {
        type: 'application/json',
      }));

      // Handle images - send empty array if image was removed
      if (fileList.length === 0) {
        // Explicitly append empty array for images when removing
        formData.append('images', new Blob([], { type: 'application/json' }));
      } else if (fileList[0]?.originFileObj) {
        // Append the new image file
        formData.append('images', fileList[0].originFileObj);
      }

      const endpoint = editingUser
        ? `/api/users/${editingUser.email}`
        : '/api/users/add';

      const method = editingUser ? 'put' : 'post';

      const response = await apiClient[method](endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.status === 200 || response.status === 201) {
        message.success(`User ${editingUser ? 'updated' : 'created'} successfully`);
        fetchUsers(roleFilter);
        setIsModalVisible(false);
        form.resetFields();
        setFileList([]);
      }
    } catch (error) {
      if (error.response?.status === 400) {
        const errors = error.response.data.errors || {};
        Object.keys(errors).forEach((key) => {
          form.setFields([{ name: key, errors: [errors[key]] }]);
        });
        message.error('Please fix the form errors');
      } else {
        message.error(error.response?.data?.message || error.message || 'Operation failed');
      }
      console.error('Error:', error);
    } finally {
      setLoading((prev) => ({ ...prev, modal: false }));
    }
  };

  // Handle modal cancel
  const handleCancel = () => {
    setIsModalVisible(false);
    form.resetFields();
    setFileList([]);
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{
        marginBottom: '16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Text strong style={{ fontSize: '20px' }}>
          <UserOutlined /> {getTableTitle()}
        </Text>
        <div>
          <Input
            placeholder="Search users..."
            prefix={<SearchOutlined />}
            onChange={handleSearch}
            style={{ width: 300, marginRight: '16px' }}
            allowClear
          />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingUser(null);
              form.resetFields();
              setFileList([]);
              setIsModalVisible(true);
            }}
            style={{
              backgroundColor: '#27BBE2',
              borderColor: '#27BBE2',
            }}
          >
            Add User
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        dataSource={filteredUsers}
        loading={loading.table}
        rowKey="email"
        pagination={{ pageSize: 10 }}
        scroll={{ x: true }}
        key={roleFilter || 'all'}
      />

      <Modal
        destroyOnClose
        title={editingUser ? 'Edit User' : 'Add New User'}
        open={isModalVisible}
        onOk={handleSubmit}
        onCancel={handleCancel}
        confirmLoading={loading.modal}
        width={700}
        okText={editingUser ? 'Update' : 'Create'}
        forceRender
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="nomEtPrenom"
                label="Full Name"
                rules={[{ validator: validateName }]}
                validateTrigger="onBlur"
              >
                <Input placeholder="John Doe" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="email"
                label="Email"
                rules={[{ validator: validateEmail }]}
                validateTrigger="onBlur"
              >
                <Input placeholder="user@example.com" disabled={!!editingUser} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="password"
                label="Password"
                rules={[
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      return validatePassword(_, value);
                    },
                  }),
                ]}
                validateTrigger="onBlur"
              >
                <Input.Password placeholder={editingUser ? 'Leave blank to keep current' : '••••••••'} />
              </Form.Item>
              {!editingUser && (
                <div style={{ marginTop: '-16px', marginBottom: '16px', fontSize: '12px' }}>
                  <Text type="secondary">Must include: uppercase, lowercase, number, special character</Text>
                </div>
              )}
            </Col>
            <Col span={12}>
              <Form.Item
                name="role"
                label="Role"
                rules={[{ required: true, message: 'Please select a role!' }]}
              >
                <Select placeholder="Select role">
                  {roles.map((role) => (
                    <Option key={role.value} value={role.value}>
                      {role.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Profile Image">
            <Upload
              name="avatar"
              listType="picture-card"
              fileList={fileList}
              onChange={({ fileList: newFileList }) => {
                // If user removes the image, set empty array
                if (newFileList.length === 0) {
                  setFileList([]);
                } else {
                  // Otherwise update with new file list
                  setFileList(newFileList);
                }
              }}
              beforeUpload={() => false}
              maxCount={1}
              accept="image/*"
              onPreview={handlePreview}
              onRemove={() => {
                setFileList([]);
                return true;
              }}
            >
              {fileList.length >= 1 ? null : (
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>Upload</div>
                </div>
              )}
            </Upload>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        destroyOnClose
        open={previewVisible}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
      >
        <img alt="preview" style={{ width: '100%' }} src={previewImage} />
      </Modal>
    </div>
  );
};