import React, { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import Auth from './Auth'
import Calculator from './Calculator'
import MasterData from './MasterData'
import { FolderOpen, Calculator as CalcIcon, Settings, LogOut, Camera, Search, PlusCircle } from 'lucide-react'

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [tab, setTab] = useState('projects')
  const [dinhMuc, setDinhMuc] = useState([])
  const [projects, setProjects] = useState([])
  const [activeProject, setActiveProject] = useState(null)
  const [search, setSearch] = useState('')
  const [uploadingId, setUploadingId] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) initData(session.user.id)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session)
      if (session) initData(session.user.id)
    })
    return () => subscription.unsubscribe()
  }, [])

  const initData = async (uid) => {
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', uid).single()
    if (prof) setProfile(prof)
    loadDinhMuc()
    loadProjects()
  }

  const loadDinhMuc = async () => {
    const { data } = await supabase.from('dinh_muc').select('*').order('id')
    if (data) setDinhMuc(data)
  }

  const loadProjects = async () => {
    const { data } = await supabase.from('cong_trinh').select('*').order('created_at', { ascending: false })
    if (data) setProjects(data)
  }

  const handleOpenProject = async (proj) => {
    const { data: items } = await supabase.from('hang_muc_cong_trinh').select('*').eq('cong_trinh_id', proj.id)
    setActiveProject({ ...proj, hang_muc: items || [] })
    setTab('calc')
  }

  const handleSaveProject = async (info, thongSoMai, rows) => {
    let projectId = info.id
    const payload = {
      ma_cong_trinh: info.ma_cong_trinh,
      ten_cong_trinh: info.ten_cong_trinh,
      chu_dau_tu: info.chu_dau_tu,
      dia_diem: info.dia_diem,
      trang_thai: info.trang_thai,
      thong_so_mai: thongSoMai,
      don_gia_chao_m2: info.don_gia_chao_m2,
      thue_vat: info.thue_vat,
      nguoi_tao: session.user.id
    }

    if (projectId) {
      await supabase.from('cong_trinh').update(payload).eq('id', projectId)
      await supabase.from('hang_muc_cong_trinh').delete().eq('cong_trinh_id', projectId)
    } else {
      const { data } = await supabase.from('cong_trinh').insert(payload).select().single()
      projectId = data.id
    }

    const detailRows = rows.map(r => ({
      cong_trinh_id: projectId,
      ma_hieu: r.ma_hieu,
      ten_hang_muc: r.ten_hang_muc,
      nhom: r.nhom,
      don_vi_tinh: r.don_vi_tinh,
      kl_thuc_te_ban_ve: r.kl_thuc_te_ban_ve,
      ty_le_hao_hut: r.ty_le_hao_hut,
      kl_du_toan: r.kl_du_toan,
      kl_quyet_toan: r.kl_quyet_toan,
      don_gia_vat_tu: r.don_gia_vat_tu,
      don_gia_nhan_cong: r.don_gia_nhan_cong
    }))
    await supabase.from('hang_muc_cong_trinh').insert(detailRows)
    loadProjects()
  }

  const handleUploadPhoto = async (proj, file, giaiDoan) => {
    if (!file) return
    setUploadingId(proj.id)
    const fileName = `${proj.id}/${Date.now()}_${file.name}`
    const { error } = await supabase.storage.from('hinh-anh-cong-trinh').upload(fileName, file)
    if (!error) {
      const { data: { publicUrl } } = supabase.storage.from('hinh-anh-cong-trinh').getPublicUrl(fileName)
      const updatedImages = [...(proj.hinh_anh || []), { url: publicUrl, giai_doan: giaiDoan, ngay: new Date().toLocaleDateString('vi-VN') }]
      await supabase.from('cong_trinh').update({ hinh_anh: updatedImages }).eq('id', proj.id)
      loadProjects()
    }
    setUploadingId(null)
  }

  if (!session) return <Auth />

  const role = profile?.role || 'truong_phong'
  const roleLabel = role === 'giam_doc' ? 'Giám đốc' : role === 'ke_toan' ? 'Kế toán' : 'Trưởng phòng'
  const filteredProjects = projects.filter(p =>
    p.ten_cong_trinh?.toLowerCase().includes(search.toLowerCase()) ||
    p.dia_diem?.toLowerCase().includes(search.toLowerCase()) ||
    p.ma_cong_trinh?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-red-700 text-white px-4 py-3 shadow-md flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="font-bold text-sm md:text-base">GỐM THÀNH ĐÔNG — MÁI NGÓI ĐỊA TRUNG HẢI</h1>
          <p className="text-[11px] text-red-100">{profile?.full_name || session.user.email} • Quyền: <b>{roleLabel}</b></p>
        </div>
        <button onClick={() => supabase.auth.signOut()} className="bg-red-800 p-2 rounded-lg hover:bg-red-900" title="Đăng xuất">
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      <nav className="bg-white border-b px-4 py-2 flex gap-2 overflow-x-auto text-xs font-semibold">
        <button onClick={() => setTab('projects')} className={`px-3 py-2 rounded-lg flex items-center gap-1.5 ${tab === 'projects' ? 'bg-red-50 text-red-700 border border-red-200' : 'text-slate-600'}`}>
          <FolderOpen className="w-4 h-4" /> Danh Sách Công Trình ({projects.length})
        </button>
        <button onClick={() => { setActiveProject(null); setTab('calc') }} className={`px-3 py-2 rounded-lg flex items-center gap-1.5 ${tab === 'calc' ? 'bg-red-50 text-red-700 border border-red-200' : 'text-slate-600'}`}>
          <CalcIcon className="w-4 h-4" /> Lập Dự Toán / Quyết Toán
        </button>
        <button onClick={() => setTab('master')} className={`px-3 py-2 rounded-lg flex items-center gap-1.5 ${tab === 'master' ? 'bg-red-50 text-red-700 border border-red-200' : 'text-slate-600'}`}>
          <Settings className="w-4 h-4" /> Định Mức & Phân Quyền
        </button>
      </nav>

      <main className="flex-1 max-w-6xl w-full mx-auto p-3 md:p-5">
        {tab === 'projects' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 justify-between items-center">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  placeholder="Tìm kiếm tên công trình, chủ nhà, địa điểm..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border rounded-xl text-xs bg-white"
                />
              </div>
              <button onClick={() => { setActiveProject(null); setTab('calc') }} className="bg-red-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4" /> Tạo Công Trình Mới
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProjects.map(p => (
                <div key={p.id} className="bg-white rounded-xl border p-4 shadow-sm space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded">{p.ma_cong_trinh}</span>
                      <h3 className="font-bold text-sm mt-1">{p.ten_cong_trinh}</h3>
                      <p className="text-xs text-slate-500">CĐT: {p.chu_dau_tu || '---'} • ĐC: {p.dia_diem || '---'}</p>
                    </div>
                    <button onClick={() => handleOpenProject(p)} className="bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-medium">
                      Mở chi tiết
                    </button>
                  </div>

                  <div className="border-t pt-2.5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-600">Ảnh hiện trường ({p.hinh_anh?.length || 0})</span>
                      <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 font-medium">
                        <Camera className="w-3.5 h-3.5 text-red-700" />
                        {uploadingId === p.id ? 'Đang tải...' : 'Chụp / Tải ảnh'}
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="hidden"
                          onChange={e => handleUploadPhoto(p, e.target.files[0], 'Hiện trường')}
                        />
                      </label>
                    </div>
                    {p.hinh_anh?.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {p.hinh_anh.map((img, i) => (
                          <a key={i} href={img.url} target="_blank" rel="noreferrer" className="shrink-0">
                            <img src={img.url} alt="Hiện trường" className="w-16 h-16 object-cover rounded-lg border" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'calc' && (
          <Calculator dinhMuc={dinhMuc} role={role} project={activeProject} onSaveProject={handleSaveProject} />
        )}

        {tab === 'master' && (
          <MasterData role={role} dinhMuc={dinhMuc} onReload={loadDinhMuc} />
        )}
      </main>
    </div>
  )
}
