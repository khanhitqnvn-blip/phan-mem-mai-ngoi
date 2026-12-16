import React, { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import { Download, Save, Plus, Trash2, Calculator as CalcIcon } from 'lucide-react'

export default function Calculator({ dinhMuc, role, project, onSaveProject }) {
  const [info, setInfo] = useState({
    ma_cong_trinh: 'CT-' + new Date().getFullYear() + '-' + Math.floor(100 + Math.random() * 900),
    ten_cong_trinh: '',
    chu_dau_tu: '',
    dia_diem: '',
    trang_thai: 'dang_bao_gia',
    don_gia_chao_m2: 1600000,
    thue_vat: 0.08
  })

  const [roofs, setRoofs] = useState([
    { id: 1, ten: 'Mái tầng 1 - Cánh trái', dai: 5.39, rong: 12.97, heSoDoc: 1.27, laKhauTru: false },
    { id: 2, ten: 'Mái tầng 1 - Cánh phải', dai: 5.40, rong: 16.07, heSoDoc: 1.27, laKhauTru: false }
  ])

  const [extras, setExtras] = useState({
    md_noc: 23.6,
    md_suon: 21.1,
    heSoSuon: 1.14,
    md_mang_am: 13.2,
    md_mang_bien: 48.5,
    md_diem: 65,
    sl_cuoi_noc: 28,
    sl_lito_doc: 0
  })

  const [mode, setMode] = useState('du_toan')
  const [rows, setRows] = useState([])
  const [saving, setSaving] = useState(false)

  const tongDienTich = roofs.reduce((sum, r) => {
    const dt = (Number(r.dai) || 0) * (Number(r.rong) || 0) * (Number(r.heSoDoc) || 1)
    return r.laKhauTru ? sum - dt : sum + dt
  }, 0)

  const tongMdNocSuon = (Number(extras.md_noc) || 0) + (Number(extras.md_suon) || 0) * (Number(extras.heSoSuon) || 1.14)
  const tongMdMangXoi = (Number(extras.md_mang_am) || 0) * 1.14 + (Number(extras.md_mang_bien) || 0)

  useEffect(() => {
    if (project) {
      setInfo({
        id: project.id,
        ma_cong_trinh: project.ma_cong_trinh,
        ten_cong_trinh: project.ten_cong_trinh,
        chu_dau_tu: project.chu_dau_tu || '',
        dia_diem: project.dia_diem || '',
        trang_thai: project.trang_thai || 'dang_bao_gia',
        don_gia_chao_m2: project.don_gia_chao_m2 || 1600000,
        thue_vat: project.thue_vat ?? 0.08
      })
      if (project.thong_so_mai?.roofs) setRoofs(project.thong_so_mai.roofs)
      if (project.thong_so_mai?.extras) setExtras(project.thong_so_mai.extras)
      if (project.hang_muc?.length > 0) {
        setRows(project.hang_muc)
        return
      }
    }
    tinhLaiTuDinhMuc()
  }, [project, dinhMuc])

  const tinhLaiTuDinhMuc = () => {
    if (!dinhMuc || dinhMuc.length === 0) return
    const slNgoiChinh = Math.round(tongDienTich * 30)
    const slPad = Math.round(tongDienTich * 1.5)

    const calculated = dinhMuc.map((dm) => {
      let klCoSo = 0
      if (dm.ma_hieu === 'TS35.48-DOC') klCoSo = Number(extras.sl_lito_doc) || 0
      else if (dm.don_vi_co_so === 'm2_mai') klCoSo = tongDienTich * dm.dinh_muc_co_so
      else if (dm.don_vi_co_so === 'md_noc') klCoSo = tongMdNocSuon * dm.dinh_muc_co_so
      else if (dm.don_vi_co_so === 'md_mang_xoi') klCoSo = tongMdMangXoi * dm.dinh_muc_co_so
      else if (dm.don_vi_co_so === 'md_diem') klCoSo = (Number(extras.md_diem) || 0) * dm.dinh_muc_co_so
      else if (dm.don_vi_co_so === 'vien_ngoi') klCoSo = slNgoiChinh * dm.dinh_muc_co_so
      else if (dm.don_vi_co_so === 'cai_pad') klCoSo = slPad * dm.dinh_muc_co_so
      else if (dm.don_vi_co_so === 'dem_tay') klCoSo = Number(extras.sl_cuoi_noc) || 0
      else if (dm.don_vi_co_so === 'tron_goi') klCoSo = 1

      const coHaoHut = klCoSo * (1 + Number(dm.hao_hut_mac_dinh))
      const klDuToan = dm.ma_hieu === 'TS35.48-DOC'
        ? klCoSo
        : dm.quy_cach_dong_goi > 1
          ? Math.ceil(coHaoHut / dm.quy_cach_dong_goi)
          : Math.ceil(coHaoHut)

      const klQuyetToan = dm.quy_cach_dong_goi > 1
        ? Number((klCoSo / dm.quy_cach_dong_goi).toFixed(3))
        : Math.round(klCoSo * 100) / 100

      return {
        ma_hieu: dm.ma_hieu,
        ten_hang_muc: dm.ten_vat_tu,
        nhom: dm.nhom,
        don_vi_tinh: dm.don_vi_tinh,
        quy_cach: dm.quy_cach_dong_goi,
        kl_thuc_te_ban_ve: Math.round(klCoSo * 100) / 100,
        ty_le_hao_hut: dm.hao_hut_mac_dinh,
        kl_du_toan: klDuToan,
        kl_quyet_toan: klQuyetToan,
        don_gia_vat_tu: dm.don_gia_vat_tu,
        don_gia_nhan_cong: dm.don_gia_nhan_cong
      }
    })
    setRows(calculated)
  }

  const updateRow = (idx, field, val) => {
    const updated = [...rows]
    updated[idx][field] = Number(val)
    if (field === 'ty_le_hao_hut') {
      const r = updated[idx]
      const coHH = r.kl_thuc_te_ban_ve * (1 + Number(val))
      r.kl_du_toan = r.quy_cach > 1 ? Math.ceil(coHH / r.quy_cach) : Math.ceil(coHH)
    }
    setRows(updated)
  }

  const tongChiPhiDuToan = rows.reduce((s, r) => s + r.kl_du_toan * (r.don_gia_vat_tu + r.don_gia_nhan_cong), 0)
  const tongChiPhiQuyetToan = rows.reduce((s, r) => s + r.kl_quyet_toan * (r.don_gia_vat_tu + r.don_gia_nhan_cong), 0)
  const chiPhiHienTai = mode === 'du_toan' ? tongChiPhiDuToan : tongChiPhiQuyetToan

  const giaVonM2 = tongDienTich > 0 ? chiPhiHienTai / tongDienTich : 0
  const doanhThuTruocThue = tongDienTich * Number(info.don_gia_chao_m2 || 0)
  const loiNhuanRong = doanhThuTruocThue - chiPhiHienTai
  const tySuatLoiNhuan = doanhThuTruocThue > 0 ? (loiNhuanRong / doanhThuTruocThue) * 100 : 0
  const tongThanhToanSauVAT = doanhThuTruocThue * (1 + Number(info.thue_vat || 0))

  const exportExcel = (loaiBaoCao) => {
    const data = rows.map((r, i) => {
      const kl = loaiBaoCao === 'khach_hang' ? r.kl_du_toan : (mode === 'du_toan' ? r.kl_du_toan : r.kl_quyet_toan)
      const donGia = loaiBaoCao === 'khach_hang'
        ? Math.round((r.don_gia_vat_tu + r.don_gia_nhan_cong) * (doanhThuTruocThue / (tongChiPhiDuToan || 1)))
        : (r.don_gia_vat_tu + r.don_gia_nhan_cong)
      return {
        'STT': i + 1,
        'Mã hiệu': r.ma_hieu,
        'Tên hạng mục': r.ten_hang_muc,
        'ĐVT': r.don_vi_tinh,
        'Khối lượng': kl,
        'Đơn giá (VNĐ)': donGia,
        'Thành tiền (VNĐ)': Math.round(kl * donGia)
      }
    })
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, loaiBaoCao === 'khach_hang' ? 'Bao_Gia_Khach_Hang' : 'Quyet_Toan_Noi_Bo')
    XLSX.writeFile(wb, `${info.ma_cong_trinh}_${loaiBaoCao}.xlsx`)
  }

  const handleSave = async () => {
    if (!info.ten_cong_trinh) return alert('Vui lòng nhập Tên công trình!')
    setSaving(true)
    await onSaveProject(info, { roofs, extras }, rows)
    setSaving(false)
    alert('Đã lưu hồ sơ công trình lên hệ thống!')
  }

  return (
    <div className="space-y-4 pb-10">
      <div className="bg-white p-4 rounded-xl shadow-sm border space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base text-red-700 flex items-center gap-1.5">
            <CalcIcon className="w-5 h-5" /> Hồ Sơ Dự Toán & Quyết Toán
          </h2>
          <button onClick={handleSave} disabled={saving} className="bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1">
            <Save className="w-3.5 h-3.5" /> {saving ? 'Đang lưu...' : 'Lưu công trình'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs">
          <input placeholder="Mã CT" value={info.ma_cong_trinh} onChange={e => setInfo({ ...info, ma_cong_trinh: e.target.value })} className="border rounded-lg px-2.5 py-2 font-mono" />
          <input placeholder="Tên công trình *" value={info.ten_cong_trinh} onChange={e => setInfo({ ...info, ten_cong_trinh: e.target.value })} className="border rounded-lg px-2.5 py-2 font-semibold" />
          <input placeholder="Chủ đầu tư / Nhà thầu" value={info.chu_dau_tu} onChange={e => setInfo({ ...info, chu_dau_tu: e.target.value })} className="border rounded-lg px-2.5 py-2" />
          <input placeholder="Địa điểm thi công" value={info.dia_diem} onChange={e => setInfo({ ...info, dia_diem: e.target.value })} className="border rounded-lg px-2.5 py-2" />
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm">1. Kích Thước Mái Bản Vẽ (Tổng lợp: <span className="text-red-700">{tongDienTich.toFixed(2)} m²</span>)</h3>
          <button
            onClick={() => setRoofs([...roofs, { id: Date.now(), ten: 'Khu vực mái mới', dai: 0, rong: 0, heSoDoc: 1.27, laKhauTru: false }])}
            className="text-xs bg-slate-100 px-2.5 py-1 rounded-lg font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Thêm vùng mái
          </button>
        </div>

        <div className="space-y-2">
          {roofs.map((r, i) => (
            <div key={r.id} className="grid grid-cols-2 md:grid-cols-6 gap-2 items-center bg-slate-50 p-2 rounded-lg text-xs border">
              <input value={r.ten} onChange={e => { const n = [...roofs]; n[i].ten = e.target.value; setRoofs(n) }} className="col-span-2 border rounded px-2 py-1 bg-white" />
              <div className="flex items-center gap-1">
                <span>Dài:</span>
                <input type="number" step="0.01" value={r.dai} onChange={e => { const n = [...roofs]; n[i].dai = e.target.value; setRoofs(n) }} className="w-full border rounded px-1.5 py-1 bg-white" />
              </div>
              <div className="flex items-center gap-1">
                <span>Rộng:</span>
                <input type="number" step="0.01" value={r.rong} onChange={e => { const n = [...roofs]; n[i].rong = e.target.value; setRoofs(n) }} className="w-full border rounded px-1.5 py-1 bg-white" />
              </div>
              <div className="flex items-center gap-1">
                <span>HS dốc:</span>
                <input type="number" step="0.01" value={r.heSoDoc} onChange={e => { const n = [...roofs]; n[i].heSoDoc = e.target.value; setRoofs(n) }} className="w-full border rounded px-1.5 py-1 bg-white" />
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1 text-red-600">
                  <input type="checkbox" checked={r.laKhauTru} onChange={e => { const n = [...roofs]; n[i].laKhauTru = e.target.checked; setRoofs(n) }} /> Trừ ô trống
                </label>
                <button onClick={() => setRoofs(roofs.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 pt-2 border-t text-xs">
          <div><label className="text-slate-500">Nóc ngang (md)</label><input type="number" step="0.1" value={extras.md_noc} onChange={e => setExtras({ ...extras, md_noc: e.target.value })} className="w-full border rounded px-2 py-1" /></div>
          <div><label className="text-slate-500">Sườn chéo (md)</label><input type="number" step="0.1" value={extras.md_suon} onChange={e => setExtras({ ...extras, md_suon: e.target.value })} className="w-full border rounded px-2 py-1" /></div>
          <div><label className="text-slate-500">Máng âm (md)</label><input type="number" step="0.1" value={extras.md_mang_am} onChange={e => setExtras({ ...extras, md_mang_am: e.target.value })} className="w-full border rounded px-2 py-1" /></div>
          <div><label className="text-slate-500">Máng biên (md)</label><input type="number" step="0.1" value={extras.md_mang_bien} onChange={e => setExtras({ ...extras, md_mang_bien: e.target.value })} className="w-full border rounded px-2 py-1" /></div>
          <div><label className="text-slate-500">Mái diềm (md)</label><input type="number" step="0.1" value={extras.md_diem} onChange={e => setExtras({ ...extras, md_diem: e.target.value })} className="w-full border rounded px-2 py-1" /></div>
          <div><label className="text-slate-500">Cuối nóc/chạc 3</label><input type="number" value={extras.sl_cuoi_noc} onChange={e => setExtras({ ...extras, sl_cuoi_noc: e.target.value })} className="w-full border rounded px-2 py-1" /></div>
        </div>

        <button onClick={tinhLaiTuDinhMuc} className="w-full bg-slate-800 text-white py-2 rounded-lg text-xs font-semibold hover:bg-slate-900">
          Áp dụng kích thước & Tính lại toàn bộ vật tư theo định mức
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            <button onClick={() => setMode('du_toan')} className={`px-3 py-1.5 rounded-md ${mode === 'du_toan' ? 'bg-red-700 text-white' : 'text-slate-600'}`}>
              Chế độ DỰ TOÁN (+5-10% hao hụt)
            </button>
            <button onClick={() => setMode('quyet_toan')} className={`px-3 py-1.5 rounded-md ${mode === 'quyet_toan' ? 'bg-emerald-700 text-white' : 'text-slate-600'}`}>
              Chế độ QUYẾT TOÁN (Chính xác từng con vít)
            </button>
          </div>

          <div className="flex gap-2">
            <button onClick={() => exportExcel('khach_hang')} className="border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1 hover:bg-slate-50">
              <Download className="w-3.5 h-3.5" /> Excel Báo Giá
            </button>
            {role !== 'truong_phong' && (
              <button onClick={() => exportExcel('noi_bo')} className="border border-red-300 text-red-700 px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1 hover:bg-red-50">
                <Download className="w-3.5 h-3.5" /> Excel Quyết Toán Nội Bộ
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="p-2 border">Hạng mục chi tiết</th>
                <th className="p-2 border">ĐVT</th>
                <th className="p-2 border text-right">KL Bản vẽ</th>
                {mode === 'du_toan' ? (
                  <>
                    <th className="p-2 border text-center">Hao hụt %</th>
                    <th className="p-2 border text-right bg-red-50">KL Dự toán</th>
                  </>
                ) : (
                  <>
                    <th className="p-2 border text-right">KL Dự toán</th>
                    <th className="p-2 border text-right bg-emerald-50">KL Thực xuất</th>
                    <th className="p-2 border text-right">Chênh lệch</th>
                  </>
                )}
                {role !== 'truong_phong' && (
                  <>
                    <th className="p-2 border text-right">Đơn giá gốc</th>
                    <th className="p-2 border text-right">Thành tiền vốn</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => {
                const chenhLech = Number((r.kl_quyet_toan - r.kl_du_toan).toFixed(3))
                const klHienTai = mode === 'du_toan' ? r.kl_du_toan : r.kl_quyet_toan
                const thanhTien = klHienTai * (r.don_gia_vat_tu + r.don_gia_nhan_cong)
                return (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-2 border font-medium">{r.ten_hang_muc}</td>
                    <td className="p-2 border">{r.don_vi_tinh}</td>
                    <td className="p-2 border text-right">{r.kl_thuc_te_ban_ve}</td>
                    {mode === 'du_toan' ? (
                      <>
                        <td className="p-2 border text-center">
                          <input
                            type="number"
                            value={Math.round(r.ty_le_hao_hut * 100)}
                            onChange={e => updateRow(idx, 'ty_le_hao_hut', Number(e.target.value) / 100)}
                            className="w-12 border rounded text-center py-0.5"
                          />%
                        </td>
                        <td className="p-2 border text-right font-bold bg-red-50/50">
                          <input
                            type="number"
                            value={r.kl_du_toan}
                            onChange={e => updateRow(idx, 'kl_du_toan', e.target.value)}
                            className="w-16 border rounded text-right px-1 py-0.5 font-bold"
                          />
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-2 border text-right text-slate-500">{r.kl_du_toan}</td>
                        <td className="p-2 border text-right bg-emerald-50/50">
                          <input
                            type="number"
                            step="0.001"
                            value={r.kl_quyet_toan}
                            onChange={e => updateRow(idx, 'kl_quyet_toan', e.target.value)}
                            className="w-20 border rounded text-right px-1 py-0.5 font-bold"
                          />
                        </td>
                        <td className={`p-2 border text-right font-semibold ${chenhLech > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                          {chenhLech > 0 ? `+${chenhLech}` : chenhLech}
                        </td>
                      </>
                    )}
                    {role !== 'truong_phong' && (
                      <>
                        <td className="p-2 border text-right">{(r.don_gia_vat_tu + r.don_gia_nhan_cong).toLocaleString('vi-VN')}</td>
                        <td className="p-2 border text-right font-semibold">{Math.round(thanhTien).toLocaleString('vi-VN')}</td>
                      </>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-2 border-r pr-4">
          <h4 className="font-bold text-sm text-slate-700">2. Giá Chào Khách Hàng & Thuế VAT</h4>
          <div className="flex justify-between items-center">
            <span>Đơn giá chào trọn gói / m²:</span>
            <input type="number" value={info.don_gia_chao_m2} onChange={e => setInfo({ ...info, don_gia_chao_m2: Number(e.target.value) })} className="border rounded px-2 py-1 text-right font-bold w-32" />
          </div>
          <div className="flex justify-between items-center">
            <span>Thuế suất VAT:</span>
            <select value={info.thue_vat} onChange={e => setInfo({ ...info, thue_vat: Number(e.target.value) })} className="border rounded px-2 py-1 font-semibold">
              <option value={0}>Không xuất VAT (0%)</option>
              <option value={0.08}>VAT 8%</option>
              <option value={0.10}>VAT 10%</option>
            </select>
          </div>
          <div className="flex justify-between pt-2 border-t font-semibold">
            <span>Doanh thu trước thuế:</span>
            <span>{Math.round(doanhThuTruocThue).toLocaleString('vi-VN')} đ</span>
          </div>
          <div className="flex justify-between text-base font-bold text-red-700">
            <span>Tổng thanh toán sau thuế:</span>
            <span>{Math.round(tongThanhToanSauVAT).toLocaleString('vi-VN')} đ</span>
          </div>
        </div>

        {role !== 'truong_phong' ? (
          <div className="space-y-2 bg-slate-50 p-3 rounded-lg">
            <h4 className="font-bold text-sm text-slate-700">3. Phân Tích Lợi Nhuận Nội Bộ ({mode === 'du_toan' ? 'Theo Dự Toán' : 'Theo Quyết Toán'})</h4>
            <div className="flex justify-between">
              <span>Tổng chi phí giá vốn thực tế:</span>
              <span className="font-semibold">{Math.round(chiPhiHienTai).toLocaleString('vi-VN')} đ</span>
            </div>
            <div className="flex justify-between">
              <span>Suất chi phí giá vốn / m²:</span>
              <span className="font-semibold">{Math.round(giaVonM2).toLocaleString('vi-VN')} đ/m²</span>
            </div>
            <div className="flex justify-between pt-2 border-t text-base font-bold text-emerald-700">
              <span>Lợi nhuận ròng ({tySuatLoiNhuan.toFixed(1)}%):</span>
              <span>{Math.round(loiNhuanRong).toLocaleString('vi-VN')} đ</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center bg-slate-50 p-4 rounded-lg text-slate-500 italic">
            Tài khoản Trưởng phòng chỉ hiển thị khối lượng kỹ thuật và đơn giá chào khách hàng.
          </div>
        )}
      </div>
    </div>
  )
}
