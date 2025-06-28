import React, { useState, useEffect } from 'react';
import { List, Avatar, Spin, Typography, message } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import apiClient from '../hooks-personaliser/apiClient';

const UsersByIds = ({ userIds }) => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (userIds && userIds.length > 0) {
            fetchUsers(userIds);
        } else {
            setUsers([]); // Clear when no IDs
        }
    }, [userIds]);

    const fetchUsers = async (ids) => {
        try {
            setLoading(true);
            const response = await apiClient.post('/api/users/get-by-ids', 
                { ids }, // Send as object with ids property
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );

            console.log('Response:', response); // Debug log
            
            if (response.data?.success) {
                setUsers(response.data.data || []);
            } else {
                message.error(response.data?.message || 'Failed to load participants');
            }
        } catch (error) {
            console.error('Error:', error);
            message.error(error.response?.data?.message || 'Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <Spin size="small" />;
    }

    if (!userIds || userIds.length === 0) {
        return <Typography.Text type="secondary">No participants</Typography.Text>;
    }

    if (users.length === 0 && !loading) {
        return <Typography.Text type="secondary">No users found</Typography.Text>;
    }

    return (
        <List
            size="small"
            dataSource={users}
            renderItem={user => (
                <List.Item>
                    <List.Item.Meta
                        avatar={<Avatar src={user.imgUrl} icon={<UserOutlined />} />}
                        title={user.nomEtPrenom || 'Unnamed User'}
                    />
                </List.Item>
            )}
        />
    );
};

export default UsersByIds;