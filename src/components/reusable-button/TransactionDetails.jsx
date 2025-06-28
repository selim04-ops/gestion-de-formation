import React from 'react';
import { 
  Modal, 
  Avatar, 
  Tag, 
  Descriptions, 
  Divider,
  Badge,
  Typography,
  Card,
  Space,
  Button,
  List,
  Collapse
} from 'antd';
import { 
  CheckOutlined,
  UserOutlined,
  PhoneOutlined,
  DollarOutlined,
  CalendarOutlined,
  IdcardOutlined,
  InfoCircleOutlined,
  FileTextOutlined,
  TransactionOutlined,
  BookOutlined
} from '@ant-design/icons';

const { Text } = Typography;
const { Panel } = Collapse;

const TransactionDetails = ({ transaction, onClose, onConfirmPayment }) => {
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

    const formatPrice = (price) => {
        return price ? `${price.toFixed(2)} DT` : '-';
    };

    if (!transaction) return null;

    const renderFormationItem = (formation) => {
        return (
            <Descriptions column={1} size="small" bordered>
                <Descriptions.Item label="Title">
                    <Text strong>{formatValue(formation.titre)}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Formation ID">
                    {formatValue(formation.formationId)}
                </Descriptions.Item>
                <Descriptions.Item label="Original Price">
                    {formatPrice(formation.oldPrice)}
                </Descriptions.Item>
                <Descriptions.Item label="Discounted Price">
                    {formatPrice(formation.newPrice)}
                </Descriptions.Item>
                <Descriptions.Item label="Discount Code">
                    {formatValue(formation.codeCoupon)}
                </Descriptions.Item>
                <Descriptions.Item label="Start Date">
                    {formatValue(formation.dateDebut)}
                </Descriptions.Item>
            </Descriptions>
        );
    };

    const transactionDetails = [
        {
            icon: <UserOutlined />,
            title: 'User Information',
            items: [
                { label: 'Full Name', value: formatValue(transaction.nomEtPrenom) },
                { label: 'Email', value: formatValue(transaction.userEmail) },
                { label: 'Phone', value: formatValue(transaction.userPhone) },
                { 
                    label: 'Avatar', 
                    value: transaction.userAvatar ? (
                        <Avatar src={transaction.userAvatar} size={64} />
                    ) : (
                        <Avatar icon={<UserOutlined />} size={64} />
                    )
                }
            ]
        },
        {
            icon: <TransactionOutlined />,
            title: 'Transaction Details',
            items: [
                { 
                    label: 'Transaction ID', 
                    value: transaction.id ? (
                        <Text copyable>{transaction.id}</Text>
                    ) : '-'
                },
                { 
                    label: 'Amount', 
                    value: transaction.totalPrice ? (
                        <Text strong style={{ fontSize: '1.1rem' }}>
                            {transaction.totalPrice.toFixed(2)} DT
                        </Text>
                    ) : '-'
                },
                { 
                    label: 'Status', 
                    value: transaction.transactionStatus ? (
                        <Badge 
                            color={getStatusColor(transaction.transactionStatus)}
                            text={transaction.transactionStatus}
                        />
                    ) : '-'
                },
                { 
                    label: 'Payment Method', 
                    value: transaction.paymentMethod ? (
                        <Tag color={transaction.paymentMethod === 'CASH' ? 'green' : 'blue'}>
                            {transaction.paymentMethod}
                        </Tag>
                    ) : '-'
                },
                { 
                    label: 'Date', 
                    value: transaction.createdAt ? (
                        new Date(transaction.createdAt).toLocaleString()
                    ) : '-'
                }
            ]
        },
        {
            icon: <BookOutlined />,
            title: 'Formations',
            content: (
                <div>
                    <Text strong style={{ display: 'block', marginBottom: 8 }}>
                        Total Formations: {transaction.formations?.length || 0}
                    </Text>
                    <Collapse accordion>
                        {transaction.formations?.map((formation, index) => (
                            <Panel 
                                header={`Formation ${index + 1}: ${formatValue(formation.titre)}`} 
                                key={index}
                            >
                                {renderFormationItem(formation)}
                            </Panel>
                        ))}
                    </Collapse>
                </div>
            )
        }
    ];

    return (
        <Modal
            title={
                <Space>
                    <TransactionOutlined />
                    <Text strong style={{ fontSize: '1.2rem' }}>Transaction Details</Text>
                </Space>
            }
            visible={true}
            onCancel={onClose}
            footer={[
                <Button key="close" onClick={onClose}>
                    Close
                </Button>,
                transaction.transactionStatus === 'PENDING' && (
                    <Button 
                        key="confirm"
                        type="primary"
                        icon={<CheckOutlined />}
                        onClick={() => {
                            onConfirmPayment(transaction.id);
                            onClose();
                        }}
                    >
                        Confirm Payment
                    </Button>
                )
            ]}
            width={800}
            centered
            bodyStyle={{ padding: '20px 24px' }}
        >
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
                {transactionDetails.map((section, index) => (
                    <Card 
                        key={index}
                        title={
                            <Space>
                                {section.icon}
                                <Text strong>{section.title}</Text>
                            </Space>
                        }
                        bordered={false}
                    >
                        {section.items ? (
                            <Descriptions column={1} size="middle">
                                {section.items.map((item, idx) => (
                                    <Descriptions.Item 
                                        key={idx} 
                                        label={
                                            <Text type="secondary">
                                                {item.label}
                                            </Text>
                                        }
                                    >
                                        {item.value}
                                    </Descriptions.Item>
                                ))}
                            </Descriptions>
                        ) : section.content}
                    </Card>
                ))}
            </Space>
        </Modal>
    );
};

export default TransactionDetails;