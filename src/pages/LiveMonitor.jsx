import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Users, MapPin, Clock, XCircle, Wifi } from 'lucide-react'
import api from '../services/api'

const MOCK_NEW_CHECKINS = [
  { id: 'r5', student: { fullName: 'Jean HAKIZIMANA', regNumber: '223008052' }, status: 'present', checkedInAt: null, distanceM: 14 },
  { id: 'r6', student: { fullName: 'Alice UMURERWA', regNumber: '223008053' }, status: 'present', checkedInAt: null, distanceM: 22 },
]

export default function LiveMonitor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [records, setRecords] = useState([])
  const [totalStudents, setTotalStudents] = useState(45)
  const [elapsed, setElapsed] = useState(0)
  const [loading, setLoading] = useState(true)
  const intervalRef = useRef(null)
  const mockIdx = useRef(0)

  useEffect(() => {
    api.get(`/lecturer/sessions/${id}/attendance`).then(r => {
      setRecords(r.data.data)
      setLoading(false)
    })

    // Simulate real-time check-ins every 8 seconds
    intervalRef.current = setInterval(() => {
      if (mockIdx.current < MOCK_NEW_CHECKINS.length) {
        const next = { ...MOCK_NEW_CHECKINS[mockIdx.current], checkedInAt: new Date().toISOString() }
        setRecords(prev => [next, ...prev])
        mockIdx.current++
      }
    }, 8000)

    // Elapsed timer
    const timer = setInterval(() => setElapsed(e => e + 1), 1000)

    return () => { clearInterval(intervalRef.current); clearInterval(timer) }
  }, [id])

  async function handleClose() {
    if (!confirm('End this session? Students will no longer be able to check in.')) return
    await api.post(`/lecturer/sessions/${id}/close`)
    navigate('/sessions')
  }

  const presentCount = records.filter(r => r.status === 'present').length
  const attendanceRate = totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0

  function formatElapsed(s) {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }

  if (loading) return <div className="flex justify-center py-20 text-slate-400">Loading session…</div>

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
            <h2 className="text-xl font-bold text-slate-800">Live Monitor</h2>
          </div>
          <p className="text-slate-500 text-sm mt-1">Session is active — students can check in now</p>
        </div>
        <button onClick={handleClose} className="btn-danger flex items-center gap-2">
          <XCircle size={16} /> End Session
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 text-slate-500 text-sm mb-1"><Users size={15} />Checked In</div>
          <p className="text-3xl font-bold text-slate-800">{presentCount}</p>
          <p className="text-slate-400 text-xs mt-0.5">of {totalStudents} students</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 text-slate-500 text-sm mb-1"><MapPin size={15} />Geofence</div>
          <p className="text-3xl font-bold text-emerald-600">30m</p>
          <p className="text-slate-400 text-xs mt-0.5">Active radius</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 text-slate-500 text-sm mb-1"><Clock size={15} />Duration</div>
          <p className="text-3xl font-bold text-slate-800 font-mono">{formatElapsed(elapsed)}</p>
          <p className="text-slate-400 text-xs mt-0.5">HH:MM</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 text-slate-500 text-sm mb-1"><Wifi size={15} />Attendance</div>
          <p className={`text-3xl font-bold ${attendanceRate >= 75 ? 'text-emerald-600' : 'text-orange-500'}`}>{attendanceRate}%</p>
          <p className="text-slate-400 text-xs mt-0.5">Real-time</p>
        </div>
      </div>

      {/* Attendance progress */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800">Attendance Progress</h3>
          <span className={`text-sm font-bold ${attendanceRate >= 75 ? 'text-emerald-600' : 'text-orange-500'}`}>{attendanceRate}%</span>
        </div>
        <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${attendanceRate >= 75 ? 'bg-emerald-500' : 'bg-orange-400'}`}
            style={{ width: `${attendanceRate}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-400 mt-1.5">
          <span>0%</span>
          <span className="text-orange-500">75% minimum</span>
          <span>100%</span>
        </div>
      </div>

      {/* Check-in list */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">Check-ins ({presentCount})</h3>
          <div className="flex items-center gap-1.5 text-emerald-600 text-sm">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            Live updates
          </div>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {records.length === 0
            ? <p className="text-center py-10 text-slate-400">Waiting for check-ins…</p>
            : records.map(r => (
              <div key={r.id} className="flex items-center gap-4 px-5 py-3 border-b border-slate-50 hover:bg-slate-50 transition-colors">
                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm">
                  {r.student.fullName[0]}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-800 text-sm">{r.student.fullName}</p>
                  <p className="text-slate-400 text-xs">{r.student.regNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">{r.checkedInAt ? new Date(r.checkedInAt).toLocaleTimeString() : '—'}</p>
                  <p className="text-xs text-slate-400">{r.distanceM}m from classroom</p>
                </div>
                <span className="badge badge-green">Present</span>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  )
}
