
import { useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import Navbar from '../components/Navbar';
import axiosInstance from '../api/axiosInstance';

const getUserDetails = (user) => {
  const currentUser = typeof user === 'object' && user ? user : {};

  return {
    name: currentUser.name || currentUser.username || currentUser.fullName || '',
    phone: currentUser.phone || currentUser.phoneNumber || currentUser.mobile || '',
    house: currentUser.house || '',
    street: currentUser.street || '',
    city: currentUser.city || '',
    district: currentUser.district || '',
    state: currentUser.state || '',
    pincode: currentUser.pincode || '',
    address: currentUser.address || '',
  };
};

const addressFields = [
  { name: 'house', label: 'House / Building Name', placeholder: 'Enter house or building name' },
  { name: 'street', label: 'Street / Area', placeholder: 'Enter street or area' },
  { name: 'city', label: 'City / Town', placeholder: 'Enter city or town' },
  { name: 'district', label: 'District', placeholder: 'Enter district' },
  { name: 'state', label: 'State', placeholder: 'Enter state' },
  { name: 'pincode', label: 'PIN Code', placeholder: 'Enter 6-digit PIN code' },
];

export default function UserDetails() {
  const { user, token, updateUser } = useAuth();
  const currentUser = typeof user === 'object' && user ? user : {};

  const [formData, setFormData] = useState(() => getUserDetails(user));
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState('');
  const [imageLoading, setImageLoading] = useState(false);
  const [imageMessage, setImageMessage] = useState('');
  const [imageError, setImageError] = useState('');

  const fileInputRef = useRef(null);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const userName = formData.name.trim() || 'User';
  const email = currentUser.email || '';

  // Show preview first, then thumbnail, then original image
  const profileImage =
    previewImage ||
    currentUser.profileImageThumbnail ||
    currentUser.profileImage ||
    currentUser.profilePicture ||
    currentUser.avatar ||
    '';

  const firstLetter = userName.charAt(0).toUpperCase() || '?';

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: name === 'pincode' ? value.replace(/\D/g, '').slice(0, 6) : value,
    }));
  };

  // Select image and show its preview
  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setImageMessage('');
    setImageError('');

    if (!file.type.startsWith('image/')) {
      setImageError('Please select a valid image file.');
      event.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setImageError('Image size should be less than 2 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      if (reader.result) {
        setSelectedImage(file);
        setPreviewImage(reader.result);
      }
    };

    reader.onerror = () => {
      setImageError('Could not preview this image. Please try another image.');
      setSelectedImage(null);
      setPreviewImage('');
    };

    reader.readAsDataURL(file);
  };

  // Upload selected image to Cloudinary
  const handleImageUpload = async () => {
    if (!selectedImage) {
      setImageError('Please select an image first.');
      return;
    }

    setImageLoading(true);
    setImageMessage('');
    setImageError('');

    try {
      const formData = new FormData();
      formData.append('profileImage', selectedImage);

      const response = await axiosInstance.post('/profile/upload', formData);

      const updatedUser = response.data?.user;

      const uploadedImage =
        response.data?.profileImage ||
        updatedUser?.profileImage ||
        '';

      const uploadedThumbnail =
        response.data?.profileImageThumbnail ||
        updatedUser?.profileImageThumbnail ||
        '';

      updateUser({
        ...(updatedUser || {}),
        profileImage: uploadedImage,
        profileImageThumbnail: uploadedThumbnail,
      });

      setSelectedImage(null);
      setPreviewImage('');

      setImageMessage(
        response.data?.message || 'Profile image updated successfully!'
      );

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (uploadError) {
      setImageError(
        uploadError.response?.data?.message ||
          'Could not upload your profile image. Please try again.'
      );
    } finally {
      setImageLoading(false);
    }
  };

  // Cancel selected image
  const handleCancelImage = () => {
    setSelectedImage(null);
    setPreviewImage('');
    setImageMessage('');
    setImageError('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Save personal and delivery details
  const handleSave = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!formData.name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (formData.phone.trim() && !/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      setError('Please enter a valid 10-digit Indian phone number.');
      return;
    }

    if (formData.pincode.trim() && !/^\d{6}$/.test(formData.pincode.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }

    setLoading(true);

    const fullAddress = [
      formData.house.trim(),
      formData.street.trim(),
      formData.city.trim(),
      formData.district.trim(),
      formData.state.trim(),
      formData.pincode.trim(),
    ].filter(Boolean).join(', ');

    try {
      const response = await axiosInstance.patch('/users/me', {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        house: formData.house.trim(),
        street: formData.street.trim(),
        city: formData.city.trim(),
        district: formData.district.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
        address: fullAddress,
      });

      const updatedUser = response.data?.user || response.data;

      const savedUser = {
        ...currentUser,
        ...(updatedUser && typeof updatedUser === 'object' ? updatedUser : {}),
        name: updatedUser?.name || formData.name.trim(),
        phone: updatedUser?.phone ?? formData.phone.trim(),
        house: updatedUser?.house ?? formData.house.trim(),
        street: updatedUser?.street ?? formData.street.trim(),
        city: updatedUser?.city ?? formData.city.trim(),
        district: updatedUser?.district ?? formData.district.trim(),
        state: updatedUser?.state ?? formData.state.trim(),
        pincode: updatedUser?.pincode ?? formData.pincode.trim(),
        address: updatedUser?.address ?? fullAddress,
      };

      updateUser(savedUser);

      setFormData(getUserDetails(savedUser));
      setIsEditing(false);
      setMessage('Your details have been saved successfully.');
    } catch (saveError) {
      setError(
        saveError.response?.data?.message ||
          'Could not save your details. Please check the backend update API.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData(getUserDetails(user));
    setIsEditing(false);
    setMessage('');
    setError('');
  };

  const renderField = (name, label, placeholder, type = 'text') => (
    <div
      key={name}
      className="rounded-2xl border border-[#F3E5EA] bg-[#FFFBFC] p-5"
    >
      <label
        htmlFor={name}
        className="text-xs font-semibold uppercase tracking-wider text-[#B18B9B]"
      >
        {label}
      </label>

      {isEditing ? (
        <input
          id={name}
          name={name}
          type={type}
          value={formData[name]}
          onChange={handleChange}
          required={['house', 'street', 'city', 'district', 'state', 'pincode'].includes(name)}
          maxLength={name === 'pincode' ? 6 : undefined}
          inputMode={name === 'phone' || name === 'pincode' ? 'numeric' : undefined}
          pattern={name === 'pincode' ? '[0-9]{6}' : undefined}
          className="mt-3 w-full rounded-xl border border-[#E8C6D2] bg-white px-4 py-3 text-sm text-[#67475D] outline-none focus:border-[#D97991] focus:ring-2 focus:ring-[#FCE8EF]"
          placeholder={placeholder}
        />
      ) : (
        <p className="mt-3 break-words font-medium text-[#67475D]">
          {formData[name] || 'Not provided'}
        </p>
      )}
    </div>
  );

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FFF9F7] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <Link
            to="/"
            className="text-sm font-medium text-[#BD718A] transition hover:text-[#9D536F]"
          >
            ← Back to Home
          </Link>

          <section className="mt-6 overflow-hidden rounded-3xl border border-[#F3DFE6] bg-white shadow-[0_12px_40px_rgba(150,100,120,0.08)]">
            <div className="bg-gradient-to-r from-[#FFEAF0] via-[#FFF4EF] to-[#EAF8F1] px-6 py-8 sm:px-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#BD718A]">
                Your account
              </p>

              <h1 className="mt-2 text-3xl font-semibold text-[#67475D] sm:text-4xl">
                User Details
              </h1>

              <p className="mt-3 text-sm text-[#8F7885]">
                View and manage your personal and delivery information.
              </p>
            </div>

            <div className="p-6 sm:p-10">
              <div className="flex flex-col items-center gap-5 border-b border-[#F4E8ED] pb-8 sm:flex-row">
                <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[#FCE8EF] bg-[#FFF0F4] text-4xl font-bold text-[#B85F7B] shadow-sm">
                  {profileImage ? (
                    <img
                      src={profileImage}
                      alt="Your profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    firstLetter
                  )}
                </div>

                <div className="text-center sm:text-left">
                  <h2 className="text-2xl font-semibold text-[#67475D]">
                    {userName}
                  </h2>

                  <p className="mt-1 text-sm text-[#9B8794]">
                    {email || 'Email address not available'}
                  </p>

                  <p className="mt-2 text-sm text-[#BD718A]">
                    Welcome to Bellaby!
                  </p>

                  <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                    <button
                      type="button"
                      onClick={() => {
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                          fileInputRef.current.click();
                        }
                      }}
                      disabled={imageLoading}
                      className="rounded-full bg-[#D97991] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C76580] disabled:opacity-60"
                    >
                      {currentUser.profileImage ||
                      currentUser.profileImageThumbnail ||
                      previewImage
                        ? 'Change Photo'
                        : 'Upload Profile Photo'}
                    </button>

                    {selectedImage && (
                      <>
                        <button
                          type="button"
                          onClick={handleImageUpload}
                          disabled={imageLoading}
                          className="rounded-full bg-[#83B9A0] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6DA68B] disabled:opacity-60"
                        >
                          {imageLoading ? 'Uploading...' : 'Save Photo'}
                        </button>

                        <button
                          type="button"
                          onClick={handleCancelImage}
                          disabled={imageLoading}
                          className="rounded-full border border-[#E8C6D2] px-5 py-2.5 text-sm font-semibold text-[#B85F7B] transition hover:bg-[#FFF0F4] disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />

                  <p className="mt-3 text-xs text-[#A8949F]">
                    JPG, PNG or other image formats. Maximum size: 2 MB.
                  </p>
                </div>
              </div>

              {imageLoading && (
                <p className="mt-6 rounded-xl border border-[#E8D9EF] bg-[#FAF5FC] p-4 text-sm text-[#80618A]">
                  Uploading your profile photo. Please wait...
                </p>
              )}

              {imageMessage && (
                <p
                  role="status"
                  className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >
                  {imageMessage}
                </p>
              )}

              {imageError && (
                <p
                  role="alert"
                  className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >
                  {imageError}
                </p>
              )}

              {message && (
                <p
                  role="status"
                  className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >
                  {message}
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >
                  {error}
                </p>
              )}

              <form onSubmit={handleSave} className="mt-8">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#BD718A]">
                  Personal Information
                </h3>

                <div className="grid gap-5 sm:grid-cols-2">
                  {renderField('name', 'Full Name', 'Enter your full name')}

                  <div className="rounded-2xl border border-[#F3E5EA] bg-[#FFFBFC] p-5">
                    <label
                      htmlFor="email"
                      className="text-xs font-semibold uppercase tracking-wider text-[#B18B9B]"
                    >
                      Email Address
                    </label>

                    <p className="mt-3 break-words font-medium text-[#67475D]">
                      {email || 'Not provided'}
                    </p>

                    <p className="mt-2 text-xs text-[#A8949F]">
                      Your registered email address.
                    </p>
                  </div>

                  {renderField('phone', 'Phone Number', 'Enter your 10-digit phone number', 'tel')}
                </div>

                <h3 className="mb-4 mt-8 text-sm font-semibold uppercase tracking-wider text-[#BD718A]">
                  Delivery Address
                </h3>

                <div className="grid gap-5 sm:grid-cols-2">
                  {addressFields.map((field) =>
                    renderField(field.name, field.label, field.placeholder)
                  )}
                </div>

                {isEditing && (
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={loading}
                      className="rounded-full bg-[#D97991] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#C76580] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleCancel}
                      className="rounded-full border border-[#E8C6D2] bg-white px-7 py-3 text-sm font-semibold text-[#B85F7B] transition hover:bg-[#FFF0F4] disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessage('');
                      setError('');
                      setIsEditing(true);
                    }}
                    className="mt-6 rounded-full bg-[#D97991] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#C76580]"
                  >
                    Edit Details
                  </button>
                )}
              </form>

              <div className="mt-8 flex flex-wrap gap-3 border-t border-[#F4E8ED] pt-6">
                <Link
                  to="/my-orders"
                  className="rounded-full bg-[#D97991] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#C76580]"
                >
                  View My Orders
                </Link>

                <Link
                  to="/wishlist"
                  className="rounded-full border border-[#E8C6D2] bg-white px-6 py-3 text-sm font-semibold text-[#B85F7B] transition hover:bg-[#FFF0F4]"
                >
                  View Wishlist
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
