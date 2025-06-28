import React, { useState, useEffect, useCallback } from "react";
import {
  Button, Card, Input, Avatar, List, Image, Empty, Row, Col, Typography,
  Modal, message, Upload, Spin, Space, Divider, Tooltip
} from "antd";
import {
  UserOutlined, SendOutlined, EditOutlined, DeleteOutlined,
  UploadOutlined, CloseOutlined, CommentOutlined, LikeOutlined
} from "@ant-design/icons";
import apiClient from "../hooks-personaliser/apiClient";
import "./participant.css";

const { TextArea } = Input;
const { Title, Text } = Typography;
const { confirm } = Modal;

export const DashboardParticipantContent = ({ user }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPostContent, setNewPostContent] = useState("");
  const [newComment, setNewComment] = useState({});
  const [editingPost, setEditingPost] = useState(null);
  const [editingComment, setEditingComment] = useState(null);
  const [imageUrls, setImageUrls] = useState([]);
  const [imageFiles, setImageFiles] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [commentsLoading, setCommentsLoading] = useState({});
  const [expandedPosts, setExpandedPosts] = useState({});
  const [isUploading, setIsUploading] = useState(false);

  // Helper function to construct full image URLs
  const getFullImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('data:')) {
      return url;
    }
    return `${apiClient.defaults.baseURL}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  // Handle image loading errors
  const handleImageError = (e) => {
  e.target.src = 'https://placehold.co/600x400?text=Image+Not+Available';
    e.target.onerror = null;
  };

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiClient.get(
        `/api/statuts?page=0&size=10&sort=date&direction=desc`
      );

      const responseData = response.data;
      const postsData = responseData.data?.data || responseData.data || [];

      const postsWithComments = await Promise.all(postsData.map(async (post) => {
        try {
          const processedImages = post.images?.map(img => 
            img.startsWith('http') ? img : getFullImageUrl(img)
          ) || [];

          const commentsData = post.commentaires || [];
          const comments = commentsData.map(comment => ({
            id: comment.id,
            contenuCommentaire: comment.content || comment.contenuCommentaire,
            content: comment.content || comment.contenuCommentaire,
            date: comment.date,
            user: {
              id: comment.user?.id || comment.author?.id,
              nomEtPrenom: comment.user?.nomEtPrenom || comment.author?.nomEtPrenom,
              profilePicture: getFullImageUrl(comment.user?.imgUrl || comment.author?.imgUrl),
              role: comment.user?.role || comment.author?.role
            },
            author: comment.author || comment.user,
            statutId: comment.statutId || post.id,
            activeCommentaire: comment.activeCommentaire
          }));

          return {
            ...post,
            id: post.id,
            contenuStatut: post.content || post.contenuStatut,
            date: post.date,
            images: processedImages,
            comments: comments,
            commentsLoaded: true,
            user: {
              id: post.user?.id,
              nomEtPrenom: post.user?.nomEtPrenom,
              profilePicture: getFullImageUrl(post.user?.imgUrl),
              role: post.user?.role
            }
          };
        } catch (error) {
          console.error("Error processing post:", error);
          return {
            ...post,
            id: post.id,
            contenuStatut: post.content || post.contenuStatut,
            date: post.date,
            images: post.images || [],
            comments: [],
            commentsLoaded: false,
            user: {
              id: post.user?.id,
              nomEtPrenom: post.user?.nomEtPrenom,
              profilePicture: getFullImageUrl(post.user?.imgUrl),
              role: post.user?.role
            }
          };
        }
      }));

      setPosts(postsWithComments);
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to fetch posts");
      console.error("Error fetching posts:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadComments = async (postId) => {
    try {
      setCommentsLoading(prev => ({ ...prev, [postId]: true }));
      const response = await apiClient.get(
        `/api/commentaires/commentaires/${postId}?page=0&size=10&sort=date&direction=desc`
      );

      const commentsData = response.data?.data || response.data || [];
      if (!Array.isArray(commentsData)) {
        throw new Error("Comments data is not an array");
      }

      const comments = commentsData.map(comment => ({
        id: comment.id,
        contenuCommentaire: comment.content || comment.contenuCommentaire,
        content: comment.content || comment.contenuCommentaire,
        date: comment.date,
        user: {
          id: comment.user?.id || comment.author?.id,
          nomEtPrenom: comment.user?.nomEtPrenom || comment.author?.nomEtPrenom,
          profilePicture: getFullImageUrl(comment.user?.imgUrl || comment.author?.imgUrl),
          role: comment.user?.role || comment.author?.role
        },
        author: comment.author || comment.user,
        statutId: comment.statutId || postId,
        activeCommentaire: comment.activeCommentaire
      }));

      setPosts(posts.map(post =>
        post.id === postId ? {
          ...post,
          comments,
          commentsLoaded: true
        } : post
      ));
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to load comments");
      console.error("Error loading comments:", error);
    } finally {
      setCommentsLoading(prev => ({ ...prev, [postId]: false }));
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleImageUpload = (info) => {
    const fileList = [...info.fileList];
    setImageFiles(fileList);
    const urls = fileList.map(file => URL.createObjectURL(file.originFileObj));
    setImageUrls(urls);
  };

  const handleAddImageUrl = () => {
    if (imageUrlInput.trim()) {
      setImageUrls(prev => [...prev, imageUrlInput]);
      setImageUrlInput("");
    }
  };

  const removeImage = (index) => {
    setImageUrls(prev => prev.filter((_, i) => i !== index));
    setImageFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handlePostSubmit = async () => {
    if (!newPostContent.trim() && imageUrls.length === 0) {
      message.warning("Please add content or images to your post");
      return;
    }

    try {
      setIsUploading(true);
      const formData = new FormData();
      
      const validImageUrls = imageUrls
        .filter(url => url.trim() !== '')
        .map(url => {
          if (url.startsWith('http') || url.startsWith('data:image/')) {
            return url;
          }
          return getFullImageUrl(url);
        });

      const statutData = {
        content: newPostContent,
        imageUrls: validImageUrls
      };

      formData.append("statutData", new Blob([JSON.stringify(statutData)], {
        type: "application/json"
      }));

      imageFiles.forEach(file => {
        if (file.originFileObj) {
          formData.append("images", file.originFileObj);
        }
      });

      const response = await apiClient.post("/api/statuts", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      await fetchPosts();

      setNewPostContent("");
      setImageUrls([]);
      setImageFiles([]);
      message.success("Post created successfully");
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to create post");
      console.error("Error creating post:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdatePost = async () => {
    if (!editingPost?.contenuStatut?.trim()) return;

    try {
      setIsUploading(true);
      const formData = new FormData();
      
      const existingImageUrls = editingPost.images
        .filter(url => typeof url === 'string' && url.startsWith('http') && !url.startsWith('blob:'))
        .map(url => url.replace(apiClient.defaults.baseURL, ''));

      const statutData = {
        content: editingPost.contenuStatut,
        imageUrls: existingImageUrls
      };

      formData.append("statutData", new Blob([JSON.stringify(statutData)], {
        type: "application/json"
      }));

      const newFiles = imageFiles.filter(file => file.originFileObj);
      newFiles.forEach(file => {
        formData.append("images", file.originFileObj);
      });

      await apiClient.put(`/api/statuts/${editingPost.id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      await fetchPosts();

      setEditingPost(null);
      setImageFiles([]);
      message.success("Post updated successfully");
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to update post");
      console.error("Error updating post:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCommentSubmit = async (postId) => {
    if (!newComment[postId]?.trim()) {
      message.warning("Please enter a comment");
      return;
    }

    try {
      const response = await apiClient.post("/api/commentaires", {
        content: newComment[postId],
        statutId: postId
      });

      const createdComment = response.data.data;

      setPosts(posts.map(post => {
        if (post.id === postId) {
          const currentComments = Array.isArray(post.comments) ? post.comments : [];

          return {
            ...post,
            comments: [
              {
                id: createdComment.id,
                contenuCommentaire: createdComment.content,
                content: createdComment.content,
                date: createdComment.date,
                user: {
                  id: user.id,
                  nomEtPrenom: user.nomEtPrenom,
                  profilePicture: getFullImageUrl(user.imgUrl),
                  role: user.role
                },
                author: {
                  id: user.id,
                  nomEtPrenom: user.nomEtPrenom,
                  imgUrl: getFullImageUrl(user.imgUrl),
                  role: user.role
                },
                statutId: postId,
                activeCommentaire: true
              },
              ...currentComments
            ]
          };
        }
        return post;
      }));

      setNewComment({ ...newComment, [postId]: "" });
      message.success("Comment added successfully");
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to add comment");
      console.error("Error adding comment:", error);
    }
  };

  const handleUpdateComment = async () => {
    if (!editingComment?.contenuCommentaire?.trim()) return;

    try {
      const response = await apiClient.put(`/api/commentaires/${editingComment.id}`, {
        content: editingComment.contenuCommentaire
      });

      const updatedComment = response.data.data || response.data;

      setPosts(posts.map(post => ({
        ...post,
        comments: post.comments.map(comment =>
          comment.id === editingComment.id ? {
            ...comment,
            contenuCommentaire: updatedComment.content,
            content: updatedComment.content,
            date: updatedComment.date
          } : comment
        )
      })));

      setEditingComment(null);
      message.success("Comment updated successfully");
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to update comment");
      console.error("Error updating comment:", error);
    }
  };

  const handleDeletePost = (postId) => {
    confirm({
      title: "Delete Post",
      content: "Are you sure you want to delete this post?",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await apiClient.delete(`/api/statuts/${postId}`);
          setPosts(posts.filter(post => post.id !== postId));
          message.success("Post deleted successfully");
        } catch (error) {
          message.error(error.response?.data?.message || "Failed to delete post");
          console.error("Error deleting post:", error);
        }
      }
    });
  };

  const handleDeleteComment = (postId, commentId) => {
    confirm({
      title: "Delete Comment",
      content: "Are you sure you want to delete this comment?",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await apiClient.delete(`/api/commentaires/${commentId}`);
          setPosts(posts.map(post => ({
            ...post,
            comments: post.comments.filter(comment => comment.id !== commentId)
          })));
          message.success("Comment deleted successfully");
        } catch (error) {
          message.error(error.response?.data?.message || "Failed to delete comment");
          console.error("Error deleting comment:", error);
        }
      }
    });
  };

  const canEditDelete = (item) => {
    if (!user) return false;
    if (['SUPER_ADMIN'].includes(user.role)) {
      return true;
    }
    return item.user?.id === user.id;
  };

  const toggleComments = (postId) => {
    setExpandedPosts(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));

    const post = posts.find(p => p.id === postId);
    if (!post.commentsLoaded) {
      loadComments(postId);
    }
  };

  return (
    <div className="participant-dashboard-content">
      <Card className="create-post-card">
        <div className="post-input-container">
          <TextArea
            rows={4}
            value={newPostContent}
            onChange={(e) => setNewPostContent(e.target.value)}
            placeholder="Share something with the community..."
            style={{ resize: 'none' }}
          />
        </div>

        {imageUrls.length > 0 && (
          <div className="image-preview-container">
            <Image.PreviewGroup>
              <Row gutter={[8, 8]}>
                {imageUrls.map((url, index) => (
                  <Col span={6} key={index} className="image-preview-item">
                    <Image
                      src={url}
                      width="100%"
                      height={120}
                      style={{ objectFit: 'cover', borderRadius: 8 }}
                      onError={handleImageError}
                    />
                    <Button
                      type="text"
                      icon={<CloseOutlined />}
                      danger
                      className="image-remove-button"
                      onClick={() => removeImage(index)}
                    />
                  </Col>
                ))}
              </Row>
            </Image.PreviewGroup>
          </div>
        )}

        <div className="post-actions">
          <Space>
            <Upload
              multiple
              showUploadList={false}
              beforeUpload={() => false}
              onChange={handleImageUpload}
              disabled={isUploading}
            >
              <Button icon={<UploadOutlined />} disabled={isUploading}>
                Upload Images
              </Button>
            </Upload>

            
          </Space>

          <Button
            type="primary"
            onClick={handlePostSubmit}
            disabled={(!newPostContent.trim() && imageUrls.length === 0) || isUploading}
            loading={isUploading}
          >
            Post
          </Button>
        </div>
      </Card>

      <div className="posts-feed">
        <Title level={2} className="feed-title">File D'actualité</Title>
        {loading ? (
          <div className="loading-container">
            <Spin size="large" />
          </div>
        ) : posts.length === 0 ? (
          <Empty
            description="No posts yet. Be the first to share something!"
            className="empty-feed"
          />
        ) : (
          <Row gutter={[16, 16]}>
            {posts.map((post) => (
              <Col xs={24} sm={24} md={12} lg={12} xl={12} key={post.id}>
                <Card className="post-card">
                  <div className="post-header">
                    <Avatar
                      src={getFullImageUrl(post.user.imgUrl || post.user.profilePicture)}
                      icon={!post.user.imgUrl && !post.user.profilePicture ? <UserOutlined /> : undefined}
                      size={40}
                      onError={() => true}
                    >
                      {!post.user.imgUrl && !post.user.profilePicture && 
                        post.user?.nomEtPrenom?.charAt(0).toUpperCase()}
                    </Avatar>
                    <div className="post-author-info">
                      <span className="post-author">{post.user?.nomEtPrenom || "Unknown"}</span>
                      <Text type="secondary" className="post-date">
                        {formatDate(post.date)}
                      </Text>
                    </div>
                    <div className="post-actions">
                      {canEditDelete(post) && (
                        <>
                          <Tooltip title="Edit post">
                            <Button
                              type="text"
                              icon={<EditOutlined />}
                              onClick={() => {
                                setEditingPost(post);
                                setImageFiles(post.images.map(url => ({ url })));
                              }}
                            />
                          </Tooltip>
                          <Tooltip title="Delete post">
                            <Button
                              type="text"
                              icon={<DeleteOutlined />}
                              danger
                              onClick={() => handleDeletePost(post.id)}
                            />
                          </Tooltip>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="post-content">
                    <p>{post.contenuStatut || post.content}</p>
                  </div>

                  {post.images?.length > 0 && (
                    <div className="post-images">
                      <Image.PreviewGroup>
                        <Row gutter={[8, 8]}>
                          {post.images.map((img, idx) => (
                            <Col span={8} key={idx}>
                              <Image
                                src={getFullImageUrl(img)}
                                width="100%"
                                style={{ borderRadius: 8 }}
                                placeholder={
                                  <div style={{ backgroundColor: '#f0f0f0', height: '100%' }} />
                                }
                                onError={handleImageError}
                              />
                            </Col>
                          ))}
                        </Row>
                      </Image.PreviewGroup>
                    </div>
                  )}

                  <div className="post-footer">
                    <Space>
                      <Button
                        type="text"
                        icon={<LikeOutlined />}
                        onClick={() => message.info("Like functionality coming soon!")}
                      >
                        Like
                      </Button>
                      <Button
                        type="text"
                        icon={<CommentOutlined />}
                        onClick={() => toggleComments(post.id)}
                      >
                        {post.comments?.length || 0} Comments
                      </Button>
                    </Space>
                  </div>

                  {expandedPosts[post.id] && (
                    <div className="comments-section">
                      <Divider />

                      {commentsLoading[post.id] ? (
                        <div className="comments-loading">
                          <Spin />
                        </div>
                      ) : post.comments?.length > 0 ? (
                        <List
                          dataSource={post.comments}
                          renderItem={(comment) => (
                            <div className="comment-item">
                              <div className="comment-header">
                                <Avatar
                                  src={getFullImageUrl(comment.user?.profilePicture || comment.user?.imgUrl)}
                                  icon={!comment.user?.profilePicture && !comment.user?.imgUrl ? <UserOutlined /> : undefined}
                                  size={32}
                                  onError={() => true}
                                >
                                  {!comment.user?.profilePicture && !comment.user?.imgUrl && 
                                    comment.user?.nomEtPrenom?.charAt(0).toUpperCase()}
                                </Avatar>
                                <div className="comment-author-info">
                                  <span className="comment-author">
                                    {comment.user?.nomEtPrenom || "Unknown"}
                                  </span>
                                  <Text type="secondary" className="comment-date">
                                    {formatDate(comment.date)}
                                  </Text>
                                </div>
                                {canEditDelete(comment) && (
                                  <div className="comment-actions">
                                    <Tooltip title="Edit comment">
                                      <Button
                                        type="text"
                                        size="small"
                                        icon={<EditOutlined />}
                                        onClick={() => setEditingComment(comment)}
                                      />
                                    </Tooltip>
                                    <Tooltip title="Delete comment">
                                      <Button
                                        type="text"
                                        size="small"
                                        icon={<DeleteOutlined />}
                                        danger
                                        onClick={() => handleDeleteComment(post.id, comment.id)}
                                      />
                                    </Tooltip>
                                  </div>
                                )}
                              </div>
                              <div className="comment-content">
                                {comment.contenuCommentaire || comment.content}
                              </div>
                            </div>
                          )}
                        />
                      ) : (
                        <Empty
                          description="No comments yet. Be the first!"
                          className="empty-comments"
                        />
                      )}

                      <div className="new-comment">
                        <Input
                          value={newComment[post.id] || ""}
                          onChange={(e) => setNewComment({
                            ...newComment,
                            [post.id]: e.target.value
                          })}
                          placeholder="Add a comment..."
                          suffix={
                            <SendOutlined
                              onClick={() => handleCommentSubmit(post.id)}
                              style={{ cursor: "pointer", color: '#1890ff' }}
                            />
                          }
                          onPressEnter={() => handleCommentSubmit(post.id)}
                        />
                      </div>
                    </div>
                  )}
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </div>

      <Modal
        destroyOnClose
        title="Edit Post"
        open={!!editingPost}
        onOk={handleUpdatePost}
        onCancel={() => {
          setEditingPost(null);
          setImageFiles([]);
        }}
        okText="Update"
        width={800}
        confirmLoading={isUploading}
      >
        <TextArea
          rows={4}
          value={editingPost?.contenuStatut || ""}
          onChange={(e) => setEditingPost({
            ...editingPost,
            contenuStatut: e.target.value
          })}
          placeholder="Edit your post..."
          style={{ resize: 'none', marginBottom: '16px' }}
        />

        {editingPost?.images?.length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <h4>Current Images:</h4>
            <Image.PreviewGroup>
              <Row gutter={[8, 8]}>
                {editingPost.images.map((img, idx) => (
                  <Col span={6} key={idx} style={{ position: 'relative' }}>
                    <Image
                      src={getFullImageUrl(img)}
                      width="100%"
                      height={100}
                      style={{ objectFit: 'cover' }}
                      placeholder={
                        <div style={{ backgroundColor: '#f0f0f0', height: '100%' }} />
                      }
                      onError={handleImageError}
                    />
                    <Button
                      type="text"
                      icon={<CloseOutlined />}
                      danger
                      style={{
                        position: 'absolute',
                        top: 5,
                        right: 5,
                        zIndex: 1,
                        backgroundColor: 'rgba(255,255,255,0.7)'
                      }}
                      onClick={() => {
                        setEditingPost({
                          ...editingPost,
                          images: editingPost.images.filter((_, i) => i !== idx)
                        });
                      }}
                    />
                  </Col>
                ))}
              </Row>
            </Image.PreviewGroup>
          </div>
        )}

        <Upload
          multiple
          showUploadList={false}
          beforeUpload={() => false}
          onChange={({ fileList }) => {
            const newFiles = [...fileList];
            setImageFiles(newFiles);
            
            const newUrls = newFiles.map(file => 
              file.originFileObj ? URL.createObjectURL(file.originFileObj) : file.url
            );
            
            setEditingPost({
              ...editingPost,
              images: [...editingPost.images, ...newUrls]
            });
          }}
          disabled={isUploading}
        >
          <Button icon={<UploadOutlined />} disabled={isUploading}>
            Upload New Images
          </Button>
        </Upload>
      </Modal>

      <Modal
        destroyOnClose
        title="Edit Comment"
        open={!!editingComment}
        onOk={handleUpdateComment}
        onCancel={() => setEditingComment(null)}
        okText="Update"
      >
        <TextArea
          rows={4}
          value={editingComment?.contenuCommentaire || ""}
          onChange={(e) => setEditingComment({
            ...editingComment,
            contenuCommentaire: e.target.value
          })}
          placeholder="Edit your comment..."
          style={{ resize: 'none' }}
        />
      </Modal>
    </div>
  );
};