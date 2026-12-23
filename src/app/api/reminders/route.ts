import { sendStayReminders } from '@/lib/stay-reminders'
import { handleSchedule } from '@vercel/schedules'

// Runs every morning (see vercel.json). Private: only Vercel's scheduler can call it.
export const POST = handleSchedule(() => sendStayReminders())
