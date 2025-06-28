import React, { useState, useEffect } from 'react';
import { 
  Card, Tabs, Form, Input, Button, Space, message, List, 
  Divider, Row, Col, Typography, Upload, Spin, Alert,
  Select
} from 'antd';
import { 
  UploadOutlined, DeleteOutlined, SaveOutlined,
  EditOutlined, LoadingOutlined 
} from '@ant-design/icons';
import apiClient from '../hooks-personaliser/apiClient';

const { TabPane } = Tabs;
const { TextArea } = Input;
const { Title, Text } = Typography;

const AdminLandingPage = () => {
  // Separate form instances for each section
  const [headerForm] = Form.useForm();
  const [aboutForm] = Form.useForm();
  const [galleryForm] = Form.useForm();
  const [servicesForm] = Form.useForm();
  const [testimonialsForm] = Form.useForm();
  const [teamForm] = Form.useForm();
  const [contactForm] = Form.useForm();
  const [featuresForm] = Form.useForm();

  const [activeTab, setActiveTab] = useState('Header');
  const [landingPageData, setLandingPageData] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fileList, setFileList] = useState({});
  const [previewImages, setPreviewImages] = useState({});

  const sections = [
    'Header',
    'About',
    'Gallery',
    'Services',
    'Testimonials',
    'Team',
    'Contact',
    'Features'
  ];

  const sectionItemCounts = {
    Gallery: 9,
    Services: 6,
    Testimonials: 6,
    Team: 4,
    Features: 4
  };

  useEffect(() => {
    fetchLandingPageData();
  }, []);

  const fetchLandingPageData = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get('/api/landing-page');
      setLandingPageData(response.data);
      initializePreviewImages(response.data);
      initializeFormValues(response.data);
    } catch (error) {
      console.error('Failed to fetch landing page data', error);
      message.error('Failed to load landing page data');
    } finally {
      setLoading(false);
    }
  };

  const initializePreviewImages = (data) => {
    const newPreviewImages = {};
    
    if (data.About?.img) {
      newPreviewImages['About-img-0'] = data.About.img;
    }

    if (data.Team) {
      data.Team.forEach((member, index) => {
        if (member.img) {
          newPreviewImages[`Team-img-${index}`] = member.img;
        }
      });
    }

    if (data.Testimonials) {
      data.Testimonials.forEach((testimonial, index) => {
        if (testimonial.img) {
          newPreviewImages[`Testimonials-img-${index}`] = testimonial.img;
        }
      });
    }

    if (data.Gallery) {
      data.Gallery.forEach((item, index) => {
        if (item.largeImage) {
          newPreviewImages[`Gallery-largeImage-${index}`] = item.largeImage;
        }
        if (item.smallImage) {
          newPreviewImages[`Gallery-smallImage-${index}`] = item.smallImage;
        }
      });
    }

    setPreviewImages(newPreviewImages);
  };

  const initializeFormValues = (data) => {
    headerForm.setFieldsValue(data.Header || {});
    aboutForm.setFieldsValue(data.About || {});
    contactForm.setFieldsValue(data.Contact || {});
    
    galleryForm.setFieldsValue({ Gallery: data.Gallery || Array(9).fill({}) });
    servicesForm.setFieldsValue({ Services: data.Services || Array(6).fill({}) });
    testimonialsForm.setFieldsValue({ Testimonials: data.Testimonials || Array(6).fill({}) });
    teamForm.setFieldsValue({ Team: data.Team || Array(4).fill({}) });
    featuresForm.setFieldsValue({ Features: data.Features || Array(4).fill({}) });
  };

  const handleTabChange = (key) => {
    setActiveTab(key);
  };

  const handleFileChange = (section, key, index, file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewImages(prev => ({
        ...prev,
        [`${section}-${key}-${index}`]: e.target.result
      }));
    };
    reader.readAsDataURL(file);
    
    setFileList(prev => ({
      ...prev,
      [`${section}-${key}-${index}`]: [file]
    }));
    
    return false;
  };

  const getFormInstance = (section) => {
    switch (section) {
      case 'Header': return headerForm;
      case 'About': return aboutForm;
      case 'Gallery': return galleryForm;
      case 'Services': return servicesForm;
      case 'Testimonials': return testimonialsForm;
      case 'Team': return teamForm;
      case 'Contact': return contactForm;
      case 'Features': return featuresForm;
      default: return null;
    }
  };

  const handleSave = async (section) => {
    const form = getFormInstance(section);
    if (!form) return;

    try {
      setSaving(true);
      const values = await form.validateFields();
      const dataList = [];
      let isValid = true;

      switch (section) {
        case 'About':
          dataList.push({ paragraph: values.paragraph });

          if (values.Why && values.Why.length >= 4) {
            dataList.push(
              { Why11: values.Why[0] },
              { Why12: values.Why[1] },
              { Why13: values.Why[2] },
              { Why14: values.Why[3] }
            );
          } else {
            message.error('About section requires 4 Why items');
            isValid = false;
          }

          if (values.Why2 && values.Why2.length >= 4) {
            dataList.push(
              { Why21: values.Why2[0] },
              { Why22: values.Why2[1] },
              { Why23: values.Why2[2] },
              { Why24: values.Why2[3] }
            );
          } else {
            message.error('About section requires 4 Why2 items');
            isValid = false;
          }
          break;

        case 'Team':
          if (!values.Team || values.Team.length !== 4) {
            message.error('Team section must have exactly 4 members');
            isValid = false;
            break;
          }

          values.Team.forEach((member) => {
            if (!member.name || !member.job) {
              isValid = false;
              message.error('All team members must have name and job');
            }
            dataList.push({
              name: member.name,
              job: member.job
            });
          });

          const teamImageCount = Object.keys(fileList).filter(key => 
            key.startsWith('Team-img-') && fileList[key]?.[0]
          ).length;
          
          if (teamImageCount !== 4 && !landingPageData.Team?.every(m => m.img)) {
            message.error('Team section requires exactly 4 member images');
            isValid = false;
          }
          break;

        case 'Testimonials':
          if (!values.Testimonials || values.Testimonials.length !== 6) {
            message.error('Testimonials section must have exactly 6 items');
            isValid = false;
            break;
          }

          values.Testimonials.forEach((testimonial) => {
            if (!testimonial.text || !testimonial.name) {
              isValid = false;
              message.error('All testimonials must have text and name');
            }
            dataList.push({
              text: testimonial.text,
              name: testimonial.name
            });
          });

          const testimonialImageCount = Object.keys(fileList).filter(key => 
            key.startsWith('Testimonials-img-') && fileList[key]?.[0]
          ).length;
          
          if (testimonialImageCount !== 6 && !landingPageData.Testimonials?.every(t => t.img)) {
            message.error('Testimonials section requires exactly 6 images');
            isValid = false;
          }
          break;

        case 'Gallery':
          if (!values.Gallery || values.Gallery.length !== 9) {
            message.error('Gallery section must have exactly 9 items');
            isValid = false;
            break;
          }

          values.Gallery.forEach((item) => {
            if (!item.title) {
              isValid = false;
              message.error('All gallery items must have a title');
            }
            dataList.push({
              title: item.title
            });
          });

          const largeImageCount = Object.keys(fileList).filter(key => 
            key.startsWith('Gallery-largeImage-') && fileList[key]?.[0]
          ).length;
          
          const smallImageCount = Object.keys(fileList).filter(key => 
            key.startsWith('Gallery-smallImage-') && fileList[key]?.[0]
          ).length;
          
          if ((largeImageCount !== 9 || smallImageCount !== 9) && 
              !landingPageData.Gallery?.every(g => g.largeImage && g.smallImage)) {
            message.error('Gallery section requires exactly 9 large and 9 small images');
            isValid = false;
          }
          break;

        case 'Features':
          if (!values.Features || values.Features.length !== 4) {
            message.error('Features section must have exactly 4 items');
            isValid = false;
            break;
          }

          values.Features.forEach((feature, index) => {
            if (!feature.icon || !feature.title || !feature.text) {
              isValid = false;
              message.error(`Feature ${index + 1} must have icon (class), title, and text`);
            }
            dataList.push({
              icon: feature.icon,
              title: feature.title,
              text: feature.text
            });
          });
          break;

        case 'Services':
          if (!values.Services || values.Services.length !== 6) {
            message.error('Services section must have exactly 6 items');
            isValid = false;
            break;
          }

          values.Services.forEach((service, index) => {
            if (!service.icon || !service.name || !service.text) {
              isValid = false;
              message.error(`Service ${index + 1} must have icon (class), name, and text`);
            }
            dataList.push({
              icon: service.icon,
              name: service.name,
              text: service.text
            });
          });
          break;

        case 'Header':
          if (!values.title || !values.paragraph) {
            message.error('Header section requires title and paragraph');
            isValid = false;
            break;
          }

          dataList.push({
            title: values.title,
            paragraph: values.paragraph,
            videoUrl: values.videoUrl || "https://youtube.com/embed/..."
          });
          break;

        case 'Contact':
          if (!values.address || !values.phone || !values.email) {
            message.error('Contact section requires address, phone, and email');
            isValid = false;
            break;
          }
          dataList.push({
            address: values.address,
            phone: values.phone,
            email: values.email,
            facebook: values.facebook,
            twitter: values.twitter,
            youtube: values.youtube
          });
          break;

        default:
          break;
      }

      if (!isValid) {
        setSaving(false);
        return;
      }

      const formData = new FormData();
      formData.append('data', JSON.stringify(dataList));

      switch (section) {
        case 'About':
          if (fileList['About-img-0']?.[0]) {
            formData.append('image', fileList['About-img-0'][0]);
          }
          break;
          
        case 'Team':
          for (let i = 0; i < 4; i++) {
            if (fileList[`Team-img-${i}`]?.[0]) {
              formData.append(`images[${i}]`, fileList[`Team-img-${i}`][0]);
            }
          }
          break;
          
        case 'Testimonials':
          for (let i = 0; i < 6; i++) {
            if (fileList[`Testimonials-img-${i}`]?.[0]) {
              formData.append(`images[${i}]`, fileList[`Testimonials-img-${i}`][0]);
            }
          }
          break;
          
        case 'Gallery':
          for (let i = 0; i < 9; i++) {
            if (fileList[`Gallery-largeImage-${i}`]?.[0]) {
              formData.append(`largeImages[${i}]`, fileList[`Gallery-largeImage-${i}`][0]);
            }
            if (fileList[`Gallery-smallImage-${i}`]?.[0]) {
              formData.append(`smallImages[${i}]`, fileList[`Gallery-smallImage-${i}`][0]);
            }
          }
          break;
      }

      await apiClient.post(`/api/landing-page/${section}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      message.success(`${section} saved successfully`);
      fetchLandingPageData();
      
      setFileList(prev => {
        const newFileList = {...prev};
        Object.keys(newFileList).forEach(key => {
          if (key.startsWith(`${section}-`)) {
            delete newFileList[key];
          }
        });
        return newFileList;
      });
    } catch (error) {
      console.error(`Failed to save ${section}`, error);
      message.error(`Failed to save ${section}: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const renderHeaderSection = () => {
    return (
      <Form form={headerForm} layout="vertical">
        <Form.Item name="title" label="Title" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="paragraph" label="Paragraph" rules={[{ required: true }]}>
          <TextArea rows={4} />
        </Form.Item>
        <Form.Item name="videoUrl" label="Video URL">
          <Input />
        </Form.Item>
        <Button 
          type="primary" 
          onClick={() => handleSave('Header')}
          icon={<SaveOutlined />}
          loading={saving}
        >
          Save Section
        </Button>
      </Form>
    );
  };

  const renderAboutSection = () => {
    return (
      <Form form={aboutForm} layout="vertical">
        <Form.Item name="img" label="Image">
          <Upload
            beforeUpload={(file) => handleFileChange('About', 'img', 0, file)}
            onRemove={() => setPreviewImages(prev => ({ ...prev, 'About-img-0': undefined }))}
            maxCount={1}
            accept="image/*"
            fileList={fileList['About-img-0'] || []}
          >
            <Button icon={<UploadOutlined />}>Select Image</Button>
          </Upload>
          {previewImages['About-img-0'] && (
            <img 
              src={previewImages['About-img-0']} 
              alt="About" 
              style={{ maxWidth: '100%', maxHeight: 200, marginTop: 16 }}
            />
          )}
        </Form.Item>
        <Form.Item name="paragraph" label="Paragraph" rules={[{ required: true }]}>
          <TextArea rows={4} />
        </Form.Item>
        <Form.Item 
          name="Why" 
          label="Why (4 items required)" 
          rules={[{ required: true, message: 'Please provide 4 Why items' }]}
        >
          <Select
            mode="tags"
            style={{ width: '100%' }}
            tokenSeparators={[',']}
            maxTagCount={4}
          >
            {(landingPageData.About?.Why || []).map((item, i) => (
              <Select.Option key={i} value={item}>{item}</Select.Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item 
          name="Why2" 
          label="Why2 (4 items required)" 
          rules={[{ required: true, message: 'Please provide 4 Why2 items' }]}
        >
          <Select
            mode="tags"
            style={{ width: '100%' }}
            tokenSeparators={[',']}
            maxTagCount={4}
          >
            {(landingPageData.About?.Why2 || []).map((item, i) => (
              <Select.Option key={i} value={item}>{item}</Select.Option>
            ))}
          </Select>
        </Form.Item>
        <Button 
          type="primary" 
          onClick={() => handleSave('About')}
          icon={<SaveOutlined />}
          loading={saving}
        >
          Save Section
        </Button>
      </Form>
    );
  };

  const renderGallerySection = () => {
    return (
      <div>
        <List
          dataSource={Array(9).fill({})}
          renderItem={(_, index) => (
            <List.Item>
              <Card title={`Gallery Item ${index + 1}`}>
                <Form form={galleryForm}>
                  <Form.Item 
                    name={['Gallery', index, 'title']} 
                    label="Title"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item name={['Gallery', index, 'largeImage']} label="Large Image">
                    <Upload
                      beforeUpload={(file) => handleFileChange('Gallery', 'largeImage', index, file)}
                      maxCount={1}
                      accept="image/*"
                      fileList={fileList[`Gallery-largeImage-${index}`] || []}
                    >
                      <Button icon={<UploadOutlined />}>Select Large Image</Button>
                    </Upload>
                    {previewImages[`Gallery-largeImage-${index}`] && (
                      <img 
                        src={previewImages[`Gallery-largeImage-${index}`]} 
                        alt="Large" 
                        style={{ maxWidth: '100%', maxHeight: 200, marginTop: 16 }}
                      />
                    )}
                  </Form.Item>
                  <Form.Item name={['Gallery', index, 'smallImage']} label="Small Image">
                    <Upload
                      beforeUpload={(file) => handleFileChange('Gallery', 'smallImage', index, file)}
                      maxCount={1}
                      accept="image/*"
                      fileList={fileList[`Gallery-smallImage-${index}`] || []}
                    >
                      <Button icon={<UploadOutlined />}>Select Small Image</Button>
                    </Upload>
                    {previewImages[`Gallery-smallImage-${index}`] && (
                      <img 
                        src={previewImages[`Gallery-smallImage-${index}`]} 
                        alt="Small" 
                        style={{ maxWidth: '100%', maxHeight: 200, marginTop: 16 }}
                      />
                    )}
                  </Form.Item>
                </Form>
              </Card>
            </List.Item>
          )}
        />
        <Button 
          type="primary" 
          onClick={() => handleSave('Gallery')}
          icon={<SaveOutlined />}
          loading={saving}
          style={{ marginTop: 16 }}
        >
          Save Gallery (9 items)
        </Button>
      </div>
    );
  };

  const renderServicesSection = () => {
    return (
      <div>
        <List
          dataSource={Array(6).fill({})}
          renderItem={(_, index) => (
            <List.Item>
              <Card title={`Service ${index + 1}`}>
                <Form form={servicesForm}>
                  <Form.Item 
                    name={['Services', index, 'icon']} 
                    label="Icon"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item 
                    name={['Services', index, 'name']} 
                    label="Name"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item 
                    name={['Services', index, 'text']} 
                    label="Text"
                    rules={[{ required: true }]}
                  >
                    <TextArea rows={4} />
                  </Form.Item>
                </Form>
              </Card>
            </List.Item>
          )}
        />
        <Button 
          type="primary" 
          onClick={() => handleSave('Services')}
          icon={<SaveOutlined />}
          loading={saving}
          style={{ marginTop: 16 }}
        >
          Save Services (6 items)
        </Button>
      </div>
    );
  };

  const renderTestimonialsSection = () => {
    return (
      <div>
        <List
          dataSource={Array(6).fill({})}
          renderItem={(_, index) => (
            <List.Item>
              <Card title={`Testimonial ${index + 1}`}>
                <Form form={testimonialsForm}>
                  <Form.Item name={['Testimonials', index, 'img']} label="Image">
                    <Upload
                      beforeUpload={(file) => handleFileChange('Testimonials', 'img', index, file)}
                      maxCount={1}
                      accept="image/*"
                      fileList={fileList[`Testimonials-img-${index}`] || []}
                    >
                      <Button icon={<UploadOutlined />}>Select Image</Button>
                    </Upload>
                    {previewImages[`Testimonials-img-${index}`] && (
                      <img 
                        src={previewImages[`Testimonials-img-${index}`]} 
                        alt="Testimonial" 
                        style={{ maxWidth: '100%', maxHeight: 200, marginTop: 16 }}
                      />
                    )}
                  </Form.Item>
                  <Form.Item 
                    name={['Testimonials', index, 'text']} 
                    label="Text"
                    rules={[{ required: true }]}
                  >
                    <TextArea rows={4} />
                  </Form.Item>
                  <Form.Item 
                    name={['Testimonials', index, 'name']} 
                    label="Name"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                </Form>
              </Card>
            </List.Item>
          )}
        />
        <Button 
          type="primary" 
          onClick={() => handleSave('Testimonials')}
          icon={<SaveOutlined />}
          loading={saving}
          style={{ marginTop: 16 }}
        >
          Save Testimonials (6 items)
        </Button>
      </div>
    );
  };

  const renderTeamSection = () => {
    return (
      <div>
        <List
          dataSource={Array(4).fill({})}
          renderItem={(_, index) => (
            <List.Item>
              <Card title={`Team Member ${index + 1}`}>
                <Form form={teamForm}>
                  <Form.Item name={['Team', index, 'img']} label="Image">
                    <Upload
                      beforeUpload={(file) => handleFileChange('Team', 'img', index, file)}
                      maxCount={1}
                      accept="image/*"
                      fileList={fileList[`Team-img-${index}`] || []}
                    >
                      <Button icon={<UploadOutlined />}>Select Image</Button>
                    </Upload>
                    {previewImages[`Team-img-${index}`] && (
                      <img 
                        src={previewImages[`Team-img-${index}`]} 
                        alt="Team Member" 
                        style={{ maxWidth: '100%', maxHeight: 200, marginTop: 16 }}
                      />
                    )}
                  </Form.Item>
                  <Form.Item 
                    name={['Team', index, 'name']} 
                    label="Name"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item 
                    name={['Team', index, 'job']} 
                    label="Job"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                </Form>
              </Card>
            </List.Item>
          )}
        />
        <Button 
          type="primary" 
          onClick={() => handleSave('Team')}
          icon={<SaveOutlined />}
          loading={saving}
          style={{ marginTop: 16 }}
        >
          Save Team (4 members)
        </Button>
      </div>
    );
  };

  const renderFeaturesSection = () => {
    return (
      <div>
        <List
          dataSource={Array(4).fill({})}
          renderItem={(_, index) => (
            <List.Item>
              <Card title={`Feature ${index + 1}`}>
                <Form form={featuresForm}>
                  <Form.Item 
                    name={['Features', index, 'icon']} 
                    label="Icon"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item 
                    name={['Features', index, 'title']} 
                    label="Title"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item 
                    name={['Features', index, 'text']} 
                    label="Text"
                    rules={[{ required: true }]}
                  >
                    <TextArea rows={4} />
                  </Form.Item>
                </Form>
              </Card>
            </List.Item>
          )}
        />
        <Button 
          type="primary" 
          onClick={() => handleSave('Features')}
          icon={<SaveOutlined />}
          loading={saving}
          style={{ marginTop: 16 }}
        >
          Save Features (4 items)
        </Button>
      </div>
    );
  };

  const renderContactSection = () => {
    return (
      <Form form={contactForm} layout="vertical">
        <Form.Item name="address" label="Address" rules={[{ required: true }]}>
          <TextArea rows={4} />
        </Form.Item>
        <Form.Item name="phone" label="Phone" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="facebook" label="Facebook">
          <Input />
        </Form.Item>
        <Form.Item name="twitter" label="Twitter">
          <Input />
        </Form.Item>
        <Form.Item name="youtube" label="YouTube">
          <Input />
        </Form.Item>
        <Button 
          type="primary" 
          onClick={() => handleSave('Contact')}
          icon={<SaveOutlined />}
          loading={saving}
        >
          Save Section
        </Button>
      </Form>
    );
  };

  const renderSection = (section) => {
    switch (section) {
      case 'Header': return renderHeaderSection();
      case 'About': return renderAboutSection();
      case 'Gallery': return renderGallerySection();
      case 'Services': return renderServicesSection();
      case 'Testimonials': return renderTestimonialsSection();
      case 'Team': return renderTeamSection();
      case 'Contact': return renderContactSection();
      case 'Features': return renderFeaturesSection();
      default: return null;
    }
  };

  return (
    <Card 
      title={<Title level={2}>Landing Page Management</Title>}
      loading={loading}
      style={{ minHeight: '80vh' }}
    >
      <Tabs 
        activeKey={activeTab} 
        onChange={handleTabChange} 
        tabPosition="left"
        style={{ minHeight: '70vh' }}
      >
        {sections.map((section) => (
          <TabPane tab={section} key={section}>
            {renderSection(section)}
          </TabPane>
        ))}
      </Tabs>
    </Card>
  );
};

export default AdminLandingPage;