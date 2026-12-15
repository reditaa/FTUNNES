import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, ExternalLink, Search, AlertCircle, Save, X, Menu, X as CloseIcon, LayoutDashboard, MapPin, BarChart3, Check } from "lucide-react";
import { scenes } from "@/data/scenes";
import { getSession, clearSession, logout } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type { PhotoHotspot } from "@/data/scenes";
import { jalanScenes } from "@/data/jalan";

type StatusType = "lengkap" | "pending" | "tanpa-panah";
type MenuTab = "ringkasan" | "lokasi" | "statistik";

export function Admin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<MenuTab>("ringkasan");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusType | "semua">("semua");
  const [editMode, setEditMode] = useState(false);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [fungsiUtama, setFungsiUtama] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [statsData, setStatsData] = useState<{ sceneStats: any[]; dailyStats: any[] } | null>(null);
  const [sceneInfoData, setSceneInfoData] = useState<Record<string, any>>({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mulaiTurSceneId, setMulaiTurSceneId] = useState("gapuraftdepan");
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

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
            dataMap[item.scene_id] = item;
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
    setSelectedSceneId(sceneId);
    setEditMode(true);
    setSaveSuccess(false);

    // Ambil data scene info dari API
    const sceneInfo = sceneInfoData[sceneId];
    if (sceneInfo) {
      setNama(sceneInfo.nama || "");
      setDeskripsi(sceneInfo.deskripsi || "");
      setFungsiUtama(sceneInfo.fungsi_utama || "");
    } else {
      setNama("");
      setDeskripsi("");
      setFungsiUtama("");
    }
  };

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
          nama: nama || null,
          deskripsi: deskripsi || null,
          fungsi_utama: fungsiUtama || null,
        }),
      });

      if (response.ok) {
        setSaveSuccess(true);
        showNotification("success", "Data berhasil disimpan");
        setTimeout(() => setSaveSuccess(false), 2000);

        // Refresh scene info data
        const newSceneInfo = await fetch("/api/scene-info");
        if (newSceneInfo.ok) {
          const data = await newSceneInfo.json();
          const dataMap: Record<string, any> = {};
          data.forEach((item: any) => {
            dataMap[item.scene_id] = item;
          });
          setSceneInfoData(dataMap);
        }
      } else {
        showNotification("error", "Gagal menyimpan data");
      }
    } catch (error) {
      console.error("Gagal menyimpan scene info:", error);
      showNotification("error", "Gagal menyimpan data");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCloseEdit = () => {
    setEditMode(false);
    setSelectedSceneId(null);
    setNama("");
    setDeskripsi("");
    setFungsiUtama("");
    setSaveSuccess(false);
  };

  const handleShowStats = async () => {
    try {
      const response = await fetch("/api/admin/statistik", {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        setStatsData(data);
      }
    } catch (error) {
      console.error("Gagal mengambil statistik:", error);
    }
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
    scenesWithoutDescription: scenes.filter((scene) => !scene.description).length,
  };

  // Filter scenes berdasarkan status
  const getSceneStatus = (scene: typeof scenes[number]): StatusType => {
    if (scene.hotspots.length === 0) return "tanpa-panah";
    if (scene.hotspots.some((h): h is PhotoHotspot => "pending" in h && h.pending === true))
      return "pending";
    return "lengkap";
  };

  const filteredScenes = scenes.filter((scene) => {
    const matchesSearch =
      scene.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scene.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scene.group.toLowerCase().includes(searchQuery.toLowerCase());

    const status = getSceneStatus(scene);
    const matchesStatus =
      statusFilter === "semua" || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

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
                <div className="text-gray-600 text-sm mb-2">Scene Tanpa Deskripsi</div>
                <div className="text-3xl font-bold text-[#0b1f3f]">
                  {stats.scenesWithoutDescription}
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

            {/* Pengaturan Mulai Tur */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4 text-[#0b1f3f]">Pengaturan Mulai Tur</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Scene Awal Mulai Tur</label>
                  <select
                    value={mulaiTurSceneId}
                    onChange={(e) => setMulaiTurSceneId(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-[#FFC107]"
                  >
                    {jalanScenes.map((scene) => (
                      <option key={scene.id} value={scene.id}>
                        {scene.name} ({scene.id})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleSaveMulaiTur}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium"
                >
                  <Save size={16} />
                  <span>Simpan Pengaturan</span>
                </button>
              </div>
            </div>
          </div>
        );

      case "lokasi":
        return (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
                <h2 className="text-xl font-bold text-[#0b1f3f]">Daftar Scene</h2>
                <button
                  onClick={handleShowStats}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium"
                >
                  <BarChart3 size={16} />
                  <span>Statistik Kunjungan</span>
                </button>
              </div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
                <div className="relative flex-1 max-w-md">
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
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as StatusType | "semua")
                  }
                  className="bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-[#FFC107]"
                >
                  <option value="semua">Semua Status</option>
                  <option value="lengkap">Lengkap</option>
                  <option value="pending">Ada Panah Pending</option>
                  <option value="tanpa-panah">Tanpa Panah</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-gray-600 font-medium">
                        Nama
                      </th>
                      <th className="text-left py-3 px-4 text-gray-600 font-medium">
                        ID
                      </th>
                      <th className="text-left py-3 px-4 text-gray-600 font-medium">
                        Grup
                      </th>
                      <th className="text-center py-3 px-4 text-gray-600 font-medium">
                        Panah
                      </th>
                      <th className="text-center py-3 px-4 text-gray-600 font-medium">
                        Status
                      </th>
                      <th className="text-center py-3 px-4 text-gray-600 font-medium">
                        Deskripsi
                      </th>
                      <th className="text-center py-3 px-4 text-gray-600 font-medium">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredScenes.map((scene) => {
                      const status = getSceneStatus(scene);
                      const statusClass =
                        status === "lengkap"
                          ? "bg-green-100 text-green-700"
                          : status === "pending"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-red-100 text-red-700";

                      const sceneInfo = sceneInfoData[scene.id];
                      const hasDeskripsi = sceneInfo?.deskripsi || scene.description;

                      return (
                        <tr key={scene.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 font-medium text-gray-900">
                            {sceneInfo?.nama || scene.name}
                          </td>
                          <td className="py-3 px-4 font-mono text-gray-600">
                            {scene.id}
                          </td>
                          <td className="py-3 px-4 text-gray-700">{scene.group}</td>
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
                              {status === "lengkap"
                                ? "Lengkap"
                                : status === "pending"
                                  ? "Ada Pending"
                                  : "Tanpa Panah"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {hasDeskripsi ? (
                              <span className="text-green-600 text-xs">Ada</span>
                            ) : (
                              <span className="text-red-600 text-xs">Belum ada</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleEditScene(scene.id)}
                                className="text-[#0b1f3f] hover:text-[#FFC107] text-xs font-medium"
                              >
                                Edit
                              </button>
                              <Link
                                to={`/jalan?scene=${scene.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#0b1f3f] hover:text-[#FFC107] text-xs"
                              >
                                Buka Jalan
                              </Link>
                              <Link
                                to={`/tour?scene=${scene.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#0b1f3f] hover:text-[#FFC107] text-xs"
                              >
                                Buka Tour
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case "statistik":
        return (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4 text-[#0b1f3f]">Statistik Kunjungan</h2>
              {!statsData ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#FFC107]"></div>
                  <p className="mt-2 text-gray-600">Memuat data...</p>
                </div>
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
                            statsData.dailyStats.map((stat: any, index: number) => (
                              <tr key={index} className="border-b border-gray-100">
                                <td className="py-2 text-gray-900">{stat.tanggal}</td>
                                <td className="py-2 text-gray-700">{stat.mode}</td>
                                <td className="py-2 text-right text-gray-900">{stat.jumlah}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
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
          <div className="flex items-center justify-between h-16 px-6 border-b border-white/10">
            <div className="flex items-center gap-3">
              <img
                src="/images/Logo_UNNES_Horizontal_putih_transparan.png"
                alt="Logo UNNES"
                className="h-8 w-auto"
              />
              <span className="font-bold text-sm">Admin</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-white/60 hover:text-white"
            >
              <CloseIcon size={20} />
            </button>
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

        {/* Modal Edit Scene */}
        {editMode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white border border-gray-200 rounded-xl p-6 w-full max-w-lg shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-[#0b1f3f]">Edit Lokasi</h3>
                <button
                  onClick={handleCloseEdit}
                  className="text-gray-400 hover:text-gray-600 transition"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Scene ID</label>
                  <input
                    type="text"
                    value={selectedSceneId || ""}
                    disabled
                    className="w-full bg-gray-100 border border-gray-300 rounded-lg px-4 py-2 text-gray-600"
                  />
                </div>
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
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Deskripsi</label>
                  <textarea
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    placeholder="Deskripsi scene..."
                    rows={4}
                    maxLength={1000}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FFC107]"
                  />
                  <p className="text-xs text-gray-500 mt-1">{deskripsi.length}/1000</p>
                </div>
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
                <div className="flex items-center justify-end gap-3">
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
            </div>
          </div>
        )}
      </div>
    </>
  );
}
