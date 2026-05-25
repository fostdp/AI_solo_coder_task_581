import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'

function GroupDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [group, setGroup] = useState(null)
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchGroupData()
  }, [id])

  const fetchGroupData = async () => {
    try {
      const [groupRes, membersRes] = await Promise.all([
        api.get(`/groups/${id}`),
        api.get(`/groups/${id}/progress`)
      ])
      setGroup(groupRes.data)
      setMembers(membersRes.data)
    } catch (error) {
      console.error('Failed to fetch group data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLeave = async () => {
    if (window.confirm('确定要退出这个小组吗？')) {
      try {
        await api.post(`/groups/${id}/leave`)
        navigate('/groups')
      } catch (error) {
        alert('退出失败，请重试')
      }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">加载中...</div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">小组不存在</div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/groups')}
        className="text-gray-600 hover:text-gray-800 mb-6"
      >
        ← 返回小组列表
      </button>

      <div className="bg-white rounded-xl shadow-md p-8 mb-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">{group.name}</h1>
            <p className="text-gray-600">
              创建者: {group.creator?.username || '未知'}
            </p>
          </div>
          <div className="flex space-x-2">
            {group.isPublic && (
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                公开小组
              </span>
            )}
            <button
              onClick={handleLeave}
              className="px-4 py-2 border border-red-500 text-red-500 rounded-lg hover:bg-red-50"
            >
              退出小组
            </button>
          </div>
        </div>
        {group.description && (
          <p className="text-gray-600 mb-4">{group.description}</p>
        )}
        <div className="flex items-center text-gray-500">
          <span className="mr-2">👥</span>
          <span>{group.members?.length || 0} 位成员</span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-6">成员进度</h2>
        {members.length === 0 ? (
          <p className="text-gray-500 text-center py-8">暂无成员</p>
        ) : (
          <div className="space-y-4">
            {members.map((member) => (
              <div key={member.userId} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center mr-3">
                      <span className="text-lg">
                        {member.username?.charAt(0).toUpperCase() || '?'}
                      </span>
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">
                        {member.username || '未知用户'}
                      </div>
                      {member.role === 'admin' && (
                        <span className="text-xs text-blue-600">管理员</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-orange-500">
                      🔥 {member.currentStreak}
                    </div>
                    <div className="text-sm text-gray-500">连续打卡</div>
                  </div>
                </div>
                <div className="mb-2">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>完成率</span>
                    <span>{member.completionRate || 0}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full transition-all"
                      style={{ width: `${member.completionRate || 0}%` }}
                    />
                  </div>
                </div>
                <div className="text-sm text-gray-500">
                  已完成 {member.completedDays || 0} 天打卡
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default GroupDetail
