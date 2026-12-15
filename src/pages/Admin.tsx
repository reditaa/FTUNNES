import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, ExternalLink, Search, AlertCircle, Copy, Check, Save, X } from "lucide-react";
import { scenes } from "@/data/scenes";
import { getSession, clearSession, logout } from "@/lib/auth";
import { petaTeks } from "@/data/petaTeks";
import { cn } from "@/lib/utils";
import type { PhotoHotspot } from "@/data/scenes";

type StatusType = "lengkap" | "pending" | "tanpa-panah";

export function Admin() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusType | "semua">("semua");
  const [copySuccess, setCopySuccess] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [deskripsi, setDeskripsi] = useState("");
  const [fungsiUtama, setFungsiUtama] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statsData, setStatsData] = useState<{ sceneStats: any[]; dailyStats: any[] } | null>(null);

  // Cek sesi saat mount
  useEffect(() => {
    const session = getSession();
    if (!session) {
      navigate("/admin/login");
    }
  }, [navigate]);

  const handleLogout = async () => {
    await logout();
    clearSession();
    navigate("/admin/login");
  };

  const handleEditScene = async (sceneId: string) => {
    setSelectedSceneId(sceneId);
    setEditMode(true);
    setSaveSuccess(false);

    // Ambil data scene info dari API
    try {
      const response = await fetch(`/api/scene-info/${sceneId}`);
      if (response.ok) {
        const data = await response.json();
        setDeskripsi(data.deskripsi || "");
        setFungsiUtama(data.fungsi_utama || "");
      } else {
        // Jika belum ada data, gunakan string kosong
        setDeskripsi("");
        setFungsiUtama("");
      }
    } catch (error) {
      console.error("Gagal mengambil scene info:", error);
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
          deskripsi: deskripsi || null,
          fungsi_utama: fungsiUtama || null,
        }),
      });

      if (response.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
      } else {
        alert("Gagal menyimpan data");
      }
    } catch (error) {
      console.error("Gagal menyimpan scene info:", error);
      alert("Gagal menyimpan data");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCloseEdit = () => {
    setEditMode(false);
    setSelectedSceneId(null);
    setDeskripsi("");
    setFungsiUtama("");
    setSaveSuccess(false);
  };

  const handleShowStats = async () => {
    setShowStats(true);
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

  const handleCloseStats = () => {
    setShowStats(false);
    setStatsData(null);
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

  const handleCopyPetaTeks = () => {
    const petaTeksString = `export const petaTeks = {
  title: "${petaTeks.title}",
  imageSrc: "${petaTeks.imageSrc}",
  imageAlt: "${petaTeks.imageAlt}",
}`;
    navigator.clipboard.writeText(petaTeksString).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  };

  return (
    <>
      <title>Dashboard Admin - Virtual Tour FT UNNES</title>
      <meta name="robots" content="noindex, nofollow" />
      <div className="min-h-screen bg-[#0b1f3f] text-white">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-[#0b1f3f]/80 backdrop-blur-md border-b border-white/10">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
            <div className="flex items-center gap-4">
              <img
                src="/images/Logo_UNNES_Horizontal_putih_transparan.png"
                alt="Logo Universitas Negeri Semarang"
                className="h-10 w-auto"
              />
              <h1 className="text-xl font-bold">Dashboard Admin</h1>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition text-sm"
              >
                <ExternalLink size={16} />
                <span>Lihat situs</span>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium"
              >
                <LogOut size={16} />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 space-y-8">
          {/* Kartu Ringkasan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white/10 border border-white/20 rounded-xl p-6">
              <div className="text-white/60 text-sm mb-2">Total Scene</div>
              <div className="text-3xl font-bold text-[#FFC107]">{stats.totalScenes}</div>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl p-6">
              <div className="text-white/60 text-sm mb-2">Total Panah Rute</div>
              <div className="text-3xl font-bold text-[#FFC107]">{stats.totalArrows}</div>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl p-6">
              <div className="text-white/60 text-sm mb-2">Panah Segera Hadir</div>
              <div className="text-3xl font-bold text-[#FFC107]">{stats.pendingArrows}</div>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl p-6">
              <div className="text-white/60 text-sm mb-2">Scene Tanpa Panah Keluar</div>
              <div className="text-3xl font-bold text-[#FFC107]">
                {stats.scenesWithoutExit}
              </div>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl p-6">
              <div className="text-white/60 text-sm mb-2">Scene Tanpa Deskripsi</div>
              <div className="text-3xl font-bold text-[#FFC107]">
                {stats.scenesWithoutDescription}
              </div>
            </div>
          </div>

          {/* Tabel Scene */}
          <div className="bg-white/10 border border-white/20 rounded-xl p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
              <h2 className="text-xl font-bold">Daftar Scene</h2>
              <button
                onClick={handleShowStats}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium"
              >
                <Search size={16} />
                <span>Statistik Kunjungan</span>
              </button>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60"
                  size={18}
                />
                <input
                  type="search"
                  placeholder="Cari scene..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg pl-10 pr-4 py-2 text-white placeholder:text-white/40 focus:outline-none focus:border-[#FFC107]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusType | "semua")
                }
                className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#FFC107]"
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
                  <tr className="border-b border-white/20">
                    <th className="text-left py-3 px-4 text-white/60 font-medium">
                      Nama
                    </th>
                    <th className="text-left py-3 px-4 text-white/60 font-medium">
                      ID
                    </th>
                    <th className="text-left py-3 px-4 text-white/60 font-medium">
                      Grup
                    </th>
                    <th className="text-center py-3 px-4 text-white/60 font-medium">
                      Panah
                    </th>
                    <th className="text-center py-3 px-4 text-white/60 font-medium">
                      Status
                    </th>
                    <th className="text-center py-3 px-4 text-white/60 font-medium">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredScenes.map((scene) => {
                    const status = getSceneStatus(scene);
                    const statusClass =
                      status === "lengkap"
                        ? "bg-green-500/20 text-green-400"
                        : status === "pending"
                          ? "bg-yellow-500/20 text-yellow-400"
                          : "bg-red-500/20 text-red-400";

                    return (
                      <tr key={scene.id} className="border-b border-white/10 hover:bg-white/5">
                        <td className="py-3 px-4">{scene.name}</td>
                        <td className="py-3 px-4 font-mono text-white/60">
                          {scene.id}
                        </td>
                        <td className="py-3 px-4">{scene.group}</td>
                        <td className="py-3 px-4 text-center">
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
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEditScene(scene.id)}
                              className="text-[#FFC107] hover:underline text-xs"
                            >
                              Edit Deskripsi
                            </button>
                            <Link
                              to={`/jalan?scene=${scene.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#FFC107] hover:underline text-xs"
                            >
                              Buka di Tur Jalan
                            </Link>
                            <Link
                              to={`/tour?scene=${scene.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#FFC107] hover:underline text-xs"
                            >
                              Buka di Jelajah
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

          {/* Hasil Validasi */}
          <div className="bg-white/10 border border-white/20 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4">Hasil Pemeriksaan Scene</h2>
            {validationWarnings.length === 0 ? (
              <div className="flex items-center gap-2 text-green-400">
                <Check size={20} />
                <span>Tidak ada masalah</span>
              </div>
            ) : (
              <div className="space-y-2">
                {validationWarnings.map((warning, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2 text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-4 py-2"
                  >
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span className="text-sm">{warning}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Teks Peta */}
          <div className="bg-white/10 border border-white/20 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4">Teks Peta</h2>
            <div className="bg-black/30 rounded-lg p-4 font-mono text-sm text-white/80 mb-4">
              <pre className="whitespace-pre-wrap">
{`export const petaTeks = {
  title: "${petaTeks.title}",
  imageSrc: "${petaTeks.imageSrc}",
  imageAlt: "${petaTeks.imageAlt}",
}`}
              </pre>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={handleCopyPetaTeks}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFC107] text-[#0b1f3f] hover:bg-[#FFD54F] transition text-sm font-medium"
              >
                {copySuccess ? (
                  <>
                    <Check size={16} />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    <span>Salin</span>
                  </>
                )}
              </button>
              <p className="text-sm text-white/60">
                Ubah berkas src/data/petaTeks.ts di kode lalu muat ulang.
              </p>
            </div>
          </div>
        </main>

        {/* Modal Edit Deskripsi Scene */}
        {editMode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-[#0b1f3f] border border-white/20 rounded-xl p-6 w-full max-w-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Edit Deskripsi Scene</h3>
                <button
                  onClick={handleCloseEdit}
                  className="text-white/60 hover:text-white transition"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Scene ID</label>
                  <input
                    type="text"
                    value={selectedSceneId || ""}
                    disabled
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white/60"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Deskripsi</label>
                  <textarea
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    placeholder="Deskripsi scene..."
                    rows={4}
                    maxLength={1000}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder:text-white/40 focus:outline-none focus:border-[#FFC107]"
                  />
                  <p className="text-xs text-white/60 mt-1">{deskripsi.length}/1000</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Fungsi Utama</label>
                  <input
                    type="text"
                    value={fungsiUtama}
                    onChange={(e) => setFungsiUtama(e.target.value)}
                    placeholder="Fungsi utama gedung..."
                    maxLength={255}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder:text-white/40 focus:outline-none focus:border-[#FFC107]"
                  />
                  <p className="text-xs text-white/60 mt-1">{fungsiUtama.length}/255</p>
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button
                    onClick={handleCloseEdit}
                    className="px-4 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition text-sm"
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

        {/* Modal Statistik Kunjungan */}
        {showStats && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-[#0b1f3f] border border-white/20 rounded-xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Statistik Kunjungan</h3>
                <button
                  onClick={handleCloseStats}
                  className="text-white/60 hover:text-white transition"
                >
                  <X size={24} />
                </button>
              </div>
              {statsData ? (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-lg font-semibold mb-3">Kunjungan per Scene</h4>
                    <div className="bg-black/30 rounded-lg p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/20">
                            <th className="text-left py-2 text-white/60">Scene</th>
                            <th className="text-left py-2 text-white/60">Mode</th>
                            <th className="text-right py-2 text-white/60">Jumlah</th>
                          </tr>
                        </thead>
                        <tbody>
                          {statsData.sceneStats.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="py-4 text-center text-white/60">
                                Belum ada data kunjungan
                              </td>
                            </tr>
                          ) : (
                            statsData.sceneStats.map((stat: any, index: number) => (
                              <tr key={index} className="border-b border-white/10">
                                <td className="py-2">{stat.scene_id}</td>
                                <td className="py-2">{stat.mode}</td>
                                <td className="py-2 text-right">{stat.jumlah}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold mb-3">Kunjungan 7 Hari Terakhir</h4>
                    <div className="bg-black/30 rounded-lg p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/20">
                            <th className="text-left py-2 text-white/60">Tanggal</th>
                            <th className="text-left py-2 text-white/60">Mode</th>
                            <th className="text-right py-2 text-white/60">Jumlah</th>
                          </tr>
                        </thead>
                        <tbody>
                          {statsData.dailyStats.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="py-4 text-center text-white/60">
                                Belum ada data kunjungan
                              </td>
                            </tr>
                          ) : (
                            statsData.dailyStats.map((stat: any, index: number) => (
                              <tr key={index} className="border-b border-white/10">
                                <td className="py-2">{stat.tanggal}</td>
                                <td className="py-2">{stat.mode}</td>
                                <td className="py-2 text-right">{stat.jumlah}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#FFC107]"></div>
                  <p className="mt-2 text-white/60">Memuat data...</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
