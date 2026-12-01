// All endpoints take query-string parameters (not JSON bodies) and are
// served from the same origin as the UI, so paths are relative.

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(method, path, params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') query.append(key, String(value))
  }
  const qs = query.toString()
  const url = qs ? `${path}?${qs}` : path

  let response
  try {
    response = await fetch(url, { method, headers: { Accept: 'application/json' } })
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0)
  }

  let body = null
  try {
    body = await response.json()
  } catch {
    // empty or non-JSON body
  }

  if (!response.ok) {
    const detail = body?.detail
    const message =
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail.map((d) => d.msg).join('; ')
          : `Request failed (${response.status}).`
    throw new ApiError(message, response.status)
  }
  return body
}

const get = (path, params) => request('GET', path, params)
const post = (path, params) => request('POST', path, params)

export const api = {
  registerUser: ({ firstName, lastName, email, password }) =>
    post('/register_user/', { first_name: firstName, last_name: lastName, email, password }),

  authenticateUser: (email, password) => get('/authenticate_user/', { email, password }),

  checkRoomAvailability: ({ date, startTime, endTime, floor, seats, whiteboard }) =>
    get('/check_room_availability/', {
      available_date: date,
      start_time: startTime,
      end_time: endTime,
      floor,
      seats,
      whiteboard: whiteboard ? true : null, // unchecked = any room
    }),

  startReservation: (appUserId) => post('/start_reservation/', { app_user_id: appUserId }),

  holdSlot: (reservationId, roomAvailabilityId) =>
    post('/hold_slot/', { reservation_id: reservationId, room_availability_id: roomAvailabilityId }),

  confirmReservation: (reservationId) => post('/confirm_reservation/', { reservation_id: reservationId }),

  cancelReservation: (reservationId) => post('/cancel_reservation/', { reservation_id: reservationId }),

  getUserReservations: (appUserId) => get('/get_user_reservations/', { app_user_id: appUserId }),

  getReservationDetails: (reservationId) => get('/get_reservation_details/', { reservation_id: reservationId }),

  checkIn: (reservationId) => post('/check_in/', { reservation_id: reservationId }),

  checkOut: (reservationId) => post('/check_out/', { reservation_id: reservationId }),

  getOccupancyStatusForAllRooms: () => get('/get_occupancy_status_for_all_rooms/'),

  createRoomAvailabilityBetweenDates: (startDate, endDate) =>
    post('/create_room_availability_between_dates/', { start_date: startDate, end_date: endDate }),
}
