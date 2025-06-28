import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Modal, Input, Button, Tooltip, Carousel } from 'antd';
import apiClient from '../hooks-personaliser/apiClient';
import { useUser } from '../../context/UserContext';
import CartButton from '../reusable-button/CartButton';
import ParticipateButton from '../reusable-button/ParticipateButton';
import './SessionEvents.css';

const SessionEventsParticipant = () => {
  const [activeTab, setActiveTab] = useState('Événements');
  const [events, setEvents] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useUser();
  const navigate = useNavigate();

  // Cart state
  const [cart, setCart] = useState([]);
  const [formationDetails, setFormationDetails] = useState({});

  // Edit modal state
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editImageUrls, setEditImageUrls] = useState([]);

  // Image gallery state
  const [currentImages, setCurrentImages] = useState([]);
  const [isImageGalleryVisible, setIsImageGalleryVisible] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Process image URLs to ensure they are complete
  const processImageUrls = (items) => {
    if (!items) return [];
    
    if (!Array.isArray(items)) {
      return {
        ...items,
        images: items.images?.map(img => 
          img.startsWith('http') ? img : `${apiClient.defaults.baseURL}${img}`
        ) || []
      };
    }
    
    return items.map(item => ({
      ...item,
      images: item.images?.map(img => 
        img.startsWith('http') ? img : `${apiClient.defaults.baseURL}${img}`
      ) || []
    }));
  };

  // Fetch cart items
  useEffect(() => {
    const fetchCart = async () => {
      try {
        const response = await apiClient.get('/api/cart?forSessionEvent=true');
        setCart(response.data.data?.items || []);
      } catch (err) {
        console.error('Error fetching cart:', err);
      }
    };
    fetchCart();
  }, []);

  // Fetch session events and formation details
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [eventsResponse, sessionsResponse] = await Promise.all([
        apiClient.get('/api/session-events?type=EVENT'),
        apiClient.get('/api/session-events?type=SESSION')
      ]);

      const processedEvents = processImageUrls(eventsResponse.data.data || []);
      const processedSessions = processImageUrls(sessionsResponse.data.data || []);

      setEvents(processedEvents);
      setSessions(processedSessions);

      const allFormationIds = [
        ...new Set([
          ...(eventsResponse.data.data || []).flatMap(event => event.formationIds || []),
          ...(sessionsResponse.data.data || []).flatMap(session => session.formationIds || [])
        ])
      ];

      if (allFormationIds.length > 0) {
        const formationsResponse = await apiClient.post('/api/formations/by-ids', allFormationIds);
        const formationsMap = {};
        formationsResponse.data.data.forEach(formation => {
          formationsMap[formation.id] = processImageUrls(formation);
        });
        setFormationDetails(formationsMap);
      }

      setError(null);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Edit modal handlers
  const handleEditClick = (item) => {
    setEditingItem(item);
    setEditImageUrls([...item.images]);
    setIsEditModalVisible(true);
  };

  const handleDeleteImage = (index) => {
    const newUrls = [...editImageUrls];
    newUrls.splice(index, 1);
    setEditImageUrls(newUrls);
  };

  const handleSaveChanges = async () => {
    try {
      setIsLoading(true);
      await apiClient.put(`/api/session-events/${editingItem.id}`, {
        ...editingItem,
        images: editImageUrls
      });
      fetchData();
      setIsEditModalVisible(false);
    } catch (error) {
      console.error('Error updating item:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Image gallery handlers
  const handleImageClick = (images, index = 0) => {
    if (images.length > 1) {
      setCurrentImages(images);
      setCurrentImageIndex(index);
      setIsImageGalleryVisible(true);
    }
  };

  const formatDate = (dateString) => {
    const options = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString('fr-FR', options);
  };

  const renderItem = (item) => {
    const processedItem = processImageUrls(item);
    const hasFormations = processedItem.formationIds && processedItem.formationIds.length > 0;
    const cartItemsForSession = cart.filter(cartItem => cartItem.sessionEventId === processedItem.id);

    return (
      <motion.div 
        key={processedItem.id}
        className="event-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.3 }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <div className="event-image-section">
          <div className="event-image">
            {processedItem.images?.length > 0 ? (
              <>
                <img 
                  src={processedItem.images[0]} 
                  alt={processedItem.titre}
                  className="event-image-content"
                  onClick={() => handleImageClick(processedItem.images)}
                />
                {processedItem.images.length > 1 && (
                  <div 
                    className="more-images-badge" 
                    onClick={() => handleImageClick(processedItem.images)}
                  >
                    +{processedItem.images.length - 1}
                  </div>
                )}
              </>
            ) : (
              <div className="event-image-placeholder">
                <span>Pas d'image disponible</span>
              </div>
            )}
            <div className="event-type-badge">
              {processedItem.type === 'EVENT' ? 'Événement' : 'Session'}
            </div>
          </div>
          
          {processedItem.images?.length > 1 && (
            <div className="image-thumbnails">
              {processedItem.images.slice(1).map((img, index) => (
                <img
                  key={index}
                  src={img}
                  alt={`Thumbnail ${index}`}
                  className="thumbnail"
                  onClick={() => handleImageClick(processedItem.images, index + 1)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="event-content">
          <h3>{processedItem.titre}</h3>
          <p className="event-description">{processedItem.description}</p>
          
          {hasFormations && (
            <div className="formation-list">
              <h4>Formations disponibles:</h4>
              {processedItem.formationIds.map(formationId => {
                const formationDetail = formationDetails[formationId];
                const cartItem = cartItemsForSession.find(ci => ci.formationId === formationId);
                
                if (!formationDetail) {
                  console.log(`Formation details not found for ID: ${formationId}`);
                  return null;
                }

                return (
                  <div key={formationId} className="formation-item">
                    <div className="formation-info">
                      <span className="formation-name">{formationDetail.titre}</span>
                      <span className="formation-price">
                        {formationDetail.prix} DT
                        {cartItem && cartItem.finalPrice < cartItem.originalPrice && (
                          <span className="discounted-price">
                            (Réduction: {cartItem.finalPrice} DT)
                          </span>
                        )}
                      </span>
                    </div>
                    <ParticipateButton
                      formation={formationDetail}
                      user={user}
                      onCartUpdate={(updatedCart) => {
                        const otherItems = cart.filter(ci => ci.sessionEventId !== processedItem.id);
                        setCart([...otherItems, ...updatedCart]);
                      }}
                      cartItems={cartItemsForSession}
                      sessionEventId={processedItem.id}
                      forSessionEvent={true}
                    />
                  </div>
                );
              })}
            </div>
          )}
          
          <div className="event-meta">
            <div className="meta-item">
              <i className="fas fa-calendar-alt"></i>
              <span>{formatDate(processedItem.dateDebut)} - {formatDate(processedItem.dateFin)}</span>
            </div>
            <div className="meta-item">
              <i className="fas fa-map-marker-alt"></i>
              <span>{processedItem.lieu}</span>
            </div>
            <div className="meta-item">
              <i className="fas fa-users"></i>
              <span>{processedItem.participantIds?.length || 0} / {processedItem.capaciteMax} participants</span>
            </div>
          </div>
          
          <div className="event-actions">
            <button 
              className="btn-details"
              onClick={() => navigate(`/session-event/${processedItem.id}`)}
            >
              Voir détails
            </button>
            {user?.role === 'ADMIN' && (
              <button 
                className="btn-edit"
                onClick={() => handleEditClick(processedItem)}
              >
                <EditOutlined /> Modifier
              </button>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="session-events-container">
      <header className="events-header">
        <h1>Nos Événements & Sessions</h1>
        <div className="tabs-container">
          <button
            className={`tab-button ${activeTab === 'Événements' ? 'active' : ''}`}
            onClick={() => setActiveTab('Événements')}
          >
            Événements
          </button>
          <button
            className={`tab-button ${activeTab === 'Sessions' ? 'active' : ''}`}
            onClick={() => setActiveTab('Sessions')}
          >
            Sessions
          </button>
          <div className="cart-button-container">
            <CartButton 
              user={user} 
              cartItems={cart} 
              onCartUpdate={setCart} 
              forSessionEvent={true}
            />
          </div>
        </div>
      </header>

      <main className="events-main">
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Chargement en cours...</p>
          </div>
        ) : error ? (
          <div className="error-message">
            <i className="fas fa-exclamation-triangle"></i>
            <p>{error}</p>
            <button 
              className="btn-retry"
              onClick={() => window.location.reload()}
            >
              Réessayer
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="events-grid">
                {activeTab === 'Événements' ? (
                  events.length > 0 ? (
                    events.map(renderItem)
                  ) : (
                    <div className="empty-state">
                      <i className="fas fa-calendar-times"></i>
                      <p>Aucun événement disponible pour le moment</p>
                    </div>
                  )
                ) : sessions.length > 0 ? (
                  sessions.map(renderItem)
                ) : (
                  <div className="empty-state">
                    <i className="fas fa-chalkboard-teacher"></i>
                    <p>Aucune session disponible pour le moment</p>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Edit Modal */}
      <Modal
        title={`Modifier ${editingItem?.type === 'EVENT' ? 'Événement' : 'Session'}`}
        visible={isEditModalVisible}
        onOk={handleSaveChanges}
        onCancel={() => setIsEditModalVisible(false)}
        confirmLoading={isLoading}
        width={700}
        okText="Enregistrer"
        cancelText="Annuler"
      >
        {editingItem && (
          <div className="edit-image-urls-container">
            <h4>Images:</h4>
            {editImageUrls.length > 0 ? (
              <div className="image-urls-list">
                {editImageUrls.map((url, index) => (
                  <div key={index} className="image-url-item">
                    <img 
                      src={url} 
                      alt={`Preview ${index}`} 
                      className="image-url-preview"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/150?text=Image+Not+Found';
                      }}
                    />
                    <div className="image-url-controls">
                      <Input
                        value={url}
                        onChange={(e) => {
                          const newUrls = [...editImageUrls];
                          newUrls[index] = e.target.value;
                          setEditImageUrls(newUrls);
                        }}
                      />
                      <Button
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => handleDeleteImage(index)}
                        className="delete-image-btn"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p>Aucune image disponible</p>
            )}
            <Button
              type="dashed"
              onClick={() => setEditImageUrls([...editImageUrls, ''])}
              icon={<PlusOutlined />}
              style={{ marginTop: '16px' }}
            >
              Ajouter une image
            </Button>
          </div>
        )}
      </Modal>

      {/* Image Gallery Modal */}
      <Modal
        title="Gallery"
        visible={isImageGalleryVisible}
        onCancel={() => setIsImageGalleryVisible(false)}
        footer={null}
        width="80%"
        centered
      >
        <Carousel 
          initialSlide={currentImageIndex}
          afterChange={setCurrentImageIndex}
        >
          {currentImages.map((img, index) => (
            <div key={index} className="carousel-image-container">
              <img
                src={img}
                alt={`Gallery ${index}`}
                className="carousel-image"
              />
            </div>
          ))}
        </Carousel>
      </Modal>
    </div>
  );
};

export default SessionEventsParticipant;