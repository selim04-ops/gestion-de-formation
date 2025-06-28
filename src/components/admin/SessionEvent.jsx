import { useState, useEffect } from 'react';
import { Table, Input, Button, Space, Modal, Form, Select, DatePicker, message, Tag, Tooltip, Upload, Image } from 'antd';
import { SearchOutlined, PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import moment from 'moment';
import './SessionEvent.css';
import apiClient from '../hooks-personaliser/apiClient';

const { Option } = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

const SessionEvent = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [activeTab, setActiveTab] = useState('sessions');
    const [form] = Form.useForm();
    const [formations, setFormations] = useState([]);
    const [formateurs, setFormateurs] = useState([]);
    const [participants, setParticipants] = useState([]);
    const [selectedFormateurs, setSelectedFormateurs] = useState([]);
    const [selectedFormations, setSelectedFormations] = useState([]);
    const [showFormateurSelect, setShowFormateurSelect] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [addingFormateur, setAddingFormateur] = useState(false);
    const [addingParticipant, setAddingParticipant] = useState(false);
    const [addingFormation, setAddingFormation] = useState(false);
    const [fileList, setFileList] = useState([]);
    const [imageUrls, setImageUrls] = useState([]);

    useEffect(() => {
        fetchData();
        fetchFormations();
        fetchFormateurs();
        fetchParticipants();
    }, [activeTab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const response = await apiClient.get("/api/session-events", {
                params: { type: activeTab === 'sessions' ? 'SESSION' : 'EVENT' }
            });
            const baseUrl = apiClient.defaults?.baseURL || process.env.REACT_APP_API_URL;

            const processedData = (response.data.data || []).map(item => ({
                ...item,
                id: item.id || Math.random().toString(36).substr(2, 9),
                titre: item.titre || 'Untitled',
                description: item.description || 'No description',
                lieu: item.lieu || 'Location not specified',
                type: item.type || 'SESSION',
                formateurs: item.formateurIds ? item.formateurIds.map(id => ({ id })) : [],
                participants: item.participantIds ? item.participantIds.map(id => ({ id })) : [],
                formations: item.formationIds ? item.formationIds.map(id => ({ id })) : [],
                dateDebut: item.dateDebut || new Date(),
                dateFin: item.dateFin || new Date(),
                capaciteMax: item.capaciteMax || 0,
                images: item.images
                    ? item.images.map(img =>
                        img.startsWith('http') ? img : `${baseUrl}${img.startsWith('/') ? '' : '/'}${img}`
                    )
                    : []
            }));

            setData(processedData);
        } catch (error) {
            message.error('Error fetching data');
            console.error('Error details:', error.response?.data || error.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchFormations = async () => {
        try {
            const response = await apiClient.get("/api/formations");
            setFormations(response.data.data?.data || []);
        } catch (error) {
            message.error('Error fetching formations');
            console.error('Error details:', error.response?.data || error.message);
        }
    };

    const fetchFormateurs = async () => {
        try {
            const response = await apiClient.post("/api/users/allByRole", "FORMATEUR", {
                headers: { 'Content-Type': 'application/json' }
            });
            setFormateurs(response.data?.data || []);
        } catch (error) {
            message.error('Error fetching formateurs');
            console.error('Error details:', error.response?.data || error.message);
        }
    };

    const fetchParticipants = async () => {
        try {
            const response = await apiClient.post("/api/users/allByRole", "PARTICIPANT", {
                headers: { 'Content-Type': 'application/json' }
            });
            setParticipants(response.data?.data || []);
        } catch (error) {
            message.error('Error fetching participants');
            console.error('Error details:', error.response?.data || error.message);
        }
    };

    const handleSearch = (value) => {
        setSearchText(value || '');
    };

    const filteredData = data.filter(item => {
        const searchLower = (searchText || '').toLowerCase();
        return (
            (item.titre || '').toLowerCase().includes(searchLower) ||
            (item.description || '').toLowerCase().includes(searchLower) ||
            (item.lieu || '').toLowerCase().includes(searchLower) ||
            (item.type || '').toLowerCase().includes(searchLower)
        );
    });

    const showModal = () => {
        setIsModalVisible(true);
        setEditingId(null);
        form.resetFields();
        setSelectedFormateurs([]);
        setSelectedFormations([]);
        setShowFormateurSelect(false);
        setFileList([]);
        setImageUrls([]);
    };

    const beforeUpload = (file) => {
        const isImage = file.type.startsWith('image/');
        if (!isImage) {
            message.error('You can only upload image files!');
        }
        return isImage;
    };

    const handleUploadChange = ({ fileList: newFileList }) => {
        setFileList(newFileList);
    };

    const handleOk = async () => {
        try {
            setLoading(true);
            const values = await form.validateFields();

            const sessionEventData = {
                ...values,
                type: activeTab === 'sessions' ? 'SESSION' : 'EVENT',
                formateurIds: selectedFormateurs,
                formationIds: selectedFormations,
                images: imageUrls.length > 0 ? imageUrls : [],
                dateRange: undefined
            };

            if (values.dateRange && values.dateRange.length === 2) {
                sessionEventData.dateDebut = values.dateRange[0].toISOString();
                sessionEventData.dateFin = values.dateRange[1].toISOString();
            }

            const formData = new FormData();
            formData.append('sessionEventDTO', new Blob([JSON.stringify(sessionEventData)], {
                type: 'application/json'
            }));

            fileList.forEach(file => {
                if (file.originFileObj && !file.url) {
                    formData.append('images', file.originFileObj);
                }
            });

            const url = editingId
                ? `/api/session-events/${editingId}`
                : `/api/session-events`;

            const method = editingId ? 'put' : 'post';

            const response = await apiClient[method](url, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (response.data.success) {
                message.success(`${activeTab === 'sessions' ? 'Session' : 'Event'} ${editingId ? 'updated' : 'created'} successfully`);
                setIsModalVisible(false);
                fetchData();
            } else {
                throw new Error(response.data.message || 'Request failed');
            }
        } catch (error) {
            console.error('Error:', error);
            message.error(error.response?.data?.message || error.message || `Error ${editingId ? 'updating' : 'creating'} session/event`);
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        form.resetFields();
        setSelectedFormateurs([]);
        setSelectedFormations([]);
        setEditingId(null);
        setFileList([]);
        setImageUrls([]);
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setSearchText('');
    };

    const handleAddFormateur = (sessionId) => {
        let selectedFormateurs = [];

        Modal.confirm({
            title: 'Add Formateur',
            width: 600,
            content: (
                <Select
                    mode="multiple"
                    style={{ width: '100%' }}
                    placeholder="Select formateurs"
                    onChange={(value) => {
                        selectedFormateurs = value;
                    }}
                >
                    {formateurs.map(f => (
                        <Option key={f.id} value={f.id}>
                            {f.nomEtPrenom || 'Unknown'}
                        </Option>
                    ))}
                </Select>
            ),
            okText: 'Confirm',
            cancelText: 'Cancel',
            maskClosable: true,
            okButtonProps: { loading: addingFormateur },
            onOk: async () => {
                try {
                    setAddingFormateur(true);
                    if (!selectedFormateurs || selectedFormateurs.length === 0) {
                        message.warning('Please select at least one formateur');
                        return Promise.reject(new Error('No formateurs selected'));
                    }

                    await apiClient.post(
                        `/api/session-events/${sessionId}/formateurs`,
                        selectedFormateurs,
                        {
                            headers: { 'Content-Type': 'application/json' }
                        }
                    );

                    message.success('Formateurs added successfully');
                    fetchData();
                } catch (error) {
                    console.error('Error adding formateurs:', error);
                    const errorMsg = error.response?.data?.message ||
                        error.message ||
                        'Failed to add formateurs';
                    message.error(`Error: ${errorMsg}`);
                    return Promise.reject(error);
                } finally {
                    setAddingFormateur(false);
                }
            }
        });
    };

    const handleAddParticipant = (sessionId) => {
        let selectedParticipants = [];

        Modal.confirm({
            title: 'Add Participant',
            width: 600,
            content: (
                <Select
                    mode="multiple"
                    style={{ width: '100%' }}
                    placeholder="Select participants"
                    onChange={(value) => {
                        selectedParticipants = value;
                    }}
                >
                    {participants.map(p => (
                        <Option key={p.id} value={p.id}>
                            {p.nomEtPrenom || 'Unknown'}
                        </Option>
                    ))}
                </Select>
            ),
            okText: 'Confirm',
            cancelText: 'Cancel',
            maskClosable: true,
            okButtonProps: { loading: addingParticipant },
            onOk: async () => {
                try {
                    setAddingParticipant(true);
                    if (!selectedParticipants || selectedParticipants.length === 0) {
                        message.warning('Please select at least one participant');
                        return Promise.reject(new Error('No participants selected'));
                    }

                    await apiClient.post(
                        `/api/session-events/${sessionId}/participants`,
                        selectedParticipants,
                        {
                            headers: { 'Content-Type': 'application/json' }
                        }
                    );

                    message.success('Participants added successfully');
                    fetchData();
                } catch (error) {
                    console.error('Error adding participants:', error);
                    const errorMsg = error.response?.data?.message ||
                        error.message ||
                        'Failed to add participants';
                    message.error(`Error: ${errorMsg}`);
                    return Promise.reject(error);
                } finally {
                    setAddingParticipant(false);
                }
            }
        });
    };

    const handleAddFormation = (sessionId) => {
        let selectedFormations = [];

        Modal.confirm({
            title: 'Add Formation',
            width: 600,
            content: (
                <Select
                    mode="multiple"
                    style={{ width: '100%' }}
                    placeholder="Select formations"
                    onChange={(value) => {
                        selectedFormations = value;
                    }}
                >
                    {formations.map(f => (
                        <Option key={f.id} value={f.id}>{f.titre || 'Untitled Formation'}</Option>
                    ))}
                </Select>
            ),
            okText: 'Confirm',
            cancelText: 'Cancel',
            maskClosable: true,
            okButtonProps: { loading: addingFormation },
            onOk: async () => {
                try {
                    setAddingFormation(true);
                    if (!selectedFormations || selectedFormations.length === 0) {
                        message.warning('Please select at least one formation');
                        return Promise.reject(new Error('No formations selected'));
                    }

                    await apiClient.post(
                        `/api/session-events/${sessionId}/formations`,
                        selectedFormations,
                        {
                            headers: { 'Content-Type': 'application/json' }

                        }
                    );

                    message.success('Formations added successfully');
                    fetchData();
                } catch (error) {
                    console.error('Error adding formations:', error);
                    const errorMsg = error.response?.data?.message ||
                        error.message ||
                        'Failed to add formations';
                    message.error(`Error: ${errorMsg}`);
                    return Promise.reject(error);
                } finally {
                    setAddingFormation(false);
                }
            }
        });
    };

    const handleEdit = (record) => {
        form.setFieldsValue({
            ...record,
            dateRange: [
                record.dateDebut ? moment(record.dateDebut) : null,
                record.dateFin ? moment(record.dateFin) : null
            ],
            formationIds: record.formations?.map(f => f.id) || [],
            formateurIds: record.formateurs?.map(f => f.id) || []
        });

        setSelectedFormateurs(record.formateurs?.map(f => f.id) || []);
        setSelectedFormations(record.formations?.map(f => f.id) || []);
        setEditingId(record.id);
        setIsModalVisible(true);
        setShowFormateurSelect(true);

        if (record.images && record.images.length > 0) {
            setImageUrls(record.images);
            const existingFiles = record.images.map((url, index) => ({
                uid: `-${index}`,
                name: `image-${index}.jpg`,
                status: 'done',
                url: url
            }));
            setFileList(existingFiles);
        } else {
            setImageUrls([]);
            setFileList([]);
        }
    };

    const handleDelete = async (id) => {
        Modal.confirm({
            title: 'Confirm Delete',
            content: 'Are you sure you want to delete this item?',
            okText: 'Delete',
            okType: 'danger',
            cancelText: 'Cancel',
            onOk: async () => {
                try {
                    await apiClient.delete(`/api/session-events/${id}`);
                    message.success('Deleted successfully');
                    fetchData();
                } catch (error) {
                    message.error('Error deleting');
                    console.error('Error details:', error.response?.data || error.message);
                }
            }
        });
    };

    const getNameById = (id, array) => {
        const item = array.find(item => item.id === id);
        return item ? item.nomEtPrenom || item.titre || 'Unknown' : 'Unknown';
    };

    const columns = [
        {
            title: 'Title',
            dataIndex: 'titre',
            key: 'titre',
            sorter: (a, b) => (a.titre || '').localeCompare(b.titre || ''),
            render: (text) => <strong>{text || 'Untitled'}</strong>
        },
        {
            title: 'Description',
            dataIndex: 'description',
            key: 'description',
            render: (text) => <span className="description-cell">{(text || 'No description').length > 50 ? `${(text || '').substring(0, 50)}...` : text || 'No description'}</span>,
        },
        {
            title: 'Type',
            dataIndex: 'type',
            key: 'type',
            render: (text) => (
                <Tag color={text === 'SESSION' ? 'blue' : 'green'}>
                    {(text || 'SESSION').toLowerCase()}
                </Tag>
            ),
            filters: [
                { text: 'Session', value: 'SESSION' },
                { text: 'Event', value: 'EVENT' },
            ],
            onFilter: (value, record) => record.type === value,
        },
        {
            title: 'Date Range',
            key: 'dateRange',
            render: (_, record) => (
                <span className="date-range">
                    {record.dateDebut ? moment(record.dateDebut).format('DD/MM/YYYY') : 'N/A'}
                    <br />
                    {record.dateFin ? moment(record.dateFin).format('DD/MM/YYYY') : 'N/A'}
                </span>
            ),
            sorter: (a, b) => new Date(a.dateDebut) - new Date(b.dateDebut),
        },
        {
            title: 'Location',
            dataIndex: 'lieu',
            key: 'lieu',
            render: (text) => text || 'Location not specified',
        },
        {
            title: 'Capacity',
            dataIndex: 'capaciteMax',
            key: 'capaciteMax',
            render: (text) => text || 0,
            sorter: (a, b) => (a.capaciteMax || 0) - (b.capaciteMax || 0),
        },
        {
            title: 'Formateurs',
            key: 'formateurs',
            render: (_, record) => (
                <div className="formateurs-cell">
                    <Tooltip
                        title={
                            <div>
                                {record.formateurs?.length > 0 ? (
                                    record.formateurs.map(formateur => (
                                        <div key={formateur.id}>
                                            {getNameById(formateur.id, formateurs)}
                                        </div>
                                    ))
                                ) : (
                                    <div>No formateurs assigned</div>
                                )}
                            </div>
                        }
                    >
                        <Tag className="count-tag">
                            {record.formateurs?.length || 0} Formateurs
                        </Tag>
                    </Tooltip>
                    <Button
                        type="text"
                        icon={<PlusOutlined />}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleAddFormateur(record.id);
                        }}
                        className="add-formateur-btn"
                    />
                </div>
            ),
        },
        {
            title: 'Participants',
            key: 'participants',
            render: (_, record) => (
                <div className="participants-cell">
                    <Tooltip
                        title={
                            <div>
                                {record.participants?.length > 0 ? (
                                    record.participants.map(participant => (
                                        <div key={participant.id}>
                                            {getNameById(participant.id, participants)}
                                        </div>
                                    ))
                                ) : (
                                    <div>No participants assigned</div>
                                )}
                            </div>
                        }
                    >
                        <Tag className="count-tag">
                            {record.participants?.length || 0} Participants
                        </Tag>
                    </Tooltip>
                    <Button
                        type="text"
                        icon={<PlusOutlined />}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleAddParticipant(record.id);
                        }}
                        className="add-participant-btn"
                    />
                </div>
            ),
        },
        {
            title: 'Formations',
            key: 'formations',
            render: (_, record) => (
                <div className="formations-cell">
                    <Tooltip
                        title={
                            <div>
                                {record.formations?.length > 0 ? (
                                    record.formations.map(formation => (
                                        <div key={formation.id}>
                                            {getNameById(formation.id, formations)}
                                        </div>
                                    ))
                                ) : (
                                    <div>No formations assigned</div>
                                )}
                            </div>
                        }
                    >
                        <Tag className="count-tag">
                            {record.formations?.length || 0} Formations
                        </Tag>
                    </Tooltip>
                    <Button
                        type="text"
                        icon={<PlusOutlined />}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleAddFormation(record.id);
                        }}
                        className="add-formation-btn"
                    />
                </div>
            ),
        },
        {
            title: 'Actions',
            key: 'actions',
            render: (_, record) => (
                <Space size="middle">
                    <Button
                        type="text"
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(record)}
                        className="edit-btn"
                    />
                    <Button
                        type="text"
                        icon={<DeleteOutlined />}
                        onClick={() => handleDelete(record.id)}
                        className="delete-btn"
                        danger
                    />
                </Space>
            ),
        },
    ];

    return (
        <div className="session-event-container">
            <div className="header-section">
                <h2>{activeTab === 'sessions' ? 'Sessions Management' : 'Events Management'}</h2>
                <div className="action-buttons">
                    <Button
                        type="primary"
                        onClick={showModal}
                        icon={<PlusOutlined />}
                    >
                        Create New
                    </Button>
                    <Button.Group>
                        <Button
                            type={activeTab === 'sessions' ? 'primary' : 'default'}
                            onClick={() => handleTabChange('sessions')}
                        >
                            Sessions
                        </Button>
                        <Button
                            type={activeTab === 'events' ? 'primary' : 'default'}
                            onClick={() => handleTabChange('events')}
                        >
                            Events
                        </Button>
                    </Button.Group>
                    <Input
                        placeholder="Search..."
                        prefix={<SearchOutlined />}
                        onChange={(e) => handleSearch(e.target.value)}
                        style={{ width: 250 }}
                        allowClear
                    />
                </div>
            </div>

            <Table
                columns={columns}
                dataSource={filteredData}
                loading={loading}
                rowKey="id"
                scroll={{ x: true }}
                bordered
                className="session-event-table"
            />

            <Modal
                title={`${editingId ? 'Edit' : 'Create New'} ${activeTab === 'sessions' ? 'Session' : 'Event'}`}
                visible={isModalVisible}
                onOk={handleOk}
                onCancel={handleCancel}
                width={700}
                footer={[
                    <Button key="back" onClick={handleCancel}>
                        Cancel
                    </Button>,
                    <Button key="submit" type="primary" onClick={handleOk}>
                        {editingId ? 'Update' : 'Create'}
                    </Button>,
                ]}
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="titre"
                        label="Title"
                        rules={[{ required: true, message: 'Please input the title!' }]}
                    >
                        <Input placeholder="Enter title" />
                    </Form.Item>

                    <Form.Item
                        name="description"
                        label="Description"
                        rules={[{ required: true, message: 'Please input the description!' }]}
                    >
                        <TextArea rows={4} placeholder="Enter description" />
                    </Form.Item>

                    <Form.Item
                        name="dateRange"
                        label="Date Range"
                        rules={[{ required: true, message: 'Please select the date range!' }]}
                    >
                        <RangePicker
                            style={{ width: '100%' }}
                            showTime={activeTab === 'events'}
                            format="DD/MM/YYYY HH:mm"
                        />
                    </Form.Item>

                    <Form.Item
                        name="lieu"
                        label="Location"
                        rules={[{ required: true, message: 'Please input the location!' }]}
                    >
                        <Input placeholder="Enter location" />
                    </Form.Item>

                    <Form.Item
                        name="capaciteMax"
                        label="Max Capacity"
                        rules={[{
                            required: true,
                            message: 'Please input the max capacity!',
                            type: 'number',
                            min: 1,
                            transform: value => Number(value)
                        }]}
                    >
                        <Input type="number" placeholder="Enter max capacity" min={1} />
                    </Form.Item>

                    <Form.Item
                        name="formationIds"
                        label="Associated Formations"
                    >
                        <Select
                            mode="multiple"
                            showSearch
                            optionFilterProp="children"
                            placeholder="Select formations"
                            value={selectedFormations}
                            onChange={setSelectedFormations}
                            filterOption={(input, option) =>
                                option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                            }
                        >
                            {formations.map(f => (
                                <Option key={f.id} value={f.id}>{f.titre || 'Untitled Formation'}</Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item name="formateurIds" label="Formateurs">
                        {showFormateurSelect ? (
                            <Select
                                mode="multiple"
                                style={{ width: '100%' }}
                                placeholder="Select formateurs"
                                value={selectedFormateurs}
                                onChange={(value) => {
                                    setSelectedFormateurs(value);
                                    form.setFieldsValue({ formateurIds: value });
                                }}
                                filterOption={(input, option) =>
                                    option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                }
                            >
                                {formateurs.map(f => (
                                    <Option key={f.id} value={f.id}>{f.nomEtPrenom || 'Unknown'}</Option>
                                ))}
                            </Select>
                        ) : (
                            <Button
                                type="dashed"
                                icon={<PlusOutlined />}
                                onClick={() => setShowFormateurSelect(true)}
                                block
                            >
                                Add Formateurs
                            </Button>
                        )}
                    </Form.Item>

                    <Form.Item label="Upload Images">
                        <Upload
                            beforeUpload={beforeUpload}
                            onChange={handleUploadChange}
                            fileList={fileList}
                            listType="picture"
                            multiple
                            accept="image/*"
                        >
                            <Button icon={<UploadOutlined />}>Select Images</Button>
                        </Upload>
                    </Form.Item>

                    {editingId && imageUrls.length > 0 && (
                        <Form.Item label="Existing Images">
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {imageUrls.map((url, index) => (
                                    <div key={index} style={{ position: 'relative' }}>
                                        <Image
                                            src={url}
                                            width={50}
                                            height={50}
                                            style={{ objectFit: 'cover' }}
                                            preview={{
                                                src: url,
                                            }}
                                        />
                                        <Button
                                            type="text"
                                            danger
                                            icon={<DeleteOutlined />}
                                            onClick={() => {
                                                const newImageUrls = imageUrls.filter((_, i) => i !== index);
                                                setImageUrls(newImageUrls);

                                                const newFileList = fileList.filter(file => file.url !== url);
                                                setFileList(newFileList);
                                            }}
                                            style={{
                                                position: 'absolute',
                                                top: 0,
                                                right: 0,
                                                padding: '2px',
                                                fontSize: '10px'
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        </Form.Item>
                    )}
                </Form>
            </Modal>
        </div>
    );
};

export default SessionEvent;