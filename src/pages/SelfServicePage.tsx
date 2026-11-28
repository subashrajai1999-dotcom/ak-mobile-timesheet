import { useState, useEffect, useRef } from "react";
import MobileLayout from "../components/layout/MobileLayout";
import { getAuth, saveAuth, api, fetchMyProfile } from "../services/api";
import { Mail, Phone, Shield, User, Camera, CheckCircle, AlertCircle, Loader } from "lucide-react";

export default function SelfServicePage() {
  const user = getAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profileImage, setProfileImage] = useState<string | null>(
    user?.profileImage || null
  );
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [uploadMessage, setUploadMessage] = useState("");

  // Refresh profile image from server on mount
  useEffect(() => {
    fetchMyProfile()
      .then((profile) => {
        if (profile.profileImage && profile.profileImage !== profileImage) {
          setProfileImage(profile.profileImage);
          // Update cached auth
          if (user) {
            saveAuth({ ...user, profileImage: profile.profileImage });
          }
        }
      })
      .catch(() => {
        // Silently fail — use cached image
      });
  }, []);

  const roleLabel =
    user?.role === "SUPERVISOR"
      ? "Supervisor"
      : user?.role === "SITE_ENGINEER"
      ? "Site Engineer"
      : user?.role === "PROJECT_MANAGER"
      ? "Project Manager"
      : user?.role === "ADMIN"
      ? "Admin"
      : user?.role || "User";

  const initials = user?.name
    ? user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()
    : "AK";

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setUploadStatus("error");
      setUploadMessage("Only JPEG or PNG images are allowed");
      return;
    }

    // Validate size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      setUploadStatus("error");
      setUploadMessage("Image must be smaller than 2MB");
      return;
    }

    setUploadStatus("uploading");
    setUploadMessage("Uploading...");

    try {
      const formData = new FormData();
      formData.append("profileImage", file);

      const res = await api.post(`/users/${user?.id}/profile-image`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const newImage = res.data.profileImage;
      setProfileImage(newImage);
      setUploadStatus("success");
      setUploadMessage("Profile photo updated!");

      // Update locally cached auth user
      if (user) {
        saveAuth({ ...user, profileImage: newImage });
      }

      // Reset status after 3s
      setTimeout(() => setUploadStatus("idle"), 3000);
    } catch (err: any) {
      setUploadStatus("error");
      setUploadMessage(err?.response?.data?.message || "Upload failed. Please try again.");
      setTimeout(() => setUploadStatus("idle"), 4000);
    }
  }

  return (
    <MobileLayout title="Self Service">
      <div className="p-4 space-y-4">
        {/* Profile Card with Photo */}
        <div className="bg-gradient-to-br from-[#0f4376] to-[#1a5b99] rounded-2xl p-5 text-white text-center shadow-lg">
          {/* Avatar / Profile Image */}
          <div className="relative w-24 h-24 mx-auto mb-3">
            {profileImage ? (
              <img
                src={profileImage}
                alt="Profile"
                className="w-24 h-24 rounded-full object-cover border-3 border-white/60 shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center">
                <span className="text-2xl font-black">{initials}</span>
              </div>
            )}

            {/* Camera button overlay */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadStatus === "uploading"}
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-white flex items-center justify-center shadow-lg border-2 border-white transition-all cursor-pointer touch-manipulation"
              title="Change profile photo"
            >
              {uploadStatus === "uploading" ? (
                <Loader size={14} className="animate-spin" />
              ) : (
                <Camera size={14} />
              )}
            </button>
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={handleImageChange}
          />

          <h2 className="text-base font-bold">{user?.name || "—"}</h2>
          <p className="text-blue-200 text-xs font-semibold mt-0.5">{roleLabel}</p>
          <p className="text-blue-300 text-[11px] mt-1 font-mono">{user?.email || "—"}</p>

          {/* Upload status */}
          {uploadStatus !== "idle" && (
            <div
              className={`mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg ${
                uploadStatus === "success"
                  ? "bg-emerald-500/30 text-emerald-100"
                  : uploadStatus === "error"
                  ? "bg-red-500/30 text-red-100"
                  : "bg-white/10 text-blue-100"
              }`}
            >
              {uploadStatus === "success" && <CheckCircle size={13} />}
              {uploadStatus === "error" && <AlertCircle size={13} />}
              {uploadStatus === "uploading" && <Loader size={13} className="animate-spin" />}
              <span>{uploadMessage}</span>
            </div>
          )}

          {/* Tap hint */}
          {uploadStatus === "idle" && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 text-[10px] text-blue-300/70 underline cursor-pointer"
            >
              Tap 📷 to change profile photo (JPEG / PNG, max 2MB)
            </button>
          )}
        </div>

        {/* Contact Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-3">
          <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wider border-b pb-2">
            Contact Details
          </h3>

          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
              <User size={15} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-medium">Full Name</p>
              <p className="text-xs font-bold text-gray-800">{user?.name || "—"}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
              <Mail size={15} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-medium">Email</p>
              <p className="text-xs font-bold text-gray-800 font-mono">{user?.email || "—"}</p>
            </div>
          </div>

          {user?.phone && (
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                <Phone size={15} />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-medium">Phone</p>
                <p className="text-xs font-bold text-gray-800">{user.phone}</p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
              <Shield size={15} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-medium">Role</p>
              <p className="text-xs font-bold text-gray-800">{roleLabel}</p>
            </div>
          </div>
        </div>

        {/* Company */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wider border-b pb-2 mb-3">
            Organisation
          </h3>
          <p className="text-xs font-bold text-gray-800">AK Project Technologies LLC</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Dubai, UAE</p>
        </div>
      </div>
    </MobileLayout>
  );
}
