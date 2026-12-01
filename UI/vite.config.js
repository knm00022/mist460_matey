import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Every FastAPI route. In development these are proxied to the local API;
// in production the UI and API share the same Azure Web App URL.
const API_ROUTES = [
  'register_user', 'authenticate_user', 'check_room_availability',
  'start_reservation', 'hold_slot', 'confirm_reservation', 'cancel_reservation',
  'get_user_reservations', 'get_reservation_details', 'check_in', 'check_out',
  'create_room_availability_between_dates', 'get_occupancy_status_for_all_rooms',
]

export default defineConfig({
  plugins: [react()],
  build: {
    // VS Code deploys only the API folder to Azure, so the built UI lives there.
    outDir: '../API/static',
    emptyOutDir: true,
  },
  server: {
    proxy: {
      [`^/(${API_ROUTES.join('|')})/`]: 'http://127.0.0.1:8000',
    },
  },
})
