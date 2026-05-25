import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

function Dashboard() {
  const [habits, setHabits] = useState([])
  const [todayCheckins, setTodayCheckins] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [habitsRes, checkinsRes] = await Promise.all([
        api.get('/habits'),
        api.get('/checkins/today')
      ])
      setHabits(habitsRes.data)
      setTodayCheckins(checkinsRes.data)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCheckin = async (habitId) => {
    try {
      await api.post('/checkins', {
        habitId,
        date: new Date().toISOString()
      })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || '打卡失败')
    }
  }

  const isCheckedIn = (habitId) => {
    return todayCheckins.some(c => c.habit._id === habitId)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">加载中...</div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          👋 欢迎回来！
        </h1>
        <p className="text-gray-600">继续保持你的好习惯</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="text-4xl mb-2">✅</div>
          <div className="text-3xl font-bold text-green-600">{habits.length}</div>
          <div className="text-gray-600">我的习惯</div>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="text-4xl mb-2">📅</div>
          <div className="text-3xl font-bold text-blue-600">{todayCheckins.length}</div>
          <div className="text-gray-600">今日打卡</div>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="text-4xl mb-2">🔥</div>
          <div className="text-3xl font-bold text-orange-600">
            {habits.length > 0 ? Math.round((todayCheckins.length / habits.length) * 100) : 0}%
          </div>
          <div className="text-gray-600">完成率</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6 mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">今日打卡</h2>
          <Link
            to="/habits"
            className="text-green-600 hover:text-green-700 font-medium"
          >
            管理习惯 →
          </Link>
        </div>
        
        {habits.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p className="text-6xl mb-4">📝</p>
            <p>还没有创建习惯，快去创建第一个吧！</p>
            <Link
              to="/habits"
              className="inline-block mt-4 px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
            >
              创建习惯
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {habits.map((habit) => (
              <div
                key={habit._id}
                className="border rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center">
                    <span className="text-2xl mr-2">{habit.icon}</span>
                    <span className="font-semibold text-gray-800">{habit.name}</span>
                  </div>
                </div>
                {habit.description && (
                  <p className="text-gray-600 text-sm mb-3">{habit.description}</p>
                )}
                <button
                  onClick={() => handleCheckin(habit._id)}
                  disabled={isCheckedIn(habit._id)}
                  className={`w-full py-2 rounded-lg font-medium transition-colors ${
                    isCheckedIn(habit._id)
                      ? 'bg-green-100 text-green-700 cursor-not-allowed'
                      : 'bg-green-500 text-white hover:bg-green-600'
                  }`}
                >
                  {isCheckedIn(habit._id) ? '✓ 已打卡' : '打卡'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">挑战小组</h2>
          <Link
            to="/groups"
            className="text-green-600 hover:text-green-700 font-medium"
          >
            查看全部 →
          </Link>
        </div>
        <p className="text-gray-500">加入挑战小组，和小伙伴一起坚持！</p>
      </div>
    </div>
  )
}

export default Dashboard
