import { useState, useEffect } from 'react'
import api from '../services/api'

function Habits() {
  const [habits, setHabits] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingHabit, setEditingHabit] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: '📝',
    color: '#4CAF50',
    frequency: 'daily'
  })
  const [loading, setLoading] = useState(false)

  const icons = ['📝', '🏃', '📚', '🧘', '💪', '🎯', '🌱', '💧', '😴', '🥗']

  useEffect(() => {
    fetchHabits()
  }, [])

  const fetchHabits = async () => {
    try {
      const response = await api.get('/habits')
      setHabits(response.data)
    } catch (error) {
      console.error('Failed to fetch habits:', error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (editingHabit) {
        await api.put(`/habits/${editingHabit._id}`, formData)
      } else {
        await api.post('/habits', formData)
      }
      fetchHabits()
      closeModal()
    } catch (error) {
      alert('操作失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('确定要删除这个习惯吗？')) {
      try {
        await api.delete(`/habits/${id}`)
        fetchHabits()
      } catch (error) {
        alert('删除失败，请重试')
      }
    }
  }

  const openModal = (habit = null) => {
    if (habit) {
      setEditingHabit(habit)
      setFormData({
        name: habit.name,
        description: habit.description,
        icon: habit.icon,
        color: habit.color,
        frequency: habit.frequency
      })
    } else {
      setEditingHabit(null)
      setFormData({
        name: '',
        description: '',
        icon: '📝',
        color: '#4CAF50',
        frequency: 'daily'
      })
    }
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingHabit(null)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">我的习惯</h1>
          <p className="text-gray-600">管理你的习惯，坚持每一天</p>
        </div>
        <button
          onClick={() => openModal()}
          className="px-6 py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors"
        >
          + 新建习惯
        </button>
      </div>

      {habits.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <div className="text-6xl mb-4">📝</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">还没有习惯</h2>
          <p className="text-gray-600 mb-6">创建你的第一个习惯，开始你的打卡之旅</p>
          <button
            onClick={() => openModal()}
            className="px-6 py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors"
          >
            创建第一个习惯
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {habits.map((habit) => (
            <div key={habit._id} className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center">
                  <span className="text-4xl mr-3">{habit.icon}</span>
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">{habit.name}</h3>
                    <span className="text-sm text-gray-500">
                      {habit.frequency === 'daily' ? '每日' : '每周'}习惯
                    </span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => openModal(habit)}
                    className="text-gray-500 hover:text-blue-600"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(habit._id)}
                    className="text-gray-500 hover:text-red-600"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              {habit.description && (
                <p className="text-gray-600 mb-4">{habit.description}</p>
              )}
              <div
                className="h-2 rounded-full"
                style={{ backgroundColor: habit.color }}
              />
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-6">
              {editingHabit ? '编辑习惯' : '新建习惯'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">习惯名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="例如：每天阅读30分钟"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">描述（可选）</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  rows={2}
                  placeholder="简单描述一下这个习惯"
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">选择图标</label>
                <div className="flex flex-wrap gap-2">
                  {icons.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setFormData({ ...formData, icon })}
                      className={`text-2xl p-2 rounded-lg transition-colors ${
                        formData.icon === icon
                          ? 'bg-green-100 ring-2 ring-green-500'
                          : 'bg-gray-100 hover:bg-gray-200'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end space-x-4 mt-6">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-2 border rounded-lg text-gray-600 hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
                >
                  {loading ? '保存中...' : '保存'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Habits
