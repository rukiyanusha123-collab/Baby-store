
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
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const fileInputRef = useRef(null);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const userName = formData.name.trim() || 'User';
  const email = currentUser.email || '';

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

  // Select image and show preview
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
        setImageLoadFailed(false);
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
      const uploadData = new FormData();
      uploadData.append('profileImage', selectedImage);

      const response = await axiosInstance.post('/profile/upload', uploadData);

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
        ...currentUser,
        ...(updatedUser || {}),
        profileImage: uploadedImage,
        profileImageThumbnail: uploadedThumbnail,
      });

      setSelectedImage(null);
      setPreviewImage('');
      setImageLoadFailed(false);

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
    setImageLoadFailed(false);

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
    ]
      .filter(Boolean)
      .join(', ');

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
          'Could not save your details. Please try again.'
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
      className="rounded-2xl border border-[#F3E5EA] bg-[#FFFBFC] p-5 transition duration-200 hover:border-[#E8C6D2] hover:shadow-sm"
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
          className="mt-3 w-full rounded-xl border border-[#E8C6D2] bg-white px-4 py-3 text-sm text-[#67475D] outline-none transition focus:border-[#D97991] focus:ring-2 focus:ring-[#FCE8EF]"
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

      <main className="min-h-screen bg-gradient-to-b from-[#FFF9F7] to-[#FFFDFB] px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-4xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#BD718A] transition hover:gap-3 hover:text-[#9D536F]"
          >
            <span>←</span> Back to Home
          </Link>

          <section className="mt-6 overflow-hidden rounded-3xl border border-[#F3DFE6] bg-white shadow-[0_12px_40px_rgba(150,100,120,0.08)]">
            <div className="bg-gradient-to-r from-[#FFEAF0] via-[#FFF4EF] to-[#EAF8F1] px-6 py-9 sm:px-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#BD718A]">
                Your account
              </p>

              <h1 className="mt-2 text-3xl font-semibold text-[#67475D] sm:text-4xl">
                User Details
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-[#8F7885]">
                Manage your personal information and keep your delivery details up to date.
              </p>
            </div>

            <div className="p-5 sm:p-10">
              {/* Profile section */}
              <div className="flex flex-col items-center gap-6 border-b border-[#F4E8ED] pb-8 sm:flex-row sm:items-center">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[#FCE8EF] bg-[#FFF0F4] text-4xl font-bold text-[#B85F7B] shadow-md">
                  {profileImage && !imageLoadFailed ? (
                    <img
                      src={profileImage}
                      alt="Your profile"
                      className="h-full w-full object-cover"
                      onError={() => setImageLoadFailed(true)}
                    />
                  ) : (
                    firstLetter
                  )}
                </div>

                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <h2 className="break-words text-2xl font-semibold text-[#67475D]">
                    {userName}
                  </h2>

                  <p className="mt-1 break-words text-sm text-[#9B8794]">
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
                      className="rounded-full bg-[#D97991] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#C76580] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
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
                          className="inline-flex items-center gap-2 rounded-full bg-[#83B9A0] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6DA68B] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {imageLoading && (
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                          )}
                          {imageLoading ? 'Uploading...' : 'Save Photo'}
                        </button>

                        <button
                          type="button"
                          onClick={handleCancelImage}
                          disabled={imageLoading}
                          className="rounded-full border border-[#E8C6D2] px-5 py-2.5 text-sm font-semibold text-[#B85F7B] transition hover:bg-[#FFF0F4] disabled:cursor-not-allowed disabled:opacity-60"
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

              {/* Image upload feedback */}
              {imageLoading && (
                <div
                  role="status"
                  className="mt-6 flex items-center gap-3 rounded-xl border border-[#E8D9EF] bg-[#FAF5FC] p-4 text-sm text-[#80618A]"
                >
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#D8C4E0] border-t-[#80618A]" />
                  Uploading your profile photo. Please wait...
                </div>
              )}

              {imageMessage && (
                <div
                  role="status"
                  className="mt-6 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >
                  <span className="font-bold">✓</span>
                  <span>{imageMessage}</span>
                </div>
              )}

              {imageError && (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >
                  <span className="font-bold">!</span>
                  <span>{imageError}</span>
                </div>
              )}

              {message && (
                <div
                  role="status"
                  className="mt-6 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >
                  <span className="font-bold">✓</span>
                  <span>{message}</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >
                  <span className="font-bold">!</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Personal information form */}
              <form onSubmit={handleSave} className="mt-8">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[#BD718A]">
                    Personal Information
                  </h3>
                  {!isEditing && (
                    <span className="rounded-full bg-[#F0FAF5] px-3 py-1 text-xs font-medium text-[#6DA68B]">
                      Account information
                    </span>
                  )}
                </div>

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

                <h3 className="mb-4 mt-9 text-sm font-semibold uppercase tracking-wider text-[#BD718A]">
                  Delivery Address
                </h3>

                <div className="grid gap-5 sm:grid-cols-2">
                  {addressFields.map((field) =>
                    renderField(field.name, field.label, field.placeholder)
                  )}
                </div>

                {isEditing && (
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-full bg-[#D97991] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#C76580] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading && (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      )}
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleCancel}
                      className="rounded-full border border-[#E8C6D2] bg-white px-7 py-3 text-sm font-semibold text-[#B85F7B] transition hover:bg-[#FFF0F4] disabled:cursor-not-allowed disabled:opacity-60"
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
                    className="mt-7 rounded-full bg-[#D97991] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#C76580] hover:shadow-md"
                  >
                    Edit Details
                  </button>
                )}
              </form>

              {/* Quick links */}
              <div className="mt-9 flex flex-wrap gap-3 border-t border-[#F4E8ED] pt-7">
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
