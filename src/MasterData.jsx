import React, { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { Save, Users, Settings } from 'lucide-react'

export default function MasterData({ role, dinhMuc, onReload }) {
  const [items, setItems] = useState([])
  const [users, setUsers] = useState([])
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    setItems(dinhMuc)
    if (role === 'giam_doc') loadUsers()
  }, [dinhMuc, role])

  const loadUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    if (data) setUsers(data)
  }

  const handleChange = (id, field, value) => {
    setItems(items.map(it => it.id === id ? { ...it, [field]: Number(value) } : it))
  }

  const handleSaveItem = async (item) => {
    setSavingId(item.id)
    await supabase.from('dinh_muc').update({
      dinh_muc_co_so: item.dinh_muc_co_so,
      hao_hut_mac_dinh: item.hao_hut_mac_dinh,
      don_gia_vat_tu: item.don_gia_vat_tu,
      don_gia_nhan_cong: item.don_gia_nhan_cong
    }).eq('id', item.id)
    setSavingId(null)
    onReload()
  }

  const handleRoleChange = async (userId, newRole) => {
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
    loadUsers()
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border p-4">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="w-5 h-5 text-red-700" />
          <h2 className="font-bold text-base">Bảng Định Mức & Đơn Giá Gốc (Master Data)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="p-2 border">Mã hiệu</th>
                <th className="p-2 border">Tên vật tư / Hạng mục</th>
                <th className="p-2 border">ĐVT</th>
                <th className="p-2 border">Định mức</th>
                <th className="p-2 border">Hao hụt (%)</th>
                {role !== 'truong_phong' && (
                  <>
                    <th className="p-2 border">ĐG Vật tư</th>
                    <th className="p-2 border">ĐG Nhân công</th>
                  </>
                )}
                {role === 'giam_doc' && <th className="p-2 border text-center">Lưu</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="p-2 border font-mono font-semibold">{item.ma_hieu}</td>
                  <td className="p-2 border">{item.ten_vat_tu}</td>
                  <td className="p-2 border">{item.don_vi_tinh}</td>
                  <td className="p-2 border">
                    <input
                      type="number"
                      step="0.01"
                      disabled={role !== 'giam_doc'}
                      value={item.dinh_muc_co_so}
                      onChange={(e) => handleChange(item.id, 'dinh_muc_co_so', e.target.value)}
                      className="w-16 border rounded px-1 py-0.5"
                    />
                  </td>
                  <td className="p-2 border">
                    <input
                      type="number"
                      step="1"
                      disabled={role !== 'giam_doc'}
                      value={Math.round(item.hao_hut_mac_dinh * 100)}
                      onChange={(e) => handleChange(item.id, 'hao_hut_mac_dinh', Number(e.target.value) / 100)}
                      className="w-14 border rounded px-1 py-0.5"
                    />%
                  </td>
                  {role !== 'truong_phong' && (
                    <>
                      <td className="p-2 border">
                        <input
                          type="number"
                          disabled={role !== 'giam_doc'}
                          value={item.don_gia_vat_tu}
                          onChange={(e) => handleChange(item.id, 'don_gia_vat_tu', e.target.value)}
                          className="w-24 border rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="p-2 border">
                        <input
                          type="number"
                          disabled={role !== 'giam_doc'}
                          value={item.don_gia_nhan_cong}
                          onChange={(e) => handleChange(item.id, 'don_gia_nhan_cong', e.target.value)}
                          className="w-24 border rounded px-1 py-0.5"
                        />
                      </td>
                    </>
                  )}
                  {role === 'giam_doc' && (
                    <td className="p-2 border text-center">
                      <button
                        onClick={() => handleSaveItem(item)}
                        className="bg-red-700 text-white p-1.5 rounded hover:bg-red-800"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {role === 'giam_doc' && (
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-red-700" />
            <h2 className="font-bold text-base">Phân Quyền Thành Viên</h2>
          </div>
          <div className="space-y-2">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between border p-2.5 rounded-lg text-xs">
                <div>
                  <p className="font-semibold">{u.full_name || u.email}</p>
                  <p className="text-slate-500">{u.email}</p>
                </div>
                <select
                  value={u.role}
                  onChange={(e) => handleRoleChange(u.id, e.target.value)}
                  className="border rounded px-2 py-1 font-medium bg-slate-50"
                >
                  <option value="giam_doc">Giám đốc</option>
                  <option value="truong_phong">Trưởng phòng</option>
                  <option value="ke_toan">Kế toán</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
