import { useState, useEffect } from 'react'
import api from '../services/api'
import useAuthStore from '../store/useAuthStore'

const TIMEZONES = [
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Singapore',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'UTC'
]

function Profile() {
  const { user, updateTimezone } = useAuthStore()
  const [badges, setBadges] = useState([])
  const [loading, setLoading] = useState(true)
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC')
  const [timezoneSaving, setTimezoneSaving] = useState(false)

  useEffect(() => {
    fetchBadges()
  }, [])

  useEffect(() => {
    if (user?.timezone) {
      setTimezone(user.timezone)
    }
  }, [user?.timezone])

  const fetchBadges = async () => {
    try {
      const response = await api.get('/badges/my-badges')
      setBadges(response.data)
    } catch (error) {
      console.error('Failed to fetch badges:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTimezoneChange = async (e) => {
    const newTimezone = e.target.value
    setTimezone(newTimezone)
    setTimezoneSaving(true)
    await updateTimezone(newTimezone)
    setTimezoneSaving(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">加载中...</div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">个人中心</h1>

      <div className="bg-white rounded-xl shadow-md p-8 mb-8">
        <div className="flex items-center mb-6">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mr-6">
            <span className="text-4xl text-white">
              {user?.username?.charAt(0).toUpperCase() || '?'}
            </span>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{user?.username}</h2>
            <p className="text-gray-600">{user?.email}</p>
          </div>
        </div>

        <div className="border-t pt-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">🌐 时区设置</h3>
          <div className="flex items-center space-x-4">
            <select
              value={timezone}
              onChange={handleTimezoneChange}
              className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              disabled={timezoneSaving}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            {timezoneSaving && (
              <span className="text-gray-500 text-sm">保存中...</span>
            )}
          </div>
          <p className="text-gray-500 text-sm mt-2">
            当前时区: {new Date().toLocaleString('zh-CN', { timeZone: timezone })}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-800 mb-4">📊 统计数据</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-3xl font-bold text-green-600 mb-1">
              {badges.length}
            </div>
            <div className="text-gray-600">获得徽章</div>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-3xl font-bold text-blue-600 mb-1">
              {user?.groups?.length || 0}
            </div>
            <div className="text-gray-600">加入小组</div>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <div className="text-3xl font-bold text-orange-600 mb-1">
              --
            </div>
            <div className="text-gray-600">累计打卡</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">🏆 我的徽章</h3>
        {badges.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎯</div>
            <p className="text-gray-500 mb-2">还没有获得任何徽章</p>
            <p className="text-gray-400 text-sm">连续打卡7天即可获得第一枚徽章！</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {badges.map((badge) => (
              <div
                key={badge._id}
                className="border rounded-lg p-4 text-center hover:shadow-md transition-shadow"
              >
                <div className="text-4xl mb-2">{badge.icon}</div>
                <div className="font-semibold text-gray-800 mb-1">{badge.name}</div>
                <div className="text-sm text-gray-500">{badge.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Profile
