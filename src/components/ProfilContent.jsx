import { useState, useEffect, useRef } from 'react';
import { useUser } from '../context/UserContext';
import apiClient from '../components/hooks-personaliser/apiClient';
import { usePopup } from '../context/PopupContext';
import ForgotPassword from '../components/ForgotPassword';
import './ProfilContent.css';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { message, Tooltip, Progress, Badge } from 'antd';
import { EditOutlined, SaveOutlined, CloseOutlined, CameraOutlined, DeleteOutlined, LockOutlined, ReloadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const ProfilContent = () => {
    const { user, fetchUserDetails } = useUser();
    const { showPopupComponent } = usePopup();
    const [editing, setEditing] = useState(false);
    const [loading, setLoading] = useState({
        profile: false,
        formations: false,
        image: false
    });

    const [formations, setFormations] = useState([]);
    const [pagination, setPagination] = useState({
        page: 0,
        size: 5,
        totalItems: 0,
        totalPages: 0
    });
    const [formData, setFormData] = useState({
        nomEtPrenom: '',
        email: '',
        cin: '',
        phoneNumber: '',
        imgUrl: ''
    });
    const [password, setPassword] = useState('******');
    const fileInputRef = useRef(null);
    const [fileList, setFileList] = useState([]);
    const [tempImageUrl, setTempImageUrl] = useState(null);
    const [profileCompletion, setProfileCompletion] = useState(0);
    const navigate = useNavigate(); // <-- Initialisation du hook


    const getFullImageUrl = (url) => {
        if (!url) return null;
        if (url.startsWith('http') || url.startsWith('data:')) {
            return url;
        }
        const baseUrl = apiClient.defaults?.baseURL || process.env.REACT_APP_API_URL;
        return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
    };

    useEffect(() => {
        if (user) {
            setFormData({
                nomEtPrenom: user.nomEtPrenom || '',
                email: user.email || '',
                cin: user.cin || '',
                phoneNumber: user.phoneNumber || '',
                imgUrl: user.imgUrl || ''
            });

            if (user.imgUrl) {
                setFileList([{
                    uid: '-1',
                    name: 'profile-image',
                    status: 'done',
                    url: getFullImageUrl(user.imgUrl),
                }]);
            }

            fetchUserFormations();
            calculateProfileCompletion(user);
        }
    }, [user]);

    const calculateProfileCompletion = (userData) => {
        let completion = 0;
        const fields = ['nomEtPrenom', 'email', 'cin', 'phoneNumber', 'imgUrl'];

        fields.forEach(field => {
            if (userData[field]) completion += 20;
        });

        setProfileCompletion(completion);
    };

    const fetchUserFormations = async (page = 0, size = 5) => {
        try {


            setLoading(prev => ({ ...prev, formations: true }));
            const response = await apiClient.get(`/api/formations/my-formations`, {
                params: { page, size }
            });

            setFormations(response.data.data?.data || []);
            setPagination({
                page: response.data.data?.currentPage || 0,
                size: response.data.data?.pageSize || 5,
                totalItems: response.data.data?.totalItems || 0,
                totalPages: response.data.data?.totalPages || 0
            });
        } catch (error) {
            console.error('Error fetching formations:', error);
            message.error('Failed to load formations');
        } finally {
            setLoading(prev => ({ ...prev, formations: false }));
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                message.error('Image size should be less than 2MB');
                return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
                const imageUrl = event.target.result;
                setTempImageUrl(imageUrl);
                setFileList([{
                    uid: '-1',
                    name: file.name,
                    status: 'done',
                    url: imageUrl
                }]);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {

        try {
            setLoading(prev => ({ ...prev, profile: true }));

            const multipartFormData = new FormData();

            const userDTO = {
                email: user.email,
                nomEtPrenom: formData.nomEtPrenom,
                cin: formData.cin,
                phoneNumber: formData.phoneNumber,
                imgUrl: tempImageUrl || formData.imgUrl || null
            };

            multipartFormData.append('userDTO', new Blob([JSON.stringify(userDTO)], {
                type: 'application/json',
            }));

            if (fileInputRef.current?.files[0]) {
                multipartFormData.append('images', fileInputRef.current.files[0]);
            } else if (fileList.length === 0) {
                multipartFormData.append('images', new Blob([], { type: 'application/json' }));
            }

            const response = await apiClient.put(`/api/users/${user.email}`, multipartFormData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.success) {
                setTempImageUrl(null);
                await fetchUserDetails();
                setEditing(false);
                message.success('Profile updated successfully');
            } else {
                throw new Error(response.data.message || 'Update failed');
            }
        } catch (error) {
            console.error('Error updating profile:', error);
            message.error(error.response?.data?.message || 'Update failed');
        } finally {
            setLoading(prev => ({ ...prev, profile: false }));


        }
    };

    const handleCancel = () => {
        setTempImageUrl(null);
        setEditing(false);
        setFileList(user.imgUrl ? [{
            uid: '-1',
            name: 'profile-image',
            status: 'done',
            url: getFullImageUrl(user.imgUrl),
        }] : []);
        setFormData({
            nomEtPrenom: user.nomEtPrenom || '',
            email: user.email || '',
            cin: user.cin || '',
            phoneNumber: user.phoneNumber || '',
            imgUrl: user.imgUrl || ''
        });
    };

    const handleChangePassword = () => {
        showPopupComponent(ForgotPassword, {
            email: user.email,
            onClose: () => { },
            onSwitchLogin: () => { },
            onSwitchRegister: () => { }
        });
    };

    const handlePageChange = (newPage) => {
        fetchUserFormations(newPage, pagination.size);
    };

    const formatDate = (dateString) => {
        const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
        return new Date(dateString).toLocaleDateString('fr-FR', options);
    };

    const getFormationStatus = (formation) => {
        const now = new Date();
        const startDate = new Date(formation.dateDebut);
        const endDate = new Date(formation.dateFin);

        if (now < startDate) return 'À venir';
        if (now > endDate) return 'Terminée';
        return 'En cours';
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'À venir': return 'blue';
            case 'En cours': return 'green';
            case 'Terminée': return 'red';
            default: return 'gray';
        }
    };

    if (!user) return <LoadingSpinner />;

    return (
        <div className="profile-container">
            <div className="profile-header">
                <div className="welcome-section">
                    <h2>Bonjour {user.nomEtPrenom} !</h2>
                    <div className="profile-completion">
                        <Tooltip title={`Your profile is ${profileCompletion}% complete`}>
                            <Progress
                                percent={profileCompletion}
                                size="small"
                                strokeColor={profileCompletion === 100 ? '#52c41a' : '#1890ff'}
                            />
                        </Tooltip>
                    </div>
                </div>

                {!editing ? (
                    <button className="edit-btn" onClick={() => setEditing(true)}>
                        <EditOutlined /> Modifier le profil
                    </button>
                ) : (
                    <div className="edit-actions">
                        <button className="cancel-btn" onClick={handleCancel}>
                            <CloseOutlined /> Annuler
                        </button>
                        <button
                            className="save-btn"
                            onClick={handleSave}
                            disabled={loading.profile}
                        >
                            {loading.profile ? <LoadingSpinner size="small" /> : <><SaveOutlined /> Enregistrer</>}
                        </button>
                    </div>
                )}
            </div>

            <div className="profile-content">
                <div className="profile-image-section">
                    <div className="profile-image-container">
                        <img
                            src={
                                tempImageUrl ||
                                (formData.imgUrl
                                    ? getFullImageUrl(formData.imgUrl)
                                    : `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.nomEtPrenom)}&background=random`
                                )
                            }
                            alt="Profile"
                            className="profile-image"
                            onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.nomEtPrenom)}&background=random`;
                            }}
                        />
                        {editing && (
                            <div className="image-actions">
                                <Tooltip title="Change photo">
                                    <button
                                        className="image-action-btn change"
                                        onClick={() => fileInputRef.current.click()}
                                        disabled={loading.image}
                                    >
                                        <CameraOutlined />
                                    </button>
                                </Tooltip>
                                {(tempImageUrl || fileList.length > 0) && (
                                    <Tooltip title="Remove photo">
                                        <button
                                            className="image-action-btn remove"
                                            onClick={() => {
                                                setTempImageUrl(null);
                                                setFileList([]);
                                            }}
                                        >
                                            <DeleteOutlined />
                                        </button>
                                    </Tooltip>
                                )}
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleImageChange}
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                />
                            </div>
                        )}
                    </div>
                </div>

                <div className="profile-details">
                    <div className="form-group">
                        <label>Nom et Prénom</label>
                        {editing ? (
                            <input
                                type="text"
                                name="nomEtPrenom"
                                value={formData.nomEtPrenom}
                                onChange={handleInputChange}
                                placeholder="Entrez votre nom complet"
                            />
                        ) : (
                            <p>{formData.nomEtPrenom || <span className="empty-field">Non renseigné</span>}</p>
                        )}
                    </div>

                    <div className="form-group">
                        <label>Email</label>
                        <p>{formData.email}</p>
                    </div>

                    <div className="form-group">
                        <label>CIN</label>
                        {editing ? (
                            <input
                                type="text"
                                name="cin"
                                value={formData.cin}
                                onChange={handleInputChange}
                                placeholder="Entrez votre CIN"
                            />
                        ) : (
                            <p>{formData.cin || <span className="empty-field">Non renseigné</span>}</p>
                        )}
                    </div>

                    <div className="form-group">
                        <label>Téléphone</label>
                        {editing ? (
                            <input
                                type="tel"
                                name="phoneNumber"
                                value={formData.phoneNumber}
                                onChange={handleInputChange}
                                placeholder="Entrez votre numéro de téléphone"
                            />
                        ) : (
                            <p>{formData.phoneNumber || <span className="empty-field">Non renseigné</span>}</p>
                        )}
                    </div>

                    <div className="form-group password-group">
                        <label>Mot de passe</label>
                        <div className="password-field">
                            {user.vide ? (
                                <div className="password-warning">
                                    <p>Votre compte n'a pas de mot de passe sécurisé</p>
                                    <button
                                        className="change-password-btn warning"
                                        onClick={handleChangePassword}
                                    >
                                        <LockOutlined /> Ajouter un mot de passe
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="password-display">
                                        <input
                                            type="password"
                                            value={password}
                                            readOnly
                                        />
                                    </div>
                                    <button
                                        className="change-password-btn"
                                        onClick={handleChangePassword}
                                    >
                                        <LockOutlined /> Changer le mot de passe
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="formations-section">
                <div className="section-header">
                    <h3>Mes Formations</h3>
                    <button
                        className="browse-btn"
                        onClick={() => {
                            if (user?.role === 'FORMATEUR' || user?.role === 'PARTICIPANT') {
                                navigate('/user-dashboard/formation');
                            } else if (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') {
                                navigate('/admin-dashboard/formations');
                            }
                        }}
                    >
                        Voir toutes les formations
                    </button>
                    {formations.length > 0 && (
                        <div className="formation-count">
                            <Badge count={pagination.totalItems} style={{ backgroundColor: '#4a6fa5' }} />
                        </div>
                    )}
                </div>

                {loading.formations && formations.length === 0 ? (
                    <div className="loading-formations">
                        <LoadingSpinner />
                    </div>
                ) : formations.length === 0 ? (
                    <div className="no-formations">
                        <img src="/empty-state.svg" alt="No formations" className="empty-state-img" />
                        <p>Vous n'êtes inscrit à aucune formation pour le moment.</p>

                    </div>
                ) : (
                    <>
                        <div className="formations-list">
                            {formations.map(formation => (
                                <div key={formation.id} className="formation-card">
                                    <div className="formation-image">
                                        <img
                                            src={formation.images?.[0]
                                                ? getFullImageUrl(formation.images[0])
                                                : '/default-formation.jpg'
                                            }
                                            alt={formation.titre}
                                            onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.src = '/default-formation.jpg';
                                            }}
                                        />
                                        <div className="formation-status">
                                            <Badge
                                                color={getStatusColor(getFormationStatus(formation))}
                                                text={getFormationStatus(formation)}
                                            />
                                        </div>
                                    </div>
                                    <div className="formation-details">
                                        <h4>{formation.titre}</h4>
                                        <div className="formation-meta">
                                            <span className="dates">
                                                {formatDate(formation.dateDebut)} - {formatDate(formation.dateFin)}
                                            </span>
                                            <span className="price">{formation.prix} DT</span>
                                        </div>
                                        <p className="description">{formation.description}</p>
                                        <div className="formation-actions">
                                            <button className="view-btn">Voir les détails</button>
                                            <button className="certificate-btn">Certificat</button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {pagination.totalPages > 1 && (
                            <div className="pagination-controls">
                                <button
                                    onClick={() => handlePageChange(pagination.page - 1)}
                                    disabled={pagination.page === 0}
                                >
                                    &larr; Précédent
                                </button>
                                <span>
                                    Page {pagination.page + 1} sur {pagination.totalPages}
                                </span>
                                <button
                                    onClick={() => handlePageChange(pagination.page + 1)}
                                    disabled={pagination.page === pagination.totalPages - 1}
                                >
                                    Suivant &rarr;
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default ProfilContent;