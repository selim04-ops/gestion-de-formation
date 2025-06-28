import React, { useState, useEffect } from 'react';
import { 
  Table, 
  Button, 
  Avatar, 
  Tag, 
  message,
  Typography,
  Card,
  Space
} from 'antd';
import { 
  CheckOutlined, 
  EyeOutlined,
  UserOutlined
} from '@ant-design/icons';
import apiClient from '../hooks-personaliser/apiClient';
import TransactionDetails from '../reusable-button/TransactionDetails';

const { Text } = Typography;

const Payment = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({
        current: 1,
        pageSize: 10,
        total: 0,
    });
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);

    const fetchTransactions = async (page = 1, pageSize = 10) => {
        setLoading(true);
        try {
            const response = await apiClient.get('/api/transactions', {
                params: {
                    page: page - 1,
                    size: pageSize
                }
            });
            
            const transactionsData = response.data.data?.content || [];
            
            setTransactions(transactionsData);
            setPagination({
                ...pagination,
                current: page,
                total: response.data.data?.totalElements || transactionsData.length || 0,
            });
        } catch (error) {
            if (error.response?.status !== 401 && error.response?.status !== 403) {
                message.error('Failed to fetch transactions');
            }
            console.error('Error fetching transactions:', error);
            setTransactions([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTransactions(pagination.current, pagination.pageSize);
    }, []);

    const handleConfirmPayment = async (transactionId) => {
        try {
            await apiClient.post(`/api/transactions/${transactionId}/confirm`, null, {
                params: {
                    paymentMethod: 'BANK_TRANSFER'
                }
            });
            message.success('Payment confirmed successfully');
            fetchTransactions(pagination.current, pagination.pageSize);
        } catch (error) {
            if (error.response?.status !== 401 && error.response?.status !== 403) {
                message.error('Failed to confirm payment');
            }
            console.error('Error confirming payment:', error);
        }
    };

    const showTransactionDetails = (transaction) => {
        setSelectedTransaction(transaction);
        setModalVisible(true);
    };

    const getStatusColor = (status) => {
        switch(status) {
            case 'PENDING': return 'orange';
            case 'COMPLETED': return 'green';
            case 'FAILED': return 'red';
            case 'REFUNDED': return 'purple';
            default: return 'blue';
        }
    };

    const formatValue = (value) => {
        if (value === null || value === undefined || value === '') return '-';
        return value;
    };

    const columns = [
        {
            title: 'User',
            dataIndex: 'user',
            key: 'user',
            render: (_, record) => (
                <div className="flex items-center">
                    <Avatar 
                        src={record.userAvatar || null} 
                        icon={!record.userAvatar && <UserOutlined />} 
                    />
                    <div className="ml-2">
                        <div className="font-medium">{formatValue(record.nomEtPrenom)}</div>
                    </div>
                </div>
            ),
        },
        {
            title: 'Phone',
            dataIndex: 'userPhone',
            key: 'phone',
            align: 'center',
            render: (phone) => formatValue(phone)
        },
        {
            title: 'Method',
            dataIndex: 'paymentMethod',
            key: 'paymentMethod',
            align: 'center',
            render: (method) => method ? (
                <Tag color={method === 'CASH' ? 'green' : 'blue'}>{method}</Tag>
            ) : '-'
        },
        {
            title: 'Amount',
            dataIndex: 'totalPrice',
            key: 'amount',
            align: 'right',
            render: (amount) => amount ? (
                <Text strong>{amount.toFixed(2)} DT</Text>
            ) : '-'
        },
        {
            title: 'Status',
            dataIndex: 'transactionStatus',
            key: 'status',
            align: 'center',
            render: (status, record) => {
                if (!status) return '-';
                if (status === 'PENDING') {
                    return (
                        <Button
                            type="primary"
                            size="small"
                            icon={<CheckOutlined />}
                            onClick={() => handleConfirmPayment(record.id)}
                        >
                            Confirm
                        </Button>
                    );
                }
                return (
                    <Tag color={getStatusColor(status)}>
                        {status}
                    </Tag>
                );
            },
        },
        {
            title: 'Date',
            dataIndex: 'createdAt',
            key: 'date',
            align: 'center',
            render: (date) => date ? new Date(date).toLocaleDateString() : '-'
        },
        {
            title: 'Actions',
            key: 'actions',
            align: 'center',
            render: (_, record) => (
                <Button
                    type="text"
                    icon={<EyeOutlined />}
                    onClick={() => showTransactionDetails(record)}
                    title="View details"
                />
            ),
        },
    ];

    return (
        <div className="p-4">
            <div className="bg-white p-6 rounded-lg shadow">
                <Table
                    columns={columns}
                    dataSource={transactions}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        ...pagination,
                        showSizeChanger: true,
                        onChange: (page, pageSize) => fetchTransactions(page, pageSize),
                        onShowSizeChange: (current, size) => fetchTransactions(current, size),
                    }}
                    scroll={{ x: true }}
                    bordered
                />
            </div>
            
            {modalVisible && (
                <TransactionDetails
                    transaction={selectedTransaction}
                    onClose={() => setModalVisible(false)}
                    onConfirmPayment={handleConfirmPayment}
                />
            )}
        </div>
    );
};

export default Payment;