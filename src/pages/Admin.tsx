import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, ExternalLink, Search, AlertCircle, Save, X, Menu, X as CloseIcon, LayoutDashboard, MapPin, BarChart3, Check, ChevronDown, Upload, RotateCcw, HelpCircle, Plus, Pencil, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { scenes } from "@/data/scenes";
import { getSession, clearSession, logout } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type { PhotoHotspot } from "@/data/scenes";
import { jalanScenes, type JalanScene } from "@/data/jalan";
import { getLocationFunction } from "@/data/locationFunctions";
import { faqCategories } from "@/data/faq";

type StatusType = "lengkap" | "belum-fungsi-utama" | "tanpa-panah";
type MenuTab = "ringkasan" | "lokasi" | "faq" | "statistik";
type LokasiTab = "mulai-tur" | "jelajah-scene";
type FaqCategory = "umum" | "caraPakai" | "fitur";

interface AdminFaqItem {
  id: number;
  kategori: FaqCategory;
  pertanyaan: string;
  jawaban: string;
  urutan: number;
  aktif: boolean;
}

// Custom Dropdown Component
interface CustomDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; thumbnail?: string }[];
  placeholder?: string;
  searchable?: boolean;
  maxHeight?: string;
}

function CustomDropdown({ value, onChange, options, placeholder = "Pilih...", searchable = false, maxHeight = "300px" }: CustomDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);
  const filteredOptions = searchable
    ? options.filter((opt) =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        opt.value.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : options;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      setSearchTerm("");
    } else if (e.key === "Enter" && isOpen) {
      e.preventDefault();
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        className="w-full flex items-center justify-between border border-gray-300 rounded-lg px-4 py-2 text-gray-900 bg-white focus:outline-none focus:border-[#FFC107] focus:ring-2 focus:ring-[#FFC107]/20 transition"
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {selectedOption?.thumbnail && (
            <img src={selectedOption.thumbnail} alt="" className="w-8 h-6 object-cover rounded" />
          )}
          <span className="truncate">{selectedOption?.label || placeholder}</span>
        </div>
        <ChevronDown size={16} className={cn("transition-transform", isOpen ? "rotate-180" : "")} />
      </button>

      {isOpen && (
        <div
          className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden"
          style={{ maxHeight }}
        >
          {searchable && (
            <div className="p-2 border-b border-gray-200">
              <input
                type="text"
                placeholder="Cari..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-[#FFC107]"
                autoFocus
              />
            </div>
          )}
          <div className="overflow-y-auto" style={{ maxHeight: searchable ? "calc(" + maxHeight + " - 48px)" : maxHeight }}>
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-sm text-gray-500">Tidak ada hasil</div>
            ) : (
              filteredOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                    setSearchTerm("");
                  }}
                  className={cn(
                    "w-full flex items-center gap-2 px-4 py-2 text-left hover:bg-gray-50 transition",
                    value === option.value ? "bg-yellow-50 text-[#0b1f3f] font-medium" : "text-gray-900"
                  )}
                >
                  {option.thumbnail && (
                    <img src={option.thumbnail} alt="" className="w-8 h-6 object-cover rounded" />
                  )}
                  <span className="truncate">{option.label}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function Admin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<MenuTab>("ringkasan");
  const [lokasiTab, setLokasiTab] = useState<LokasiTab>("mulai-tur");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusType | "semua">("semua");
  const [groupFilter, setGroupFilter] = useState<string>("semua");
  const [editMode, setEditMode] = useState(false);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [fungsiUtama, setFungsiUtama] = useState("");
  const [hotspotLabels, setHotspotLabels] = useState<Record<string, string>>({});
  const [markerLabels, setMarkerLabels] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [statsData, setStatsData] = useState<{ sceneStats: any[]; dailyStats: any[] } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [unusedFiles, setUnusedFiles] = useState<{ url: string; name: string; size: number }[]>([]);
  const [unusedTotalSize, setUnusedTotalSize] = useState(0);
  const [unusedLoading, setUnusedLoading] = useState(false);
  const [cleaningUnused, setCleaningUnused] = useState(false);
  const [sceneInfoData, setSceneInfoData] = useState<Record<string, any>>({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mulaiTurSceneId, setMulaiTurSceneId] = useState("gapuraftdepan");
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadedPhotoPreview, setUploadedPhotoPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // State FAQ
  const [faqList, setFaqList] = useState<AdminFaqItem[]>([]);
  const [faqLoading, setFaqLoading] = useState(false);
  const [faqPanelOpen, setFaqPanelOpen] = useState(false);
  const [editingFaqId, setEditingFaqId] = useState<number | null>(null);
  const [faqKategori, setFaqKategori] = useState<FaqCategory>("umum");
  const [faqPertanyaan, setFaqPertanyaan] = useState("");
  const [faqJawaban, setFaqJawaban] = useState("");
  const [faqUrutan, setFaqUrutan] = useState<number>(1);
  const [faqAktif, setFaqAktif] = useState(true);
  const [faqSaving, setFaqSaving] = useState(false);
  const [faqError, setFaqError] = useState<string | null>(null);

  // Dapatkan scenes berdasarkan tab lokasi
  const getModeScenes = () => {
    if (lokasiTab === "mulai-tur") {
      return jalanScenes;
    }
    return scenes;
  };

  const modeScenes = getModeScenes();
  const currentTourMode = lokasiTab === "mulai-tur" ? "jalan" : "tour";

  // Cek sesi saat mount
  useEffect(() => {
    const session = getSession();
    if (!session) {
      navigate("/admin/login");
    }
  }, [navigate]);

  // Ambil data scene info
  useEffect(() => {
    const fetchSceneInfo = async () => {
      try {
        const response = await fetch("/api/scene-info");
        if (response.ok) {
          const data = await response.json();
          const dataMap: Record<string, any> = {};
          data.forEach((item: any) => {
            const key = item.mode ? `${item.scene_id}-${item.mode}` : item.scene_id;
            dataMap[key] = item;
          });
          setSceneInfoData(dataMap);
        }
      } catch (error) {
        console.error("Gagal mengambil scene info:", error);
      }
    };

    fetchSceneInfo();
  }, []);

  // Ambil pengaturan Mulai Tur
  useEffect(() => {
    const fetchMulaiTur = async () => {
      try {
        const response = await fetch("/api/admin/pengaturan/mulai_tur_scene_id", {
          credentials: "include",
        });
        if (response.ok) {
          const data = await response.json();
          if (data.nilai) {
            setMulaiTurSceneId(data.nilai);
          }
        }
      } catch (error) {
        console.error("Gagal mengambil pengaturan Mulai Tur:", error);
      }
    };

    fetchMulaiTur();
  }, []);

  const fetchFaqList = async () => {
    setFaqLoading(true);
    try {
      const response = await fetch("/api/admin/faq", {
        credentials: "include",
        cache: "no-store",
      });
      if (response.ok) {
        const data: AdminFaqItem[] = await response.json();
        setFaqList(data);
      }
    } catch (error) {
      console.error("Gagal mengambil data FAQ:", error);
    } finally {
      setFaqLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "faq") {
      fetchFaqList();
    }
  }, [activeTab]);

  const fetchStats = async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const response = await fetch("/api/admin/statistik", {
        credentials: "include",
        cache: "no-store",
      });
      if (response.ok) {
        const data = await response.json();
        setStatsData(data);
      } else {
        setStatsError("Gagal memuat statistik kunjungan");
      }
    } catch (error) {
      console.error("Gagal mengambil statistik:", error);
      setStatsError("Gagal memuat statistik kunjungan");
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "statistik") {
      fetchStats();
    }
  }, [activeTab]);

  const fetchUnusedFiles = async () => {
    setUnusedLoading(true);
    try {
      const response = await fetch("/api/admin/foto-tidak-terpakai", {
        credentials: "include",
        cache: "no-store",
      });
      if (response.ok) {
        const data = await response.json();
        setUnusedFiles(data.files || []);
        setUnusedTotalSize(data.totalSize || 0);
      }
    } catch (error) {
      console.error("Gagal memeriksa foto tidak terpakai:", error);
    } finally {
      setUnusedLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "ringkasan") {
      fetchUnusedFiles();
    }
  }, [activeTab]);

  const handleCleanupUnused = async () => {
    if (unusedFiles.length === 0) return;
    const totalMb = (unusedTotalSize / (1024 * 1024)).toFixed(2);
    if (
      !confirm(
        `Hapus ${unusedFiles.length} file foto lama yang tidak terpakai (${totalMb} MB)? Tindakan ini tidak bisa dibatalkan.`
      )
    ) {
      return;
    }

    setCleaningUnused(true);
    try {
      const response = await fetch("/api/admin/foto-tidak-terpakai", {
        method: "DELETE",
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        const freedMb = ((data.freedBytes || 0) / (1024 * 1024)).toFixed(2);
        showNotification(
          "success",
          `Berhasil menghapus ${data.deletedCount} file (${freedMb} MB)`
        );
        await fetchUnusedFiles();
      } else {
        showNotification("error", "Gagal membersihkan file tidak terpakai");
      }
    } catch (error) {
      console.error("Gagal membersihkan file:", error);
      showNotification("error", "Gagal membersihkan file tidak terpakai");
    } finally {
      setCleaningUnused(false);
    }
  };

  const openAddFaq = (defaultCategory: FaqCategory = "umum") => {
    const inCategory = faqList.filter((item) => item.kategori === defaultCategory);
    const nextUrutan = inCategory.length > 0 ? Math.max(...inCategory.map((i) => i.urutan)) + 1 : 1;
    setEditingFaqId(null);
    setFaqKategori(defaultCategory);
    setFaqPertanyaan("");
    setFaqJawaban("");
    setFaqUrutan(nextUrutan);
    setFaqAktif(true);
    setFaqError(null);
    setFaqPanelOpen(true);
  };

  const openEditFaq = (item: AdminFaqItem) => {
    setEditingFaqId(item.id);
    setFaqKategori(item.kategori);
    setFaqPertanyaan(item.pertanyaan);
    setFaqJawaban(item.jawaban);
    setFaqUrutan(item.urutan);
    setFaqAktif(item.aktif);
    setFaqError(null);
    setFaqPanelOpen(true);
  };

  const closeFaqPanel = () => {
    setFaqPanelOpen(false);
    setEditingFaqId(null);
    setFaqError(null);
  };

  const handleSaveFaq = async () => {
    if (!faqPertanyaan.trim() || !faqJawaban.trim()) {
      const msg = "Pertanyaan dan jawaban wajib diisi";
      setFaqError(msg);
      showNotification("error", msg);
      return;
    }

    setFaqSaving(true);
    setFaqError(null);
    try {
      const url = editingFaqId ? `/api/admin/faq/${editingFaqId}` : "/api/admin/faq";
      const method = editingFaqId ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          kategori: faqKategori,
          pertanyaan: faqPertanyaan.trim(),
          jawaban: faqJawaban.trim(),
          urutan: Number(faqUrutan) || 1,
          aktif: faqAktif,
        }),
      });

      if (response.ok) {
        await fetchFaqList();
        closeFaqPanel();
        showNotification("success", editingFaqId ? "FAQ berhasil diperbarui" : "FAQ berhasil ditambahkan");
      } else {
        const errData = await response.json().catch(() => ({}));
        const msg = errData.error || "Gagal menyimpan FAQ";
        setFaqError(msg);
        showNotification("error", msg);
      }
    } catch (error) {
      const msg = "Gagal menyimpan FAQ: " + (error as Error).message;
      setFaqError(msg);
      showNotification("error", msg);
    } finally {
      setFaqSaving(false);
    }
  };

  const handleDeleteFaq = async (item: AdminFaqItem) => {
    if (!confirm(`Hapus pertanyaan "${item.pertanyaan}"?`)) return;

    try {
      const response = await fetch(`/api/admin/faq/${item.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (response.ok) {
        await fetchFaqList();
        showNotification("success", "FAQ berhasil dihapus");
      } else {
        const errData = await response.json().catch(() => ({}));
        showNotification("error", errData.error || "Gagal menghapus FAQ");
      }
    } catch (error) {
      console.error("Gagal menghapus FAQ:", error);
      showNotification("error", "Gagal menghapus FAQ");
    }
  };

  const handleMoveFaq = async (item: AdminFaqItem, arah: "naik" | "turun") => {
    try {
      const response = await fetch(`/api/admin/faq/${item.id}/urutan`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ arah }),
      });
      if (response.ok) {
        await fetchFaqList();
      } else {
        const errData = await response.json().catch(() => ({}));
        showNotification("error", errData.error || "Gagal mengubah urutan FAQ");
      }
    } catch (error) {
      console.error("Gagal mengubah urutan FAQ:", error);
      showNotification("error", "Gagal mengubah urutan FAQ");
    }
  };



  const handleLogout = async () => {
    await logout();
    clearSession();
    navigate("/admin/login");
  };

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleEditScene = async (sceneId: string) => {
    // Cek unsaved changes
    if (unsavedChanges) {
      if (!confirm("Anda memiliki perubahan yang belum disimpan. Lanjutkan?")) {
        return;
      }
    }

    setSelectedSceneId(sceneId);
    setEditMode(true);
    setSaveSuccess(false);
    setUnsavedChanges(false);

    // Ambil data scene dari modeScenes untuk fallback
    const scene = modeScenes.find((s) => s.id === sceneId);
    if (!scene) return;

    // Ambil data scene info dari API berdasarkan mode
    const key = `${sceneId}-${currentTourMode}`;
    const sceneInfo = sceneInfoData[key];

    // Fallback: database -> data asli
    setNama(sceneInfo?.nama || scene.name);
    setFungsiUtama(sceneInfo?.fungsi_utama || getLocationFunction(sceneId) || "");

    // Initialize labels from original data
    const initialHotspotLabels: Record<string, string> = {};
    const initialMarkerLabels: Record<string, string> = {};

    if (sceneInfo?.hotspot_labels) {
      Object.assign(initialHotspotLabels, sceneInfo.hotspot_labels);
    } else if ("hotspots" in scene && scene.type === "photo") {
      scene.hotspots.forEach((hotspot, index) => {
        initialHotspotLabels[`hotspot-${index}`] = hotspot.label;
      });
    }

    if (sceneInfo?.marker_labels) {
      Object.assign(initialMarkerLabels, sceneInfo.marker_labels);
    } else if ("markers" in scene) {
      (scene as JalanScene).markers.forEach((marker, index) => {
        initialMarkerLabels[`marker-${index}`] = marker.label;
      });
    }

    setHotspotLabels(initialHotspotLabels);
    setMarkerLabels(initialMarkerLabels);
    // Set uploaded photo preview: if exists in DB use it, otherwise use original thumb
    setUploadedPhotoPreview(sceneInfo?.foto_path || scene.thumb);
  };

  // Track changes for unsaved warning
  useEffect(() => {
    if (editMode) {
      setUnsavedChanges(true);
    }
  }, [nama, fungsiUtama, hotspotLabels, markerLabels, uploadedPhotoPreview, editMode]);

  const handleSaveSceneInfo = async () => {
    if (!selectedSceneId) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/admin/scene-info/${selectedSceneId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          mode: currentTourMode,
          nama: nama || null,
          fungsi_utama: fungsiUtama || null,
          hotspot_labels: Object.keys(hotspotLabels).length > 0 ? hotspotLabels : null,
          marker_labels: Object.keys(markerLabels).length > 0 ? markerLabels : null,
        }),
      });

      if (response.ok) {
        setSaveSuccess(true);
        setUnsavedChanges(false);
        showNotification("success", "Data berhasil disimpan");
        setTimeout(() => setSaveSuccess(false), 2000);

        // Refresh scene info data
        const newSceneInfo = await fetch("/api/scene-info");
        if (newSceneInfo.ok) {
          const data = await newSceneInfo.json();
          const dataMap: Record<string, any> = {};
          data.forEach((item: any) => {
            const key = item.mode ? `${item.scene_id}-${item.mode}` : item.scene_id;
            dataMap[key] = item;
          });
          setSceneInfoData(dataMap);
        }
      } else {
        const errorData = await response.json();
        const errorMessage = errorData.details || errorData.error || "Gagal menyimpan data";
        showNotification("error", errorMessage);
      }
    } catch (error) {
      console.error("Gagal menyimpan scene info:", error);
      showNotification("error", "Gagal menyimpan data: " + (error as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const resetEditState = () => {
    setEditMode(false);
    setSelectedSceneId(null);
    setNama("");
    setFungsiUtama("");
    setHotspotLabels({});
    setMarkerLabels({});
    setSaveSuccess(false);
    setUnsavedChanges(false);
    setUploadedPhotoPreview(null);
    setSelectedFile(null);
    setPhotoPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleCloseEdit = () => {
    if (unsavedChanges) {
      if (!confirm("Anda memiliki perubahan yang belum disimpan. Lanjutkan?")) {
        return;
      }
    }
    resetEditState();
  };

  const handleSaveMulaiTur = async () => {
    try {
      const response = await fetch("/api/admin/pengaturan", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          kunci: "mulai_tur_scene_id",
          nilai: mulaiTurSceneId,
        }),
      });

      if (response.ok) {
        showNotification("success", "Titik awal Mulai Tur berhasil disimpan");
      } else {
        showNotification("error", "Gagal menyimpan titik awal Mulai Tur");
      }
    } catch (error) {
      console.error("Gagal menyimpan pengaturan Mulai Tur:", error);
      showNotification("error", "Gagal menyimpan titik awal Mulai Tur");
    }
  };

  const handleUploadPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedSceneId) return;

    // Validasi tipe file
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      showNotification("error", "Hanya file JPG, PNG, atau WebP yang diperbolehkan");
      return;
    }

    // Validasi ukuran (10 MB)
    if (file.size > 10 * 1024 * 1024) {
      showNotification("error", "Ukuran file maksimal 10 MB");
      return;
    }

    // Set selected file dan preview
    setSelectedFile(file);
    setPhotoPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleSavePhoto = async () => {
    if (!selectedFile || !selectedSceneId) return;

    setUploadingPhoto(true);
    const formData = new FormData();
    formData.append("foto", selectedFile);
    formData.append("mode", currentTourMode);

    try {
      const response = await fetch(`/api/admin/scene-foto/${selectedSceneId}`, {
        method: "PUT",
        credentials: "include",
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setUploadedPhotoPreview(data.url);
        setPhotoPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setSelectedFile(null);
        setUnsavedChanges(false);
        showNotification("success", "Foto berhasil diganti");

        // Refresh scene info data untuk update thumbnail di daftar
        const newSceneInfo = await fetch("/api/scene-info");
        if (newSceneInfo.ok) {
          const data = await newSceneInfo.json();
          const dataMap: Record<string, any> = {};
          data.forEach((item: any) => {
            const key = item.mode ? `${item.scene_id}-${item.mode}` : item.scene_id;
            dataMap[key] = item;
          });
          setSceneInfoData(dataMap);
        }

        // Tutup panel edit otomatis tanpa dialog konfirmasi
        resetEditState();
      } else {
        const errorData = await response.json();
        showNotification("error", errorData.error || "Gagal mengganti foto");
      }
    } catch (error) {
      console.error("Gagal mengganti foto:", error);
      showNotification("error", "Gagal mengganti foto");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRestorePhoto = async () => {
    if (!selectedSceneId) return;

    try {
      const response = await fetch(`/api/admin/scene-info/${selectedSceneId}/restore-foto`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ mode: currentTourMode }),
      });

      if (response.ok) {
        const scene = modeScenes.find((s) => s.id === selectedSceneId);
        // Set preview to original thumb from scene data
        setUploadedPhotoPreview(scene?.thumb || null);
        setPhotoPreviewUrl(null);
        setUnsavedChanges(true);
        showNotification("success", "Foto dikembalikan ke asli");

        // Refresh scene info data
        const newSceneInfo = await fetch("/api/scene-info");
        if (newSceneInfo.ok) {
          const data = await newSceneInfo.json();
          const dataMap: Record<string, any> = {};
          data.forEach((item: any) => {
            const key = item.mode ? `${item.scene_id}-${item.mode}` : item.scene_id;
            dataMap[key] = item;
          });
          setSceneInfoData(dataMap);
        }
      } else {
        showNotification("error", "Gagal mengembalikan foto");
      }
    } catch (error) {
      console.error("Gagal mengembalikan foto:", error);
      showNotification("error", "Gagal mengembalikan foto");
    }
  };

  // Hitung statistik dari data
  const stats = {
    totalScenes: scenes.length,
    totalArrows: scenes.reduce((sum, scene) => sum + scene.hotspots.length, 0),
    pendingArrows: scenes.reduce(
      (sum, scene) =>
        sum +
        scene.hotspots.filter((h): h is PhotoHotspot => "pending" in h && h.pending === true)
          .length,
      0
    ),
    scenesWithoutExit: scenes.filter((scene) => scene.hotspots.length === 0).length,
    scenesWithoutFungsiUtama: scenes.filter((scene) => {
      const key = `${scene.id}-tour`;
      const sceneInfo = sceneInfoData[key];
      return !sceneInfo?.fungsi_utama && !getLocationFunction(scene.id);
    }).length,
  };

  // Status gabung untuk tampilan Lokasi
  const getCombinedStatus = (scene: typeof modeScenes[number]): "lengkap" | "belum-fungsi-utama" | "tanpa-panah" => {
    const key = `${scene.id}-${currentTourMode}`;
    const sceneInfo = sceneInfoData[key];
    const hasFungsiUtama = sceneInfo?.fungsi_utama || getLocationFunction(scene.id);
    const hasArrows = scene.hotspots.length > 0;

    if (hasFungsiUtama && hasArrows) return "lengkap";
    if (!hasFungsiUtama) return "belum-fungsi-utama";
    return "tanpa-panah";
  };

  // Filter scenes berdasarkan status
  const getSceneStatus = (scene: typeof scenes[number]): StatusType => {
    if (scene.hotspots.length === 0) return "tanpa-panah";
    const key = `${scene.id}-tour`;
    const sceneInfo = sceneInfoData[key];
    const hasFungsiUtama = sceneInfo?.fungsi_utama || getLocationFunction(scene.id);
    if (!hasFungsiUtama) return "belum-fungsi-utama";
    return "lengkap";
  };

  // Get unique groups
  const groups = Array.from(new Set(modeScenes.map((s) => s.group))).sort();

  const filteredScenes = modeScenes.filter((scene) => {
    const matchesSearch =
      scene.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scene.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scene.group.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGroup = groupFilter === "semua" || scene.group === groupFilter;

    const status = getSceneStatus(scene);
    const matchesStatus =
      statusFilter === "semua" || status === statusFilter;

    return matchesSearch && matchesGroup && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredScenes.length / itemsPerPage);
  const paginatedScenes = filteredScenes.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset ke halaman 1 saat filter berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, groupFilter, statusFilter, lokasiTab]);

  // Jalankan validasi dan dapatkan peringatan
  const getValidationWarnings = (): string[] => {
    const warnings: string[] = [];
    const sceneIds = new Set(scenes.map((s) => s.id));

    scenes.forEach((scene) => {
      scene.hotspots.forEach((hotspot) => {
        if (!sceneIds.has(hotspot.to)) {
          warnings.push(
            `Scene "${scene.name}" punya hotspot ke scene id yang tidak ada: "${hotspot.to}"`
          );
        }
      });
    });

    const connections = new Map<string, Set<string>>();
    scenes.forEach((scene) => {
      connections.set(scene.id, new Set(scene.hotspots.map((h) => h.to)));
    });

    scenes.forEach((scene) => {
      scene.hotspots.forEach((hotspot) => {
        const targetConnections = connections.get(hotspot.to);
        if (!targetConnections?.has(scene.id)) {
          warnings.push(
            `Koneksi tidak dua arah: "${scene.name}" → "${hotspot.to}" ada tapi balikannya tidak`
          );
        }
      });
    });

    const firstScene = scenes[0];
    const visited = new Set<string>();
    const queue = [firstScene.id];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current)) continue;
      visited.add(current);

      const currentScene = scenes.find((s) => s.id === current);
      currentScene?.hotspots.forEach((h) => {
        if (!visited.has(h.to)) queue.push(h.to);
      });
    }

    scenes.forEach((scene) => {
      if (!visited.has(scene.id)) {
        warnings.push(
          `Scene "${scene.name}" tidak bisa dicapai dari scene pertama "${firstScene.name}"`
        );
      }
    });

    return warnings;
  };

  const validationWarnings = getValidationWarnings();

  const renderContent = () => {
    switch (activeTab) {
      case "ringkasan":
        return (
          <div className="space-y-6">
            {/* Kartu Ringkasan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <div className="text-gray-600 text-sm mb-2">Total Scene</div>
                <div className="text-3xl font-bold text-[#0b1f3f]">{stats.totalScenes}</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <div className="text-gray-600 text-sm mb-2">Total Panah Rute</div>
                <div className="text-3xl font-bold text-[#0b1f3f]">{stats.totalArrows}</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <div className="text-gray-600 text-sm mb-2">Panah Segera Hadir</div>
                <div className="text-3xl font-bold text-[#0b1f3f]">{stats.pendingArrows}</div>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <div className="text-gray-600 text-sm mb-2">Scene Tanpa Panah Keluar</div>
                <div className="text-3xl font-bold text-[#0b1f3f]">
                  {stats.scenesWithoutExit}
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <div className="text-gray-600 text-sm mb-2">Scene Tanpa Fungsi Utama</div>
                <div className="text-3xl font-bold text-[#0b1f3f]">
                  {stats.scenesWithoutFungsiUtama}
                </div>
              </div>
            </div>

            {/* Hasil Validasi */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4 text-[#0b1f3f]">Hasil Pemeriksaan Scene</h2>
              {validationWarnings.length === 0 ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Check size={20} />
                  <span>Tidak ada masalah</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {validationWarnings.map((warning, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2 text-yellow-600 bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2"
                    >
                      <AlertCircle size={16} className="shrink-0 mt-0.5" />
                      <span className="text-sm">{warning}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pembersihan Foto Upload Lama */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0b1f3f]">Penyimpanan Foto Upload</h2>
                  <p className="text-sm text-gray-600">
                    Daftar file upload atau cadangan lama yang tidak lagi dipakai oleh scene mana pun.
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    onClick={fetchUnusedFiles}
                    disabled={unusedLoading || cleaningUnused}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition text-xs font-medium disabled:opacity-50"
                  >
                    <RotateCcw size={14} className={unusedLoading ? "animate-spin" : ""} />
                    <span>Periksa Ulang</span>
                  </button>
                  {unusedFiles.length > 0 && (
                    <button
                      onClick={handleCleanupUnused}
                      disabled={cleaningUnused}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition text-xs font-medium disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      <span>
                        {cleaningUnused
                          ? "Membersihkan..."
                          : `Bersihkan (${unusedFiles.length} file)`}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {unusedLoading ? (
                <div className="text-sm text-gray-600">Memeriksa file...</div>
              ) : unusedFiles.length === 0 ? (
                <div className="flex items-center gap-2 text-green-600 text-sm">
                  <Check size={18} />
                  <span>Tidak ada file foto lama yang menumpuk.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-gray-600">
                    Total dapat dihemat: {(unusedTotalSize / (1024 * 1024)).toFixed(2)} MB
                  </div>
                  <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
                    {unusedFiles.map((file) => (
                      <div
                        key={file.url}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="font-mono text-gray-700 truncate">{file.url}</span>
                        <span className="text-gray-500 shrink-0">
                          {(file.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case "lokasi":
        return (
          <div className="space-y-6">
            {/* Tab Toggle */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setLokasiTab("mulai-tur");
                    setSelectedSceneId(null);
                    setEditMode(false);
                    setCurrentPage(1);
                  }}
                  className={cn(
                    "flex-1 px-4 py-2 rounded-lg font-medium transition",
                    lokasiTab === "mulai-tur"
                      ? "bg-[#FFC107] text-[#0b1f3f]"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  )}
                >
                  Mulai Tur (/jalan)
                </button>
                <button
                  onClick={() => {
                    setLokasiTab("jelajah-scene");
                    setSelectedSceneId(null);
                    setEditMode(false);
                    setCurrentPage(1);
                  }}
                  className={cn(
                    "flex-1 px-4 py-2 rounded-lg font-medium transition",
                    lokasiTab === "jelajah-scene"
                      ? "bg-[#FFC107] text-[#0b1f3f]"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  )}
                >
                  Jelajah Scene FT (/tour)
                </button>
              </div>
            </div>

            {/* Pengaturan Mulai Tur (hanya untuk tab mulai-tur) */}
            {lokasiTab === "mulai-tur" && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-2 text-gray-700">Scene Awal Mulai Tur</label>
                    <CustomDropdown
                      value={mulaiTurSceneId}
                      onChange={setMulaiTurSceneId}
                      options={jalanScenes.map((scene) => ({
                        value: scene.id,
                        label: `${scene.name} (${scene.id})`,
                        thumbnail: scene.thumb,
                      }))}
                      placeholder="Pilih scene awal"
                      searchable={true}
                    />
                  </div>
                  <button
                    onClick={handleSaveMulaiTur}
                    className="self-end flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium"
                  >
                    <Save size={16} />
                    <span>Simpan</span>
                  </button>
                </div>
              </div>
            )}

            {/* Daftar Scene */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
              {/* Header dengan judul, pencarian, dan filter */}
              <div className="p-4 border-b border-gray-200">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-[#0b1f3f]">
                      {lokasiTab === "mulai-tur" ? "Daftar Scene Jalan" : "Daftar Scene Tour"}
                      <span className="ml-2 text-sm font-normal text-gray-600">({filteredScenes.length} data)</span>
                    </h2>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        size={18}
                      />
                      <input
                        type="search"
                        placeholder="Cari scene..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-lg pl-10 pr-4 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FFC107]"
                      />
                    </div>
                    <CustomDropdown
                      value={groupFilter}
                      onChange={setGroupFilter}
                      options={[
                        { value: "semua", label: "Semua Grup" },
                        ...groups.map((group) => ({ value: group, label: group })),
                      ]}
                      placeholder="Semua Grup"
                      searchable={false}
                    />
                    <CustomDropdown
                      value={statusFilter}
                      onChange={(v) => setStatusFilter(v as StatusType | "semua")}
                      options={[
                        { value: "semua", label: "Semua Status" },
                        { value: "lengkap", label: "Lengkap" },
                        { value: "belum-fungsi-utama", label: "Belum ada fungsi utama" },
                        { value: "tanpa-panah", label: "Tanpa panah" },
                      ]}
                      placeholder="Semua Status"
                      searchable={false}
                    />
                  </div>
                </div>
              </div>

              {/* Tabel Desktop / Kartu Mobile */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-gray-600 font-medium w-48">Lokasi</th>
                      <th className="text-left py-3 px-4 text-gray-600 font-medium w-24">Grup</th>
                      <th className="text-center py-3 px-4 text-gray-600 font-medium w-16">Panah</th>
                      <th className="text-center py-3 px-4 text-gray-600 font-medium w-32">Status</th>
                      <th className="text-center py-3 px-4 text-gray-600 font-medium w-24">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedScenes.map((scene) => {
                      const key = `${scene.id}-${currentTourMode}`;
                      const sceneInfo = sceneInfoData[key];
                      const combinedStatus = getCombinedStatus(scene);
                      const statusClass =
                        combinedStatus === "lengkap"
                          ? "bg-green-100 text-green-700"
                          : combinedStatus === "belum-fungsi-utama"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-red-100 text-red-700";

                      const sceneImage = sceneInfo?.foto_path || scene.thumb;
                      const sceneUrl = lokasiTab === "mulai-tur" ? `/jalan?scene=${scene.id}` : `/tour?scene=${scene.id}`;

                      return (
                        <tr key={scene.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={sceneImage}
                                alt={scene.name}
                                className="w-12 h-8 object-cover rounded"
                              />
                              <div className="min-w-0">
                                <div className="font-medium text-gray-900 truncate">
                                  {sceneInfo?.nama || scene.name}
                                </div>
                                <div className="text-xs text-gray-500 truncate">
                                  {scene.id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
                              {scene.group}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center text-gray-700">
                            {scene.hotspots.length}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={cn(
                                "inline-block px-2 py-1 rounded-full text-xs font-medium",
                                statusClass
                              )}
                            >
                              {combinedStatus === "lengkap"
                                ? "Lengkap"
                                : combinedStatus === "belum-fungsi-utama"
                                  ? "Belum ada fungsi utama"
                                  : "Tanpa panah"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleEditScene(scene.id)}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-xs font-medium"
                                title="Edit scene"
                              >
                                Edit
                              </button>
                              <Link
                                to={sceneUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#0b1f3f] hover:text-[#FFC107] p-1.5"
                                title={`Buka ${lokasiTab === "mulai-tur" ? "Jalan" : "Tour"}`}
                              >
                                <ExternalLink size={16} />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Kartu Mobile */}
              <div className="md:hidden space-y-3">
                {paginatedScenes.map((scene) => {
                  const key = `${scene.id}-${currentTourMode}`;
                  const sceneInfo = sceneInfoData[key];
                  const combinedStatus = getCombinedStatus(scene);
                  const statusClass =
                    combinedStatus === "lengkap"
                      ? "bg-green-100 text-green-700"
                      : combinedStatus === "belum-fungsi-utama"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-red-100 text-red-700";

                  const sceneImage = sceneInfo?.foto_path || scene.thumb;
                  const sceneUrl = lokasiTab === "mulai-tur" ? `/jalan?scene=${scene.id}` : `/tour?scene=${scene.id}`;

                  return (
                    <div key={scene.id} className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <img
                          src={sceneImage}
                          alt={scene.name}
                          className="w-16 h-12 object-cover rounded"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 truncate">
                            {sceneInfo?.nama || scene.name}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {scene.id}
                          </div>
                          <span className="inline-block mt-1 px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs">
                            {scene.group}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>{scene.hotspots.length} panah</span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-xs font-medium",
                              statusClass
                            )}
                          >
                            {combinedStatus === "lengkap"
                              ? "Lengkap"
                              : combinedStatus === "belum-fungsi-utama"
                                ? "Belum ada fungsi utama"
                                : "Tanpa panah"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditScene(scene.id)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-xs font-medium"
                          >
                            Edit
                          </button>
                          <Link
                            to={sceneUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0b1f3f] hover:text-[#FFC107] p-1.5"
                          >
                            <ExternalLink size={16} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-gray-200 flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    Halaman {currentPage} dari {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                      Sebelumnya
                    </button>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                      Selanjutnya
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Pembersihan Foto Upload Lama */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0b1f3f]">Penyimpanan Foto Upload</h2>
                  <p className="text-sm text-gray-600">
                    Daftar file upload atau cadangan lama yang tidak lagi dipakai oleh scene mana pun.
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    onClick={fetchUnusedFiles}
                    disabled={unusedLoading || cleaningUnused}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition text-xs font-medium disabled:opacity-50"
                  >
                    <RotateCcw size={14} className={unusedLoading ? "animate-spin" : ""} />
                    <span>Periksa Ulang</span>
                  </button>
                  {unusedFiles.length > 0 && (
                    <button
                      onClick={handleCleanupUnused}
                      disabled={cleaningUnused}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition text-xs font-medium disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      <span>
                        {cleaningUnused
                          ? "Membersihkan..."
                          : `Bersihkan (${unusedFiles.length} file)`}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {unusedLoading ? (
                <div className="text-sm text-gray-600">Memeriksa file...</div>
              ) : unusedFiles.length === 0 ? (
                <div className="flex items-center gap-2 text-green-600 text-sm">
                  <Check size={18} />
                  <span>Tidak ada file foto lama yang menumpuk.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-gray-600">
                    Total dapat dihemat: {(unusedTotalSize / (1024 * 1024)).toFixed(2)} MB
                  </div>
                  <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
                    {unusedFiles.map((file) => (
                      <div
                        key={file.url}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="font-mono text-gray-700 truncate">{file.url}</span>
                        <span className="text-gray-500 shrink-0">
                          {(file.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case "faq":
        return (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#0b1f3f]">Kelola FAQ Halaman Utama</h2>
                <p className="text-sm text-gray-600">Tambah, edit, urutkan, atau nonaktifkan pertanyaan per kategori.</p>
              </div>
              <button
                onClick={() => openAddFaq("umum")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium self-start sm:self-auto"
              >
                <Plus size={16} />
                <span>Tambah FAQ</span>
              </button>
            </div>

            {faqLoading ? (
              <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-600 shadow-sm">
                Memuat data FAQ...
              </div>
            ) : (
              (["umum", "caraPakai", "fitur"] as FaqCategory[]).map((catKey) => {
                const items = faqList.filter((item) => item.kategori === catKey);
                return (
                  <div key={catKey} className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                      <h3 className="font-bold text-[#0b1f3f]">
                        {faqCategories[catKey]}
                        <span className="ml-2 text-xs font-normal text-gray-500">({items.length} item)</span>
                      </h3>
                      <button
                        onClick={() => openAddFaq(catKey)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 transition text-xs font-medium"
                      >
                        <Plus size={14} />
                        <span>Tambah</span>
                      </button>
                    </div>

                    {items.length === 0 ? (
                      <div className="p-6 text-sm text-gray-500 text-center">
                        Belum ada pertanyaan di kategori ini.
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {items.map((item, idx) => (
                          <div key={item.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-gray-50">
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-gray-500">#{item.urutan}</span>
                                <span className="font-medium text-gray-900">{item.pertanyaan}</span>
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full text-xs font-medium",
                                    item.aktif
                                      ? "bg-green-100 text-green-700"
                                      : "bg-gray-200 text-gray-600"
                                  )}
                                >
                                  {item.aktif ? "Aktif" : "Nonaktif"}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 line-clamp-2">{item.jawaban}</p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => handleMoveFaq(item, "naik")}
                                disabled={idx === 0}
                                title="Naikkan urutan"
                                className="p-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                              >
                                <ArrowUp size={15} />
                              </button>
                              <button
                                onClick={() => handleMoveFaq(item, "turun")}
                                disabled={idx === items.length - 1}
                                title="Turunkan urutan"
                                className="p-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                              >
                                <ArrowDown size={15} />
                              </button>
                              <button
                                onClick={() => openEditFaq(item)}
                                title="Edit FAQ"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-xs font-medium"
                              >
                                <Pencil size={14} />
                                <span>Edit</span>
                              </button>
                              <button
                                onClick={() => handleDeleteFaq(item)}
                                title="Hapus FAQ"
                                className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        );

      case "statistik":
        return (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="text-xl font-bold text-[#0b1f3f]">Statistik Kunjungan</h2>
                <button
                  onClick={fetchStats}
                  disabled={statsLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition text-xs font-medium disabled:opacity-50"
                >
                  <RotateCcw size={14} className={statsLoading ? "animate-spin" : ""} />
                  <span>Muat Ulang</span>
                </button>
              </div>
              {statsError ? (
                <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{statsError}</span>
                </div>
              ) : statsLoading && !statsData ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#FFC107]"></div>
                  <p className="mt-2 text-gray-600">Memuat data...</p>
                </div>
              ) : !statsData ? (
                <div className="text-center py-8 text-gray-600">Belum ada data statistik</div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-3 text-gray-800">Kunjungan per Scene</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-2 text-gray-600">Scene</th>
                            <th className="text-left py-2 text-gray-600">Mode</th>
                            <th className="text-right py-2 text-gray-600">Jumlah</th>
                          </tr>
                        </thead>
                        <tbody>
                          {statsData.sceneStats.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="py-4 text-center text-gray-600">
                                Belum ada data kunjungan
                              </td>
                            </tr>
                          ) : (
                            statsData.sceneStats.map((stat: any, index: number) => (
                              <tr key={index} className="border-b border-gray-100">
                                <td className="py-2 text-gray-900">{stat.scene_id}</td>
                                <td className="py-2 text-gray-700">{stat.mode}</td>
                                <td className="py-2 text-right text-gray-900">{stat.jumlah}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-3 text-gray-800">Kunjungan 7 Hari Terakhir</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-2 text-gray-600">Tanggal</th>
                            <th className="text-left py-2 text-gray-600">Mode</th>
                            <th className="text-right py-2 text-gray-600">Jumlah</th>
                          </tr>
                        </thead>
                        <tbody>
                          {statsData.dailyStats.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="py-4 text-center text-gray-600">
                                Belum ada data kunjungan
                              </td>
                            </tr>
                          ) : (
                            statsData.dailyStats.map((stat: any, index: number) => {
                              const formattedDate = stat.tanggal
                                ? new Date(stat.tanggal).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })
                                : "-";
                              return (
                                <tr key={index} className="border-b border-gray-100">
                                  <td className="py-2 text-gray-900">{formattedDate}</td>
                                  <td className="py-2 text-gray-700">{stat.mode}</td>
                                  <td className="py-2 text-right text-gray-900">{stat.jumlah}</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Pembersihan Foto Upload Lama */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0b1f3f]">Penyimpanan Foto Upload</h2>
                  <p className="text-sm text-gray-600">
                    Daftar file upload atau cadangan lama yang tidak lagi dipakai oleh scene mana pun.
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    onClick={fetchUnusedFiles}
                    disabled={unusedLoading || cleaningUnused}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition text-xs font-medium disabled:opacity-50"
                  >
                    <RotateCcw size={14} className={unusedLoading ? "animate-spin" : ""} />
                    <span>Periksa Ulang</span>
                  </button>
                  {unusedFiles.length > 0 && (
                    <button
                      onClick={handleCleanupUnused}
                      disabled={cleaningUnused}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition text-xs font-medium disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      <span>
                        {cleaningUnused
                          ? "Membersihkan..."
                          : `Bersihkan (${unusedFiles.length} file)`}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {unusedLoading ? (
                <div className="text-sm text-gray-600">Memeriksa file...</div>
              ) : unusedFiles.length === 0 ? (
                <div className="flex items-center gap-2 text-green-600 text-sm">
                  <Check size={18} />
                  <span>Tidak ada file foto lama yang menumpuk.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-gray-600">
                    Total dapat dihemat: {(unusedTotalSize / (1024 * 1024)).toFixed(2)} MB
                  </div>
                  <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
                    {unusedFiles.map((file) => (
                      <div
                        key={file.url}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="font-mono text-gray-700 truncate">{file.url}</span>
                        <span className="text-gray-500 shrink-0">
                          {(file.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <>
      <title>Dashboard Admin - Virtual Tour FT UNNES</title>
      <meta name="robots" content="noindex, nofollow" />
      <div className="min-h-screen bg-gray-100 flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-64 bg-[#0b1f3f] text-white transition-transform duration-300 ease-in-out",
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="px-4 py-4 border-b border-white/10">
            <div className="flex items-center justify-between mb-3">
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden text-white/60 hover:text-white"
              >
                <CloseIcon size={20} />
              </button>
            </div>
            <img
              src="/images/Logo_UNNES_Horizontal_putih_transparan.png"
              alt="Logo UNNES"
              className="w-full h-auto object-contain max-w-[180px] mx-auto"
            />
            <div className="text-center mt-3">
              <span className="font-bold text-sm">Admin</span>
            </div>
          </div>

          <nav className="p-4 space-y-2">
            <button
              onClick={() => setActiveTab("ringkasan")}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition",
                activeTab === "ringkasan"
                  ? "bg-[#FFC107] text-[#0b1f3f] font-medium"
                  : "text-white/80 hover:bg-white/10"
              )}
            >
              <LayoutDashboard size={18} />
              <span>Ringkasan</span>
            </button>
            <button
              onClick={() => setActiveTab("lokasi")}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition",
                activeTab === "lokasi"
                  ? "bg-[#FFC107] text-[#0b1f3f] font-medium"
                  : "text-white/80 hover:bg-white/10"
              )}
            >
              <MapPin size={18} />
              <span>Lokasi</span>
            </button>
            <button
              onClick={() => setActiveTab("faq")}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition",
                activeTab === "faq"
                  ? "bg-[#FFC107] text-[#0b1f3f] font-medium"
                  : "text-white/80 hover:bg-white/10"
              )}
            >
              <HelpCircle size={18} />
              <span>FAQ</span>
            </button>
            <button
              onClick={() => setActiveTab("statistik")}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition",
                activeTab === "statistik"
                  ? "bg-[#FFC107] text-[#0b1f3f] font-medium"
                  : "text-white/80 hover:bg-white/10"
              )}
            >
              <BarChart3 size={18} />
              <span>Statistik</span>
            </button>
          </nav>

          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition text-sm text-white/80"
            >
              <ExternalLink size={16} />
              <span>Lihat situs</span>
            </Link>
            <button
              onClick={handleLogout}
              className="w-full mt-2 flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium"
            >
              <LogOut size={16} />
              <span>Keluar</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main
          className={cn(
            "flex-1 transition-all duration-300 ease-in-out",
            sidebarOpen ? "ml-64" : "ml-0"
          )}
        >
          {/* Header */}
          <header className="sticky top-0 z-40 bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden text-gray-600 hover:text-gray-900"
              >
                <Menu size={24} />
              </button>
              <h1 className="text-xl font-bold text-[#0b1f3f]">Dashboard Admin</h1>
              <div className="w-8" />
            </div>
          </header>

          <div className="p-6">{renderContent()}</div>
        </main>

        {/* Notification */}
        {notification && (
          <div
            className={cn(
              "fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg",
              notification.type === "success"
                ? "bg-green-500 text-white"
                : "bg-red-500 text-white"
            )}
          >
            {notification.message}
          </div>
        )}

        {/* Slide-in Panel FAQ */}
        {faqPanelOpen && (
          <>
            <div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              onClick={closeFaqPanel}
            />
            <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-white shadow-2xl overflow-y-auto flex flex-col">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <h3 className="text-xl font-bold text-[#0b1f3f]">
                  {editingFaqId ? "Edit FAQ" : "Tambah FAQ"}
                </h3>
                <button
                  onClick={closeFaqPanel}
                  className="text-gray-400 hover:text-gray-600 transition"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-6 space-y-5 flex-1">
                {faqError && (
                  <div className="flex items-start gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{faqError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Kategori</label>
                  <CustomDropdown
                    value={faqKategori}
                    onChange={(v) => setFaqKategori(v as FaqCategory)}
                    options={[
                      { value: "umum", label: faqCategories.umum },
                      { value: "caraPakai", label: faqCategories.caraPakai },
                      { value: "fitur", label: faqCategories.fitur },
                    ]}
                    placeholder="Pilih kategori"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Pertanyaan</label>
                  <input
                    type="text"
                    value={faqPertanyaan}
                    onChange={(e) => setFaqPertanyaan(e.target.value)}
                    placeholder="Tulis pertanyaan..."
                    maxLength={500}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FFC107]"
                  />
                  <p className="text-xs text-gray-500 mt-1">{faqPertanyaan.length}/500</p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Jawaban</label>
                  <textarea
                    rows={5}
                    value={faqJawaban}
                    onChange={(e) => setFaqJawaban(e.target.value)}
                    placeholder="Tulis jawaban (teks biasa)..."
                    maxLength={5000}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FFC107]"
                  />
                  <p className="text-xs text-gray-500 mt-1">{faqJawaban.length}/5000</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Urutan</label>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      value={faqUrutan}
                      onChange={(e) => setFaqUrutan(Number(e.target.value) || 1)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-[#FFC107]"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={faqAktif}
                        onChange={(e) => setFaqAktif(e.target.checked)}
                        className="size-4 rounded border-gray-300 text-[#FFC107] focus:ring-[#FFC107]"
                      />
                      <span className="text-sm font-medium text-gray-700">Tampilkan (Aktif)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-end gap-3">
                <button
                  onClick={closeFaqPanel}
                  className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition text-sm"
                >
                  Batal
                </button>
                <button
                  onClick={handleSaveFaq}
                  disabled={faqSaving}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{faqSaving ? "Menyimpan..." : "Simpan"}</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* Slide-in Edit Panel */}
        {editMode && selectedSceneId && (
          <>
            <div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              onClick={handleCloseEdit}
            />
            <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-white shadow-2xl overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <h3 className="text-xl font-bold text-[#0b1f3f]">Edit Lokasi</h3>
                <button
                  onClick={handleCloseEdit}
                  className="text-gray-400 hover:text-gray-600 transition"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Scene ID */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Scene ID</label>
                  <input
                    type="text"
                    value={selectedSceneId}
                    disabled
                    className="w-full bg-gray-100 border border-gray-300 rounded-lg px-4 py-2 text-gray-600"
                  />
                </div>

                {/* Foto Preview & Upload */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Foto</label>
                  <div className="space-y-3">
                    {(() => {
                      const hasUploadedPhoto = sceneInfoData[`${selectedSceneId}-${currentTourMode}`]?.foto_path;

                      return (
                        <>
                          <div className="relative">
                            <img
                              src={photoPreviewUrl || uploadedPhotoPreview || ""}
                              alt="Preview"
                              className="w-full h-48 object-cover rounded-lg"
                            />
                            {hasUploadedPhoto && !photoPreviewUrl && (
                              <button
                                onClick={handleRestorePhoto}
                                className="absolute top-2 right-2 bg-white/90 hover:bg-white text-gray-700 p-2 rounded-lg shadow-md transition"
                                title="Kembalikan ke foto asli"
                              >
                                <RotateCcw size={16} />
                              </button>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 cursor-pointer transition text-sm">
                              <Upload size={16} />
                              <span>Ganti Foto</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/jpg,image/png,image/webp"
                                onChange={handleUploadPhoto}
                                disabled={uploadingPhoto}
                                className="hidden"
                              />
                            </label>
                            {photoPreviewUrl && (
                              <button
                                onClick={handleSavePhoto}
                                disabled={uploadingPhoto}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium disabled:opacity-50"
                              >
                                <Save size={16} />
                                <span>Simpan Foto</span>
                              </button>
                            )}
                            {hasUploadedPhoto && !photoPreviewUrl && (
                              <button
                                onClick={handleRestorePhoto}
                                disabled={uploadingPhoto}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition text-sm"
                              >
                                <RotateCcw size={16} />
                                <span>Kembalikan</span>
                              </button>
                            )}
                          </div>
                          {uploadingPhoto && (
                            <div className="text-sm text-gray-600">Memproses foto...</div>
                          )}
                          <p className="text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 rounded px-2 py-1">
                            Perhatian: Pastikan plat nomor dan wajah sudah diburamkan sebelum mengunggah.
                          </p>
                          <p className="text-xs text-gray-500">JPG/PNG/WebP, maksimal 10 MB. Foto akan di-resize maksimal 2560px dan metadata akan dihapus.</p>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Nama */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Nama Gedung</label>
                  <input
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Nama gedung (opsional)"
                    maxLength={255}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FFC107]"
                  />
                  <p className="text-xs text-gray-500 mt-1">{nama.length}/255</p>
                </div>

                {/* Fungsi Utama */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Fungsi Utama</label>
                  <input
                    type="text"
                    value={fungsiUtama}
                    onChange={(e) => setFungsiUtama(e.target.value)}
                    placeholder="Fungsi utama gedung..."
                    maxLength={255}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FFC107]"
                  />
                  <p className="text-xs text-gray-500 mt-1">{fungsiUtama.length}/255</p>
                </div>

                {/* Label Panah (Hotspots) */}
                {lokasiTab === "jelajah-scene" && (
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Label Panah</label>
                    <div className="space-y-2">
                      {(() => {
                        const scene = modeScenes.find((s) => s.id === selectedSceneId);
                        if (!scene || !("hotspots" in scene)) return null;
                        return scene.hotspots.map((hotspot, index) => (
                          <div key={index}>
                            <label className="block text-xs text-gray-500 mb-1">
                              Panah ke: {hotspot.to}
                            </label>
                            <input
                              type="text"
                              value={hotspotLabels[`hotspot-${index}`] || hotspot.label}
                              onChange={(e) =>
                                setHotspotLabels((prev) => ({
                                  ...prev,
                                  [`hotspot-${index}`]: e.target.value,
                                }))
                              }
                              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:border-[#FFC107]"
                            />
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                )}

                {/* Label Penanda (Markers) */}
                {lokasiTab === "mulai-tur" && (
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Label Penanda</label>
                    <div className="space-y-2">
                      {(() => {
                        const scene = modeScenes.find((s) => s.id === selectedSceneId);
                        if (!scene || !("markers" in scene)) return null;
                        return (scene as JalanScene).markers.map((marker, index) => (
                          <div key={index}>
                            <label className="block text-xs text-gray-500 mb-1">
                              Penanda: {marker.label}
                            </label>
                            <input
                              type="text"
                              value={markerLabels[`marker-${index}`] || marker.label}
                              onChange={(e) =>
                                setMarkerLabels((prev) => ({
                                  ...prev,
                                  [`marker-${index}`]: e.target.value,
                                }))
                              }
                              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:border-[#FFC107]"
                            />
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Footer */}
              <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-end gap-3">
                <button
                  onClick={handleCloseEdit}
                  className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition text-sm"
                >
                  Batal
                </button>
                <button
                  onClick={handleSaveSceneInfo}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <span>Menyimpan...</span>
                    </>
                  ) : saveSuccess ? (
                    <>
                      <Check size={16} />
                      <span>Tersimpan!</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>Simpan</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
