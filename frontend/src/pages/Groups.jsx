import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

function Groups() {
  const [publicGroups, setPublicGroups] = useState([])
  const [myGroups, setMyGroups] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isPublic: true
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchGroups()
  }, [])

  const fetchGroups = async () => {
    try {
      const [publicRes, myRes] = await Promise.all([
        api.get('/groups'),
        api.get('/groups/my-groups')
      ])
      setPublicGroups(publicRes.data)
      setMyGroups(myRes.data)
    } catch (error) {
      console.error('Failed to fetch groups:', error)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/groups', formData)
      fetchGroups()
      setShowModal(false)
      setFormData({ name: '', description: '', isPublic: true })
    } catch (error) {
      alert('创建失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async (groupId) => {
    try {
      await api.post(`/groups/${groupId}/join`)
      fetchGroups()
    } catch (error) {
      alert(error.response?.data?.message || '加入失败')
    }
  }

  const isMember = (groupId) => {
    return myGroups.some(g => g._id === groupId)
  }

  const GroupCard = ({ group, showJoinButton = false }) => (
    <div className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800">{group.name}</h3>
          <p className="text-sm text-gray-500">
            创建者: {group.creator?.username || '未知'}
          </p>
        </div>
        {group.isPublic && (
          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
            公开
          </span>
        )}
      </div>
      {group.description && (
        <p className="text-gray-600 mb-4">{group.description}</p>
      )}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <span className="text-gray-500 mr-2">👥</span>
          <span className="text-gray-600">{group.members?.length || 0} 成员</span>
        </div>
        <div className="flex space-x-2">
          <Link
            to={`/groups/${group._id}`}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600"
          >
            查看
          </Link>
          {showJoinButton && !isMember(group._id) && (
            <button
              onClick={() => handleJoin(group._id)}
              className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600"
            >
              加入
            </button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">挑战小组</h1>
          <p className="text-gray-600">加入小组，互相监督，一起进步</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-6 py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors"
        >
          + 创建小组
        </button>
      </div>

      {myGroups.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xl font-bold text-gray-800 mb-4">我加入的小组</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myGroups.map((group) => (
              <GroupCard key={group._id} group={group} />
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4">公开小组</h2>
        {publicGroups.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <div className="text-6xl mb-4">👥</div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">还没有公开小组</h2>
            <p className="text-gray-600 mb-6">创建第一个小组，邀请好友一起挑战吧</p>
            <button
              onClick={() => setShowModal(true)}
              className="px-6 py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors"
            >
              创建小组
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publicGroups.map((group) => (
              <GroupCard key={group._id} group={group} showJoinButton />
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-6">创建小组</h2>
            <form onSubmit={handleCreate}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">小组名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="例如：30天阅读挑战"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">小组描述</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  rows={3}
                  placeholder="描述一下这个小组的目标和规则"
                />
              </div>
              <div className="mb-6">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.isPublic}
                    onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-gray-700">公开小组（所有人可见）</span>
                </label>
              </div>
              <div className="flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-6 py-2 border rounded-lg text-gray-600 hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
                >
                  {loading ? '创建中...' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Groups
